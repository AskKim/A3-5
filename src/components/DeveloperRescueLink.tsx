import { routeHrefFor } from '@domain/routePaths';

/** Link from any rescue/recovery screen to the Developer page, where the help tools live. */
export function DeveloperRescueLink() {
  return (
    <p className="text-xs">
      <a
        href={routeHrefFor('development', import.meta.env.BASE_URL || '/')}
        className="underline font-semibold inline-flex min-h-11 items-center"
      >
        Open the Developer page
      </a>{' '}
      — it stays on your device, and help tools live there.
    </p>
  );
}
