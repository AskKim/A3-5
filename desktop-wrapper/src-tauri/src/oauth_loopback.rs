//! Pure OAuth loopback helpers for the Windows shell.
//!
//! Uses only `std`, so its unit tests run with `rustc --test` on any host without Tauri or
//! WebView2. The shell binds `127.0.0.1:45871`, captures one OAuth callback, writes a plain
//! HTML page for the system browser, and hands the code and state to the main window.

pub const OAUTH_LOOPBACK_ADDR: &str = "127.0.0.1:45871";
pub const OAUTH_CALLBACK_PATH: &str = "/oauth/callback";
pub const OAUTH_LOOPBACK_REDIRECT_URI: &str = "http://127.0.0.1:45871/oauth/callback";
pub const OAUTH_LOOPBACK_TIMEOUT_SECS: u64 = 300;

#[derive(Debug, Clone, PartialEq, Eq)]
pub struct OAuthCallbackPayload {
    pub outcome: &'static str,
    pub code: Option<String>,
    pub state: Option<String>,
    pub error: Option<String>,
}

#[derive(Debug, Clone, PartialEq, Eq)]
pub enum OAuthCallbackRequest {
    Callback(OAuthCallbackPayload),
    NotFound,
    BadRequest,
}

/// Only Google and Microsoft authorize endpoints may be opened by the shell for sign-in.
pub fn is_allowed_oauth_authorize_url(url: &str) -> bool {
    if url.is_empty() || url.chars().any(|ch| ch.is_control() || ch.is_whitespace()) {
        return false;
    }
    url.starts_with("https://accounts.google.com/")
        || url.starts_with("https://login.microsoftonline.com/")
}

fn hex_value(byte: u8) -> Option<u8> {
    match byte {
        b'0'..=b'9' => Some(byte - b'0'),
        b'a'..=b'f' => Some(byte - b'a' + 10),
        b'A'..=b'F' => Some(byte - b'A' + 10),
        _ => None,
    }
}

/// Decodes `%XX` escapes and `+` in a query value; an invalid escape stays as written.
pub fn percent_decode(input: &str) -> String {
    let bytes = input.as_bytes();
    let mut out = Vec::with_capacity(bytes.len());
    let mut index = 0;
    while index < bytes.len() {
        match bytes[index] {
            b'+' => {
                out.push(b' ');
                index += 1;
            }
            b'%' if index + 2 < bytes.len() => {
                match (hex_value(bytes[index + 1]), hex_value(bytes[index + 2])) {
                    (Some(high), Some(low)) => {
                        out.push((high << 4) | low);
                        index += 3;
                    }
                    _ => {
                        out.push(b'%');
                        index += 1;
                    }
                }
            }
            other => {
                out.push(other);
                index += 1;
            }
        }
    }
    String::from_utf8_lossy(&out).into_owned()
}

fn query_param(query: &str, name: &str) -> Option<String> {
    for pair in query.split('&') {
        if pair.is_empty() {
            continue;
        }
        let (key, value) = match pair.split_once('=') {
            Some((key, value)) => (key, value),
            None => (pair, ""),
        };
        if percent_decode(key) == name {
            return Some(percent_decode(value));
        }
    }
    None
}

/// Parses the first HTTP request line of the loopback callback.
///
/// A callback carries `code` and `state`, or an OAuth `error` (`access_denied` becomes
/// `cancelled`). A missing code is an honest `error` with `missing_code`. Other paths are
/// `NotFound` so a stray favicon request does not end the wait.
pub fn parse_oauth_callback_request(request: &str) -> OAuthCallbackRequest {
    let first_line = request.lines().next().unwrap_or("").trim_end_matches('\r');
    let mut parts = first_line.split_whitespace();
    let method = parts.next().unwrap_or("");
    let target = parts.next().unwrap_or("");
    if method != "GET" || target.is_empty() {
        return OAuthCallbackRequest::BadRequest;
    }
    let (path, query) = match target.split_once('?') {
        Some((path, query)) => (path, query),
        None => (target, ""),
    };
    if path != OAUTH_CALLBACK_PATH {
        return OAuthCallbackRequest::NotFound;
    }
    let code = query_param(query, "code").filter(|value| !value.is_empty());
    let state = query_param(query, "state").filter(|value| !value.is_empty());
    let error = query_param(query, "error").filter(|value| !value.is_empty());
    if code.as_deref().map_or(false, |value| value.len() > 4096)
        || state.as_deref().map_or(false, |value| value.len() > 512)
        || error.as_deref().map_or(false, |value| value.len() > 256)
    {
        return OAuthCallbackRequest::BadRequest;
    }
    let payload = if let Some(error) = error {
        let outcome = if error == "access_denied" {
            "cancelled"
        } else {
            "error"
        };
        OAuthCallbackPayload {
            outcome,
            code: None,
            state,
            error: Some(error),
        }
    } else if let Some(code) = code {
        OAuthCallbackPayload {
            outcome: "code",
            code: Some(code),
            state,
            error: None,
        }
    } else {
        OAuthCallbackPayload {
            outcome: "error",
            code: None,
            state,
            error: Some("missing_code".to_string()),
        }
    };
    OAuthCallbackRequest::Callback(payload)
}

/// Small plain HTML page the system browser shows after the loopback callback.
pub fn oauth_result_html(outcome: &str) -> &'static str {
    if outcome == "code" {
        "<!doctype html><html><head><meta charset=\"utf-8\"><title>Sign-in complete</title></head><body><h1>Sign-in complete</h1><p>You can close this tab and return to The Free Pedigree Project app.</p></body></html>"
    } else {
        "<!doctype html><html><head><meta charset=\"utf-8\"><title>Sign-in not completed</title></head><body><h1>Sign-in not completed</h1><p>You can close this tab and return to The Free Pedigree Project app and try again.</p></body></html>"
    }
}

fn http_response(status: &str, body: &str) -> String {
    format!(
        "HTTP/1.1 {status}\r\nContent-Type: text/html; charset=utf-8\r\nContent-Length: {}\r\nConnection: close\r\nCache-Control: no-store\r\n\r\n{body}",
        body.len()
    )
}

/// Builds the HTTP response for one loopback request and the payload to emit, if it is a callback.
pub fn http_response_for_request(request: &str) -> (String, Option<OAuthCallbackPayload>) {
    match parse_oauth_callback_request(request) {
        OAuthCallbackRequest::Callback(payload) => {
            let body = oauth_result_html(payload.outcome);
            (http_response("200 OK", body), Some(payload))
        }
        OAuthCallbackRequest::NotFound => (
            http_response(
                "404 Not Found",
                "<!doctype html><html><body><p>Not found.</p></body></html>",
            ),
            None,
        ),
        OAuthCallbackRequest::BadRequest => (
            http_response(
                "400 Bad Request",
                "<!doctype html><html><body><p>Bad request.</p></body></html>",
            ),
            None,
        ),
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn win_signin_loopback_1_parses_code_and_state_from_callback() {
        let request = "GET /oauth/callback?code=abc%2F123&state=cpcal_xyz HTTP/1.1\r\nHost: 127.0.0.1:45871\r\n\r\n";
        let parsed = parse_oauth_callback_request(request);
        assert_eq!(
            parsed,
            OAuthCallbackRequest::Callback(OAuthCallbackPayload {
                outcome: "code",
                code: Some("abc/123".to_string()),
                state: Some("cpcal_xyz".to_string()),
                error: None,
            })
        );
    }

    #[test]
    fn win_signin_loopback_1_maps_access_denied_to_cancelled() {
        let denied = parse_oauth_callback_request(
            "GET /oauth/callback?error=access_denied&state=cpcal_1 HTTP/1.1\r\n\r\n",
        );
        assert_eq!(
            denied,
            OAuthCallbackRequest::Callback(OAuthCallbackPayload {
                outcome: "cancelled",
                code: None,
                state: Some("cpcal_1".to_string()),
                error: Some("access_denied".to_string()),
            })
        );
        let failed = parse_oauth_callback_request(
            "GET /oauth/callback?error=server_error&state=cpcloud_2 HTTP/1.1\r\n\r\n",
        );
        assert_eq!(
            failed,
            OAuthCallbackRequest::Callback(OAuthCallbackPayload {
                outcome: "error",
                code: None,
                state: Some("cpcloud_2".to_string()),
                error: Some("server_error".to_string()),
            })
        );
    }

    #[test]
    fn win_signin_loopback_1_missing_code_is_an_honest_error() {
        let parsed = parse_oauth_callback_request("GET /oauth/callback?state=cpcal_1 HTTP/1.1\r\n\r\n");
        assert_eq!(
            parsed,
            OAuthCallbackRequest::Callback(OAuthCallbackPayload {
                outcome: "error",
                code: None,
                state: Some("cpcal_1".to_string()),
                error: Some("missing_code".to_string()),
            })
        );
    }

    #[test]
    fn win_signin_loopback_1_ignores_other_paths_and_methods() {
        assert_eq!(
            parse_oauth_callback_request("GET /favicon.ico HTTP/1.1\r\n\r\n"),
            OAuthCallbackRequest::NotFound
        );
        assert_eq!(
            parse_oauth_callback_request("GET / HTTP/1.1\r\n\r\n"),
            OAuthCallbackRequest::NotFound
        );
        assert_eq!(
            parse_oauth_callback_request("POST /oauth/callback?code=x HTTP/1.1\r\n\r\n"),
            OAuthCallbackRequest::BadRequest
        );
        assert_eq!(
            parse_oauth_callback_request(""),
            OAuthCallbackRequest::BadRequest
        );
    }

    #[test]
    fn win_signin_loopback_1_decodes_plus_and_percent_escapes() {
        assert_eq!(percent_decode("a+b%2Fc%20d"), "a b/c d");
        assert_eq!(percent_decode("cpcal_abc-123_XYZ"), "cpcal_abc-123_XYZ");
        assert_eq!(percent_decode("bad%ZZescape"), "bad%ZZescape");
    }

    #[test]
    fn win_signin_loopback_1_rejects_overlong_code_or_state() {
        let long_code = format!("GET /oauth/callback?code={} HTTP/1.1\r\n\r\n", "a".repeat(4097));
        assert_eq!(
            parse_oauth_callback_request(&long_code),
            OAuthCallbackRequest::BadRequest
        );
        let long_state = format!("GET /oauth/callback?state={} HTTP/1.1\r\n\r\n", "a".repeat(513));
        assert_eq!(
            parse_oauth_callback_request(&long_state),
            OAuthCallbackRequest::BadRequest
        );
    }

    #[test]
    fn win_signin_loopback_1_http_response_is_plain_html_and_closes() {
        let (response, payload) = http_response_for_request(
            "GET /oauth/callback?code=auth-code&state=cpcal_1 HTTP/1.1\r\n\r\n",
        );
        assert!(payload.is_some());
        assert!(response.starts_with("HTTP/1.1 200 OK\r\n"));
        assert!(response.contains("Content-Type: text/html; charset=utf-8"));
        assert!(response.contains("Connection: close"));
        assert!(response.contains("Cache-Control: no-store"));
        assert!(response.contains("return to The Free Pedigree Project app"));
        assert!(!response.contains("<script"));
        assert!(!response.contains("auth-code"));

        let (not_found, payload) = http_response_for_request("GET /favicon.ico HTTP/1.1\r\n\r\n");
        assert!(payload.is_none());
        assert!(not_found.starts_with("HTTP/1.1 404 Not Found\r\n"));

        let (cancelled, payload) = http_response_for_request(
            "GET /oauth/callback?error=access_denied&state=cpcal_1 HTTP/1.1\r\n\r\n",
        );
        assert!(payload.is_some());
        assert!(cancelled.contains("Sign-in not completed"));
        assert!(cancelled.contains("return to The Free Pedigree Project app"));
    }

    #[test]
    fn win_signin_loopback_1_allows_only_google_and_microsoft_authorize_urls() {
        assert!(is_allowed_oauth_authorize_url(
            "https://accounts.google.com/o/oauth2/v2/auth?client_id=x"
        ));
        assert!(is_allowed_oauth_authorize_url(
            "https://login.microsoftonline.com/common/oauth2/v2.0/authorize?client_id=x"
        ));
        for url in [
            "",
            "http://accounts.google.com/o/oauth2/v2/auth",
            "https://evil.example/oauth",
            "https://accounts.google.com.evil.example/oauth",
            "javascript:alert(1)",
            "https://accounts.google.com/o/oauth2/v2/auth\r\nX-Injected: 1",
        ] {
            assert!(!is_allowed_oauth_authorize_url(url), "{url} must be refused");
        }
    }

    #[test]
    fn win_signin_loopback_1_redirect_uri_and_timeout_are_fixed() {
        assert_eq!(OAUTH_LOOPBACK_ADDR, "127.0.0.1:45871");
        assert_eq!(OAUTH_CALLBACK_PATH, "/oauth/callback");
        assert_eq!(
            OAUTH_LOOPBACK_REDIRECT_URI,
            "http://127.0.0.1:45871/oauth/callback"
        );
        assert_eq!(OAUTH_LOOPBACK_TIMEOUT_SECS, 300);
    }
}
