/**
 * Setup for the end-to-end suite.
 *
 * Deliberately smaller than `test/setup.ts`: the unit suite wipes `document.body`
 * after every test, which would tear down the single app instance the flow is
 * driving. Here the DOM is mounted once in `beforeAll` and the tests navigate it
 * the way a user would.
 */

if (!window.matchMedia) {
  window.matchMedia = ((query: string) => ({
    matches: false,
    media: query,
    onchange: null,
    addListener: () => undefined,
    removeListener: () => undefined,
    addEventListener: () => undefined,
    removeEventListener: () => undefined,
    dispatchEvent: () => false,
  })) as unknown as typeof window.matchMedia
}
