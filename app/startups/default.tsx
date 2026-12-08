import { notFound } from "next/navigation";

// The `children` slot's fallback when Next.js can't recover it after a full
// page load. Every /startups URL matches a page, so this is only a guard; it
// keeps the built-in behaviour (a 404). Next.js 16 asks for explicit defaults.
export default function StartupsDefault() {
  notFound();
}
