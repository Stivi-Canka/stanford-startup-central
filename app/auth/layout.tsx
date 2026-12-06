import { NightSky } from "@/components/night-sky/night-sky";
import { NIGHT_PAGE } from "@/components/night-sky/styles";
import Link from "next/link";

// Sign in, sign up, password and confirmation pages share the hero's night sky,
// without the buildings, so the form stays the focus.
export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className={NIGHT_PAGE}>
      <NightSky className="fixed inset-0 -z-10 h-full w-full" />
      <header className="absolute inset-x-0 top-0 flex h-16 items-center px-5 sm:px-8">
        <Link href="/" className="text-sm font-semibold text-white/90 hover:text-white">
          Stanford Startup Central
        </Link>
      </header>
      {children}
    </div>
  );
}
