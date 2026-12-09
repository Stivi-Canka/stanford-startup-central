import { CopyLinkButton } from "@/components/catalogue/copy-link";
import { DossierFollow } from "@/components/catalogue/dossier-follow";
import type { DossierStartup } from "@/components/paper/dossier";
import { startupHref } from "@/lib/startups";

/** The dossier's actions: Follow (investors; a sign-in link for visitors) and Copy link. */
export function DossierActions({ startup }: { startup: DossierStartup & { name: string } }) {
  return (
    <>
      <DossierFollow startup={startup} />
      <CopyLinkButton path={startupHref(startup.slug)} />
    </>
  );
}
