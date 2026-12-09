"use client";

import { Check, CircleUser, Link2, Menu as MenuIcon, Moon, Plus, Search, X } from "lucide-react";
import { useState } from "react";
import {
  resultLine,
  SECTOR_OPTIONS,
  SORT_OPTIONS,
  STAGE_OPTIONS,
  useSampleCatalogue,
  type CatalogueSort,
} from "@/app/preview/_shared/use-catalogue";
import { SAMPLE_STARTUPS, type SampleStartup } from "@/app/preview/_shared/sample";
import { Button, buttonClass } from "@/components/paper/button";
import { PaperDialog } from "@/components/paper/dialog";
import { Dossier } from "@/components/paper/dossier";
import { EmptyState } from "@/components/paper/empty";
import { INPUT } from "@/components/paper/field";
import { StartupFolder } from "@/components/paper/folder";
import { accountButtonClass, HEADER_ROW, menuToggleClass, navLinkClass, siteNameClass, type HeaderTone } from "@/components/paper/header";
import {
  Menu,
  MenuButton,
  MenuContent,
  MenuItem,
  MenuRadioGroup,
  MenuRadioItem,
  MenuSeparator,
  MenuTrigger,
} from "@/components/paper/menu";
import { RaisingToggle } from "@/components/paper/toggle";
import { META, PAGE, READOUT } from "@/components/paper/tokens";
import type { Sector, Stage } from "@/lib/startups";
import { cn } from "@/lib/utils";
import { LOGO_SLUG, SAMPLE_LOGO } from "./sample-logo";

// TEMPORARY (design-v2 style tile): the catalogue in the new system on the
// six sample startups. The filters work in the browser; a folder opens its
// dossier in the paper dialog (the real catalogue routes to /startups/<slug>).

/** The header as it will look (static here; the real one reads the session). */
export function HeaderPreview({ tone = "paper", signedIn = false }: { tone?: HeaderTone; signedIn?: boolean }) {
  const scene = tone === "scene";
  return (
    <header className="relative z-20">
      <div className={HEADER_ROW}>
        <a href="#top" className={siteNameClass(tone)}>
          Stanford Startup Central
        </a>
        <nav aria-label={scene ? "Main (Scene sample)" : signedIn ? "Main (signed in sample)" : "Main"} className="flex items-center">
          <ul className="flex items-center gap-1 max-sm:hidden">
            {scene && (
              <li className="mr-1.5">
                <button type="button" className={accountButtonClass("scene")}>
                  <Moon aria-hidden="true" strokeWidth={1.5} />
                  <span className="sr-only">Switch to golden hour</span>
                </button>
              </li>
            )}
            <li>
              <a href="#top" aria-current={scene ? undefined : "page"} className={navLinkClass(tone, !scene)}>
                Browse startups
              </a>
            </li>
            {signedIn ? (
              <>
                <li>
                  <a href="#dashboard" className={navLinkClass(tone)}>
                    Dashboard
                  </a>
                </li>
                <li className="ml-1.5">
                  <Menu>
                    <MenuTrigger className={accountButtonClass(tone)}>
                      <CircleUser aria-hidden="true" strokeWidth={1.5} />
                      <span className="sr-only">Account</span>
                    </MenuTrigger>
                    <MenuContent align="end">
                      <MenuItem>Dashboard</MenuItem>
                      <MenuItem>Settings</MenuItem>
                      <MenuSeparator />
                      <MenuItem>Sign out</MenuItem>
                    </MenuContent>
                  </Menu>
                </li>
              </>
            ) : (
              <li className="ml-1.5">
                <a href="#forms" className={buttonClass({ variant: "secondary", size: "sm", scene })}>
                  Sign in
                </a>
              </li>
            )}
          </ul>
          <button type="button" className={cn(menuToggleClass(tone), "sm:hidden")}>
            <MenuIcon aria-hidden="true" strokeWidth={1.5} />
            <span className="sr-only">Menu</span>
          </button>
        </nav>
      </div>
    </header>
  );
}

function CopyLinkButton() {
  return (
    <Button variant="quiet" size="sm">
      <Link2 aria-hidden="true" strokeWidth={1.5} />
      Copy link
    </Button>
  );
}

/** The dossier's actions: Follow (primary) and Copy link (quiet). */
export function SampleActions() {
  const [following, setFollowing] = useState(false);
  return (
    <>
      <Button variant={following ? "secondary" : "primary"} size="sm" aria-pressed={following} onClick={() => setFollowing(!following)}>
        {following ? <Check aria-hidden="true" strokeWidth={1.5} /> : <Plus aria-hidden="true" strokeWidth={1.5} />}
        {following ? "Following" : "Follow"}
      </Button>
      <CopyLinkButton />
    </>
  );
}

export function SampleDossier({
  startup,
  headingId,
  headingLevel,
  className,
}: {
  startup: SampleStartup;
  headingId: string;
  headingLevel?: "h1" | "h2";
  className?: string;
}) {
  return (
    <Dossier
      startup={startup}
      updates={startup.updates}
      actions={<SampleActions />}
      headingId={headingId}
      headingLevel={headingLevel}
      logoSrc={startup.slug === LOGO_SLUG ? SAMPLE_LOGO : null}
      className={className}
    />
  );
}

export function CatalogueDemo() {
  const c = useSampleCatalogue();
  const [open, setOpen] = useState<SampleStartup | null>(null);
  const raisingCount = SAMPLE_STARTUPS.filter((s) => s.raising === true).length;
  const sectorName = SECTOR_OPTIONS.find((o) => o.value === c.sector)?.label ?? "All";
  const stageName = STAGE_OPTIONS.find((o) => o.value === c.stage)?.label ?? "Any";
  const sortName = SORT_OPTIONS.find((o) => o.value === c.sort)?.label ?? "Newest";

  return (
    <>
      <HeaderPreview />
      <main id="top" className={cn(PAGE, "pb-16 pt-6 sm:pt-10")}>
        <div className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
          <div className="min-w-0">
            <h1 className={READOUT}>Startups</h1>
            <p className="mt-4 flex flex-wrap items-center gap-x-6 gap-y-1 font-mono text-[13px] leading-5 text-ink-3">
              <span className="inline-flex items-center gap-2">
                <span aria-hidden="true" className="h-[7px] w-[7px] rounded-full bg-gold" />
                {raisingCount} raising
              </span>
              <span>12 updates in the last 30 days</span>
            </p>
          </div>
          <a href="#editor" className={buttonClass({ variant: "secondary", className: "self-start sm:self-auto" })}>
            <Plus aria-hidden="true" strokeWidth={1.5} />
            Add your startup
          </a>
        </div>

        {/* The one quiet filter row. */}
        <div role="search" className="mt-10 flex flex-col gap-3 lg:flex-row lg:items-center">
          <div className="relative w-full lg:max-w-[420px]">
            <Search aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-3" strokeWidth={1.5} />
            <input
              type="search"
              value={c.q}
              onChange={(event) => c.setQ(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Escape") c.setQ("");
              }}
              placeholder="Search startups"
              aria-label="Search startups"
              className={cn(INPUT, "pl-9 pr-10 [&::-webkit-search-cancel-button]:hidden")}
            />
            {c.q && (
              <button
                type="button"
                onClick={() => c.setQ("")}
                className={buttonClass({ variant: "quiet", size: "icon", className: "absolute right-0.5 top-1/2 h-9 w-9 -translate-y-1/2 [&_svg]:size-4" })}
              >
                <X aria-hidden="true" strokeWidth={1.5} />
                <span className="sr-only">Clear search</span>
              </button>
            )}
          </div>
          <div className="-mx-5 flex flex-1 items-center gap-2 overflow-x-auto px-5 pb-1 sm:-mx-8 sm:px-8 lg:mx-0 lg:overflow-visible lg:px-0 lg:pb-0">
            <Menu>
              <MenuTrigger asChild>
                <MenuButton name="Sector" value={sectorName} />
              </MenuTrigger>
              <MenuContent>
                <MenuRadioGroup value={c.sector} onValueChange={(v) => c.setSector(v as Sector | "")}>
                  <MenuRadioItem value="">All sectors</MenuRadioItem>
                  <MenuSeparator />
                  {SECTOR_OPTIONS.map((o) => (
                    <MenuRadioItem key={o.value} value={o.value}>
                      {o.label}
                    </MenuRadioItem>
                  ))}
                </MenuRadioGroup>
              </MenuContent>
            </Menu>
            <Menu>
              <MenuTrigger asChild>
                <MenuButton name="Stage" value={stageName} />
              </MenuTrigger>
              <MenuContent>
                <MenuRadioGroup value={c.stage} onValueChange={(v) => c.setStage(v as Stage | "")}>
                  <MenuRadioItem value="">Any stage</MenuRadioItem>
                  <MenuSeparator />
                  {STAGE_OPTIONS.map((o) => (
                    <MenuRadioItem key={o.value} value={o.value}>
                      {o.label}
                    </MenuRadioItem>
                  ))}
                </MenuRadioGroup>
              </MenuContent>
            </Menu>
            <RaisingToggle pressed={c.raising} onPressedChange={c.setRaising} />
          </div>
        </div>
        {/* The count on the left, the sort on the right. */}
        <div className="mt-3 flex min-h-10 items-center gap-3">
          <p aria-live="polite" className={META}>
            {resultLine(c)}
          </p>
          {c.active && (
            <Button variant="quiet" size="xs" onClick={c.clear}>
              Clear filters
            </Button>
          )}
          <div className="-mr-2.5 ml-auto">
            <Menu>
              <MenuTrigger asChild>
                <MenuButton quiet name="Sort" value={sortName} className="text-sm" />
              </MenuTrigger>
              <MenuContent align="end">
                <MenuRadioGroup value={c.sort} onValueChange={(v) => c.setSort(v as CatalogueSort)}>
                  {SORT_OPTIONS.map((o) => (
                    <MenuRadioItem key={o.value} value={o.value}>
                      {o.label}
                    </MenuRadioItem>
                  ))}
                </MenuRadioGroup>
              </MenuContent>
            </Menu>
          </div>
        </div>

        {c.results.length === 0 ? (
          <EmptyState
            art="folder"
            className="mt-6"
            message="No startups match."
            action={
              <Button variant="secondary" onClick={c.clear}>
                Clear filters
              </Button>
            }
          />
        ) : (
          <ul
            className="mt-4 grid gap-x-8 gap-y-10 sm:grid-cols-2 lg:grid-cols-3"
            onClickCapture={(event) => {
              const link = event.target instanceof Element ? event.target.closest<HTMLElement>("[data-folder-link]") : null;
              if (!link) return;
              event.preventDefault();
              setOpen(SAMPLE_STARTUPS.find((s) => s.slug === link.dataset.folderLink) ?? null);
            }}
          >
            {c.results.map((startup, index) => (
              <li key={startup.id}>
                <StartupFolder
                  startup={startup}
                  index={index}
                  priority={index < 3}
                  logoSrc={startup.slug === LOGO_SLUG ? SAMPLE_LOGO : null}
                />
              </li>
            ))}
          </ul>
        )}
      </main>

      <PaperDialog open={open !== null} onClose={() => setOpen(null)} labelledBy="overlay-dossier-title">
        {open && (
          <SampleDossier
            startup={open}
            headingId="overlay-dossier-title"
            className="max-sm:min-h-svh max-sm:rounded-none max-sm:shadow-none"
          />
        )}
      </PaperDialog>
    </>
  );
}
