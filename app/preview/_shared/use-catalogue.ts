"use client";

import { useMemo, useState } from "react";
import { SECTORS, STAGES, sectorLabel, stageLabel, type Sector, type Stage } from "@/lib/startups";
import { SAMPLE_STARTUPS, type SampleStartup } from "./sample";

// TEMPORARY (design-pass preview). The catalogue's filters on the sample
// startups, in the browser: the search filters as you type (every word must
// appear in the name or one-liner), sector and stage are menus, Raising is a
// toggle, and sort is newest or recently updated. The real catalogue keeps
// these in the URL; only the controls' look is on trial here.

export type CatalogueSort = "newest" | "updated";

export const SORT_OPTIONS: { value: CatalogueSort; label: string }[] = [
  { value: "newest", label: "Newest" },
  { value: "updated", label: "Recently updated" },
];

export const SECTOR_OPTIONS = SECTORS.map((s) => ({ value: s.value as Sector, label: s.label }));
export const STAGE_OPTIONS = STAGES.map((s) => ({ value: s.value as Stage, label: s.label }));

export function useSampleCatalogue(startups: SampleStartup[] = SAMPLE_STARTUPS) {
  const [q, setQ] = useState("");
  const [sector, setSector] = useState<Sector | "">("");
  const [stage, setStage] = useState<Stage | "">("");
  const [raising, setRaising] = useState(false);
  const [sort, setSort] = useState<CatalogueSort>("newest");

  const results = useMemo(() => {
    const words = q.toLowerCase().split(/\s+/).filter(Boolean);
    const list = startups.filter((s) => {
      if (sector && !s.sectors.includes(sector)) return false;
      if (stage && s.stage !== stage) return false;
      if (raising && s.raising !== true) return false;
      const text = `${s.name} ${s.one_liner}`.toLowerCase();
      return words.every((w) => text.includes(w));
    });
    const key = sort === "newest" ? "created_at" : "updated_at";
    return [...list].sort((a, b) => b[key].localeCompare(a[key]));
  }, [startups, q, sector, stage, raising, sort]);

  const active = Boolean(q.trim() || sector || stage || raising);
  const clear = () => {
    setQ("");
    setSector("");
    setStage("");
    setRaising(false);
  };

  return { q, setQ, sector, setSector, stage, setStage, raising, setRaising, sort, setSort, results, active, clear, total: startups.length };
}

export type SampleCatalogue = ReturnType<typeof useSampleCatalogue>;

/** "6 startups", or "2 of 6 match" while filtering, for the result line. */
export function resultLine(c: SampleCatalogue) {
  const n = c.results.length;
  return c.active ? `${n} of ${c.total} match` : `${n} ${n === 1 ? "startup" : "startups"}`;
}

export const sectorText = (sectors: Sector[]) => sectors.map((s) => sectorLabel(s)).join(", ");
export { sectorLabel, stageLabel };
