import { PageSky } from "@/components/page-sky/page-sky";
import { SKY_PAGE } from "@/components/page-sky/styles";
import { SkyModeToggle } from "@/components/sky-mode-toggle";
import Link from "next/link";

// Sign in, sign up, password and confirmation pages share the hero's sky (night
// or golden hour) with palms swaying at the edges, without the buildings, so the
// form stays the focus.
export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className={SKY_PAGE}>
      <PageSky palms className="fixed inset-0 -z-10 h-full w-full" />
      <header className="absolute inset-x-0 top-0 flex h-16 items-center justify-between gap-3 px-5 sm:px-8">
        <Link href="/" className="text-sm font-semibold text-white/90 hover:text-white">
          Stanford Startup Central
        </Link>
        <SkyModeToggle />
      </header>
      {children}
    </div>
  );
}
