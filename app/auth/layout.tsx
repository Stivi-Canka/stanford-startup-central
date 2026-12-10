import { PageShell } from "@/components/page-shell";

// Sign in, sign up, password and confirmation pages: one centred column on the
// sheet, like every page but the homepage (DESIGN.md §6.17). Each page brings
// its heading and form (components/auth/auth-card.tsx).
export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <PageShell>
      <main className="flex flex-1 flex-col sm:pt-[6vh]">{children}</main>
    </PageShell>
  );
}
