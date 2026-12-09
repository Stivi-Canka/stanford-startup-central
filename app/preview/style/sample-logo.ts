// TEMPORARY (design-v2 style tile): a made-up logo, so the tile shows the logo
// frame (a startup's own colours over a blurred copy of itself) next to emblems.

const SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96"><rect width="96" height="96" rx="20" fill="#1f4e5f"/><circle cx="44" cy="44" r="22" fill="none" stroke="#f4f1e8" stroke-width="9"/><path d="M58 58 L74 74" stroke="#f2b84b" stroke-width="10" stroke-linecap="round"/></svg>`;

export const SAMPLE_LOGO = `data:image/svg+xml;utf8,${encodeURIComponent(SVG)}`;

/** Which sample startup shows the logo. */
export const LOGO_SLUG = "quad-compute";
