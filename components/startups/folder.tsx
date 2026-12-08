import Link from "next/link";
import { StartupEmblem } from "@/components/startups/emblem";
import { stageLabel, startupHref, type FolderStartup } from "@/lib/startups";
import { cn } from "@/lib/utils";

// INTERFACE OWNED BY THE INTEGRATOR; IMPLEMENTATION OWNED BY WORKSTREAM C (catalogue).
// Keep the exported names and props stable: the founder dashboard renders this
// as the live preview of a startup being edited.

export type StartupFolderProps = {
  startup: FolderStartup;
  /**
   * Where the folder leads (default: the startup's dossier, which the
   * catalogue intercepts into an overlay). null renders a non-interactive
   * folder, for previews.
   */
  href?: string | null;
  /** Position in the grid, used to vary the index tab's offset. */
  index?: number;
  /** Load the logo eagerly (the first row). */
  priority?: boolean;
  className?: string;
};

/** A closed folder in the catalogue (DESIGN.md §1.5). Placeholder until workstream C lands. */
export function StartupFolder({ startup, href, priority, className }: StartupFolderProps) {
  const link = href === undefined ? startupHref(startup.slug) : href;
  const body = (
    <>
      <StartupEmblem id={startup.id} name={startup.name} logoPath={startup.logo_path} size={56} priority={priority} />
      <span className="mt-3 block font-semibold">{startup.name}</span>
      <span className="mt-1 block text-sm text-zinc-300">{startup.one_liner}</span>
      {stageLabel(startup.stage) && <span className="mt-2 block text-xs text-zinc-400">{stageLabel(startup.stage)}</span>}
    </>
  );
  return link ? (
    <Link href={link} className={cn("block rounded-md border border-white/10 bg-[#0f1116] p-5", className)}>
      {body}
    </Link>
  ) : (
    <div className={cn("block rounded-md border border-white/10 bg-[#0f1116] p-5", className)}>{body}</div>
  );
}
