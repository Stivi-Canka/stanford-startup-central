import { PageShell } from "@/components/page-shell";

// Sign in, sign up, password and confirmation pages share the hero's sky (night
// or golden hour) with palms swaying at the edges, without the buildings, so the
// form stays the focus. The site header and footer come with the page shell.
export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return <PageShell palms>{children}</PageShell>;
}
