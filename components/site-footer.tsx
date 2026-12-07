import { cn } from "@/lib/utils";

/** The footer on every page. */
export function SiteFooter({ className }: { className?: string }) {
  return (
    <footer className={cn("border-t border-white/10 bg-[#04060b]/80 text-zinc-400 backdrop-blur-sm", className)}>
      <p className="mx-auto max-w-6xl px-5 py-8 text-xs sm:px-8">
        A student-led project of Stanford Founders Club. Not an official Stanford University website.
      </p>
    </footer>
  );
}
