// Vite builds public assets to /assets; the bundled local server maps the same route.
export const asset=name=>new URL(`./assets/${name}`,document.baseURI).href;
