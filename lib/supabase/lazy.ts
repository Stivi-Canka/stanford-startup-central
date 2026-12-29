/**
 * The browser client, downloaded the first time it's needed. It's the largest
 * script on the auth and settings pages and nothing uses it before a form is
 * sent, so pages open without it. Call `warmClient` when someone starts typing.
 */
export async function loadClient() {
  const { createClient } = await import("./client");
  return createClient();
}

/** Start the download early. A failure here is reported by the `loadClient` that needs it. */
export function warmClient() {
  import("./client").catch(() => {});
}
