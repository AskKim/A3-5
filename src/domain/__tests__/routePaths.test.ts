import { describe, expect, it } from 'vitest';
import {
  isRouteLandingPath,
  legacyRouteSegments,
  normalizeRouteBase,
  routeHrefFor,
  routeNameFromPathname,
  routeSlugFor,
} from '../routePaths';

describe('routePaths — a published address that differs from the route name', () => {
  it('publishes Import / Export at the lowercase address', () => {
    expect(routeHrefFor('importExport', '/')).toBe('/import-export/');
    expect(routeHrefFor('importExport', '/A3-5/')).toBe('/A3-5/import-export/');
    expect(routeSlugFor('importExport')).toBe('import-export');
  });

  it('opens the same screen from the address it used to live at', () => {
    expect(routeNameFromPathname('/import-export/', '/')).toBe('importExport');
    expect(routeNameFromPathname('/importExport/', '/')).toBe('importExport');
  });

  it('leaves every other screen on its own name', () => {
    expect(routeSlugFor('herd')).toBe('herd');
    expect(routeHrefFor('herd', '/')).toBe('/herd/');
    expect(routeNameFromPathname('/herd/', '/')).toBe('herd');
  });

  it('names the legacy segment a prerender has to keep serving', () => {
    expect(legacyRouteSegments()).toEqual([{ name: 'importExport', legacy: 'importExport' }]);
  });

  it('publishes Shows and E-Legs at their own addresses so a reload returns to them', () => {
    expect(routeHrefFor('shows', '/')).toBe('/shows/');
    expect(routeNameFromPathname('/shows/', '/')).toBe('shows');
    expect(routeHrefFor('e-legs', '/')).toBe('/e-legs/');
    expect(routeNameFromPathname('/e-legs/', '/')).toBe('e-legs');
  });
});

describe('routePaths — addresses that the build and the app agree on', () => {
  it('names the landing page for `home`, never a page the build does not emit', () => {
    expect(routeHrefFor('home', '/')).toBe('/');
    expect(routeHrefFor('home', '/A3-5/')).toBe('/A3-5/');
    expect(routeHrefFor('/home/', './')).toBe('/');
    expect(routeNameFromPathname('/home/', '/')).toBe(null);
  });

  it('round-trips a deep-linkable screen on a subpath deployment', () => {
    expect(routeHrefFor('herd', '/A3-5')).toBe('/A3-5/herd/');
    expect(routeNameFromPathname('/A3-5/herd/', '/A3-5/')).toBe('herd');
    expect(routeNameFromPathname('/A3-5/herd/animal-1', '/A3-5/')).toBe(null);
    expect(routeNameFromPathname('/A3-5/not-a-screen/', '/A3-5/')).toBe(null);
  });

  it('collapses every deployment-base spelling and recognises the landing path', () => {
    expect(normalizeRouteBase('')).toBe('/');
    expect(normalizeRouteBase('./')).toBe('/');
    expect(normalizeRouteBase('Pedigree')).toBe('/Pedigree/');
    expect(isRouteLandingPath('/', '/')).toBe(true);
    expect(isRouteLandingPath('/A3-5', '/A3-5/')).toBe(true);
    expect(isRouteLandingPath('/A3-5/herd/', '/A3-5/')).toBe(false);
  });
});
