const FONT = 'DM Sans';
const MAX_WAIT_MS = 400;

/** Resolves once the brand font can be drawn, or after a short wait, so the name never changes font mid-splash. */
export function whenBrandFontReady() {
  if (!document.fonts) return Promise.resolve();
  let poll;
  const loaded = new Promise((resolve) => {
    // The font stylesheet itself loads late (see index.html), so wait for its faces to appear first
    const check = () => {
      if (![...document.fonts].some((face) => face.family.includes(FONT))) return;
      clearInterval(poll);
      Promise.all([
        document.fonts.load(`700 36px "${FONT}"`),
        document.fonts.load(`500 16px "${FONT}"`),
      ]).then(resolve, resolve);
    };
    poll = setInterval(check, 30);
    check();
  });
  const timeout = new Promise((resolve) => setTimeout(resolve, MAX_WAIT_MS));
  return Promise.race([loaded, timeout]).finally(() => clearInterval(poll));
}
