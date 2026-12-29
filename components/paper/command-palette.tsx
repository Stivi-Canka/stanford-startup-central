"use client";

import {
  BriefcaseBusiness,
  CalendarDays,
  Compass,
  CornerDownLeft,
  Home,
  LayoutDashboard,
  Search,
  Settings,
  Shield,
  UserRound,
  X,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import { EASE_IN, EASE_OUT, prefersReducedMotion, useModalDialog } from "@/components/nav/dialog";
import { catalogueHref, normalizeQuery } from "@/lib/catalogue";
import { stageLabel, startupHref } from "@/lib/startups";
import { cn } from "@/lib/utils";
import { isPaletteShortcut } from "./command-palette-shortcut";
import { StartupMark } from "./mark";
import { StatusTag } from "./marks";
import { Skeleton } from "./skeleton";
import { EASE, FOCUS, META } from "./tokens";

// Command Palette (DESIGN.md §6.16): opened with Cmd+K (macOS) or Ctrl+K
// (Windows/Linux) from anywhere in the app. Strictly ignores bare `/` so the
// catalogue's `/` search shortcut stays untouched. Jumps to key pages and live
// searches listed startups via /api/search, with full keyboard navigation and
// route prefetching on hover or highlight.

type SearchStartup = {
  id: string;
  slug: string;
  name: string;
  one_liner: string;
  stage: string | null;
  sectors: string[];
  raising: boolean | null;
  logo_path: string | null;
};

type PageEntry = {
  id: string;
  label: string;
  detail: string;
  href: string;
  keywords: readonly string[];
  icon: typeof Home;
};

const PAGES: readonly PageEntry[] = [
  {
    id: "page-home",
    label: "Home",
    detail: "Campus overview",
    href: "/",
    keywords: ["landing", "stanford", "start"],
    icon: Home,
  },
  {
    id: "page-startups",
    label: "Browse startups",
    detail: "Startup directory",
    href: "/startups",
    keywords: ["catalogue", "directory", "companies", "explore"],
    icon: Compass,
  },
  {
    id: "page-roles",
    label: "Open roles",
    detail: "Jobs and internships",
    href: "/roles",
    keywords: ["jobs", "hiring", "internships", "careers", "apply", "work"],
    icon: BriefcaseBusiness,
  },
  {
    id: "page-events",
    label: "Events",
    detail: "Demo Days, dinners and panels",
    href: "/events",
    keywords: ["demo day", "dinner", "panel", "site visit", "apply", "club"],
    icon: CalendarDays,
  },
  {
    id: "page-dashboard",
    label: "Dashboard",
    detail: "Following, feed and startup",
    href: "/dashboard",
    keywords: ["following", "feed", "manage", "founder", "investor", "student"],
    icon: LayoutDashboard,
  },
  {
    id: "page-profile",
    label: "Profile",
    detail: "Role profile and resume",
    href: "/dashboard/profile",
    keywords: ["resume", "affiliation", "firm", "bio"],
    icon: UserRound,
  },
  {
    id: "page-settings",
    label: "Settings",
    detail: "Account, roles and privacy",
    href: "/dashboard/account",
    keywords: ["account", "password", "role", "type", "delete"],
    icon: Settings,
  },
  {
    id: "page-privacy",
    label: "Privacy",
    detail: "Data and visibility policy",
    href: "/privacy",
    keywords: ["policy", "data", "cookies"],
    icon: Shield,
  },
];

type PaletteItem =
  | { kind: "startup"; id: string; href: string; startup: SearchStartup }
  | { kind: "page"; id: string; href: string; page: PageEntry }
  | { kind: "catalogue-search"; id: string; href: string; query: string };

const NO_STARTUPS: SearchStartup[] = [];

function focusedElement() {
  return document.activeElement instanceof HTMLElement ? document.activeElement : null;
}

function matchesPage(page: PageEntry, query: string): boolean {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  if (words.length === 0) return true;
  const haystack = [page.label, page.detail, page.href, ...page.keywords].join(" ").toLowerCase();
  return words.every((word) => haystack.includes(word));
}

/** Mounts open: CommandPaletteShortcut renders it on the first press of the shortcut. */
export function CommandPalette() {
  const router = useRouter();
  const [open, setOpen] = useState(true);
  const [query, setQuery] = useState("");
  // The last answer and the search it answers.
  const [results, setResults] = useState({ query: "", startups: NO_STARTUPS });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [retryToken, setRetryToken] = useState(0);
  const [activeIndex, setActiveIndex] = useState(0);

  const inputRef = useRef<HTMLInputElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const scrimRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLElement | null>(focusedElement());
  const optionRefs = useRef<Map<string, HTMLButtonElement>>(new Map());
  const prefetchedRef = useRef<Set<string>>(new Set());

  const titleId = useId();
  const listboxId = useId();

  const close = useCallback(() => setOpen(false), []);

  const openRef = useRef(open);
  openRef.current = open;

  // Global Cmd+K / Ctrl+K listener. Strictly ignores `/` and all other keys.
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (isPaletteShortcut(event)) {
        event.preventDefault();
        if (openRef.current) {
          setOpen(false);
        } else {
          triggerRef.current = focusedElement();
          setQuery("");
          setActiveIndex(0);
          setError(null);
          setOpen(true);
        }
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const dialogRef = useModalDialog({
    open,
    onClose: close,
    returnFocus: () => triggerRef.current,
    onOpen: () => {
      const panel = panelRef.current;
      const scrim = scrimRef.current;
      inputRef.current?.focus({ preventScroll: true });
      if (!panel || !scrim) return;
      for (const el of [panel, scrim]) el.getAnimations().forEach((a) => a.cancel());
      if (prefersReducedMotion()) {
        panel.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 120 });
        scrim.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 120 });
        return;
      }
      scrim.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 160, easing: EASE_OUT });
      panel.animate(
        [
          { opacity: 0, transform: "translateY(-8px) scale(0.985)" },
          { opacity: 1, transform: "none" },
        ],
        { duration: 180, easing: EASE_OUT },
      );
    },
    exit: () => {
      const panel = panelRef.current;
      const scrim = scrimRef.current;
      if (!panel || !scrim) return null;
      const reduce = prefersReducedMotion();
      const duration = reduce ? 100 : 140;
      scrim.animate([{ opacity: 1 }, { opacity: 0 }], { duration, easing: EASE_IN, fill: "forwards" });
      return panel.animate(
        reduce
          ? [{ opacity: 1 }, { opacity: 0 }]
          : [
              { opacity: 1, transform: "none" },
              { opacity: 0, transform: "translateY(-4px) scale(0.99)" },
            ],
        { duration, easing: EASE_IN, fill: "forwards" },
      );
    },
  });

  // Live startup search via /api/search when open.
  const normalized = normalizeQuery(query);
  useEffect(() => {
    if (!open) return;
    const controller = new AbortController();
    const delay = normalized ? 140 : 0;

    setLoading(true);
    setError(null);

    const timer = window.setTimeout(async () => {
      try {
        const endpoint = normalized ? `/api/search?q=${encodeURIComponent(normalized)}` : "/api/search";
        const res = await fetch(endpoint, { signal: controller.signal });
        if (!res.ok) throw new Error("Search failed");
        const body = (await res.json()) as { startups?: SearchStartup[] };
        if (!controller.signal.aborted) {
          setResults({ query: normalized, startups: Array.isArray(body.startups) ? body.startups : NO_STARTUPS });
          setLoading(false);
        }
      } catch (err) {
        if (controller.signal.aborted || (err instanceof DOMException && err.name === "AbortError")) return;
        setResults({ query: normalized, startups: NO_STARTUPS });
        setError("Couldn't search startups.");
        setLoading(false);
      }
    }, delay);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [open, normalized, retryToken]);

  // Until the new answer arrives, only the startups on screen that still match
  // stay, so Enter never opens a result of an earlier search.
  const startups = useMemo(() => {
    if (results.query === normalized) return results.startups;
    if (!normalized) return NO_STARTUPS;
    const words = normalized.toLowerCase();
    return results.startups.filter((startup) => startup.name.toLowerCase().includes(words));
  }, [results, normalized]);

  // Pages named like the search come before pages that only mention it.
  const matchingPages = useMemo(() => {
    const matches = PAGES.filter((page) => matchesPage(page, normalized));
    const named = (page: PageEntry) => normalized !== "" && page.label.toLowerCase().startsWith(normalized.toLowerCase());
    return [...matches.filter(named), ...matches.filter((page) => !named(page))];
  }, [normalized]);

  // Order: when typing, startups first so typing a company name selects it immediately;
  // when empty, pages first then recent startups.
  const items = useMemo<PaletteItem[]>(() => {
    const startupItems: PaletteItem[] = startups.map((startup) => ({
      kind: "startup",
      id: `startup-${startup.id}`,
      href: startupHref(startup.slug),
      startup,
    }));
    const pageItems: PaletteItem[] = matchingPages.map((page) => ({
      kind: "page",
      id: page.id,
      href: page.href,
      page,
    }));

    const list: PaletteItem[] = normalized ? [...startupItems, ...pageItems] : [...pageItems, ...startupItems];
    if (normalized) {
      list.push({
        kind: "catalogue-search",
        id: "catalogue-search-all",
        href: catalogueHref({ q: normalized }),
        query: normalized,
      });
    }
    return list;
  }, [startups, matchingPages, normalized]);

  // Keep activeIndex in bounds whenever results change.
  const clampedIndex = items.length === 0 ? -1 : Math.min(activeIndex, items.length - 1);
  const activeItem = clampedIndex >= 0 ? items[clampedIndex] : null;

  const prefetchHref = useCallback(
    (href: string) => {
      if (prefetchedRef.current.has(href)) return;
      prefetchedRef.current.add(href);
      router.prefetch(href);
    },
    [router],
  );

  // Prefetch the highlighted item and keep it scrolled into view.
  useEffect(() => {
    if (!open || !activeItem) return;
    prefetchHref(activeItem.href);
    optionRefs.current.get(activeItem.id)?.scrollIntoView({ block: "nearest" });
  }, [open, activeItem, prefetchHref]);

  const navigate = useCallback(
    (href: string) => {
      setOpen(false);
      router.push(href);
    },
    [router],
  );

  const onInputKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      if (items.length > 0) setActiveIndex((prev) => (prev + 1) % items.length);
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      if (items.length > 0) setActiveIndex((prev) => (prev - 1 + items.length) % items.length);
    } else if (event.key === "Home") {
      if (items.length > 0) {
        event.preventDefault();
        setActiveIndex(0);
      }
    } else if (event.key === "End") {
      if (items.length > 0) {
        event.preventDefault();
        setActiveIndex(items.length - 1);
      }
    } else if (event.key === "Enter" && activeItem && !event.nativeEvent.isComposing) {
      event.preventDefault();
      navigate(activeItem.href);
    }
  };

  const startupEntries = items
    .map((item, index) => ({ item, index }))
    .filter((entry): entry is { item: Extract<PaletteItem, { kind: "startup" }>; index: number } => entry.item.kind === "startup");
  const pageEntries = items
    .map((item, index) => ({ item, index }))
    .filter((entry): entry is { item: Extract<PaletteItem, { kind: "page" }>; index: number } => entry.item.kind === "page");
  const searchAllEntry = items
    .map((item, index) => ({ item, index }))
    .find(
      (entry): entry is { item: Extract<PaletteItem, { kind: "catalogue-search" }>; index: number } =>
        entry.item.kind === "catalogue-search",
    );

  const renderStartupsSection = () => {
    if (!loading && startupEntries.length === 0) return null;
    return (
      <div className="py-1.5">
        <p aria-hidden="true" className={cn(META, "px-3.5 py-1.5")}>{normalized ? "Startups" : "Recent startups"}</p>
        {loading && startupEntries.length === 0 ? (
          <div className="space-y-2 px-3.5 py-2" aria-hidden="true">
            {[0, 1, 2].map((i) => (
              <div key={i} className="flex items-center gap-3 py-1">
                <Skeleton radius="paper" tone="strong" className="h-6 w-6" />
                <div className="flex-1 space-y-1.5">
                  <Skeleton className="h-3.5 w-32" />
                  <Skeleton className="h-2.5 w-2/3" />
                </div>
              </div>
            ))}
          </div>
        ) : (
          <ul role="group" aria-label="Startups">
            {startupEntries.map(({ item, index }) => {
              const selected = index === clampedIndex;
              const stage = stageLabel(item.startup.stage);
              const name = item.startup.name.trim() || "Untitled startup";
              return (
                <li key={item.id} role="presentation">
                  <button
                    ref={(node) => {
                      if (node) optionRefs.current.set(item.id, node);
                      else optionRefs.current.delete(item.id);
                    }}
                    id={`${listboxId}-${item.id}`}
                    type="button"
                    role="option"
                    aria-selected={selected}
                    tabIndex={-1}
                    onMouseDown={(e) => e.preventDefault()}
                    onMouseEnter={() => {
                      setActiveIndex(index);
                      prefetchHref(item.href);
                    }}
                    onClick={() => navigate(item.href)}
                    className={cn(
                      "flex w-full items-center gap-3 px-3.5 py-2.5 text-left transition-colors duration-120 ease-out",
                      selected ? "bg-paper-wash text-ink" : "text-ink hover:bg-paper-wash",
                    )}
                  >
                    <span aria-hidden="true" className="shrink-0">
                      <StartupMark id={item.startup.id} name={name} logoPath={item.startup.logo_path} size={24} decorative />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center gap-2">
                        <span className="truncate text-sm font-semibold text-ink">{name}</span>
                        {item.startup.raising === true && <StatusTag tone="gold">Raising</StatusTag>}
                      </span>
                      {item.startup.one_liner && (
                        <span className="mt-0.5 block truncate text-sm leading-5 text-ink-2">{item.startup.one_liner}</span>
                      )}
                    </span>
                    {stage && <span className={cn(META, "hidden shrink-0 sm:inline")}>{stage}</span>}
                    {selected && <CornerDownLeft aria-hidden="true" className="h-4 w-4 shrink-0 text-ink-3" strokeWidth={1.5} />}
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    );
  };

  const renderPagesSection = () => {
    if (pageEntries.length === 0) return null;
    return (
      <div className="py-1.5">
        <p aria-hidden="true" className={cn(META, "px-3.5 py-1.5")}>Pages</p>
        <ul role="group" aria-label="Pages">
          {pageEntries.map(({ item, index }) => {
            const selected = index === clampedIndex;
            const Icon = item.page.icon;
            return (
              <li key={item.id} role="presentation">
                <button
                  ref={(node) => {
                    if (node) optionRefs.current.set(item.id, node);
                    else optionRefs.current.delete(item.id);
                  }}
                  id={`${listboxId}-${item.id}`}
                  type="button"
                  role="option"
                  aria-selected={selected}
                  tabIndex={-1}
                  onMouseDown={(e) => e.preventDefault()}
                  onMouseEnter={() => {
                    setActiveIndex(index);
                    prefetchHref(item.href);
                  }}
                  onClick={() => navigate(item.href)}
                  className={cn(
                    "flex w-full items-center gap-3 px-3.5 py-2 text-left transition-colors duration-120 ease-out",
                    selected ? "bg-paper-wash text-ink" : "text-ink hover:bg-paper-wash",
                  )}
                >
                  <Icon aria-hidden="true" className="h-4 w-4 shrink-0 text-ink-2" strokeWidth={1.5} />
                  {/* The label alone: `detail` stays searchable (matchesPage) without repeating the name on screen. */}
                  <span className="min-w-0 flex-1 truncate text-sm font-semibold text-ink">{item.page.label}</span>
                  {selected && <CornerDownLeft aria-hidden="true" className="h-4 w-4 shrink-0 text-ink-3" strokeWidth={1.5} />}
                </button>
              </li>
            );
          })}
        </ul>
      </div>
    );
  };

  const noMatches = normalized && !loading && !error && startupEntries.length === 0 && pageEntries.length === 0;

  return (
    <dialog
      ref={dialogRef}
      data-command-palette=""
      aria-labelledby={titleId}
      aria-modal="true"
      className="fixed inset-0 m-0 h-full max-h-none w-full max-w-none overflow-hidden border-0 bg-transparent p-0 text-ink backdrop:bg-transparent print:hidden"
    >
      <div
        ref={scrimRef}
        aria-hidden="true"
        onClick={close}
        className="absolute inset-0 bg-[rgb(14_13_12/0.48)]"
      />
      <div className="pointer-events-none relative flex h-full items-start justify-center px-4 pt-[min(14vh,112px)] pb-6">
        <div
          ref={panelRef}
          className="pointer-events-auto flex max-h-[min(76vh,540px)] w-full max-w-[560px] flex-col overflow-hidden rounded-paper border border-rule-strong bg-paper-sheet text-ink shadow-sheet [color-scheme:light]"
        >
          <h2 id={titleId} className="sr-only">
            Command palette
          </h2>

          <div className="flex items-center gap-2.5 border-b border-rule px-3.5 has-[input:focus-visible]:border-ink">
            <Search aria-hidden="true" className="h-4 w-4 shrink-0 text-ink-3" strokeWidth={1.5} />
            <input
              ref={inputRef}
              type="text"
              role="combobox"
              aria-expanded={open}
              aria-controls={listboxId}
              aria-activedescendant={activeItem ? `${listboxId}-${activeItem.id}` : undefined}
              aria-autocomplete="list"
              aria-label="Search startups or jump to a page"
              value={query}
              onChange={(event) => {
                setQuery(event.target.value);
                setActiveIndex(0);
              }}
              onKeyDown={onInputKeyDown}
              placeholder="Search startups or pages…"
              autoComplete="off"
              spellCheck={false}
              className="h-12 min-w-0 flex-1 bg-transparent text-base text-ink placeholder:text-ink-3 focus:outline-none"
            />
            {query && (
              <button
                type="button"
                onClick={() => {
                  setQuery("");
                  setActiveIndex(0);
                  inputRef.current?.focus();
                }}
                aria-label="Clear search"
                title="Clear search"
                className={cn(
                  "inline-flex h-7 w-7 items-center justify-center rounded-control text-ink-3 hover:bg-paper-wash hover:text-ink",
                  EASE,
                  FOCUS,
                )}
              >
                <X aria-hidden="true" className="h-4 w-4" strokeWidth={1.5} />
              </button>
            )}
            <button
              type="button"
              onClick={close}
              className={cn(
                "rounded-paper border border-rule bg-paper-board px-1.5 py-0.5 font-mono text-xs leading-4 text-ink-3 hover:border-rule-strong hover:text-ink",
                EASE,
                FOCUS,
              )}
            >
              Esc
            </button>
          </div>

          <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
            {/* Messages sit outside the listbox, which may hold only options. */}
            {error && (
              <div
                role="alert"
                className="flex items-center justify-between gap-3 border-b border-rule px-3.5 py-3 text-sm text-danger"
              >
                <span>{error}</span>
                <button
                  type="button"
                  onClick={() => {
                    setRetryToken((n) => n + 1);
                    inputRef.current?.focus();
                  }}
                  className={cn(
                    "rounded-paper font-semibold text-ink underline decoration-field underline-offset-[3px] hover:decoration-gold-ink",
                    EASE,
                    FOCUS,
                  )}
                >
                  Try again
                </button>
              </div>
            )}
            {noMatches && (
              <p className="border-b border-rule px-3.5 py-5 text-sm text-ink-2 [overflow-wrap:anywhere]">
                No results for &ldquo;{normalized}&rdquo;.
              </p>
            )}
            <div id={listboxId} role="listbox" aria-label="Matching startups and pages" className="divide-y divide-rule">
              {normalized ? (
                <>
                  {renderStartupsSection()}
                  {renderPagesSection()}
                </>
              ) : (
                <>
                  {renderPagesSection()}
                  {renderStartupsSection()}
                </>
              )}

              {searchAllEntry && (
                <div className="py-1.5">
                  <button
                    ref={(node) => {
                      if (node) optionRefs.current.set(searchAllEntry.item.id, node);
                      else optionRefs.current.delete(searchAllEntry.item.id);
                    }}
                    id={`${listboxId}-${searchAllEntry.item.id}`}
                    type="button"
                    role="option"
                    aria-selected={searchAllEntry.index === clampedIndex}
                    tabIndex={-1}
                    onMouseDown={(e) => e.preventDefault()}
                    onMouseEnter={() => {
                      setActiveIndex(searchAllEntry.index);
                      prefetchHref(searchAllEntry.item.href);
                    }}
                    onClick={() => navigate(searchAllEntry.item.href)}
                    className={cn(
                      "flex w-full items-center gap-3 px-3.5 py-2.5 text-left text-sm transition-colors duration-120 ease-out",
                      searchAllEntry.index === clampedIndex ? "bg-paper-wash text-ink" : "text-ink-2 hover:bg-paper-wash hover:text-ink",
                    )}
                  >
                    <Search aria-hidden="true" className="h-4 w-4 shrink-0 text-ink-3" strokeWidth={1.5} />
                    <span className="min-w-0 flex-1 truncate">
                      Search startups for <span className="font-semibold text-ink">&ldquo;{searchAllEntry.item.query}&rdquo;</span>
                    </span>
                    {searchAllEntry.index === clampedIndex && (
                      <CornerDownLeft aria-hidden="true" className="h-4 w-4 shrink-0 text-ink-3" strokeWidth={1.5} />
                    )}
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Keyboard hints only where there's a keyboard; the Esc button above already says how to close. */}
          <div className="flex items-center gap-3 border-t border-rule bg-paper-board px-3.5 py-2 font-mono text-xs leading-4 text-ink-3 [@media(pointer:coarse)]:hidden">
            <span>↑↓ Navigate</span>
            <span>↵ Open</span>
          </div>
          <span aria-live="polite" className="sr-only">
            {loading ? "Searching startups" : `${items.length} ${items.length === 1 ? "result" : "results"}`}
          </span>
        </div>
      </div>
    </dialog>
  );
}
