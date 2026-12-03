import { describe, expect, it } from 'vitest';
import {
  isRouteLandingPath,
  normalizeRouteBase,
  routeHrefFor,
  routeNameFromPathname,
} from '../routePaths';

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
