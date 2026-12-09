/** The id of a dossier's name heading, so its dialog can use aria-labelledby. */
export const dossierTitleId = (variant: "page" | "overlay", slug: string) => `dossier-${variant}-${slug}`;
