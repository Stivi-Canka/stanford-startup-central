import "server-only";

import { updateTag } from "next/cache";

// Cache tag for the public events reads (lib/events-data.ts). Admin writes to
// events call invalidateEvents() so /events updates at once.
export const EVENTS_TAG = "events";

/** Expire the cached public event reads. Server Actions only (updateTag). */
export function invalidateEvents() {
  updateTag(EVENTS_TAG);
}
