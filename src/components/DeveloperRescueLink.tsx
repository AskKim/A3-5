import { routeHrefFor } from '@domain/routePaths';

/** Link from any rescue/recovery screen to the Developer page, where the help tools live. */
export function DeveloperRescueLink() {
  const base = import.meta.env.BASE_URL || '/';
  return (
    <p className="text-xs space-y-1">
      <span>
        <a
          href={routeHrefFor('development', base)}
          className="underline font-semibold inline-flex min-h-11 items-center"
        >
          Open the Developer page
        </a>{' '}
        — it stays on your device, and help tools live there.
      </span>
      <br />
      <span>
        <a
          href={`${routeHrefFor('home', base)}?safe=1`}
          className="underline font-semibold inline-flex min-h-11 items-center"
        >
          Open in Read-Only Safe Mode
        </a>{' '}
        — saves are off while you browse and export.
      </span>
    </p>
  );
}
