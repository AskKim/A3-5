import{C as e,Ct as t,St as n,Y as r,Z as i,at as a,b as o,bt as s,ht as c,lt as l,pt as u,x as d}from"./offThreadWorkerClient-CmWxQIzX.js";import{$t as f,An as p,Cn as m,Dn as h,En as g,G as _,Gt as v,Jt as y,Ln as b,Mn as x,On as ee,Qt as S,Tn as C,Ut as w,Xt as T,_n as E,an as D,bn as O,dn as k,fn as A,gn as j,hn as M,in as N,jn as P,kn as F,ln as te,nn as ne,pn as I,rn as re,rt as ie,tn as ae,un as oe,wn as L,xn as se,yn as ce}from"./domain-foundations-DPfP4iwK.js";import{A as le,F as ue,M as R,T as z}from"./sanitization-CNFUyCVG.js";import"./crypto-DHzhKJti.js";import"./encryptedExport-dBC4rJLO.js";import"./inputSanitization-BqOnCaOx.js";import"./primitives-BBKB1wpQ.js";import{n as de,t as fe}from"./pedigreeBridge-DRxJo4yJ.js";import{n as pe}from"./capturedIdeasStore-Cuey7J-q.js";import{D as me,E as he,T as ge,l as _e,o as ve,t as B}from"./storage-sqlite-uJAqisl6.js";import{d as ye,m as be,o as xe,r as Se,u as Ce}from"./storageProtection-DIicgOV-.js";import{i as we,r as Te}from"./showResults-CUBXNsw4.js";import{n as Ee,r as De}from"./webFileActions-8trhckIc.js";import{a as V}from"./speciesMemo-BmncSFa8.js";import{D as Oe,g as ke,h as Ae,m as je}from"./judgeNotebook-DX28UnDk.js";import{c as Me}from"./woolFiber-t6ENoMA0.js";import{r as Ne}from"./lazyRoute-CvYJCEeJ.js";function Pe(e){return e instanceof Uint8Array?e:new Uint8Array(e)}function Fe(e){var t,n,r;return e?typeof((t=e.__TAURI_INTERNALS__)==null?void 0:t.invoke)==`function`?e.__TAURI_INTERNALS__.invoke.bind(e.__TAURI_INTERNALS__):typeof((n=e.__TAURI__)==null||(n=n.core)==null?void 0:n.invoke)==`function`?e.__TAURI__.core.invoke.bind(e.__TAURI__.core):typeof((r=e.__TAURI__)==null?void 0:r.invoke)==`function`?e.__TAURI__.invoke.bind(e.__TAURI__):null:null}function Ie(e){return e?e.__TAURI_INTERNALS__||e.__TAURI__?`desktop-tauri`:e.electronAPI?`desktop-electron`:null:null}function H(e){let t=Ie(e);if(!t||!e)return null;if(t===`desktop-electron`&&e.electronAPI){let t=e.electronAPI;return{shell:`desktop-electron`,hasBinaryExport:typeof t.exportBinary==`function`,hasPrintDocument:typeof t.printDocument==`function`,hasStorageBridge:typeof t.invokeStorageBridge==`function`,exportBinary:typeof t.exportBinary==`function`?async e=>{let n=Pe(e.bytes),r=await t.exportBinary({filename:e.filename,mimeType:e.mimeType,mode:e.mode,base64Data:R(n),byteLength:n.byteLength});return typeof r==`boolean`?r?{ok:!0,handledBy:`native-desktop`}:{ok:!1,handledBy:`error`,error:`Electron export returned false`}:{ok:!!(r!=null&&r.ok),handledBy:r!=null&&r.ok?`native-desktop`:`error`,...r!=null&&r.error?{error:r.error}:{}}}:void 0,printDocument:typeof t.printDocument==`function`?async e=>!!await t.printDocument(e):void 0,invokeStorageBridge:typeof t.invokeStorageBridge==`function`?async e=>{let n=e.data instanceof Uint8Array?{...e,data:R(e.data),options:{...e.options||{},dataEncoding:`base64`}}:e;return t.invokeStorageBridge(n)}:void 0,openExternalUrl:typeof t.openExternal==`function`?async e=>!!await t.openExternal(e):void 0,subscribeBackPressed:typeof t.onBackPressed==`function`?e=>t.onBackPressed(e):void 0}}let n=Fe(e);return{shell:`desktop-tauri`,hasBinaryExport:!!n,hasPrintDocument:!!n,hasStorageBridge:!!n,exportBinary:n?async e=>{var t;let r=Pe(e.bytes),i=await n(`bridge_export_binary`,{filename:e.filename,mimeType:e.mimeType,mode:e.mode,base64Data:R(r),byteLength:r.byteLength});return typeof i==`boolean`?i?{ok:!0,handledBy:`native-desktop`}:{ok:!1,handledBy:`error`,error:`Tauri export returned false`}:{ok:!!((t=i==null?void 0:i.ok)==null||t),handledBy:(i==null?void 0:i.ok)===!1?`error`:`native-desktop`,...i!=null&&i.error?{error:i.error}:{}}}:void 0,printDocument:n?async e=>!!await n(`bridge_print_document`,{title:e.title,htmlContent:e.htmlContent,orientation:e.orientation}):void 0,invokeStorageBridge:n?async e=>{let t=e.data instanceof Uint8Array?R(e.data):e.data;return n(`bridge_storage_op`,{action:e.action,key:e.key,data:t,options:e.options})}:void 0,openExternalUrl:n?async e=>!!await n(`bridge_open_external`,{url:e}):void 0}}var Le=5e3;function U(){if(typeof globalThis<`u`)return globalThis}function Re(e,t){return!e||typeof e!=`object`?!1:typeof e[t]==`function`}function W(e,t){return e?Re(e.AndroidBridge,`postMessage`)?e.AndroidBridge:t&&Re(e[t],`postMessage`)?e[t]:null:null}function ze(e,t){return W(e,t)!==null}function G(e,t){var n;let r=e==null||(n=e.webkit)==null?void 0:n.messageHandlers;if(!r||typeof r!=`object`)return null;let i=t?[t,`nativeStorage`,`appBridge`]:[`nativeStorage`,`appBridge`];for(let e of i){let t=r[e];if(t&&typeof t.postMessage==`function`)return t}let a=Object.keys(r);for(let e of a){let t=r[e];if(t&&typeof t.postMessage==`function`)return t}return null}function Be(e,t){if(!e||e.navigator===void 0)return`unknown`;let n=Ie(e);if(n)return n;if(ze(e,t))return`android-webview`;if(G(e,t))return`ios-wkwebview`;let r=typeof e.navigator.userAgent==`string`?e.navigator.userAgent:``;return/iPhone|iPad|iPod/i.test(r)&&!/Safari\//i.test(r)&&/AppleWebKit/i.test(r)?`ios-wkwebview`:e.document===void 0?`unknown`:`web-browser`}function Ve(e){try{return!!(e!=null&&e.indexedDB&&typeof e.indexedDB.open==`function`)}catch(e){return!1}}function He(e){try{var t;let n=e==null||(t=e.navigator)==null?void 0:t.storage;return!!(n&&typeof n.getDirectory==`function`)}catch(e){return!1}}function Ue(e){try{let t=e==null?void 0:e.WebAssembly;return!!(t&&typeof t.instantiate==`function`)}catch(e){return!1}}function We(e){try{return typeof(e==null?void 0:e.Worker)==`function`}catch(e){return!1}}function Ge(e){try{return typeof(e==null?void 0:e.showOpenFilePicker)==`function`}catch(e){return!1}}function Ke(e){try{let t=e==null?void 0:e.navigator;return!!(t&&typeof t.share==`function`&&typeof t.canShare==`function`)}catch(e){return!1}}function qe(e){return e instanceof Uint8Array?e:new Uint8Array(e)}function Je(e){if(e instanceof ArrayBuffer)return e;if(e.byteOffset===0&&e.byteLength===e.buffer.byteLength&&e.buffer instanceof ArrayBuffer)return e.buffer;if(e.buffer instanceof ArrayBuffer)return e.buffer.slice(e.byteOffset,e.byteOffset+e.byteLength);let t=new Uint8Array(e.byteLength);return t.set(e),t.buffer}function K(e){let t=Math.floor(Math.random()*1e9).toString(36);return`${e}_${Date.now().toString(36)}_${t}`}function Ye(e){let t=U(),n=Be(t,e==null?void 0:e.nativeBridgeKey),r=H(t),i=!!(e!=null&&e.storageBridgeHandler)||ze(t,e==null?void 0:e.nativeBridgeKey)||!!G(t,e==null?void 0:e.nativeBridgeKey)||n===`desktop-electron`||n===`desktop-tauri`,a=He(t),o=Ve(t),s=Ue(t);return{shell:n,hasNativeBridge:i,hasPersistentStorage:i||a||o,requiresIosStorageBridge:n===`ios-wkwebview`,supportsOpfs:a,supportsIndexedDb:o,supportsWebSqlite:s,supportsWebWorkers:We(t),canPrintDirect:i||!!(r!=null&&r.hasPrintDocument)||typeof(t==null?void 0:t.print)==`function`,canShareBinary:i||!!(r!=null&&r.hasBinaryExport)||Ke(t),canAccessFileSystem:Ge(t),hasHardwareBackNavigation:n===`android-webview`||n===`desktop-electron`||n===`desktop-tauri`,hasNfc:!!(t&&`NDEFReader`in t)}}async function Xe(e){let t=Ye(e),n=U(),r=t.hasPersistentStorage;try{var i;let e=n==null||(i=n.navigator)==null?void 0:i.storage;e&&typeof e.persisted==`function`&&await e.persisted()&&(r=!0)}catch(e){}return{...t,hasPersistentStorage:t.hasNativeBridge||r}}var Ze=class{constructor(e={}){this.backHandlers=[],this.nextBackId=1,this.diagnostics=[],this.pendingStorageRequests=new Map,this.iosReceiverAttached=!1,this.desktopBackUnsubscribe=null,this.options=e,this.iosReplyGlobalKey=e.iosStorageReplyGlobalKey||`__platformBridgeStorageReceive`,this.cachedCapabilities=Ye(e),this.shellType=this.cachedCapabilities.shell}async detectCapabilities(){return this.cachedCapabilities=await Xe(this.options),this.cachedCapabilities}getCapabilities(){return this.cachedCapabilities}async exportBinary(e){if(this.options.binaryExportHandler)try{return await this.options.binaryExportHandler(e)}catch(e){let t=e instanceof Error?e.message:`Native binary export failed`;return this.logDiagnostic(`error`,`NATIVE_EXPORT_FAILED`,t),{ok:!1,handledBy:`error`,error:t}}let t=U(),n=H(t);if(n!=null&&n.exportBinary)try{return await n.exportBinary(e)}catch(e){let t=e instanceof Error?e.message:`Desktop binary export failed`;return this.logDiagnostic(`error`,`DESKTOP_EXPORT_FAILED`,t),{ok:!1,handledBy:`error`,error:t}}let r=qe(e.bytes),i=W(t,this.options.nativeBridgeKey);if(i){let t=K(`bin`);try{i.postMessage(JSON.stringify({type:`BEGIN_BINARY_TRANSFER`,requestId:t,payload:{filename:e.filename,mimeType:e.mimeType,mode:e.mode,byteLength:r.byteLength}}));try{i.postMessage(Je(r))}catch(n){i.postMessage(JSON.stringify({type:`BEGIN_BINARY_TRANSFER`,requestId:t,payload:{filename:e.filename,mimeType:e.mimeType,mode:e.mode,byteLength:r.byteLength,base64Data:R(r)}}))}return{ok:!0,handledBy:`native-android`}}catch(e){let t=e instanceof Error?e.message:`Android binary export failed`;return this.logDiagnostic(`error`,`ANDROID_EXPORT_FAILED`,t),{ok:!1,handledBy:`error`,error:t}}}let a=Je(r);if(e.mode===`share`&&t!=null&&t.navigator&&typeof t.navigator.share==`function`&&typeof File<`u`)try{let n=new File([a],e.filename,{type:e.mimeType});if(typeof t.navigator.canShare!=`function`||t.navigator.canShare({files:[n]}))return await t.navigator.share({files:[n],title:e.filename}),{ok:!0,handledBy:`web-share`}}catch(e){if(e instanceof Error&&e.name===`AbortError`)return{ok:!1,handledBy:`web-share`,error:`Share canceled by user`};this.logDiagnostic(`warn`,`WEB_SHARE_FALLBACK`,`Falling back to blob download`)}if(typeof document<`u`&&typeof URL<`u`&&typeof Blob<`u`)try{let t=new Blob([a],{type:e.mimeType}),n=URL.createObjectURL(t),r=document.createElement(`a`);return r.href=n,r.download=e.filename,r.style.display=`none`,document.body?(document.body.appendChild(r),r.click(),document.body.removeChild(r)):r.click(),setTimeout(()=>{try{URL.revokeObjectURL(n)}catch(e){}},5e3),{ok:!0,handledBy:`web-download`}}catch(e){let t=e instanceof Error?e.message:`Blob download failed`;return this.logDiagnostic(`error`,`WEB_DOWNLOAD_FAILED`,t),{ok:!1,handledBy:`error`,error:t}}return{ok:!1,handledBy:`error`,error:`Export APIs unavailable in current runtime`}}async printDocument(e){if(this.options.printHandler)try{return await this.options.printHandler(e)}catch(e){return this.logDiagnostic(`error`,`NATIVE_PRINT_FAILED`,e instanceof Error?e.message:`Native print handler failed`),!1}let t=U(),n=H(t);if(n!=null&&n.printDocument)try{return await n.printDocument(e)}catch(e){return this.logDiagnostic(`error`,`DESKTOP_PRINT_FAILED`,e instanceof Error?e.message:`Desktop print handler failed`),!1}let r=W(t,this.options.nativeBridgeKey);if(r)try{return r.postMessage(JSON.stringify({type:`REQUEST_PRINT`,requestId:K(`print`),payload:{...e.title?{title:e.title.replace(/[\r\n\t]+/g,` `).trim().slice(0,160)}:{},...e.orientation?{orientation:e.orientation}:{},...e.htmlContent?{htmlContent:e.htmlContent}:{}}})),!0}catch(e){return this.logDiagnostic(`error`,`ANDROID_PRINT_FAILED`,e instanceof Error?e.message:`Android print postMessage failed`),!1}return t&&typeof t.print==`function`?(t.print(),!0):!1}async openExternalUrl(e,t){let n;try{n=new URL(e)}catch(e){return this.logDiagnostic(`warn`,`BLOCKED_MALFORMED_URL`,`Rejected malformed external URL`),!1}if(n.protocol!==`https:`&&n.protocol!==`mailto:`)return this.logDiagnostic(`warn`,`BLOCKED_UNSAFE_URL_SCHEME`,`Blocked external URL with disallowed protocol: ${n.protocol}`),!1;if(this.options.externalUrlHandler)return await this.options.externalUrlHandler(n.href,t);let r=U(),i=H(r);if(i!=null&&i.openExternalUrl)try{return await i.openExternalUrl(n.href)}catch(e){return!1}let a=W(r,this.options.nativeBridgeKey);if(a)try{return a.postMessage(JSON.stringify({type:`OPEN_EXTERNAL_URL`,requestId:K(`ext`),payload:{url:n.href,protocol:n.protocol,purpose:t||`external`}})),!0}catch(e){return!1}if(!r||typeof document>`u`)return!1;if(n.protocol===`mailto:`&&r.location)return r.location.href=n.href,!0;let o=document.createElement(`a`);return o.href=n.href,o.target=`_blank`,o.rel=`noopener noreferrer`,o.style.display=`none`,document.body?(document.body.appendChild(o),o.click(),document.body.removeChild(o)):o.click(),!0}registerBackHandler(e,t=0){let n=this.nextBackId++;if(this.backHandlers.push({id:n,priority:t,handler:e}),!this.desktopBackUnsubscribe){let e=H(U());e!=null&&e.subscribeBackPressed&&(this.desktopBackUnsubscribe=e.subscribeBackPressed(()=>{this.dispatchBackPress()}))}return()=>{let e=this.backHandlers.findIndex(e=>e.id===n);e!==-1&&this.backHandlers.splice(e,1)}}async dispatchBackPress(){let e=this.backHandlers.slice().sort((e,t)=>t.priority===e.priority?t.id-e.id:t.priority-e.priority);for(let t=0;t<e.length;t+=1)try{if(await e[t].handler())return!0}catch(e){this.logDiagnostic(`error`,`BACK_HANDLER_ERROR`,e instanceof Error?e.message:`Back handler threw an error`)}return!1}handleStorageBridgeResponse(e){var t;let n=e;if(typeof e==`string`)try{n=JSON.parse(e)}catch(e){return!1}if(!n||typeof n!=`object`)return!1;let r=n,i=typeof r.requestId==`string`?r.requestId:typeof((t=r.payload)==null?void 0:t.requestId)==`string`?r.payload.requestId:void 0;if(!i)return!1;let a=this.pendingStorageRequests.get(i);if(!a)return!1;clearTimeout(a.timer),this.pendingStorageRequests.delete(i);let o=r.payload&&typeof r.payload==`object`?r.payload:r;return a.resolve({ok:!!o.ok,requestId:i,...o.data===void 0?{}:{data:o.data},...typeof o.error==`string`?{error:o.error}:{}}),!0}ensureIosStorageReceiverAttached(e){e&&!this.iosReceiverAttached&&(e[this.iosReplyGlobalKey]=e=>{this.handleStorageBridgeResponse(e)},this.iosReceiverAttached=!0)}async invokeStorageBridge(e){if(this.options.storageBridgeHandler)try{return await this.options.storageBridgeHandler(e)}catch(e){let t=e instanceof Error?e.message:`Storage bridge handler failed`;return this.logDiagnostic(`error`,`STORAGE_BRIDGE_ERROR`,t),{ok:!1,error:t}}let t=U(),n=H(t);if(n!=null&&n.invokeStorageBridge)try{return await n.invokeStorageBridge(e)}catch(e){let t=e instanceof Error?e.message:`Desktop storage bridge failed`;return this.logDiagnostic(`error`,`DESKTOP_STORAGE_BRIDGE_ERROR`,t),{ok:!1,error:t}}let r=G(t,this.options.nativeBridgeKey);if(r){this.ensureIosStorageReceiverAttached(t);let n=e.requestId||K(`ios_storage`),i=this.options.iosStorageTimeoutMs&&this.options.iosStorageTimeoutMs>0?this.options.iosStorageTimeoutMs:Le,a=e.data instanceof Uint8Array?{...e,data:R(e.data),options:{...e.options||{},dataEncoding:`base64`}}:e;return new Promise(t=>{let o=setTimeout(()=>{this.pendingStorageRequests.delete(n),this.logDiagnostic(`error`,`IOS_STORAGE_BRIDGE_TIMEOUT`,`iOS native storage operation "${e.action}" timed out after ${i}ms`),t({ok:!1,requestId:n,error:`iOS native storage bridge timed out after ${i}ms`})},i);this.pendingStorageRequests.set(n,{resolve:t,timer:o});try{r.postMessage({type:`NATIVE_STORAGE_OP`,requestId:n,replyGlobal:this.iosReplyGlobalKey,payload:a})}catch(e){clearTimeout(o),this.pendingStorageRequests.delete(n);let r=e instanceof Error?e.message:`iOS storage bridge postMessage failed`;this.logDiagnostic(`error`,`IOS_STORAGE_BRIDGE_ERROR`,r),t({ok:!1,requestId:n,error:r})}})}return{ok:!1,error:`Native storage bridge is not configured in this environment`}}logDiagnostic(e,t,n,r){this.diagnostics.push({timestamp:new Date().toISOString(),level:e,code:t,message:n,...r?{meta:r}:{}}),this.diagnostics.length>50&&this.diagnostics.shift()}getDiagnostics(){return this.diagnostics.slice()}destroy(){this.pendingStorageRequests.forEach((e,t)=>{clearTimeout(e.timer),e.resolve({ok:!1,requestId:t,error:`PlatformBridge destroyed before native reply completed`})}),this.pendingStorageRequests.clear();let e=U();if(this.iosReceiverAttached&&e&&e[this.iosReplyGlobalKey]&&delete e[this.iosReplyGlobalKey],this.desktopBackUnsubscribe){try{this.desktopBackUnsubscribe()}catch(e){}this.desktopBackUnsubscribe=null}this.iosReceiverAttached=!1,this.backHandlers.length=0}};function Qe(e){return new Ze(e)}var $e={batch:`supportsTransactions`,beginTransaction:`supportsTransactions`,flush:`supportsFlush`,close:`supportsClose`};function et(e,t){return e.capabilities[$e[t]]===!0&&typeof e[t]==`function`}function tt(e){let t=typeof e==`string`?{encoding:`utf8`,payload:e}:{encoding:`base64`,payload:R(e)};return JSON.stringify(t)}function nt(e){if(e==null)return null;if(e instanceof Uint8Array)return new Uint8Array(e);if(typeof e==`string`){try{let t=JSON.parse(e);if(t&&t.encoding===`utf8`&&typeof t.payload==`string`)return t.payload;if(t&&t.encoding===`base64`&&typeof t.payload==`string`)return le(t.payload)}catch(t){return e}return e}return String(e)}var rt=class{constructor(e,t=`app_storage`){this.capabilities={driver:`native-bridge`,isPersistent:!0,supportsBinary:!0,supportsTransactions:!1,supportsFlush:!1,supportsClose:!1,supportsQuerying:!1,supportsStreaming:!1},this.bridge=e,this.namespace=t,this.name=`native-bridge(${e.shellType})`}scopedKey(e){return`${this.namespace}:${e}`}unscopeKey(e){let t=`${this.namespace}:`;return e.indexOf(t)===0?e.slice(t.length):e}async isSupported(){return typeof this.bridge.invokeStorageBridge==`function`&&(await this.bridge.detectCapabilities()).hasNativeBridge}async initialize(){if(typeof this.bridge.invokeStorageBridge!=`function`)throw Error(`Native storage bridge is unavailable`);if(!(await this.bridge.detectCapabilities()).hasNativeBridge)throw Error(`Native storage bridge is not configured in this environment`)}async getItem(e){if(!this.bridge.invokeStorageBridge)return null;let t=await this.bridge.invokeStorageBridge({action:`read`,key:this.scopedKey(e)});return t.ok?nt(t.data):null}async setItem(e,t){if(!this.bridge.invokeStorageBridge)throw Error(`Native storage bridge is unavailable`);let n=await this.bridge.invokeStorageBridge({action:`write`,key:this.scopedKey(e),data:tt(t)});if(!n.ok)throw Error(n.error||`Native storage bridge write failed`)}async removeItem(e){if(!this.bridge.invokeStorageBridge)return;let t=await this.bridge.invokeStorageBridge({action:`delete`,key:this.scopedKey(e)});if(!t.ok)throw Error(t.error||`Native storage bridge delete failed`)}async clear(){let e=await this.keys();for(let t of e)await this.removeItem(t)}async keys(e){if(!this.bridge.invokeStorageBridge)return[];let t=await this.bridge.invokeStorageBridge({action:`list`,options:{prefix:`${this.namespace}:${(e==null?void 0:e.prefix)||``}`}});if(!t.ok||!Array.isArray(t.data))return[];let n=t.data.map(e=>this.unscopeKey(String(e)));if(e!=null&&e.prefix){let t=e.prefix;n=n.filter(e=>e.indexOf(t)===0)}n.sort(),e!=null&&e.reverse&&n.reverse();let r=e!=null&&e.offset&&e.offset>0?e.offset:0,i=e!=null&&e.limit&&e.limit>0?e.limit:void 0;return i===void 0?n.slice(r):n.slice(r,r+i)}async hasItem(e){return await this.getItem(e)!==null}async getQuotaInfo(){let e=await this.keys(),t=0;for(let n of e){let e=await this.getItem(n);typeof e==`string`?t+=ue(e).byteLength:e instanceof Uint8Array&&(t+=e.byteLength)}return{bytesUsed:t}}},it=new Set(ie.map(e=>e.name.trim().toLowerCase()));function at(e){if(!e)return`Not recorded`;let t=new Date(e);return Number.isNaN(t.getTime())?e:t.toLocaleString(`en-US`,{month:`short`,day:`numeric`,year:`numeric`,hour:`numeric`,minute:`2-digit`})}function ot(e,t=x()){if(!e)return``;let n=new Date(e).getTime();if(Number.isNaN(n))return``;let r=Math.max(0,Math.floor((t-n)/1e3));if(r<60)return`just now`;let i=Math.floor(r/60);if(i<60)return`${i}m ago`;let a=Math.floor(i/60);return a<24?`${a}h ago`:`${Math.floor(a/24)}d ago`}function st(e){let t=e.settings.updatedAt||``,n=e=>{if(e)for(let n of e)n.updatedAt&&n.updatedAt>t&&(t=n.updatedAt)};return n(e.speciesProfiles),n(e.animals),n(e.animalPhotos),n(e.cages),n(e.breedings),n(e.tasks),n(e.careLogs),n(e.shows),n(e.feedBatches),n(e.feedAllocations),n(e.ledgerEntries),n(e.processingLogs),n(e.youthProjectBooks),n(e.clientContacts),n(e.waitlistEntries),n(e.animalReservations),n(e.woolHarvests),n(e.mileageLogs),n(e.journalEntries),n(e.judgeClubs),n(e.judgeAssignments),n(e.judgeExpenses),t}function ct(e){var t,n,r,i,a,o,s,c,l,u,d,f,p,m,h;let g=e.animals.some(e=>!w(e.id)),_=((t=e.animalPhotos)==null?[]:t).length>0,v=e.breedings.some(e=>!w(e.id)),y=e.cages.some(e=>!w(e.id)),b=e.tasks.some(e=>!w(e.id)),x=e.careLogs.some(e=>!w(e.id)),ee=e.shows.some(e=>!w(e.id)),S=((n=e.feedBatches)==null?[]:n).some(e=>!w(e.id)),C=((r=e.feedAllocations)==null?[]:r).some(e=>!w(e.id)),T=((i=e.ledgerEntries)==null?[]:i).some(e=>!w(e.id)),E=((a=e.processingLogs)==null?[]:a).some(e=>!w(e.id)),D=((o=e.youthProjectBooks)==null?[]:o).some(e=>!w(e.id)),O=((s=e.clientContacts)==null?[]:s).some(e=>!w(e.id)),k=((c=e.waitlistEntries)==null?[]:c).some(e=>!w(e.id)),A=((l=e.animalReservations)==null?[]:l).some(e=>!w(e.id)),j=((u=e.woolHarvests)==null?[]:u).some(e=>!w(e.id)),M=((d=e.mileageLogs)==null?[]:d).some(e=>!w(e.id)),N=((f=e.journalEntries)==null?[]:f).some(e=>!w(e.id)),P=((p=e.judgeClubs)==null?[]:p).some(e=>!w(e.id)),F=((m=e.judgeAssignments)==null?[]:m).some(e=>!w(e.id)),te=((h=e.judgeExpenses)==null?[]:h).some(e=>!w(e.id)),ne=e.speciesProfiles.some(e=>!it.has(e.name.trim().toLowerCase())),I=e.speciesProfiles.some(e=>(e.memoText||``).trim().length>0);return g||_||v||y||b||x||ee||S||C||T||E||D||O||k||A||j||M||N||P||F||te||ne||I}function lt(e,t,n=x(),r=0,i=7){let a=st(e),o=at(a),s=ct(e),c=t?new Date(t.exportedAtIso).getTime():NaN,l=!(!t||Number.isNaN(c)),u=l?Math.max(0,(n-c)/864e5):null,d=!!(l&&a&&a>t.exportedAtIso),f=l?`${at(t.exportedAtIso)} (.${t.format.toUpperCase()})`:`Never exported`,p=l?ot(t.exportedAtIso,n):``,m=`up_to_date`,h=`Workspace data backed up externally`,g=l?`Your latest workspace edits are covered by your ${f} export.`:`No local backup file has been saved yet.`;if(!l)m=`never_backed_up`,h=`No external backup exported yet`,g=`Download a complete .ZIP backup (Settings → Backups & Import) to safeguard your records, SQLite database, and images.`;else if(d&&u!==null&&u>=i){m=`overdue`;let e=Math.floor(u);h=`Backup is ${e} day${e===1?``:`s`} old with new edits`,g=`Last export was ${f}, and records were updated ${o}.`}else if(d)m=`changes_pending`,h=`New changes since your last backup`,g=`Records updated ${o} after your ${f} export.`;else if(u!==null&&u>=i){m=`overdue`;let e=Math.floor(u);h=`Last backup was ${e} day${e===1?``:`s`} ago`,g=`Download a fresh .ZIP snapshot periodically for extra peace of mind.`}let _=m!==`up_to_date`;return{level:m,hasRealData:s,hasChangesSinceBackup:d,ageDays:u,latestRecordUpdatedAt:a,needsReminder:_,showDismissibleBanner:s&&_&&!(r>n),headline:h,detail:g,lastExportLabel:f,lastExportRelative:p,latestChangeLabel:o}}var ut=`pedigree_local_db`,q=`sqlite_files`,dt=`pedigree_master.sqlite`,J=`pedigree_fallback_json`,ft=`pedigree_write_epoch`,pt=`pedigree_db_write_v1`,mt=8e3;async function Y(){let e=ut;return new Promise((t,n)=>{let r=c();if(!r){n(Error(`IndexedDB is unavailable in this browser context.`));return}let i=!1,a=e=>{i||(i=!0,clearTimeout(s),e())},s=setTimeout(()=>{a(()=>{o({level:`warn`,category:`storage`,message:`Corrective action: Primary IndexedDB open timed out after 8s — falling back to non-destructive recovery`}),n(Error(`Timed out opening local IndexedDB storage.`))})},mt);try{let i=r.open(e,1);i.onupgradeneeded=()=>{try{let e=i.result;e.objectStoreNames.contains(`sqlite_files`)||e.createObjectStore(q)}catch(t){ve(e,`Primary IndexedDB schema upgrade failed`).catch(()=>{}),a(()=>n(t))}},i.onblocked=()=>{o({level:`warn`,category:`storage`,message:`Corrective action: Primary IndexedDB connection blocked by another tab or worker`})},i.onsuccess=()=>a(()=>t(i.result)),i.onerror=()=>{let t=i.error||Error(`IndexedDB open failed.`);_e(t)&&ve(e,`Primary IndexedDB VersionError on open`).catch(()=>{}),a(()=>n(t))}}catch(e){a(()=>n(e))}})}async function ht(e){let r=await Y(),i=n(r);try{return await new Promise((n,i)=>{let a=r.transaction(q,`readonly`),o=t(a),s=a.objectStore(q).get(e);s.onsuccess=()=>{o(),n(s.result)},s.onerror=()=>{o(),i(s.error)},a.onabort=()=>{o(),i(a.error||Error(`IndexedDB read transaction aborted.`))}})}finally{i();try{r.close()}catch(e){}}}async function gt(e,t,n){return yt([{key:e,value:t}],n)}async function _t(e,t){try{return await e(),{retriedAfterQuotaPurge:!1}}catch(n){if(!s(n))throw n;try{await t()}catch(e){}try{return await e(),{retriedAfterQuotaPurge:!0}}catch(e){throw s(e)?Error(`Browser storage quota reached (QuotaExceededError). Export a backup and clear older photos or install to Home Screen to elevate storage.`):e}}}async function vt(e){let r=null,i=null;try{r=await Y(),i=n(r),await new Promise((n,i)=>{let a=r.transaction(q,`readwrite`),o=t(a),s=a.objectStore(q);for(let t of e)s.put(t.value,t.key);a.oncomplete=()=>{o(),n()},a.onerror=()=>{o(),i(a.error)},a.onabort=()=>{o(),i(a.error||Error(`IndexedDB write transaction aborted.`))}})}finally{i==null||i();try{r==null||r.close()}catch(e){}}}async function yt(e,t){if(e.length===0)return;let n=e.some(e=>e.key===dt),r=e.some(e=>e.key===J);(await _t(()=>vt(e),async()=>{t&&await t().catch(()=>void 0),n&&!r&&await X(`pedigree_fallback_json`).catch(()=>{}),o({level:`warn`,category:`storage`,message:`Corrective action: QuotaExceededError on IndexedDB write — purged OPFS /tmp and non-essential fallback cache before retrying once.`})})).retriedAfterQuotaPurge&&o({level:`info`,category:`storage`,message:`Corrective action: IndexedDB write succeeded after QuotaExceededError cache purge.`})}async function X(e){if(!c())return;let r=await Y(),i=n(r);try{await new Promise(n=>{let i=r.transaction(q,`readwrite`),a=t(i);i.objectStore(q).delete(e),i.oncomplete=()=>{a(),n()},i.onerror=()=>{a(),n()},i.onabort=()=>{a(),n()}})}finally{i();try{r.close()}catch(e){}}}async function bt(){let e=0,t=0;try{await X(J)}catch(e){}if(typeof caches<`u`)try{let t=await caches.keys();for(let n of t)await caches.delete(n)&&e++}catch(e){}if(typeof navigator<`u`&&`serviceWorker`in navigator)try{let e=await navigator.serviceWorker.getRegistrations();for(let n of e)await n.unregister()&&t++}catch(e){}return{cachesCleared:e,serviceWorkersUnregistered:t}}function xt(e,t,n,r){if(!r)return``;try{let i=e.prepare(`SELECT ${n} AS val FROM ${t} WHERE id = ? LIMIT 1`);try{if(i.bind([r]),!i.step())return``;let e=i.getAsObject(),t=e.val?String(e.val):``;return t&&z(t)||``}finally{i.free()}}catch(e){return``}}function St(e,t){var n,r,i,a,o,s,c,l,u,d,p,m,g,_,v,y,b;let x=JSON.stringify({showHomeSummaryGrid:(n=t.showHomeSummaryGrid)==null||n,workspaceNameOnboarded:(r=t.workspaceNameOnboarded)!=null&&r,ignoredTaskIds:(i=t.ignoredTaskIds)==null?[]:i,dismissedTaskGroupKeys:(a=t.dismissedTaskGroupKeys)==null?{}:a,dismissedMemoAlertSignatures:(o=t.dismissedMemoAlertSignatures)==null?{}:o,speciesHubBlockOrder:(s=t.speciesHubBlockOrder)==null?{}:s,includePhotoOnPedigree:(c=t.includePhotoOnPedigree)!=null&&c,breederLogoDataUrl:t.breederLogoDataUrl&&z(t.breederLogoDataUrl)||void 0,breederEmail:((l=t.breederEmail)==null?void 0:l.trim())||void 0,breederPhone:((u=t.breederPhone)==null?void 0:u.trim())||void 0,breederAddress:((d=t.breederAddress)==null?void 0:d.trim())||void 0,breederLocation:((p=t.breederLocation)==null?void 0:p.trim())||void 0,breederZip:((m=t.breederZip)==null?void 0:m.trim())||void 0,breederCountry:((g=t.breederCountry)==null?void 0:g.trim())||void 0,breederWebsite:((_=t.breederWebsite)==null?void 0:_.trim())||void 0,showcaseTagline:((v=t.showcaseTagline)==null?void 0:v.trim())||void 0,calendarSync:t.calendarSync?T(t.calendarSync):void 0,weatherForecast:t.weatherForecast?h(t.weatherForecast):void 0,lastBackupMeta:(y=t.lastBackupMeta)==null?void 0:y,backupReminderSnoozedUntilMs:(b=t.backupReminderSnoozedUntilMs)==null?void 0:b,autoOffloadRetiredToOpfs:!!t.autoOffloadRetiredToOpfs,feedTagPurgeWindowDays:ae(t.feedTagPurgeWindowDays,60),enableJudgeNotebook:!!t.enableJudgeNotebook});e.run(`INSERT OR REPLACE INTO workspace_settings
     (id, workspace_name, breeder_name, preferred_unit, currency_code, default_species, pinned_landing_species, default_generations, theme_mode, custom_colors_json, image_optimization_preset, extra_settings_json, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,[t.id||`workspace_settings`,t.workspaceName,t.breederName,t.preferredUnit,f(t.currencyCode,`USD`),t.defaultSpecies,t.pinnedLandingSpecies,t.defaultGenerations,t.themeMode,JSON.stringify(t.customColors||{}),t.imageOptimizationPreset||`balanced`,x,t.updatedAt])}function Ct(e,t){var n,r;e.run(`INSERT OR REPLACE INTO species_profiles
     (id, name, sort_order, default_animal_prefix, preferred_unit, memo_text, memo_updated_at, gestation_days, rebreed_days_after_birth, wean_days_after_birth, maturity_days, birth_event_label, male_label, female_label, offspring_label, example_breeds_json, milestones_json, breed_overrides_json, target_weight_curve_json, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,[t.id,t.name,(n=t.sortOrder)==null?0:n,t.defaultAnimalPrefix||``,t.preferredUnit||``,V((r=t.memoText)==null?``:r),String(t.memoUpdatedAt||``),t.gestationDays,t.rebreedDaysAfterBirth,t.weanDaysAfterBirth,t.maturityDays&&t.maturityDays>0?Math.round(t.maturityDays):0,t.birthEventLabel,t.maleLabel,t.femaleLabel,t.offspringLabel,JSON.stringify(t.exampleBreeds),JSON.stringify(t.milestones),JSON.stringify(y(t.breedOverrides)),JSON.stringify(m(t.targetWeightCurve)),t.createdAt,t.updatedAt])}function wt(e,t){let n=b(t.suspectedCarrierOf,t.confirmedCarrierOf,t.clearedCarrierOf);e.run(`INSERT OR REPLACE INTO animals
     (id, tattoo, name, species, breed, variety, sex, status, archived, needs_attention, ignored_conflicts_json, birth_date_iso, weight_grams, genotype_json, genotype_raw, rufus_level, suspected_carrier_of_json, confirmed_carrier_of_json, cleared_carrier_of_json, registration_number, grand_champion_number, legs_count, cage_location, breeder_name, owner_name, ownership_type, culled, cull_date_iso, cull_reason, deceased_date_iso, death_cause, sold_date_iso, sale_price_cents, purchase_cost_cents, buyer_name, for_sale, asking_price_cents, sale_notes, sire_id, dam_id, notes, offloaded_archive_key, offloaded_at_iso, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,[t.id,t.tattoo,t.name,t.species,t.breed,t.variety,t.sex,t.status,+!!t.archived,+!!t.needsAttention,JSON.stringify(re(t.ignoredConflicts)),t.birthDateIso,t.weightGrams,JSON.stringify(t.genotype),t.genotypeRaw,O(t.rufusLevel),JSON.stringify(n.suspectedCarrierOf),JSON.stringify(n.confirmedCarrierOf),JSON.stringify(n.clearedCarrierOf),t.registrationNumber,t.grandChampionNumber,t.legsCount,t.cageLocation,t.breederName,t.ownerName,I(t.ownershipType,`Owned`),+!!t.culled,t.cullDateIso||``,t.cullReason||``,t.deceasedDateIso||``,t.deathCause||``,t.soldDateIso||``,t.salePriceCents&&t.salePriceCents>0?Math.round(t.salePriceCents):0,t.purchaseCostCents&&t.purchaseCostCents>0?Math.round(t.purchaseCostCents):0,t.buyerName||``,t.forSale&&t.status!==`Sold`&&t.status!==`Deceased`&&t.status!==`Archived`&&!t.archived?1:0,t.askingPriceCents&&t.askingPriceCents>0?Math.round(t.askingPriceCents):0,t.saleNotes||``,t.sireId,t.damId,t.notes,t.offloadedArchiveKey||``,t.offloadedAtIso||``,t.createdAt,t.updatedAt])}function Tt(e,t){let n=t.dataUrl;if(!n){let r=e.prepare(`SELECT data_url FROM animal_photos WHERE id = ? LIMIT 1`);try{if(r.bind([t.id]),r.step()){let e=r.getAsObject();n=String(e.data_url||``)}}finally{r.free()}}e.run(`INSERT OR REPLACE INTO animal_photos
     (id, species, animal_id, is_primary, sort_order, caption, original_file_name, mime_type, width, height, original_bytes, stored_bytes, thumbnail_data_url, data_url, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,[t.id,t.species,t.animalId,+!!t.isPrimary,t.sortOrder,t.caption,t.originalFileName,t.mimeType,t.width,t.height,t.originalBytes,t.storedBytes,t.thumbnailDataUrl,n,t.createdAt,t.updatedAt])}function Et(e,t){e.run(`INSERT OR REPLACE INTO cages
     (id, species, label, section, capacity, notes, unit_type, feed_lot_name, feed_stock_remaining, feed_stock_unit, daily_ration_note, feed_low_threshold, maintenance_interval_days, maintenance_task_label, last_maintenance_date_iso, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,[t.id,t.species,t.label,t.section,t.capacity,t.notes,t.unitType||``,t.feedLotName||``,Number.isFinite(Number(t.feedStockRemaining))&&Number(t.feedStockRemaining)>0?Number(t.feedStockRemaining):0,t.feedStockUnit||``,t.dailyRationNote||``,Number.isFinite(Number(t.feedLowThreshold))&&Number(t.feedLowThreshold)>0?Number(t.feedLowThreshold):0,Number.isFinite(Number(t.maintenanceIntervalDays))&&Number(t.maintenanceIntervalDays)>0?Math.round(Number(t.maintenanceIntervalDays)):0,t.maintenanceTaskLabel||``,t.lastMaintenanceDateIso||``,t.createdAt,t.updatedAt])}function Dt(e,t){e.run(`INSERT OR REPLACE INTO breedings
     (id, species, sire_id, dam_id, sire_name, dam_name, bred_date_iso, expected_due_date_iso, actual_birth_date_iso, projected_coi_percent, live_count, stillborn_count, fostered_count, weaned_count, offspring_created, status, service_fee_cents, service_fee_direction, ultrasound_date_iso, ultrasound_result, ultrasound_fetal_count, ultrasound_projected_due_iso, litter_weight_milestones_json, notes, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,[t.id,t.species,t.sireId,t.damId,t.sireName,t.damName,t.bredDateIso,t.expectedDueDateIso,t.actualBirthDateIso,t.projectedCoiPercent,t.liveCount,t.stillbornCount,t.fosteredCount,t.weanedCount,+!!t.offspringCreated,t.status,t.serviceFeeCents&&t.serviceFeeCents>0?Math.round(t.serviceFeeCents):0,se(t.serviceFeeDirection),t.ultrasoundDateIso||``,L(t.ultrasoundResult),t.ultrasoundFetalCount&&t.ultrasoundFetalCount>0?Math.round(t.ultrasoundFetalCount):0,t.ultrasoundProjectedDueIso||``,JSON.stringify(k(t.litterWeightMilestones)),t.notes,t.createdAt,t.updatedAt])}function Ot(e,t){e.run(`INSERT OR REPLACE INTO workspace_tasks
     (id, species, title, category, priority, start_date_iso, due_date_iso, linked_animal_id, linked_animal_name, linked_breeding_id, completed, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,[t.id,t.species,t.title,t.category,t.priority,t.startDateIso||``,t.dueDateIso,t.linkedAnimalId,t.linkedAnimalName,t.linkedBreedingId,+!!t.completed,t.createdAt,t.updatedAt])}function kt(e,t){e.run(`INSERT OR REPLACE INTO care_logs
     (id, species, animal_id, date_iso, type, title, weight_grams, show_leg_earned, medication_name, dosage, administration_route, withdrawal_days, withdrawal_clear_date_iso, body_condition_score, famacha_score, fecal_egg_count, ultrasound_result, ultrasound_fetal_count, notes, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,[t.id,t.species,t.animalId,t.dateIso,t.type,t.title,t.weightGrams,+!!t.showLegEarned,t.medicationName||``,t.dosage||``,t.administrationRoute||``,t.withdrawalDays&&t.withdrawalDays>0?Math.round(t.withdrawalDays):0,t.withdrawalClearDateIso||``,t.bodyConditionScore&&t.bodyConditionScore>0?Number(t.bodyConditionScore):0,t.famachaScore&&t.famachaScore>0?Math.round(t.famachaScore):0,t.fecalEggCount&&t.fecalEggCount>0?Math.round(t.fecalEggCount):0,L(t.ultrasoundResult),t.ultrasoundFetalCount&&t.ultrasoundFetalCount>0?Math.round(t.ultrasoundFetalCount):0,t.notes,t.createdAt,t.updatedAt])}function At(e,t){var n,r;let i=we((n=t.results)==null?[]:n,{dropEmpty:!1}),a=Te((r=t.enteredAnimalIds)==null?[]:r,i);e.run(`INSERT OR REPLACE INTO shows
     (id, species, name, location, sanctioning_body, event_date_iso, entry_deadline_iso, entered_animal_ids_json, results_json, notes, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,[t.id,t.species,t.name,t.location,t.sanctioningBody,t.eventDateIso,t.entryDeadlineIso,JSON.stringify(a),JSON.stringify(i),t.notes,t.createdAt,t.updatedAt])}function jt(e,t){let n=t.tagPhotoDataUrl&&z(t.tagPhotoDataUrl)||``,r=t.tagPhotoThumbnailDataUrl&&z(t.tagPhotoThumbnailDataUrl)||n;!n&&r&&!t.tagPhotoPurgedAtIso&&(n=xt(e,`feed_batches`,`tag_photo_data_url`,t.id)),e.run(`INSERT OR REPLACE INTO feed_batches
     (id, species, brand, product_name, lot_number, mill_code, manufacture_date_iso, purchase_date_iso, bag_count, bag_weight_value, bag_weight_unit, total_quantity, remaining_quantity, low_stock_threshold, total_cost_cents, supplier_name, protein_percent, notes, tag_photo_data_url, tag_photo_thumbnail_data_url, tag_photo_mime_type, tag_photo_bytes, tag_photo_captured_date_iso, tag_photo_purged_at_iso, tag_photo_bytes_reclaimed, ocr_raw_text, ocr_confidence, ocr_manual_override, recall_flagged, recall_note, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,[t.id,t.species,t.brand||``,t.productName,t.lotNumber||``,t.millCode||``,t.manufactureDateIso||``,t.purchaseDateIso,Number.isFinite(Number(t.bagCount))&&Number(t.bagCount)>=0?Number(t.bagCount):0,Number.isFinite(Number(t.bagWeightValue))&&Number(t.bagWeightValue)>=0?Number(t.bagWeightValue):0,t.bagWeightUnit||`lbs`,Number.isFinite(Number(t.totalQuantity))&&Number(t.totalQuantity)>=0?Number(t.totalQuantity):0,Number.isFinite(Number(t.remainingQuantity))&&Number(t.remainingQuantity)>=0?Number(t.remainingQuantity):0,Number.isFinite(Number(t.lowStockThreshold))&&Number(t.lowStockThreshold)>=0?Number(t.lowStockThreshold):0,t.totalCostCents&&t.totalCostCents>0?Math.round(t.totalCostCents):0,t.supplierName||``,t.proteinPercent&&t.proteinPercent>0?Number(t.proteinPercent):0,t.notes||``,n,r,t.tagPhotoMimeType||``,t.tagPhotoBytes&&t.tagPhotoBytes>0?Math.round(t.tagPhotoBytes):0,t.tagPhotoCapturedDateIso||``,t.tagPhotoPurgedAtIso||``,t.tagPhotoBytesReclaimed&&t.tagPhotoBytesReclaimed>0?Math.round(t.tagPhotoBytesReclaimed):0,t.ocrRawText||``,t.ocrConfidence&&t.ocrConfidence>0?Number(t.ocrConfidence):0,+!!t.ocrManualOverride,+!!t.recallFlagged,t.recallNote||``,t.createdAt,t.updatedAt])}function Mt(e,t){e.run(`INSERT OR REPLACE INTO feed_allocations
     (id, species, feed_batch_id, target_type, target_id, target_label, date_iso, quantity, unit, notes, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,[t.id,t.species,t.feedBatchId,t.targetType,t.targetId||``,t.targetLabel||``,t.dateIso,Number.isFinite(Number(t.quantity))&&Number(t.quantity)>=0?Number(t.quantity):0,t.unit||`lbs`,t.notes||``,t.createdAt,t.updatedAt])}function Nt(e,t){let n=t.receiptPhotoDataUrl&&z(t.receiptPhotoDataUrl)||``,r=t.receiptPhotoThumbnailDataUrl&&z(t.receiptPhotoThumbnailDataUrl)||n;!n&&r&&(n=xt(e,`ledger_entries`,`receipt_photo_data_url`,t.id)),e.run(`INSERT OR REPLACE INTO ledger_entries
     (id, species, date_iso, entry_type, category, amount_cents, title, vendor_or_party, linked_animal_id, linked_breeding_id, linked_feed_batch_id, linked_project_id, receipt_photo_data_url, receipt_photo_thumbnail_data_url, receipt_photo_mime_type, receipt_photo_bytes, notes, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,[t.id,t.species,t.dateIso||``,oe(t.entryType,`expense`),te(t.category,`other`),Number.isFinite(Number(t.amountCents))&&Number(t.amountCents)>=0?Math.round(Number(t.amountCents)):0,t.title||``,t.vendorOrParty||``,t.linkedAnimalId||``,t.linkedBreedingId||``,t.linkedFeedBatchId||``,t.linkedProjectId||``,n,r,t.receiptPhotoMimeType||``,t.receiptPhotoBytes&&t.receiptPhotoBytes>0?Math.round(t.receiptPhotoBytes):0,t.notes||``,t.createdAt,t.updatedAt])}function Pt(e,t){e.run(`INSERT OR REPLACE INTO processing_logs
     (id, species, title, linked_animal_id, linked_breeding_id, scheduled_date_iso, harvest_date_iso, status, animal_count, live_weight_grams, dressed_weight_grams, dress_out_percent, pelt_count, pelt_grade, pelt_color_notes, processing_cost_cents, meat_value_cents, pelt_value_cents, notes, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,[t.id,t.species,t.title||``,t.linkedAnimalId||``,t.linkedBreedingId||``,t.scheduledDateIso||``,t.harvestDateIso||``,E(t.status,`Processed`),Number.isFinite(Number(t.animalCount))&&Number(t.animalCount)>=1?Math.round(Number(t.animalCount)):1,Number.isFinite(Number(t.liveWeightGrams))&&Number(t.liveWeightGrams)>=0?Math.round(Number(t.liveWeightGrams)):0,Number.isFinite(Number(t.dressedWeightGrams))&&Number(t.dressedWeightGrams)>=0?Math.round(Number(t.dressedWeightGrams)):0,typeof t.dressOutPercent==`number`&&Number.isFinite(t.dressOutPercent)&&t.dressOutPercent>0?t.dressOutPercent:0,Number.isFinite(Number(t.peltCount))&&Number(t.peltCount)>=0?Math.round(Number(t.peltCount)):0,M(t.peltGrade),t.peltColorNotes||``,t.processingCostCents&&t.processingCostCents>0?Math.round(t.processingCostCents):0,t.meatValueCents&&t.meatValueCents>0?Math.round(t.meatValueCents):0,t.peltValueCents&&t.peltValueCents>0?Math.round(t.peltValueCents):0,t.notes||``,t.createdAt,t.updatedAt])}function Ft(e,t){e.run(`INSERT OR REPLACE INTO youth_project_books
     (id, species, organization, project_title, member_name, club_or_chapter, leader_or_advisor, project_year, start_date_iso, end_date_iso, status, linked_animal_ids_json, linked_breeding_ids_json, starting_inventory_value_cents, ending_inventory_value_cents, feed_logs_json, goals_and_reflection, show_and_community_notes, notes, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,[t.id,t.species,p(t.organization,`4-H`),t.projectTitle||``,t.memberName||``,t.clubOrChapter||``,t.leaderOrAdvisor||``,t.projectYear||``,t.startDateIso||``,t.endDateIso||``,t.status===`Completed`?`Completed`:`Active`,JSON.stringify(Array.isArray(t.linkedAnimalIds)?t.linkedAnimalIds:[]),JSON.stringify(Array.isArray(t.linkedBreedingIds)?t.linkedBreedingIds:[]),Number.isFinite(Number(t.startingInventoryValueCents))&&Number(t.startingInventoryValueCents)>=0?Math.round(Number(t.startingInventoryValueCents)):0,Number.isFinite(Number(t.endingInventoryValueCents))&&Number(t.endingInventoryValueCents)>=0?Math.round(Number(t.endingInventoryValueCents)):0,JSON.stringify(P(t.feedLogs)),t.goalsAndReflection||``,t.showAndCommunityNotes||``,t.notes||``,t.createdAt,t.updatedAt])}function It(e,t){e.run(`INSERT OR REPLACE INTO client_contacts
     (id, species, full_name, ranch_or_herd_name, email, phone, preferred_contact, client_kind, city_state, shipping_address, tags_json, notes, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,[t.id,t.species,t.fullName||``,t.ranchOrHerdName||``,t.email||``,t.phone||``,j(t.preferredContact,`sms`),S(t.clientKind,`pet_buyer`),t.cityState||``,t.shippingAddress||``,JSON.stringify(Array.isArray(t.tags)?t.tags:[]),t.notes||``,t.createdAt,t.updatedAt])}function Lt(e,t){let n=t.preferredSex===`Male`||t.preferredSex===`Female`?t.preferredSex:`Any`;e.run(`INSERT OR REPLACE INTO waitlist_entries
     (id, species, client_id, client_name, priority_rank, status, intent, desired_breed, desired_variety, preferred_sex, preferred_breeding_id, requested_by_date_iso, inquiry_date_iso, follow_up_date_iso, last_contacted_date_iso, max_budget_cents, notes, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,[t.id,t.species,t.clientId||``,t.clientName||``,Number.isFinite(Number(t.priorityRank))&&Number(t.priorityRank)>=1?Math.round(Number(t.priorityRank)):1,g(t.status,`Active`),C(t.intent,`Show / Breeding`),t.desiredBreed||``,t.desiredVariety||``,n,t.preferredBreedingId||``,t.requestedByDateIso||``,t.inquiryDateIso||``,t.followUpDateIso||``,t.lastContactedDateIso||``,t.maxBudgetCents&&t.maxBudgetCents>0?Math.round(t.maxBudgetCents):0,t.notes||``,t.createdAt,t.updatedAt])}function Rt(e,t){e.run(`INSERT OR REPLACE INTO animal_reservations
     (id, species, agreement_number, client_id, client_name, waitlist_entry_id, animal_id, breeding_id, pick_order, item_label, status, reserved_date_iso, hold_expires_date_iso, total_price_cents, deposit_required_cents, deposit_paid_cents, deposit_due_date_iso, deposit_paid_date_iso, pickup_scheduled_date_iso, completed_date_iso, balance_reminder_date_iso, payment_method, ledger_entry_id, terms_summary, health_guarantee_notes, notes, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,[t.id,t.species,t.agreementNumber||``,t.clientId||``,t.clientName||``,t.waitlistEntryId||``,t.animalId||``,t.breedingId||``,t.pickOrder&&t.pickOrder>0?Math.round(t.pickOrder):0,t.itemLabel||``,ce(t.status,`Pending Deposit`),t.reservedDateIso||``,t.holdExpiresDateIso||``,Number.isFinite(Number(t.totalPriceCents))&&Number(t.totalPriceCents)>=0?Math.round(Number(t.totalPriceCents)):0,Number.isFinite(Number(t.depositRequiredCents))&&Number(t.depositRequiredCents)>=0?Math.round(Number(t.depositRequiredCents)):0,Number.isFinite(Number(t.depositPaidCents))&&Number(t.depositPaidCents)>=0?Math.round(Number(t.depositPaidCents)):0,t.depositDueDateIso||``,t.depositPaidDateIso||``,t.pickupScheduledDateIso||``,t.completedDateIso||``,t.balanceReminderDateIso||``,t.paymentMethod||``,t.ledgerEntryId||``,t.termsSummary||``,t.healthGuaranteeNotes||``,t.notes||``,t.createdAt,t.updatedAt])}function zt(e,t){let n=typeof t.shearingIntervalDays==`number`&&Number.isFinite(t.shearingIntervalDays)&&t.shearingIntervalDays>0?Math.round(t.shearingIntervalDays):0,r=typeof t.stapleLengthMm==`number`&&Number.isFinite(t.stapleLengthMm)&&t.stapleLengthMm>0?t.stapleLengthMm:0,i=t.iagarbScore?JSON.stringify(Me(t.iagarbScore)):`{}`;e.run(`INSERT OR REPLACE INTO wool_harvests
     (id, species, animal_id, harvest_date_iso, shearing_interval_days, prime_weight_grams, grade_weight_grams, harvest_method, staple_length_mm, iagarb_score_json, witnessed_by, notes, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,[t.id,t.species,t.animalId||``,t.harvestDateIso||``,n,Number.isFinite(Number(t.primeWeightGrams))&&Number(t.primeWeightGrams)>=0?Math.round(Number(t.primeWeightGrams)):0,Number.isFinite(Number(t.gradeWeightGrams))&&Number(t.gradeWeightGrams)>=0?Math.round(Number(t.gradeWeightGrams)):0,F(t.harvestMethod,`Shear`),r,i,t.witnessedBy||``,t.notes||``,t.createdAt,t.updatedAt])}function Bt(e,t){let n=Number.isFinite(Number(t.miles))&&Number(t.miles)>=0?Number(Number(t.miles).toFixed(1)):0,r=Number.isFinite(Number(t.rateCentsPerMile))&&Number(t.rateCentsPerMile)>=0?Math.round(Number(t.rateCentsPerMile)):70,i=Number.isFinite(Number(t.parkingAndTollsCents))&&Number(t.parkingAndTollsCents)>0?Math.round(Number(t.parkingAndTollsCents)):0,a=t.odometerStart!==void 0&&t.odometerStart!==null&&Number.isFinite(Number(t.odometerStart))&&Number(t.odometerStart)>=0?Number(Number(t.odometerStart).toFixed(1)):null,o=t.odometerEnd!==void 0&&t.odometerEnd!==null&&Number.isFinite(Number(t.odometerEnd))&&Number(t.odometerEnd)>=0?Number(Number(t.odometerEnd).toFixed(1)):null;e.run(`INSERT OR REPLACE INTO mileage_logs
     (id, species, date_iso, purpose, origin, destination, round_trip, miles, odometer_start, odometer_end, rate_cents_per_mile, parking_and_tolls_cents, linked_show_id, linked_client_id, vehicle_label, tax_deductible, notes, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,[t.id,t.species,t.dateIso||``,A(t.purpose,`Show Travel`),t.origin||``,t.destination||``,+!!t.roundTrip,n,a,o,r,i,t.linkedShowId||``,t.linkedClientId||``,t.vehicleLabel||``,t.taxDeductible===!1?0:1,t.notes||``,t.createdAt,t.updatedAt])}function Vt(e,t){e.run(`INSERT OR REPLACE INTO journal_entries
     (id, species, entry_date_iso, title, body, color_category, star_rating, tags_json, pinned, linked_animal_ids_json, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,[t.id,t.species,t.entryDateIso||``,t.title||`Journal Entry`,V(t.body||``),N(t.colorCategory),D(t.starRating),JSON.stringify(Oe(t.tags)),+!!t.pinned,JSON.stringify(Array.isArray(t.linkedAnimalIds)?t.linkedAnimalIds:[]),t.createdAt,t.updatedAt])}function Ht(e,t){var n;let r=(n=Ae(t))==null?t:n;e.run(`INSERT OR REPLACE INTO judge_clubs
     (id, species, club_name, sanctioning_body, contact_person, role_title, email, phone, city_state, venue_name, notes, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,[r.id,r.species,r.clubName,r.sanctioningBody||`ARBA`,r.contactPerson||``,r.roleTitle||``,r.email||``,r.phone||``,r.cityState||``,r.venueName||``,r.notes||``,r.createdAt,r.updatedAt])}function Ut(e,t){var n;let r=(n=je(t))==null?t:n;e.run(`INSERT OR REPLACE INTO judge_assignments
     (id, species, show_name, club_id, club_name, sanctioning_body, show_date_iso, end_date_iso, location, venue_address, assignment_role, breeds_assigned, bid_status, bid_submitted_date_iso, bid_response_due_iso, contract_status, contract_number, contract_signed_date_iso, judging_fee_cents, per_diem_cents, hotel_provided, mileage_reimbursement_rate_cents, estimated_miles, actual_miles, linked_mileage_log_id, fee_paid, fee_paid_date_iso, contract_terms_summary, notes, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,[r.id,r.species,r.showName,r.clubId||``,r.clubName||``,r.sanctioningBody||`ARBA`,r.showDateIso||``,r.endDateIso||``,r.location||``,r.venueAddress||``,r.assignmentRole||``,r.breedsAssigned||``,r.bidStatus,r.bidSubmittedDateIso||``,r.bidResponseDueIso||``,r.contractStatus,r.contractNumber||``,r.contractSignedDateIso||``,r.judgingFeeCents,r.perDiemCents,+!!r.hotelProvided,r.mileageReimbursementRateCents,r.estimatedMiles,r.actualMiles,r.linkedMileageLogId||``,+!!r.feePaid,r.feePaidDateIso||``,r.contractTermsSummary||``,r.notes||``,r.createdAt,r.updatedAt])}function Wt(e,t){var n;let r=(n=ke(t))==null?t:n;e.run(`INSERT OR REPLACE INTO judge_expenses
     (id, species, assignment_id, date_iso, category, description, vendor, amount_cents, reimbursable, reimbursed, reimbursed_date_iso, tax_deductible, notes, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,[r.id,r.species,r.assignmentId||``,r.dateIso||``,r.category,r.description,r.vendor||``,r.amountCents,+!!r.reimbursable,+!!r.reimbursed,r.reimbursedDateIso||``,+!!r.taxDeductible,r.notes||``,r.createdAt,r.updatedAt])}var Gt=new Set([`Planned`,`Bred`,`Palpated Positive`,`Born`,`Weaned`,`Missed`]);function Kt(e){let t=typeof e==`string`?e:String(e==null?``:e);return Gt.has(t)?t:`Planned`}var qt=new Set([`Care`,`Palpation`,`Nestbox`,`Birth Check`,`Weaning`,`Rebreed`,`Health`,`Show Prep`,`Other`]);function Jt(e){let t=typeof e==`string`?e:String(e==null?``:e);return qt.has(t)?t:`Other`}function Yt(e){return e===`High`||e===`Normal`||e===`Low`?e:`Normal`}var Xt=new Set([`Weight Check`,`Show / Leg`,`Palpation`,`Ultrasound`,`Health / Vet`,`Health Score / BCS`,`Grooming & Hoof`,`Journal Note`]);function Zt(e){let t=typeof e==`string`?e:String(e==null?``:e);return Xt.has(t)?t:`Journal Note`}function Qt(e){let t=0,n=(e,n)=>{if(e==null||e===``)return n;let r=Number(e);return Number.isFinite(r)?r:(t++,n)};return{safeParseJson:e,finiteNum:n,finiteNonNeg:(e,r=0)=>{let i=n(e,r);return i<0?(t++,r):i},safeArray:e=>Array.isArray(e)?e:[],getSanitizedNumericCount:()=>t}}function $t(e,t){var n;if(!e)return{id:`workspace_settings`,workspaceName:`Copper Creek`,breederName:``,preferredUnit:`lbs_oz`,currencyCode:`USD`,defaultSpecies:`Rabbit`,pinnedLandingSpecies:``,defaultGenerations:3,themeMode:`dark`,imageOptimizationPreset:`balanced`,showHomeSummaryGrid:!0,workspaceNameOnboarded:!1,ignoredTaskIds:[],dismissedTaskGroupKeys:{},dismissedMemoAlertSignatures:{},speciesHubBlockOrder:{},includePhotoOnPedigree:!1,calendarSync:{..._},autoOffloadRetiredToOpfs:!1,feedTagPurgeWindowDays:60,enableJudgeNotebook:!1,updatedAt:xe()};let r=e.extra_settings_json?t.safeParseJson(e.extra_settings_json,{},`workspace_settings.extra_settings_json`):{},i=Number(e.default_generations),a=i===4||i===5||i===6?i:3;return{id:String(e.id),workspaceName:String(e.workspace_name),breederName:String(e.breeder_name),preferredUnit:ee(e.preferred_unit,`lbs_oz`),currencyCode:f(e.currency_code,`USD`),defaultSpecies:String(e.default_species||`Rabbit`),pinnedLandingSpecies:String((n=e.pinned_landing_species)==null?``:n),defaultGenerations:a,themeMode:e.theme_mode===`dark`?`dark`:`light`,customColors:e.custom_colors_json?t.safeParseJson(e.custom_colors_json,void 0,`workspace_settings.custom_colors_json`):void 0,imageOptimizationPreset:e.image_optimization_preset===`compact`||e.image_optimization_preset===`balanced`||e.image_optimization_preset===`high_detail`?e.image_optimization_preset:`balanced`,showHomeSummaryGrid:typeof r.showHomeSummaryGrid!=`boolean`||r.showHomeSummaryGrid,workspaceNameOnboarded:typeof r.workspaceNameOnboarded==`boolean`&&r.workspaceNameOnboarded,ignoredTaskIds:t.safeArray(r.ignoredTaskIds),dismissedTaskGroupKeys:r.dismissedTaskGroupKeys&&typeof r.dismissedTaskGroupKeys==`object`?r.dismissedTaskGroupKeys:{},dismissedMemoAlertSignatures:r.dismissedMemoAlertSignatures&&typeof r.dismissedMemoAlertSignatures==`object`?r.dismissedMemoAlertSignatures:{},speciesHubBlockOrder:r.speciesHubBlockOrder&&typeof r.speciesHubBlockOrder==`object`?r.speciesHubBlockOrder:{},includePhotoOnPedigree:!!r.includePhotoOnPedigree,breederLogoDataUrl:typeof r.breederLogoDataUrl==`string`&&z(r.breederLogoDataUrl)||void 0,breederEmail:typeof r.breederEmail==`string`&&r.breederEmail.trim()?r.breederEmail.trim():void 0,breederPhone:typeof r.breederPhone==`string`&&r.breederPhone.trim()?r.breederPhone.trim():void 0,breederAddress:typeof r.breederAddress==`string`&&r.breederAddress.trim()?r.breederAddress.trim():void 0,breederLocation:typeof r.breederLocation==`string`&&r.breederLocation.trim()?r.breederLocation.trim():void 0,breederZip:typeof r.breederZip==`string`&&r.breederZip.trim()?r.breederZip.trim():void 0,breederCountry:typeof r.breederCountry==`string`&&r.breederCountry.trim()?r.breederCountry.trim():void 0,breederWebsite:typeof r.breederWebsite==`string`&&r.breederWebsite.trim()?r.breederWebsite.trim():void 0,showcaseTagline:typeof r.showcaseTagline==`string`&&r.showcaseTagline.trim()?r.showcaseTagline.trim():void 0,calendarSync:T(r.calendarSync),weatherForecast:h(r.weatherForecast),lastBackupMeta:r.lastBackupMeta&&typeof r.lastBackupMeta==`object`?r.lastBackupMeta:void 0,backupReminderSnoozedUntilMs:typeof r.backupReminderSnoozedUntilMs==`number`&&Number.isFinite(r.backupReminderSnoozedUntilMs)?r.backupReminderSnoozedUntilMs:void 0,autoOffloadRetiredToOpfs:!!r.autoOffloadRetiredToOpfs,feedTagPurgeWindowDays:ae(r.feedTagPurgeWindowDays,60),enableJudgeNotebook:!!r.enableJudgeNotebook,updatedAt:String(e.updated_at||xe())}}function en(e,t,n){var r;let i=n.finiteNonNeg(e.maturity_days,0);return{id:String(e.id),name:String(e.name),sortOrder:n.finiteNum(e.sort_order,t),defaultAnimalPrefix:String(e.default_animal_prefix||``),preferredUnit:e.preferred_unit===`lbs_oz`||e.preferred_unit===`lbs`||e.preferred_unit===`grams`||e.preferred_unit===`kg`?e.preferred_unit:void 0,memoText:V((r=e.memo_text)==null?``:r),memoUpdatedAt:String(e.memo_updated_at||``),gestationDays:n.finiteNonNeg(e.gestation_days,31),rebreedDaysAfterBirth:n.finiteNonNeg(e.rebreed_days_after_birth,28),weanDaysAfterBirth:n.finiteNonNeg(e.wean_days_after_birth,42),maturityDays:i>0?i:void 0,birthEventLabel:String(e.birth_event_label),maleLabel:String(e.male_label),femaleLabel:String(e.female_label),offspringLabel:String(e.offspring_label),exampleBreeds:n.safeArray(n.safeParseJson(e.example_breeds_json||`[]`,[],`species_profiles(${String(e.name)}).example_breeds_json`)),milestones:n.safeArray(n.safeParseJson(e.milestones_json||`[]`,[],`species_profiles(${String(e.name)}).milestones_json`)),breedOverrides:y(n.safeArray(n.safeParseJson(e.breed_overrides_json||`[]`,[],`species_profiles(${String(e.name)}).breed_overrides_json`))),targetWeightCurve:m(n.safeArray(n.safeParseJson(e.target_weight_curve_json||`[]`,[],`species_profiles(${String(e.name)}).target_weight_curve_json`))),createdAt:String(e.created_at),updatedAt:String(e.updated_at)}}function tn(e,t,n,r){let i=n==null?((e,t=0)=>{if(e==null||e===``)return t;let n=Number(e);return Number.isFinite(n)&&n>=0?n:t}):n,a=r==null?(e=>Array.isArray(e)?e:[]):r,o=String(e.name||e.id||`unknown`),s=t(e.suspected_carrier_of_json||`[]`,[],`animals(${o}).suspected_carrier_of_json`),c=t(e.confirmed_carrier_of_json||`[]`,[],`animals(${o}).confirmed_carrier_of_json`),l=t(e.cleared_carrier_of_json||`[]`,[],`animals(${o}).cleared_carrier_of_json`),u=b(s,c,l),d=String(e.sex||`Unknown`),f=d===`Male`||d===`Female`?d:`Unknown`,p=v(typeof e.status==`string`?e.status:void 0);return{id:String(e.id),tattoo:String(e.tattoo),name:String(e.name),species:String(e.species),breed:String(e.breed),variety:String(e.variety),sex:f,status:p,archived:Number(e.archived)===1,needsAttention:Number(e.needs_attention)===1,ignoredConflicts:re(t(e.ignored_conflicts_json||`[]`,[],`animals(${o}).ignored_conflicts_json`)),birthDateIso:String(e.birth_date_iso),weightGrams:i(e.weight_grams,0),genotype:a(t(e.genotype_json||`[]`,[],`animals(${o}).genotype_json`)),genotypeRaw:String(e.genotype_raw),rufusLevel:O(e.rufus_level),suspectedCarrierOf:u.suspectedCarrierOf,confirmedCarrierOf:u.confirmedCarrierOf,clearedCarrierOf:u.clearedCarrierOf,registrationNumber:String(e.registration_number),grandChampionNumber:String(e.grand_champion_number),legsCount:i(e.legs_count,0),cageLocation:String(e.cage_location),breederName:String(e.breeder_name),ownerName:String(e.owner_name),ownershipType:I(e.ownership_type,`Owned`),culled:Number(e.culled)===1,cullDateIso:String(e.cull_date_iso||``),cullReason:String(e.cull_reason||``),deceasedDateIso:String(e.deceased_date_iso||``),deathCause:String(e.death_cause||``),soldDateIso:String(e.sold_date_iso||``),salePriceCents:i(e.sale_price_cents,0),purchaseCostCents:i(e.purchase_cost_cents,0),buyerName:String(e.buyer_name||``),forSale:Number(e.for_sale)===1&&p!==`Sold`&&p!==`Deceased`&&p!==`Archived`&&Number(e.archived)!==1,askingPriceCents:i(e.asking_price_cents,0),saleNotes:String(e.sale_notes||``),sireId:String(e.sire_id),damId:String(e.dam_id),notes:String(e.notes),offloadedArchiveKey:e.offloaded_archive_key?String(e.offloaded_archive_key):void 0,offloadedAtIso:e.offloaded_at_iso?String(e.offloaded_at_iso):void 0,createdAt:String(e.created_at),updatedAt:String(e.updated_at)}}function nn(e,t,n){return{id:String(e.id),species:String(e.species),animalId:String(e.animal_id),isPrimary:Number(e.is_primary)===1,sortOrder:t.finiteNum(e.sort_order,0),caption:String(e.caption||``),originalFileName:String(e.original_file_name||``),mimeType:String(e.mime_type||`image/webp`),width:t.finiteNonNeg(e.width,0),height:t.finiteNonNeg(e.height,0),originalBytes:t.finiteNonNeg(e.original_bytes,0),storedBytes:t.finiteNonNeg(e.stored_bytes,0),thumbnailDataUrl:String(e.thumbnail_data_url||e.data_url||``),dataUrl:n?``:String(e.data_url||``),createdAt:String(e.created_at),updatedAt:String(e.updated_at)}}function rn(e,t){let n=ne(e.unit_type),r=e.feed_lot_name?String(e.feed_lot_name):``,i=t.finiteNonNeg(e.feed_stock_remaining,0),a=e.feed_stock_unit?String(e.feed_stock_unit):``,o=e.daily_ration_note?String(e.daily_ration_note):``,s=t.finiteNonNeg(e.feed_low_threshold,0),c=Math.round(t.finiteNonNeg(e.maintenance_interval_days,0)),l=e.maintenance_task_label?String(e.maintenance_task_label):``,u=e.last_maintenance_date_iso?String(e.last_maintenance_date_iso):``;return{id:String(e.id),species:String(e.species),label:String(e.label),section:String(e.section),capacity:Math.max(1,t.finiteNonNeg(e.capacity,1)),notes:String(e.notes),...n?{unitType:n}:{},...r?{feedLotName:r}:{},...i>0?{feedStockRemaining:i}:{},...a?{feedStockUnit:a}:{},...o?{dailyRationNote:o}:{},...s>0?{feedLowThreshold:s}:{},...c>0?{maintenanceIntervalDays:c}:{},...l?{maintenanceTaskLabel:l}:{},...u?{lastMaintenanceDateIso:u}:{},createdAt:String(e.created_at),updatedAt:String(e.updated_at)}}function an(e,t){return{id:String(e.id),species:String(e.species),sireId:String(e.sire_id),damId:String(e.dam_id),sireName:String(e.sire_name),damName:String(e.dam_name),bredDateIso:String(e.bred_date_iso),expectedDueDateIso:String(e.expected_due_date_iso),actualBirthDateIso:String(e.actual_birth_date_iso),projectedCoiPercent:t.finiteNonNeg(e.projected_coi_percent,0),liveCount:t.finiteNonNeg(e.live_count,0),stillbornCount:t.finiteNonNeg(e.stillborn_count,0),fosteredCount:t.finiteNonNeg(e.fostered_count,0),weanedCount:t.finiteNonNeg(e.weaned_count,0),offspringCreated:Number(e.offspring_created)===1,status:Kt(e.status),serviceFeeCents:t.finiteNonNeg(e.service_fee_cents,0),serviceFeeDirection:se(e.service_fee_direction),ultrasoundDateIso:String(e.ultrasound_date_iso||``),ultrasoundResult:L(e.ultrasound_result),ultrasoundFetalCount:t.finiteNonNeg(e.ultrasound_fetal_count,0),ultrasoundProjectedDueIso:String(e.ultrasound_projected_due_iso||``),litterWeightMilestones:k(t.safeArray(t.safeParseJson(e.litter_weight_milestones_json||`[]`,[],`breedings(${String(e.id)}).litter_weight_milestones_json`))),notes:String(e.notes),createdAt:String(e.created_at),updatedAt:String(e.updated_at)}}function on(e){return{id:String(e.id),species:String(e.species),title:String(e.title),category:Jt(e.category),priority:Yt(e.priority),...typeof e.start_date_iso==`string`&&e.start_date_iso.trim()?{startDateIso:e.start_date_iso.trim()}:{},dueDateIso:String(e.due_date_iso),linkedAnimalId:String(e.linked_animal_id),linkedAnimalName:String(e.linked_animal_name),linkedBreedingId:String(e.linked_breeding_id),completed:Number(e.completed)===1,createdAt:String(e.created_at),updatedAt:String(e.updated_at)}}function sn(e,t){return{id:String(e.id),species:String(e.species),animalId:String(e.animal_id),dateIso:String(e.date_iso),type:Zt(e.type),title:String(e.title),weightGrams:t.finiteNonNeg(e.weight_grams,0),showLegEarned:Number(e.show_leg_earned)===1,medicationName:String(e.medication_name||``),dosage:String(e.dosage||``),administrationRoute:String(e.administration_route||``),withdrawalDays:t.finiteNonNeg(e.withdrawal_days,0),withdrawalClearDateIso:String(e.withdrawal_clear_date_iso||``),bodyConditionScore:t.finiteNonNeg(e.body_condition_score,0),famachaScore:t.finiteNonNeg(e.famacha_score,0),fecalEggCount:t.finiteNonNeg(e.fecal_egg_count,0),ultrasoundResult:L(e.ultrasound_result),ultrasoundFetalCount:t.finiteNonNeg(e.ultrasound_fetal_count,0),notes:String(e.notes),createdAt:String(e.created_at),updatedAt:String(e.updated_at)}}function cn(e,t){let n=t.safeArray(t.safeParseJson(e.entered_animal_ids_json||`[]`,[],`shows(${String(e.name||e.id)}).entered_animal_ids_json`)),r=we(t.safeParseJson(e.results_json||`[]`,[],`shows(${String(e.name||e.id)}).results_json`),{dropEmpty:!1});return{id:String(e.id),species:String(e.species),name:String(e.name),location:String(e.location),sanctioningBody:String(e.sanctioning_body),eventDateIso:String(e.event_date_iso),entryDeadlineIso:String(e.entry_deadline_iso),enteredAnimalIds:Te(n,r),results:r.length>0?r:void 0,notes:String(e.notes),createdAt:String(e.created_at),updatedAt:String(e.updated_at)}}function ln(e,t,n){let r=t.finiteNonNeg(e.total_cost_cents,0),i=t.finiteNonNeg(e.protein_percent,0),a=n?void 0:e.tag_photo_data_url&&z(String(e.tag_photo_data_url))||void 0,o=e.tag_photo_thumbnail_data_url&&z(String(e.tag_photo_thumbnail_data_url))||a,s=t.finiteNonNeg(e.tag_photo_bytes,0),c=t.finiteNonNeg(e.tag_photo_bytes_reclaimed,0),l=t.finiteNonNeg(e.ocr_confidence,0);return{id:String(e.id),species:String(e.species),brand:String(e.brand||``),productName:String(e.product_name),lotNumber:String(e.lot_number||``),millCode:String(e.mill_code||``),manufactureDateIso:String(e.manufacture_date_iso||``),purchaseDateIso:String(e.purchase_date_iso),bagCount:t.finiteNonNeg(e.bag_count,0),bagWeightValue:t.finiteNonNeg(e.bag_weight_value,0),bagWeightUnit:String(e.bag_weight_unit||`lbs`),totalQuantity:t.finiteNonNeg(e.total_quantity,0),remainingQuantity:t.finiteNonNeg(e.remaining_quantity,0),lowStockThreshold:t.finiteNonNeg(e.low_stock_threshold,0),...r>0?{totalCostCents:Math.round(r)}:{},supplierName:String(e.supplier_name||``),...i>0?{proteinPercent:i}:{},notes:String(e.notes||``),...a?{tagPhotoDataUrl:a}:{},...o?{tagPhotoThumbnailDataUrl:o}:{},...e.tag_photo_mime_type?{tagPhotoMimeType:String(e.tag_photo_mime_type)}:{},...s>0?{tagPhotoBytes:s}:{},...e.tag_photo_captured_date_iso?{tagPhotoCapturedDateIso:String(e.tag_photo_captured_date_iso)}:{},...e.tag_photo_purged_at_iso?{tagPhotoPurgedAtIso:String(e.tag_photo_purged_at_iso)}:{},...c>0?{tagPhotoBytesReclaimed:c}:{},...e.ocr_raw_text?{ocrRawText:String(e.ocr_raw_text)}:{},...l>0?{ocrConfidence:l}:{},...Number(e.ocr_manual_override)===1?{ocrManualOverride:!0}:{},...Number(e.recall_flagged)===1?{recallFlagged:!0}:{},...e.recall_note?{recallNote:String(e.recall_note)}:{},createdAt:String(e.created_at),updatedAt:String(e.updated_at)}}function un(e,t){let n=String(e.target_type||`general`),r=n===`cage`||n===`litter`||n===`animal`?n:`general`;return{id:String(e.id),species:String(e.species),feedBatchId:String(e.feed_batch_id),targetType:r,targetId:String(e.target_id||``),targetLabel:String(e.target_label||``),dateIso:String(e.date_iso),quantity:t.finiteNonNeg(e.quantity,0),unit:String(e.unit||`lbs`),notes:String(e.notes||``),createdAt:String(e.created_at),updatedAt:String(e.updated_at)}}function dn(e,t,n){let r=n?void 0:e.receipt_photo_data_url&&z(String(e.receipt_photo_data_url))||void 0,i=e.receipt_photo_thumbnail_data_url&&z(String(e.receipt_photo_thumbnail_data_url))||r,a=t.finiteNonNeg(e.receipt_photo_bytes,0);return{id:String(e.id),species:String(e.species),dateIso:String(e.date_iso||``),entryType:oe(e.entry_type,`expense`),category:te(e.category,`other`),amountCents:Math.round(t.finiteNonNeg(e.amount_cents,0)),title:String(e.title||``),vendorOrParty:String(e.vendor_or_party||``),...e.linked_animal_id?{linkedAnimalId:String(e.linked_animal_id)}:{},...e.linked_breeding_id?{linkedBreedingId:String(e.linked_breeding_id)}:{},...e.linked_feed_batch_id?{linkedFeedBatchId:String(e.linked_feed_batch_id)}:{},...e.linked_project_id?{linkedProjectId:String(e.linked_project_id)}:{},...r?{receiptPhotoDataUrl:r}:{},...i?{receiptPhotoThumbnailDataUrl:i}:{},...e.receipt_photo_mime_type?{receiptPhotoMimeType:String(e.receipt_photo_mime_type)}:{},...a>0?{receiptPhotoBytes:a}:{},notes:String(e.notes||``),createdAt:String(e.created_at),updatedAt:String(e.updated_at)}}function fn(e,t){let n=t.finiteNonNeg(e.dress_out_percent,0),r=Math.round(t.finiteNonNeg(e.processing_cost_cents,0)),i=Math.round(t.finiteNonNeg(e.meat_value_cents,0)),a=Math.round(t.finiteNonNeg(e.pelt_value_cents,0));return{id:String(e.id),species:String(e.species),title:String(e.title||``),...e.linked_animal_id?{linkedAnimalId:String(e.linked_animal_id)}:{},...e.linked_breeding_id?{linkedBreedingId:String(e.linked_breeding_id)}:{},scheduledDateIso:String(e.scheduled_date_iso||``),harvestDateIso:String(e.harvest_date_iso||``),status:E(e.status,`Processed`),animalCount:Math.max(1,Math.round(t.finiteNonNeg(e.animal_count,1))),liveWeightGrams:Math.round(t.finiteNonNeg(e.live_weight_grams,0)),dressedWeightGrams:Math.round(t.finiteNonNeg(e.dressed_weight_grams,0)),...n>0?{dressOutPercent:n}:{},peltCount:Math.round(t.finiteNonNeg(e.pelt_count,0)),peltGrade:M(e.pelt_grade),peltColorNotes:String(e.pelt_color_notes||``),...r>0?{processingCostCents:r}:{},...i>0?{meatValueCents:i}:{},...a>0?{peltValueCents:a}:{},notes:String(e.notes||``),createdAt:String(e.created_at),updatedAt:String(e.updated_at)}}function pn(e,t){let n=t.safeArray(t.safeParseJson(e.linked_animal_ids_json||`[]`,[],`youth_project_books(${String(e.id)}).linked_animal_ids_json`)),r=t.safeArray(t.safeParseJson(e.linked_breeding_ids_json||`[]`,[],`youth_project_books(${String(e.id)}).linked_breeding_ids_json`)),i=P(t.safeParseJson(e.feed_logs_json||`[]`,[],`youth_project_books(${String(e.id)}).feed_logs_json`));return{id:String(e.id),species:String(e.species),organization:p(e.organization,`4-H`),projectTitle:String(e.project_title||``),memberName:String(e.member_name||``),clubOrChapter:String(e.club_or_chapter||``),leaderOrAdvisor:String(e.leader_or_advisor||``),projectYear:String(e.project_year||``),startDateIso:String(e.start_date_iso||``),endDateIso:String(e.end_date_iso||``),status:String(e.status)===`Completed`?`Completed`:`Active`,linkedAnimalIds:n,linkedBreedingIds:r,startingInventoryValueCents:Math.round(t.finiteNonNeg(e.starting_inventory_value_cents,0)),endingInventoryValueCents:Math.round(t.finiteNonNeg(e.ending_inventory_value_cents,0)),feedLogs:i,goalsAndReflection:String(e.goals_and_reflection||``),showAndCommunityNotes:String(e.show_and_community_notes||``),notes:String(e.notes||``),createdAt:String(e.created_at),updatedAt:String(e.updated_at)}}function mn(e,t){let n=t.safeArray(t.safeParseJson(e.tags_json||`[]`,[],`client_contacts(${String(e.id)}).tags_json`)).filter(e=>typeof e==`string`&&e.trim().length>0).map(e=>e.trim());return{id:String(e.id),species:String(e.species),fullName:String(e.full_name||``),ranchOrHerdName:String(e.ranch_or_herd_name||``),email:String(e.email||``),phone:String(e.phone||``),preferredContact:j(e.preferred_contact,`sms`),clientKind:S(e.client_kind,`pet_buyer`),cityState:String(e.city_state||``),shippingAddress:String(e.shipping_address||``),tags:n,notes:String(e.notes||``),createdAt:String(e.created_at),updatedAt:String(e.updated_at)}}function hn(e,t){let n=String(e.preferred_sex||`Any`),r=n===`Male`||n===`Female`?n:`Any`,i=Math.round(t.finiteNonNeg(e.max_budget_cents,0));return{id:String(e.id),species:String(e.species),clientId:String(e.client_id||``),clientName:String(e.client_name||``),priorityRank:Math.max(1,Math.round(t.finiteNonNeg(e.priority_rank,1))),status:g(e.status,`Active`),intent:C(e.intent,`Show / Breeding`),desiredBreed:String(e.desired_breed||``),desiredVariety:String(e.desired_variety||``),preferredSex:r,...e.preferred_breeding_id?{preferredBreedingId:String(e.preferred_breeding_id)}:{},requestedByDateIso:String(e.requested_by_date_iso||``),inquiryDateIso:String(e.inquiry_date_iso||``),followUpDateIso:String(e.follow_up_date_iso||``),lastContactedDateIso:String(e.last_contacted_date_iso||``),...i>0?{maxBudgetCents:i}:{},notes:String(e.notes||``),createdAt:String(e.created_at),updatedAt:String(e.updated_at)}}function gn(e,t){let n=Math.round(t.finiteNonNeg(e.pick_order,0));return{id:String(e.id),species:String(e.species),agreementNumber:String(e.agreement_number||``),clientId:String(e.client_id||``),clientName:String(e.client_name||``),...e.waitlist_entry_id?{waitlistEntryId:String(e.waitlist_entry_id)}:{},...e.animal_id?{animalId:String(e.animal_id)}:{},...e.breeding_id?{breedingId:String(e.breeding_id)}:{},...n>0?{pickOrder:n}:{},itemLabel:String(e.item_label||``),status:ce(e.status,`Pending Deposit`),reservedDateIso:String(e.reserved_date_iso||``),holdExpiresDateIso:String(e.hold_expires_date_iso||``),totalPriceCents:Math.round(t.finiteNonNeg(e.total_price_cents,0)),depositRequiredCents:Math.round(t.finiteNonNeg(e.deposit_required_cents,0)),depositPaidCents:Math.round(t.finiteNonNeg(e.deposit_paid_cents,0)),depositDueDateIso:String(e.deposit_due_date_iso||``),depositPaidDateIso:String(e.deposit_paid_date_iso||``),pickupScheduledDateIso:String(e.pickup_scheduled_date_iso||``),completedDateIso:String(e.completed_date_iso||``),balanceReminderDateIso:String(e.balance_reminder_date_iso||``),paymentMethod:String(e.payment_method||``),...e.ledger_entry_id?{ledgerEntryId:String(e.ledger_entry_id)}:{},termsSummary:String(e.terms_summary||``),healthGuaranteeNotes:String(e.health_guarantee_notes||``),notes:String(e.notes||``),createdAt:String(e.created_at),updatedAt:String(e.updated_at)}}function _n(e,t){let n=Math.round(t.finiteNonNeg(e.shearing_interval_days,0)),r=t.finiteNonNeg(e.staple_length_mm,0),i=e.iagarb_score_json?t.safeParseJson(e.iagarb_score_json,null,`wool_harvests(${String(e.id)}).iagarb_score_json`):null,a=i&&Object.keys(i).length>0?Me(i):void 0;return{id:String(e.id),species:String(e.species),animalId:String(e.animal_id||``),harvestDateIso:String(e.harvest_date_iso||``),...n>0?{shearingIntervalDays:n}:{},primeWeightGrams:Math.round(t.finiteNonNeg(e.prime_weight_grams,0)),gradeWeightGrams:Math.round(t.finiteNonNeg(e.grade_weight_grams,0)),harvestMethod:F(e.harvest_method,`Shear`),...r>0?{stapleLengthMm:r}:{},...a?{iagarbScore:a}:{},witnessedBy:String(e.witnessed_by||``),notes:String(e.notes||``),createdAt:String(e.created_at),updatedAt:String(e.updated_at)}}function vn(e,t){let n=e.odometer_start!==null&&e.odometer_start!==void 0&&e.odometer_start!==``&&Number.isFinite(Number(e.odometer_start))&&Number(e.odometer_start)>=0,r=e.odometer_end!==null&&e.odometer_end!==void 0&&e.odometer_end!==``&&Number.isFinite(Number(e.odometer_end))&&Number(e.odometer_end)>=0,i=Math.round(t.finiteNonNeg(e.parking_and_tolls_cents,0));return{id:String(e.id),species:String(e.species),dateIso:String(e.date_iso||``),purpose:A(e.purpose,`Show Travel`),origin:String(e.origin||``),destination:String(e.destination||``),roundTrip:Number(e.round_trip)!==0,miles:Number(t.finiteNonNeg(e.miles,0).toFixed(1)),...n?{odometerStart:Number(Number(e.odometer_start).toFixed(1))}:{},...r?{odometerEnd:Number(Number(e.odometer_end).toFixed(1))}:{},rateCentsPerMile:Math.round(t.finiteNonNeg(e.rate_cents_per_mile,70)),...i>0?{parkingAndTollsCents:i}:{},...e.linked_show_id?{linkedShowId:String(e.linked_show_id)}:{},...e.linked_client_id?{linkedClientId:String(e.linked_client_id)}:{},...e.vehicle_label?{vehicleLabel:String(e.vehicle_label)}:{},taxDeductible:Number(e.tax_deductible)!==0,notes:String(e.notes||``),createdAt:String(e.created_at),updatedAt:String(e.updated_at)}}function yn(e,t){let n=e.tags_json?t.safeParseJson(e.tags_json,[],`journal_entries(${String(e.id)}).tags_json`):[],r=e.linked_animal_ids_json?t.safeParseJson(e.linked_animal_ids_json,[],`journal_entries(${String(e.id)}).linked_animal_ids_json`):[],i=Array.isArray(r)?r.filter(e=>typeof e==`string`&&e.trim().length>0):[];return{id:String(e.id),species:String(e.species),entryDateIso:String(e.entry_date_iso||``),title:String(e.title||`Journal Entry`),body:V(String(e.body||``)),colorCategory:N(e.color_category),starRating:D(e.star_rating),tags:Oe(n),pinned:!!Number(e.pinned),...i.length>0?{linkedAnimalIds:i}:{},createdAt:String(e.created_at),updatedAt:String(e.updated_at)}}function bn(e){return Ae({id:String(e.id),species:String(e.species||`Rabbit`),clubName:String(e.club_name||``),sanctioningBody:String(e.sanctioning_body||`ARBA`),contactPerson:String(e.contact_person||``),roleTitle:String(e.role_title||``),email:String(e.email||``),phone:String(e.phone||``),cityState:String(e.city_state||``),venueName:String(e.venue_name||``),notes:String(e.notes||``),createdAt:String(e.created_at),updatedAt:String(e.updated_at)})}function xn(e,t){return je({id:String(e.id),species:String(e.species||`Rabbit`),showName:String(e.show_name||``),clubId:e.club_id?String(e.club_id):void 0,clubName:String(e.club_name||``),sanctioningBody:String(e.sanctioning_body||`ARBA`),showDateIso:String(e.show_date_iso||``),endDateIso:String(e.end_date_iso||``),location:String(e.location||``),venueAddress:String(e.venue_address||``),assignmentRole:String(e.assignment_role||``),breedsAssigned:String(e.breeds_assigned||``),bidStatus:e.bid_status,bidSubmittedDateIso:String(e.bid_submitted_date_iso||``),bidResponseDueIso:String(e.bid_response_due_iso||``),contractStatus:e.contract_status,contractNumber:String(e.contract_number||``),contractSignedDateIso:String(e.contract_signed_date_iso||``),judgingFeeCents:Math.round(t.finiteNonNeg(e.judging_fee_cents,0)),perDiemCents:Math.round(t.finiteNonNeg(e.per_diem_cents,0)),hotelProvided:Number(e.hotel_provided)!==0,mileageReimbursementRateCents:Math.round(t.finiteNonNeg(e.mileage_reimbursement_rate_cents,70)),estimatedMiles:Number(t.finiteNonNeg(e.estimated_miles,0).toFixed(1)),actualMiles:Number(t.finiteNonNeg(e.actual_miles,0).toFixed(1)),linkedMileageLogId:e.linked_mileage_log_id?String(e.linked_mileage_log_id):void 0,feePaid:Number(e.fee_paid)!==0,feePaidDateIso:String(e.fee_paid_date_iso||``),contractTermsSummary:String(e.contract_terms_summary||``),notes:String(e.notes||``),createdAt:String(e.created_at),updatedAt:String(e.updated_at)})}function Sn(e,t){return ke({id:String(e.id),species:String(e.species||`Rabbit`),assignmentId:e.assignment_id?String(e.assignment_id):void 0,dateIso:String(e.date_iso||``),category:e.category,description:String(e.description||``),vendor:String(e.vendor||``),amountCents:Math.round(t.finiteNonNeg(e.amount_cents,0)),reimbursable:Number(e.reimbursable)!==0,reimbursed:Number(e.reimbursed)!==0,reimbursedDateIso:String(e.reimbursed_date_iso||``),taxDeductible:Number(e.tax_deductible)!==0,notes:String(e.notes||``),createdAt:String(e.created_at),updatedAt:String(e.updated_at)})}function Cn(e,t){let n=e.prepare(t),r=[];try{for(;n.step();)r.push(n.getAsObject());return r}finally{n.free()}}function*wn(e,t,n=200){let r=Math.max(1,Math.floor(n)),i=e.prepare(t);try{let e=[];for(;i.step();)e.push(i.getAsObject()),e.length>=r&&(yield e,e=[]);e.length>0&&(yield e)}finally{i.free()}}function Tn(e,t,n,r){return tn(e,t,n,r)}function En(e,t,n){let r=t=>Cn(e,t),i=Qt(n.safeParseJson),a=(t,n)=>{try{let i=e.prepare(`SELECT name FROM sqlite_master WHERE type='table' AND name=? LIMIT 1`),a=!1;try{i.bind([t]),a=i.step()}finally{i.free()}return a?r(n):[]}catch(e){return[]}},s=$t(r(`SELECT * FROM workspace_settings LIMIT 1`)[0],i),c={...s,enableJudgeNotebook:!!s.enableJudgeNotebook},l=r(`SELECT * FROM species_profiles ORDER BY sort_order ASC, name ASC`).map((e,t)=>en(e,t,i)),u=r(`SELECT * FROM animals ORDER BY name ASC`).map(e=>Tn(e,n.safeParseJson,i.finiteNonNeg,i.safeArray)),d=r(t!=null&&t.lightweightPhotos?`SELECT id, species, animal_id, is_primary, sort_order, caption, original_file_name, mime_type,
                width, height, original_bytes, stored_bytes,
                CASE WHEN length(thumbnail_data_url) > 0 THEN thumbnail_data_url ELSE data_url END AS thumbnail_data_url,
                '' AS data_url, created_at, updated_at
         FROM animal_photos ORDER BY is_primary DESC, sort_order ASC, created_at ASC`:`SELECT * FROM animal_photos ORDER BY is_primary DESC, sort_order ASC, created_at ASC`).map(e=>nn(e,i,t==null?void 0:t.lightweightPhotos)),f=r(`SELECT * FROM cages ORDER BY label ASC`).map(e=>rn(e,i)),p=r(`SELECT * FROM breedings ORDER BY bred_date_iso DESC`).map(e=>an(e,i)),m=r(`SELECT * FROM workspace_tasks ORDER BY completed ASC, due_date_iso ASC`).map(e=>on(e)),h=r(`SELECT * FROM care_logs ORDER BY date_iso DESC`).map(e=>sn(e,i)),g=r(`SELECT * FROM shows ORDER BY event_date_iso ASC`).map(e=>cn(e,i)),_=a(`feed_batches`,t!=null&&t.lightweightPhotos?`SELECT id, species, brand, product_name, lot_number, mill_code, manufacture_date_iso,
                purchase_date_iso, bag_count, bag_weight_value, bag_weight_unit, total_quantity,
                remaining_quantity, low_stock_threshold, total_cost_cents, supplier_name,
                protein_percent, notes, '' AS tag_photo_data_url,
                CASE WHEN length(tag_photo_thumbnail_data_url) > 0 THEN tag_photo_thumbnail_data_url ELSE tag_photo_data_url END AS tag_photo_thumbnail_data_url,
                tag_photo_mime_type, tag_photo_bytes, tag_photo_captured_date_iso,
                tag_photo_purged_at_iso, tag_photo_bytes_reclaimed, ocr_raw_text, ocr_confidence,
                ocr_manual_override, recall_flagged, recall_note, created_at, updated_at
         FROM feed_batches ORDER BY purchase_date_iso DESC, created_at DESC`:`SELECT * FROM feed_batches ORDER BY purchase_date_iso DESC, created_at DESC`).map(e=>ln(e,i,t==null?void 0:t.lightweightPhotos)),v=a(`feed_allocations`,`SELECT * FROM feed_allocations ORDER BY date_iso DESC, created_at DESC`).map(e=>un(e,i)),y=a(`ledger_entries`,t!=null&&t.lightweightPhotos?`SELECT id, species, date_iso, entry_type, category, amount_cents, title, vendor_or_party,
                linked_animal_id, linked_breeding_id, linked_feed_batch_id, linked_project_id,
                '' AS receipt_photo_data_url,
                CASE WHEN length(receipt_photo_thumbnail_data_url) > 0 THEN receipt_photo_thumbnail_data_url ELSE receipt_photo_data_url END AS receipt_photo_thumbnail_data_url,
                receipt_photo_mime_type, receipt_photo_bytes, notes, created_at, updated_at
         FROM ledger_entries ORDER BY date_iso DESC, created_at DESC`:`SELECT * FROM ledger_entries ORDER BY date_iso DESC, created_at DESC`).map(e=>dn(e,i,t==null?void 0:t.lightweightPhotos)),b=a(`processing_logs`,`SELECT * FROM processing_logs ORDER BY harvest_date_iso DESC, scheduled_date_iso DESC, created_at DESC`).map(e=>fn(e,i)),x=a(`youth_project_books`,`SELECT * FROM youth_project_books ORDER BY project_year DESC, start_date_iso DESC, created_at DESC`).map(e=>pn(e,i)),ee=a(`client_contacts`,`SELECT * FROM client_contacts ORDER BY full_name ASC, created_at DESC`).map(e=>mn(e,i)),S=a(`waitlist_entries`,`SELECT * FROM waitlist_entries ORDER BY priority_rank ASC, inquiry_date_iso ASC, created_at ASC`).map(e=>hn(e,i)),C=a(`animal_reservations`,`SELECT * FROM animal_reservations ORDER BY reserved_date_iso DESC, created_at DESC`).map(e=>gn(e,i)),w=a(`wool_harvests`,`SELECT * FROM wool_harvests ORDER BY harvest_date_iso DESC, created_at DESC`).map(e=>_n(e,i)),T=a(`mileage_logs`,`SELECT * FROM mileage_logs ORDER BY date_iso DESC, created_at DESC`).map(e=>vn(e,i)),E=a(`journal_entries`,`SELECT * FROM journal_entries ORDER BY entry_date_iso DESC, pinned DESC, created_at DESC`).map(e=>yn(e,i)),D=a(`judge_clubs`,`SELECT * FROM judge_clubs ORDER BY club_name ASC, created_at DESC`).map(e=>bn(e)).filter(e=>!!e),O=a(`judge_assignments`,`SELECT * FROM judge_assignments ORDER BY show_date_iso ASC, created_at DESC`).map(e=>xn(e,i)).filter(e=>!!e),k=a(`judge_expenses`,`SELECT * FROM judge_expenses ORDER BY date_iso DESC, created_at DESC`).map(e=>Sn(e,i)).filter(e=>!!e),A=i.getSanitizedNumericCount();return A>0&&o({level:`warn`,category:`storage`,message:`Corrective action: Sanitized ${A} non-finite or negative SQLite numeric field(s) during loadSnapshot`}),{settings:c,speciesProfiles:l,animals:u,animalPhotos:d,cages:f,breedings:p,tasks:m,careLogs:h,shows:g,feedBatches:_,feedAllocations:v,ledgerEntries:y,processingLogs:b,youthProjectBooks:x,clientContacts:ee,waitlistEntries:S,animalReservations:C,woolHarvests:w,mileageLogs:T,journalEntries:E,judgeClubs:D,judgeAssignments:O,judgeExpenses:k}}var Dn=`
  CREATE TABLE IF NOT EXISTS workspace_settings (
    id TEXT PRIMARY KEY NOT NULL,
    workspace_name TEXT NOT NULL,
    breeder_name TEXT NOT NULL,
    preferred_unit TEXT NOT NULL,
    currency_code TEXT NOT NULL DEFAULT 'USD',
    default_species TEXT NOT NULL,
    pinned_landing_species TEXT NOT NULL,
    default_generations INTEGER NOT NULL,
    theme_mode TEXT NOT NULL,
    custom_colors_json TEXT NOT NULL DEFAULT '{}',
    image_optimization_preset TEXT NOT NULL DEFAULT 'balanced',
    extra_settings_json TEXT NOT NULL DEFAULT '{}',
    updated_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS species_profiles (
    id TEXT PRIMARY KEY NOT NULL,
    name TEXT NOT NULL,
    sort_order INTEGER NOT NULL DEFAULT 0,
    default_animal_prefix TEXT NOT NULL DEFAULT '',
    preferred_unit TEXT NOT NULL DEFAULT '',
    memo_text TEXT NOT NULL DEFAULT '',
    memo_updated_at TEXT NOT NULL DEFAULT '',
    gestation_days INTEGER NOT NULL,
    rebreed_days_after_birth INTEGER NOT NULL,
    wean_days_after_birth INTEGER NOT NULL,
    maturity_days INTEGER NOT NULL DEFAULT 0,
    birth_event_label TEXT NOT NULL,
    male_label TEXT NOT NULL,
    female_label TEXT NOT NULL,
    offspring_label TEXT NOT NULL,
    example_breeds_json TEXT NOT NULL,
    milestones_json TEXT NOT NULL,
    breed_overrides_json TEXT NOT NULL DEFAULT '[]',
    target_weight_curve_json TEXT NOT NULL DEFAULT '[]',
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS animals (
    id TEXT PRIMARY KEY NOT NULL,
    tattoo TEXT NOT NULL,
    name TEXT NOT NULL,
    species TEXT NOT NULL,
    breed TEXT NOT NULL,
    variety TEXT NOT NULL,
    sex TEXT NOT NULL,
    status TEXT NOT NULL,
    archived INTEGER NOT NULL DEFAULT 0,
    needs_attention INTEGER NOT NULL DEFAULT 0,
    ignored_conflicts_json TEXT NOT NULL DEFAULT '[]',
    birth_date_iso TEXT NOT NULL,
    weight_grams INTEGER NOT NULL,
    genotype_json TEXT NOT NULL,
    genotype_raw TEXT NOT NULL,
    rufus_level TEXT NOT NULL DEFAULT '',
    suspected_carrier_of_json TEXT NOT NULL DEFAULT '[]',
    confirmed_carrier_of_json TEXT NOT NULL DEFAULT '[]',
    cleared_carrier_of_json TEXT NOT NULL DEFAULT '[]',
    registration_number TEXT NOT NULL,
    grand_champion_number TEXT NOT NULL,
    legs_count INTEGER NOT NULL,
    cage_location TEXT NOT NULL,
    breeder_name TEXT NOT NULL,
    owner_name TEXT NOT NULL,
    ownership_type TEXT NOT NULL DEFAULT 'Owned',
    culled INTEGER NOT NULL DEFAULT 0,
    cull_date_iso TEXT NOT NULL DEFAULT '',
    cull_reason TEXT NOT NULL DEFAULT '',
    deceased_date_iso TEXT NOT NULL DEFAULT '',
    death_cause TEXT NOT NULL DEFAULT '',
    sold_date_iso TEXT NOT NULL DEFAULT '',
    sale_price_cents INTEGER NOT NULL DEFAULT 0,
    purchase_cost_cents INTEGER NOT NULL DEFAULT 0,
    buyer_name TEXT NOT NULL DEFAULT '',
    for_sale INTEGER NOT NULL DEFAULT 0,
    asking_price_cents INTEGER NOT NULL DEFAULT 0,
    sale_notes TEXT NOT NULL DEFAULT '',
    sire_id TEXT NOT NULL,
    dam_id TEXT NOT NULL,
    notes TEXT NOT NULL,
    offloaded_archive_key TEXT NOT NULL DEFAULT '',
    offloaded_at_iso TEXT NOT NULL DEFAULT '',
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS animal_photos (
    id TEXT PRIMARY KEY NOT NULL,
    species TEXT NOT NULL,
    animal_id TEXT NOT NULL,
    is_primary INTEGER NOT NULL DEFAULT 0,
    sort_order INTEGER NOT NULL DEFAULT 0,
    caption TEXT NOT NULL,
    original_file_name TEXT NOT NULL,
    mime_type TEXT NOT NULL,
    width INTEGER NOT NULL,
    height INTEGER NOT NULL,
    original_bytes INTEGER NOT NULL,
    stored_bytes INTEGER NOT NULL,
    thumbnail_data_url TEXT NOT NULL,
    data_url TEXT NOT NULL,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );

  CREATE INDEX IF NOT EXISTS idx_animal_photos_animal_id ON animal_photos(animal_id);

  CREATE TABLE IF NOT EXISTS cages (
    id TEXT PRIMARY KEY NOT NULL,
    species TEXT NOT NULL,
    label TEXT NOT NULL,
    section TEXT NOT NULL,
    capacity INTEGER NOT NULL,
    notes TEXT NOT NULL,
    unit_type TEXT NOT NULL DEFAULT '',
    feed_lot_name TEXT NOT NULL DEFAULT '',
    feed_stock_remaining REAL NOT NULL DEFAULT 0,
    feed_stock_unit TEXT NOT NULL DEFAULT '',
    daily_ration_note TEXT NOT NULL DEFAULT '',
    feed_low_threshold REAL NOT NULL DEFAULT 0,
    maintenance_interval_days INTEGER NOT NULL DEFAULT 0,
    maintenance_task_label TEXT NOT NULL DEFAULT '',
    last_maintenance_date_iso TEXT NOT NULL DEFAULT '',
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS breedings (
    id TEXT PRIMARY KEY NOT NULL,
    species TEXT NOT NULL,
    sire_id TEXT NOT NULL,
    dam_id TEXT NOT NULL,
    sire_name TEXT NOT NULL,
    dam_name TEXT NOT NULL,
    bred_date_iso TEXT NOT NULL,
    expected_due_date_iso TEXT NOT NULL,
    actual_birth_date_iso TEXT NOT NULL,
    projected_coi_percent REAL NOT NULL,
    live_count INTEGER NOT NULL,
    stillborn_count INTEGER NOT NULL,
    fostered_count INTEGER NOT NULL,
    weaned_count INTEGER NOT NULL,
    offspring_created INTEGER NOT NULL,
    status TEXT NOT NULL,
    service_fee_cents INTEGER NOT NULL DEFAULT 0,
    service_fee_direction TEXT NOT NULL DEFAULT 'none',
    ultrasound_date_iso TEXT NOT NULL DEFAULT '',
    ultrasound_result TEXT NOT NULL DEFAULT '',
    ultrasound_fetal_count INTEGER NOT NULL DEFAULT 0,
    ultrasound_projected_due_iso TEXT NOT NULL DEFAULT '',
    litter_weight_milestones_json TEXT NOT NULL DEFAULT '[]',
    notes TEXT NOT NULL,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS workspace_tasks (
    id TEXT PRIMARY KEY NOT NULL,
    species TEXT NOT NULL,
    title TEXT NOT NULL,
    category TEXT NOT NULL,
    priority TEXT NOT NULL,
    start_date_iso TEXT NOT NULL DEFAULT '',
    due_date_iso TEXT NOT NULL,
    linked_animal_id TEXT NOT NULL,
    linked_animal_name TEXT NOT NULL,
    linked_breeding_id TEXT NOT NULL,
    completed INTEGER NOT NULL,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS care_logs (
    id TEXT PRIMARY KEY NOT NULL,
    species TEXT NOT NULL,
    animal_id TEXT NOT NULL,
    date_iso TEXT NOT NULL,
    type TEXT NOT NULL,
    title TEXT NOT NULL,
    weight_grams INTEGER NOT NULL,
    show_leg_earned INTEGER NOT NULL,
    medication_name TEXT NOT NULL DEFAULT '',
    dosage TEXT NOT NULL DEFAULT '',
    administration_route TEXT NOT NULL DEFAULT '',
    withdrawal_days INTEGER NOT NULL DEFAULT 0,
    withdrawal_clear_date_iso TEXT NOT NULL DEFAULT '',
    body_condition_score REAL NOT NULL DEFAULT 0,
    famacha_score INTEGER NOT NULL DEFAULT 0,
    fecal_egg_count INTEGER NOT NULL DEFAULT 0,
    ultrasound_result TEXT NOT NULL DEFAULT '',
    ultrasound_fetal_count INTEGER NOT NULL DEFAULT 0,
    notes TEXT NOT NULL,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS shows (
    id TEXT PRIMARY KEY NOT NULL,
    species TEXT NOT NULL,
    name TEXT NOT NULL,
    location TEXT NOT NULL,
    sanctioning_body TEXT NOT NULL,
    event_date_iso TEXT NOT NULL,
    entry_deadline_iso TEXT NOT NULL,
    entered_animal_ids_json TEXT NOT NULL,
    results_json TEXT NOT NULL DEFAULT '[]',
    notes TEXT NOT NULL,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS feed_batches (
    id TEXT PRIMARY KEY NOT NULL,
    species TEXT NOT NULL,
    brand TEXT NOT NULL DEFAULT '',
    product_name TEXT NOT NULL,
    lot_number TEXT NOT NULL DEFAULT '',
    mill_code TEXT NOT NULL DEFAULT '',
    manufacture_date_iso TEXT NOT NULL DEFAULT '',
    purchase_date_iso TEXT NOT NULL,
    bag_count REAL NOT NULL DEFAULT 0,
    bag_weight_value REAL NOT NULL DEFAULT 0,
    bag_weight_unit TEXT NOT NULL DEFAULT 'lbs',
    total_quantity REAL NOT NULL DEFAULT 0,
    remaining_quantity REAL NOT NULL DEFAULT 0,
    low_stock_threshold REAL NOT NULL DEFAULT 0,
    total_cost_cents INTEGER NOT NULL DEFAULT 0,
    supplier_name TEXT NOT NULL DEFAULT '',
    protein_percent REAL NOT NULL DEFAULT 0,
    notes TEXT NOT NULL DEFAULT '',
    tag_photo_data_url TEXT NOT NULL DEFAULT '',
    tag_photo_thumbnail_data_url TEXT NOT NULL DEFAULT '',
    tag_photo_mime_type TEXT NOT NULL DEFAULT '',
    tag_photo_bytes INTEGER NOT NULL DEFAULT 0,
    tag_photo_captured_date_iso TEXT NOT NULL DEFAULT '',
    tag_photo_purged_at_iso TEXT NOT NULL DEFAULT '',
    tag_photo_bytes_reclaimed INTEGER NOT NULL DEFAULT 0,
    ocr_raw_text TEXT NOT NULL DEFAULT '',
    ocr_confidence REAL NOT NULL DEFAULT 0,
    ocr_manual_override INTEGER NOT NULL DEFAULT 0,
    recall_flagged INTEGER NOT NULL DEFAULT 0,
    recall_note TEXT NOT NULL DEFAULT '',
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );

  CREATE INDEX IF NOT EXISTS idx_feed_batches_species ON feed_batches(species);
  CREATE INDEX IF NOT EXISTS idx_feed_batches_lot ON feed_batches(lot_number);

  CREATE TABLE IF NOT EXISTS feed_allocations (
    id TEXT PRIMARY KEY NOT NULL,
    species TEXT NOT NULL,
    feed_batch_id TEXT NOT NULL,
    target_type TEXT NOT NULL,
    target_id TEXT NOT NULL DEFAULT '',
    target_label TEXT NOT NULL DEFAULT '',
    date_iso TEXT NOT NULL,
    quantity REAL NOT NULL DEFAULT 0,
    unit TEXT NOT NULL DEFAULT 'lbs',
    notes TEXT NOT NULL DEFAULT '',
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );

  CREATE INDEX IF NOT EXISTS idx_feed_allocations_batch ON feed_allocations(feed_batch_id);

  CREATE TABLE IF NOT EXISTS ledger_entries (
    id TEXT PRIMARY KEY NOT NULL,
    species TEXT NOT NULL,
    date_iso TEXT NOT NULL,
    entry_type TEXT NOT NULL,
    category TEXT NOT NULL,
    amount_cents INTEGER NOT NULL DEFAULT 0,
    title TEXT NOT NULL,
    vendor_or_party TEXT NOT NULL DEFAULT '',
    linked_animal_id TEXT NOT NULL DEFAULT '',
    linked_breeding_id TEXT NOT NULL DEFAULT '',
    linked_feed_batch_id TEXT NOT NULL DEFAULT '',
    linked_project_id TEXT NOT NULL DEFAULT '',
    receipt_photo_data_url TEXT NOT NULL DEFAULT '',
    receipt_photo_thumbnail_data_url TEXT NOT NULL DEFAULT '',
    receipt_photo_mime_type TEXT NOT NULL DEFAULT '',
    receipt_photo_bytes INTEGER NOT NULL DEFAULT 0,
    notes TEXT NOT NULL DEFAULT '',
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );

  CREATE INDEX IF NOT EXISTS idx_ledger_entries_species ON ledger_entries(species);
  CREATE INDEX IF NOT EXISTS idx_ledger_entries_date ON ledger_entries(date_iso);

  CREATE TABLE IF NOT EXISTS processing_logs (
    id TEXT PRIMARY KEY NOT NULL,
    species TEXT NOT NULL,
    title TEXT NOT NULL,
    linked_animal_id TEXT NOT NULL DEFAULT '',
    linked_breeding_id TEXT NOT NULL DEFAULT '',
    scheduled_date_iso TEXT NOT NULL DEFAULT '',
    harvest_date_iso TEXT NOT NULL DEFAULT '',
    status TEXT NOT NULL DEFAULT 'Processed',
    animal_count INTEGER NOT NULL DEFAULT 1,
    live_weight_grams INTEGER NOT NULL DEFAULT 0,
    dressed_weight_grams INTEGER NOT NULL DEFAULT 0,
    dress_out_percent REAL NOT NULL DEFAULT 0,
    pelt_count INTEGER NOT NULL DEFAULT 0,
    pelt_grade TEXT NOT NULL DEFAULT '',
    pelt_color_notes TEXT NOT NULL DEFAULT '',
    processing_cost_cents INTEGER NOT NULL DEFAULT 0,
    meat_value_cents INTEGER NOT NULL DEFAULT 0,
    pelt_value_cents INTEGER NOT NULL DEFAULT 0,
    notes TEXT NOT NULL DEFAULT '',
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );

  CREATE INDEX IF NOT EXISTS idx_processing_logs_species ON processing_logs(species);

  CREATE TABLE IF NOT EXISTS youth_project_books (
    id TEXT PRIMARY KEY NOT NULL,
    species TEXT NOT NULL,
    organization TEXT NOT NULL DEFAULT '4-H',
    project_title TEXT NOT NULL,
    member_name TEXT NOT NULL DEFAULT '',
    club_or_chapter TEXT NOT NULL DEFAULT '',
    leader_or_advisor TEXT NOT NULL DEFAULT '',
    project_year TEXT NOT NULL DEFAULT '',
    start_date_iso TEXT NOT NULL DEFAULT '',
    end_date_iso TEXT NOT NULL DEFAULT '',
    status TEXT NOT NULL DEFAULT 'Active',
    linked_animal_ids_json TEXT NOT NULL DEFAULT '[]',
    linked_breeding_ids_json TEXT NOT NULL DEFAULT '[]',
    starting_inventory_value_cents INTEGER NOT NULL DEFAULT 0,
    ending_inventory_value_cents INTEGER NOT NULL DEFAULT 0,
    feed_logs_json TEXT NOT NULL DEFAULT '[]',
    goals_and_reflection TEXT NOT NULL DEFAULT '',
    show_and_community_notes TEXT NOT NULL DEFAULT '',
    notes TEXT NOT NULL DEFAULT '',
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );

  CREATE INDEX IF NOT EXISTS idx_youth_project_books_species ON youth_project_books(species);

  CREATE TABLE IF NOT EXISTS client_contacts (
    id TEXT PRIMARY KEY NOT NULL,
    species TEXT NOT NULL,
    full_name TEXT NOT NULL,
    ranch_or_herd_name TEXT NOT NULL DEFAULT '',
    email TEXT NOT NULL DEFAULT '',
    phone TEXT NOT NULL DEFAULT '',
    preferred_contact TEXT NOT NULL DEFAULT 'sms',
    client_kind TEXT NOT NULL DEFAULT 'pet_buyer',
    city_state TEXT NOT NULL DEFAULT '',
    shipping_address TEXT NOT NULL DEFAULT '',
    tags_json TEXT NOT NULL DEFAULT '[]',
    notes TEXT NOT NULL DEFAULT '',
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );

  CREATE INDEX IF NOT EXISTS idx_client_contacts_species ON client_contacts(species);

  CREATE TABLE IF NOT EXISTS waitlist_entries (
    id TEXT PRIMARY KEY NOT NULL,
    species TEXT NOT NULL,
    client_id TEXT NOT NULL,
    client_name TEXT NOT NULL DEFAULT '',
    priority_rank INTEGER NOT NULL DEFAULT 1,
    status TEXT NOT NULL DEFAULT 'Active',
    intent TEXT NOT NULL DEFAULT 'Show / Breeding',
    desired_breed TEXT NOT NULL DEFAULT '',
    desired_variety TEXT NOT NULL DEFAULT '',
    preferred_sex TEXT NOT NULL DEFAULT 'Any',
    preferred_breeding_id TEXT NOT NULL DEFAULT '',
    requested_by_date_iso TEXT NOT NULL DEFAULT '',
    inquiry_date_iso TEXT NOT NULL DEFAULT '',
    follow_up_date_iso TEXT NOT NULL DEFAULT '',
    last_contacted_date_iso TEXT NOT NULL DEFAULT '',
    max_budget_cents INTEGER NOT NULL DEFAULT 0,
    notes TEXT NOT NULL DEFAULT '',
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );

  CREATE INDEX IF NOT EXISTS idx_waitlist_entries_species ON waitlist_entries(species);

  CREATE TABLE IF NOT EXISTS animal_reservations (
    id TEXT PRIMARY KEY NOT NULL,
    species TEXT NOT NULL,
    agreement_number TEXT NOT NULL DEFAULT '',
    client_id TEXT NOT NULL,
    client_name TEXT NOT NULL DEFAULT '',
    waitlist_entry_id TEXT NOT NULL DEFAULT '',
    animal_id TEXT NOT NULL DEFAULT '',
    breeding_id TEXT NOT NULL DEFAULT '',
    pick_order INTEGER NOT NULL DEFAULT 0,
    item_label TEXT NOT NULL DEFAULT '',
    status TEXT NOT NULL DEFAULT 'Pending Deposit',
    reserved_date_iso TEXT NOT NULL DEFAULT '',
    hold_expires_date_iso TEXT NOT NULL DEFAULT '',
    total_price_cents INTEGER NOT NULL DEFAULT 0,
    deposit_required_cents INTEGER NOT NULL DEFAULT 0,
    deposit_paid_cents INTEGER NOT NULL DEFAULT 0,
    deposit_due_date_iso TEXT NOT NULL DEFAULT '',
    deposit_paid_date_iso TEXT NOT NULL DEFAULT '',
    pickup_scheduled_date_iso TEXT NOT NULL DEFAULT '',
    completed_date_iso TEXT NOT NULL DEFAULT '',
    balance_reminder_date_iso TEXT NOT NULL DEFAULT '',
    payment_method TEXT NOT NULL DEFAULT '',
    ledger_entry_id TEXT NOT NULL DEFAULT '',
    terms_summary TEXT NOT NULL DEFAULT '',
    health_guarantee_notes TEXT NOT NULL DEFAULT '',
    notes TEXT NOT NULL DEFAULT '',
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );

  CREATE INDEX IF NOT EXISTS idx_animal_reservations_species ON animal_reservations(species);

  CREATE TABLE IF NOT EXISTS wool_harvests (
    id TEXT PRIMARY KEY NOT NULL,
    species TEXT NOT NULL,
    animal_id TEXT NOT NULL,
    harvest_date_iso TEXT NOT NULL,
    shearing_interval_days INTEGER NOT NULL DEFAULT 0,
    prime_weight_grams INTEGER NOT NULL DEFAULT 0,
    grade_weight_grams INTEGER NOT NULL DEFAULT 0,
    harvest_method TEXT NOT NULL DEFAULT 'Sheared',
    staple_length_mm REAL NOT NULL DEFAULT 0,
    iagarb_score_json TEXT NOT NULL DEFAULT '{}',
    witnessed_by TEXT NOT NULL DEFAULT '',
    notes TEXT NOT NULL DEFAULT '',
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );

  CREATE INDEX IF NOT EXISTS idx_wool_harvests_species ON wool_harvests(species);
  CREATE INDEX IF NOT EXISTS idx_wool_harvests_animal ON wool_harvests(animal_id);

  CREATE TABLE IF NOT EXISTS mileage_logs (
    id TEXT PRIMARY KEY NOT NULL,
    species TEXT NOT NULL,
    date_iso TEXT NOT NULL,
    purpose TEXT NOT NULL DEFAULT 'Show Travel',
    origin TEXT NOT NULL DEFAULT '',
    destination TEXT NOT NULL DEFAULT '',
    round_trip INTEGER NOT NULL DEFAULT 1,
    miles REAL NOT NULL DEFAULT 0,
    odometer_start REAL,
    odometer_end REAL,
    rate_cents_per_mile INTEGER NOT NULL DEFAULT 70,
    parking_and_tolls_cents INTEGER NOT NULL DEFAULT 0,
    linked_show_id TEXT NOT NULL DEFAULT '',
    linked_client_id TEXT NOT NULL DEFAULT '',
    vehicle_label TEXT NOT NULL DEFAULT '',
    tax_deductible INTEGER NOT NULL DEFAULT 1,
    notes TEXT NOT NULL DEFAULT '',
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );

  CREATE INDEX IF NOT EXISTS idx_mileage_logs_species ON mileage_logs(species);
  CREATE INDEX IF NOT EXISTS idx_mileage_logs_date ON mileage_logs(date_iso);

  CREATE TABLE IF NOT EXISTS journal_entries (
    id TEXT PRIMARY KEY NOT NULL,
    species TEXT NOT NULL,
    entry_date_iso TEXT NOT NULL,
    title TEXT NOT NULL,
    body TEXT NOT NULL DEFAULT '',
    color_category TEXT NOT NULL DEFAULT 'sage',
    star_rating INTEGER NOT NULL DEFAULT 0,
    tags_json TEXT NOT NULL DEFAULT '[]',
    pinned INTEGER NOT NULL DEFAULT 0,
    linked_animal_ids_json TEXT NOT NULL DEFAULT '[]',
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );

  CREATE INDEX IF NOT EXISTS idx_journal_entries_species ON journal_entries(species);
  CREATE INDEX IF NOT EXISTS idx_journal_entries_date ON journal_entries(entry_date_iso);

  CREATE TABLE IF NOT EXISTS judge_clubs (
    id TEXT PRIMARY KEY NOT NULL,
    species TEXT NOT NULL,
    club_name TEXT NOT NULL,
    sanctioning_body TEXT NOT NULL DEFAULT 'ARBA',
    contact_person TEXT NOT NULL DEFAULT '',
    role_title TEXT NOT NULL DEFAULT '',
    email TEXT NOT NULL DEFAULT '',
    phone TEXT NOT NULL DEFAULT '',
    city_state TEXT NOT NULL DEFAULT '',
    venue_name TEXT NOT NULL DEFAULT '',
    notes TEXT NOT NULL DEFAULT '',
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );

  CREATE INDEX IF NOT EXISTS idx_judge_clubs_species ON judge_clubs(species);

  CREATE TABLE IF NOT EXISTS judge_assignments (
    id TEXT PRIMARY KEY NOT NULL,
    species TEXT NOT NULL,
    show_name TEXT NOT NULL,
    club_id TEXT NOT NULL DEFAULT '',
    club_name TEXT NOT NULL DEFAULT '',
    sanctioning_body TEXT NOT NULL DEFAULT 'ARBA',
    show_date_iso TEXT NOT NULL,
    end_date_iso TEXT NOT NULL DEFAULT '',
    location TEXT NOT NULL DEFAULT '',
    venue_address TEXT NOT NULL DEFAULT '',
    assignment_role TEXT NOT NULL DEFAULT '',
    breeds_assigned TEXT NOT NULL DEFAULT '',
    bid_status TEXT NOT NULL DEFAULT 'Bid Submitted',
    bid_submitted_date_iso TEXT NOT NULL DEFAULT '',
    bid_response_due_iso TEXT NOT NULL DEFAULT '',
    contract_status TEXT NOT NULL DEFAULT 'Not Sent',
    contract_number TEXT NOT NULL DEFAULT '',
    contract_signed_date_iso TEXT NOT NULL DEFAULT '',
    judging_fee_cents INTEGER NOT NULL DEFAULT 0,
    per_diem_cents INTEGER NOT NULL DEFAULT 0,
    hotel_provided INTEGER NOT NULL DEFAULT 0,
    mileage_reimbursement_rate_cents INTEGER NOT NULL DEFAULT 70,
    estimated_miles REAL NOT NULL DEFAULT 0,
    actual_miles REAL NOT NULL DEFAULT 0,
    linked_mileage_log_id TEXT NOT NULL DEFAULT '',
    fee_paid INTEGER NOT NULL DEFAULT 0,
    fee_paid_date_iso TEXT NOT NULL DEFAULT '',
    contract_terms_summary TEXT NOT NULL DEFAULT '',
    notes TEXT NOT NULL DEFAULT '',
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );

  CREATE INDEX IF NOT EXISTS idx_judge_assignments_species ON judge_assignments(species);
  CREATE INDEX IF NOT EXISTS idx_judge_assignments_date ON judge_assignments(show_date_iso);

  CREATE TABLE IF NOT EXISTS judge_expenses (
    id TEXT PRIMARY KEY NOT NULL,
    species TEXT NOT NULL,
    assignment_id TEXT NOT NULL DEFAULT '',
    date_iso TEXT NOT NULL,
    category TEXT NOT NULL DEFAULT 'Other',
    description TEXT NOT NULL,
    vendor TEXT NOT NULL DEFAULT '',
    amount_cents INTEGER NOT NULL DEFAULT 0,
    reimbursable INTEGER NOT NULL DEFAULT 1,
    reimbursed INTEGER NOT NULL DEFAULT 0,
    reimbursed_date_iso TEXT NOT NULL DEFAULT '',
    tax_deductible INTEGER NOT NULL DEFAULT 1,
    notes TEXT NOT NULL DEFAULT '',
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );

  CREATE INDEX IF NOT EXISTS idx_judge_expenses_species ON judge_expenses(species);
  CREATE INDEX IF NOT EXISTS idx_judge_expenses_date ON judge_expenses(date_iso);
  CREATE INDEX IF NOT EXISTS idx_judge_expenses_assignment ON judge_expenses(assignment_id);
`;function On(e,t){e.run(`BEGIN TRANSACTION;`);try{t(e),e.run(`COMMIT;`)}catch(t){try{e.run(`ROLLBACK;`)}catch(e){}throw t}}function kn(e,t,n){t.length!==0&&On(e,e=>{for(let r of t)n(e,r)})}function An(e,t,n){t.length!==0&&On(e,e=>{for(let r of t)for(let t of n(r))e.run(t,[r])})}var Z={};function jn(e){Z={...Z,...e}}var Q=null;function Mn(e,t){return Q=null,t==null||t(null),()=>{}}async function Nn(){var e;throw(e=Z.onDiagnosticEvent)==null||e.call(Z,{level:`info`,category:`runtime`,message:`Corrective action: Direct Google Calendar sign-in unavailable (Firebase removed) — use offline .ICS export or calendar web links`}),Error(`Direct Google Calendar sign-in is disabled (Firebase removed). Use offline .ICS export or browser calendar links instead.`)}async function Pn(){Q=null}function Fn(){return Q}async function In(e){var t,n,r;let i=await fetch(`https://www.googleapis.com/calendar/v3/users/me/calendarList?minAccessRole=writer`,{headers:{Authorization:`Bearer ${e}`}});if((t=Z.onServerDateHeader)==null||t.call(Z,(n=i.headers)==null||(r=n.get)==null?void 0:r.call(n,`date`)),i.status===401||i.status===403)throw Q=null,Error(`GOOGLE_AUTH_EXPIRED`);if(!i.ok)throw Error(`Could not load Google calendars (${i.status}).`);let a=await i.json();return(Array.isArray(a.items)?a.items:[]).filter(e=>typeof e.id==`string`&&e.id.length>0).map(e=>({id:e.id,summary:e.summary||(e.primary?`Primary Calendar`:e.id),primary:!!e.primary,timeZone:e.timeZone}))}async function Ln(e){let{accessToken:t,calendarId:n,tasks:r,config:i,calendarLabel:a,buildPayload:o}=e,s=typeof Intl<`u`&&Intl.DateTimeFormat().resolvedOptions().timeZone||`UTC`,c=r.filter(e=>/^\d{4}-\d{2}-\d{2}$/.test(e.dueDateIso||``)),l=0,u=0,d=[],f=!1,p,m=encodeURIComponent(n||`primary`);for(let e of c){let n=o(e,i,a,s);if(n)try{var h,g,_;let e=await fetch(`https://www.googleapis.com/calendar/v3/calendars/${m}/events`,{method:`POST`,headers:{Authorization:`Bearer ${t}`,"Content-Type":`application/json`},body:JSON.stringify(n)});if((h=Z.onServerDateHeader)==null||h.call(Z,(g=e.headers)==null||(_=g.get)==null?void 0:_.call(g,`date`)),e.status===409&&n.id){var v,y,b;e=await fetch(`https://www.googleapis.com/calendar/v3/calendars/${m}/events/${encodeURIComponent(n.id)}`,{method:`PUT`,headers:{Authorization:`Bearer ${t}`,"Content-Type":`application/json`},body:JSON.stringify(n)}),(v=Z.onServerDateHeader)==null||v.call(Z,(y=e.headers)==null||(b=y.get)==null?void 0:b.call(y,`date`))}if(e.status===401||e.status===403){Q=null,f=!0,u+=c.length-l-u,p=`Google Calendar session expired. Please sign in again.`;break}if(!e.ok){u+=1,p=`Google Calendar returned status ${e.status}.`;continue}let r=await e.json();l+=1,r.htmlLink&&d.push(r.htmlLink)}catch(e){u+=c.length-l-u,p=e instanceof Error?e.message:`Network connection failed.`;break}}return{createdCount:l,failedCount:u,htmlLinks:d,authExpired:f,errorMessage:p}}var $=null,Rn=!1;function zn(e={}){return Qe({nativeBridgeKey:`pedigreeNative`,...e})}function Bn(e={}){var t,n;let r=(t=e.bridge)==null?zn():t;return fe((n=e.nativeBridge)==null?de:n,r)}function Vn(t){var n;let s=(n=t==null?$:t)==null?Bn():n;$=s,Ne({reloadSessionKey:`pedigree_chunk_reload_ts`,pendingBootSessionKey:`pedigree_pending_boot_ts`,onDiagnosticEvent:e=>o(e),onCleanSessionExit:()=>d(),onReactCrash:(t,n)=>e(t,n)}),Ee({isNativeWrapper:()=>s.getCapabilities().hasNativeBridge,exportOrShareBinary:e=>s.exportBinary(e)}),De({onDiagnosticEvent:e=>o(e),acquireForegroundTransferLease:()=>u(),isIosBrowser:()=>Ce(),isStandalonePwa:()=>ye(),opfsTemp:{isSupported:()=>r(),markActive:e=>i(e),unmarkActive:e=>l(e),readAsBlob:e=>ge(e),remove:e=>a(e),write:(e,t,n,r)=>he(e,t,n,r),writeStreamed:(e,t,n,r)=>me(e,t,n,r)}}),jn({onDiagnosticEvent:e=>o(e),onServerDateHeader:e=>be(e)}),Se(s);let c=s.getCapabilities();return c.requiresIosStorageBridge&&c.hasNativeBridge&&s.invokeStorageBridge?pe(new rt(s,`pedigree_ideas`)):pe(null),Rn=!0,s}function Hn(){if(!$||!Rn){var e;return Vn((e=$)==null?void 0:e)}return $}function Un(e={}){var t;if(e.backingStore)return new B(void 0,e.backingStore);let n=(t=e.bridge)==null?Hn():t,r=n.getCapabilities();if(r.requiresIosStorageBridge&&r.hasNativeBridge&&n.invokeStorageBridge){let t=new rt(n,e.namespace||`pedigree_db`);return new B(void 0,t)}return new B}export{et as $,Wt as A,Ft as B,kt as C,Vt as D,jt as E,At as F,ft as G,ut as H,Ct as I,gt as J,X as K,Ot as L,Bt as M,Pt as N,Ut as O,St as P,ct as Q,Lt as R,Et as S,Mt as T,J as U,pt as V,dt as W,bt as X,yt as Y,lt as Z,En as _,Mn as a,wt as b,Nn as c,On as d,kn as f,Cn as g,wn as h,Fn as i,Nt as j,Ht as k,Pn as l,Tn as m,Hn as n,In as o,Dn as p,ht as q,Vn as r,Ln as s,Un as t,An as u,Tt as v,It as w,Dt as x,Rt as y,zt as z};