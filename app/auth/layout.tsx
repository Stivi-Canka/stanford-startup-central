import { PageShell } from "@/components/page-shell";

// Sign in, sign up, password and confirmation pages are on the Scene (DESIGN.md
// §1): the hero's sky (night or golden hour) with palms swaying at the edges
// and, by day, gulls, without the buildings. Each page lays one paper card on
// it (components/auth/auth-card.tsx). No footer on these pages.
export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <PageShell edition="scene" palms footer={false}>
      <main className="flex flex-1 items-start justify-center px-5 pb-24 pt-6 sm:items-center sm:px-8 sm:py-12">
        {children}
      </main>
    </PageShell>
  );
}
