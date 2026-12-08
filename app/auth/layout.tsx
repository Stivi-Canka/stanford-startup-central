import { PageShell } from "@/components/page-shell";

// Sign in, sign up, password and confirmation pages share the hero's sky (night
// or golden hour) with palms swaying at the edges and, by day, gulls, without
// the buildings, so the form card stays the focus. No footer on these pages.
// Each page renders one card (components/auth/auth-card.tsx).
export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <PageShell palms footer={false}>
      <main className="flex flex-1 items-start justify-center px-5 pb-24 pt-6 sm:items-center sm:px-8 sm:py-12">
        {children}
      </main>
    </PageShell>
  );
}
