// Thin layout: each auth route renders its own top-level <CardPage> so
// navigating between auth pages fires <PageForm form="card" /> and cross-fades
// the `card` <ViewTransition> cleanly over the persistent sky backdrop (DESIGN.md §8).
export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return children;
}
