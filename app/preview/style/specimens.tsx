"use client";

import { Bell, Building2, Check, Eye, FileText, Image as ImageIcon, Plus, Settings, Trash2 } from "lucide-react";
import { useState } from "react";
import { SAMPLE_STARTUPS } from "@/app/preview/_shared/sample";
import { Button, buttonClass } from "@/components/paper/button";
import { ChoiceChips, Field, Input, Textarea } from "@/components/paper/field";
import { EmptyState } from "@/components/paper/empty";
import { StartupMark } from "@/components/paper/mark";
import { RaisingLabel, StageTrack } from "@/components/paper/marks";
import { Menu, MenuButton, MENU_ITEM, MENU_SHEET, MenuContent, MenuRadioGroup, MenuRadioItem, MenuTrigger } from "@/components/paper/menu";
import { Tabs } from "@/components/paper/tabs";
import { Tile, TileGrid } from "@/components/paper/tiles";
import { RaisingToggle, Switch } from "@/components/paper/toggle";
import { BODY, H1, H2, H3, LABEL, LEDE, LINK, META, PAGE, READOUT, TOUCH_LINK } from "@/components/paper/tokens";
import { formatDate, SECTORS, STAGES, type Sector } from "@/lib/startups";
import { cn } from "@/lib/utils";
import { SAMPLE_LOGO } from "./sample-logo";

// TEMPORARY (design-v2 style tile): every core component in the new system.

export function Section({ id, title, children, className }: { id: string; title: string; children: React.ReactNode; className?: string }) {
  return (
    <section id={id} aria-labelledby={`${id}-title`} className={cn("border-t border-rule pt-8", className)}>
      <h2 id={`${id}-title`} className={H2}>
        {title}
      </h2>
      <div className="mt-6">{children}</div>
    </section>
  );
}

const SWATCHES: { name: string; hex: string; note: string; dark?: boolean; ring?: boolean }[] = [
  { name: "paper", hex: "#E9E7E2", note: "The page", ring: true },
  { name: "paper-board", hex: "#F3F1EC", note: "Folder stock, tiles", ring: true },
  { name: "paper-sheet", hex: "#FFFFFF", note: "Sheets, inputs, menus", ring: true },
  { name: "paper-wash", hex: "#F1EFEA", note: "Hover on white", ring: true },
  { name: "rule", hex: "#D3CFC7", note: "Hairlines" },
  { name: "rule-strong", hex: "#B7B2A9", note: "Frames" },
  { name: "field", hex: "#827D74", note: "Input borders, 3.3:1", dark: true },
  { name: "ink-3", hex: "#6B665E", note: "Meta, 4.6:1", dark: true },
  { name: "ink-2", hex: "#56524B", note: "Secondary, 6.3:1", dark: true },
  { name: "ink", hex: "#1C1B19", note: "Text and lines, 13.9:1", dark: true },
  { name: "gold", hex: "#D6AF4D", note: "Fills; ink on it 8.3:1" },
  { name: "gold-ink", hex: "#7A5A12", note: "Focus, current, 5.2:1", dark: true },
  { name: "danger", hex: "#A3301E", note: "Errors, 5.7:1", dark: true },
  { name: "ok", hex: "#3D6B3A", note: "Saved, 5.1:1", dark: true },
];

export function ColourSpecimen() {
  return (
    <ul className="grid grid-cols-2 gap-x-6 gap-y-5 sm:grid-cols-4 lg:grid-cols-7">
      {SWATCHES.map((s) => (
        <li key={s.name}>
          <span
            aria-hidden="true"
            className={cn("block h-14 rounded-[2px]", s.ring && "ring-1 ring-inset ring-rule-strong")}
            style={{ backgroundColor: s.hex }}
          />
          <p className="mt-2 text-sm font-semibold leading-5 text-ink">{s.name}</p>
          <p className={META}>{s.hex}</p>
          <p className="mt-0.5 text-[13px] leading-[18px] text-ink-2">{s.note}</p>
        </li>
      ))}
    </ul>
  );
}

const TYPE_ROWS: { label: string; spec: string; node: React.ReactNode }[] = [
  { label: "Readout", spec: "Doto 84 / 700, round dots", node: <p className={READOUT}>Startups</p> },
  { label: "H1", spec: "Schibsted 36/40 700", node: <p className={H1}>Lagunita Water</p> },
  { label: "H2", spec: "Schibsted 24/30 650", node: <p className={H2}>Updates</p> },
  { label: "H3", spec: "Schibsted 18/24 600", node: <p className={H3}>Pilot extended to 40 km of pipe</p> },
  { label: "Lede", spec: "Schibsted 18/28 400", node: <p className={LEDE}>Acoustic sensors that find leaks in city water mains before they burst.</p> },
  {
    label: "Body",
    spec: "Schibsted 16/26 400",
    node: (
      <p className={cn(BODY, "max-w-[66ch]")}>
        Our first city pilot grew from 12 to 40 km of mains after we flagged three leaks that their crews confirmed. We&apos;re hiring a field
        engineer in January.
      </p>
    ),
  },
  { label: "UI", spec: "Schibsted 15/22", node: <p className="text-[15px] leading-[22px] text-ink-2">Browse startups, Post update, Save changes</p> },
  { label: "Small", spec: "Schibsted 14/20", node: <p className="text-sm leading-5 text-ink">Menu items, errors, secondary actions</p> },
  { label: "Label", spec: "Plex Mono 12/16 500", node: <p className={LABEL}>One-liner</p> },
  { label: "Meta", spec: "Plex Mono 12/16, 13/20", node: <p className={META}>Dec 2, 2026 &nbsp; 5 people &nbsp; 42 / 140</p> },
  { label: "Stamp", spec: "Plex Mono 11/16 600", node: <RaisingLabel /> },
];

export function TypeSpecimen() {
  return (
    <dl className="border-t border-rule">
      {TYPE_ROWS.map((row) => (
        <div key={row.label} className="grid gap-2 border-b border-rule py-4 sm:grid-cols-[180px_minmax(0,1fr)] sm:items-baseline sm:gap-6">
          <dt>
            <span className="block text-sm font-semibold leading-5 text-ink">{row.label}</span>
            <span className={META}>{row.spec}</span>
          </dt>
          <dd className="min-w-0">{row.node}</dd>
        </div>
      ))}
    </dl>
  );
}

export function ButtonSpecimen() {
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-3">
        <Button>Post update</Button>
        <Button variant="secondary">
          <Plus aria-hidden="true" strokeWidth={1.5} />
          Add your startup
        </Button>
        <Button variant="quiet">Discard</Button>
        <Button variant="danger">
          <Trash2 aria-hidden="true" strokeWidth={1.5} />
          Delete update
        </Button>
        <Button disabled>Saving…</Button>
        <Button variant="quiet" size="icon">
          <Bell aria-hidden="true" strokeWidth={1.5} />
          <span className="sr-only">Notifications</span>
        </Button>
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <Button size="sm">Follow</Button>
        <Button size="sm" variant="secondary">
          Sign in
        </Button>
        <Button size="sm" variant="quiet">
          Clear filters
        </Button>
        <p className="text-[15px] leading-[22px] text-ink">
          An inline{" "}
          <a href="#controls" className={LINK}>
            link in running text
          </a>
          , underlined in rule-strong, gold ink on hover.
        </p>
      </div>
    </div>
  );
}

export function FieldSpecimen() {
  const [title, setTitle] = useState("Pilot extended to 40 km of pipe");
  const [body, setBody] = useState(
    "Our first city pilot grew from 12 to 40 km of mains after we flagged three leaks that their crews confirmed.",
  );
  const [sectors, setSectors] = useState<Sector[]>(["climate", "hardware"]);
  const [listed, setListed] = useState(true);
  const [raising, setRaising] = useState(true);
  return (
    <div className="grid gap-10 lg:grid-cols-2">
      <form className="max-w-[640px] space-y-5" onSubmit={(event) => event.preventDefault()}>
        <Field id="s-title" label="Title" count={title.length} max={120}>
          {(control) => <Input {...control} value={title} onChange={(e) => setTitle(e.target.value)} maxLength={140} />}
        </Field>
        <Field id="s-body" label="Update" count={body.length} max={2000} hint="Plain text. Links aren't clickable.">
          {(control) => <Textarea {...control} value={body} onChange={(e) => setBody(e.target.value)} />}
        </Field>
        <div className="flex flex-wrap items-center gap-3 pt-1">
          <Button type="submit">Post update</Button>
          <Button variant="quiet">Cancel</Button>
        </div>
      </form>
      <div className="max-w-[640px] space-y-5">
        <Field id="s-web" label="Website" error="Use a full address that starts with https://">
          {(control) => <Input {...control} defaultValue="lagunita water" />}
        </Field>
        <Field id="s-empty" label="Location" hint="City, state or country.">
          {(control) => <Input {...control} placeholder="Palo Alto, CA" />}
        </Field>
        <ChoiceChips
          name="s-sectors"
          legend="Sectors"
          options={SECTORS}
          value={sectors}
          onChange={setSectors}
          limit={3}
          hint="Up to 3."
        />
        <div className="flex flex-wrap items-center gap-x-8 gap-y-4">
          <Switch checked={listed} onCheckedChange={setListed} label="Listed in the catalogue" onText="Listed" offText="Hidden" />
          <RaisingToggle pressed={raising} onPressedChange={setRaising} />
          <Field id="s-disabled" label="Disabled" className="w-48">
            {(control) => <Input {...control} disabled defaultValue="Read only" />}
          </Field>
        </div>
      </div>
    </div>
  );
}

export function MenuSpecimen() {
  const [stage, setStage] = useState("seed");
  return (
    <div className="flex flex-wrap items-start gap-x-12 gap-y-8">
      <div>
        <p className={cn(LABEL, "mb-2")}>Menu button</p>
        <Menu>
          <MenuTrigger asChild>
            <MenuButton name="Stage" value={STAGES.find((s) => s.value === stage)?.label ?? "Any"} />
          </MenuTrigger>
          <MenuContent>
            <MenuRadioGroup value={stage} onValueChange={setStage}>
              {STAGES.map((s) => (
                <MenuRadioItem key={s.value} value={s.value}>
                  {s.label}
                </MenuRadioItem>
              ))}
            </MenuRadioGroup>
          </MenuContent>
        </Menu>
      </div>
      <div>
        <p className={cn(LABEL, "mb-2")}>An open menu</p>
        {/* A static copy of the menu sheet, so it can be seen without opening. */}
        <div aria-hidden="true" className={cn(MENU_SHEET, "w-[220px]")}>
          {["All sectors", "AI", "Climate", "Health"].map((label, i) => (
            <div key={label} className={cn(MENU_ITEM, "pr-8", i === 2 && "bg-paper-wash font-semibold")}>
              {label}
              {i === 2 && (
                <span className="absolute right-2.5 inline-flex">
                  <Check aria-hidden="true" className="h-3.5 w-3.5 text-ink" strokeWidth={2} />
                </span>
              )}
            </div>
          ))}
        </div>
      </div>
      <div className="min-w-[280px] flex-1">
        <p className={cn(LABEL, "mb-2")}>Tabs</p>
        <Tabs
          label="Sample tabs"
          tabs={[
            { href: "#menus", label: "Following", current: true, count: 4 },
            { href: "#menus-feed", label: "Feed", count: 12 },
          ]}
        />
      </div>
    </div>
  );
}

export function MarkSpecimen() {
  const [a, b, c] = SAMPLE_STARTUPS;
  return (
    <div className="grid gap-10 lg:grid-cols-2">
      <div className="space-y-3">
        <p className={LABEL}>Stage track, small and large</p>
        {STAGES.map((s) => (
          <div key={s.value} className="flex flex-wrap items-center gap-x-10 gap-y-2">
            <StageTrack stage={s.value} />
            <StageTrack stage={s.value} size="lg" />
          </div>
        ))}
        <div className="flex items-center gap-4 pt-3">
          <p className={LABEL}>Raising label</p>
          <RaisingLabel />
        </div>
      </div>
      <div>
        <p className={cn(LABEL, "mb-3")}>Marks: the logo frame and emblems (40, 72, 88)</p>
        <div className="flex flex-wrap items-end gap-5">
          <StartupMark id={a.id} name={a.name} size={88} />
          <StartupMark id="sample-logo" name="Quad Compute" src={SAMPLE_LOGO} size={88} />
          <StartupMark id={b.id} name={b.name} size={72} />
          <StartupMark id="sample-logo" name="Quad Compute" src={SAMPLE_LOGO} size={72} />
          <StartupMark id={c.id} name={c.name} size={40} />
          <StartupMark id="sample-logo" name="Quad Compute" src={SAMPLE_LOGO} size={40} />
        </div>
      </div>
    </div>
  );
}

export function EmptySpecimen() {
  return (
    <div className="grid gap-12 lg:grid-cols-2">
      <EmptyState
        art="folder"
        message="No startups listed yet."
        action={
          <a href="#editor" className={buttonClass({ variant: "secondary" })}>
            <Plus aria-hidden="true" strokeWidth={1.5} />
            Add your startup
          </a>
        }
      />
      <EmptyState
        message="You're not following any startups yet."
        action={
          <a href="#top" className={buttonClass({ variant: "secondary" })}>
            Browse startups
          </a>
        }
      />
    </div>
  );
}

export function DashboardSpecimen() {
  const feed = SAMPLE_STARTUPS.slice(0, 3).map((s) => ({ startup: s, update: s.updates[0] }));
  return (
    <div className="space-y-10" id="dashboard">
      <TileGrid>
        <Tile href="#editor" icon={FileText} title="Your dossier" status="Edited Dec 2" active />
        <Tile href="#forms" icon={Bell} title="Updates" status="4 posted" active />
        <Tile href="#marks" icon={ImageIcon} title="Logo" status="No logo yet" />
        <Tile href="#forms" icon={Eye} title="Visibility" status="Listed" active />
        <Tile href="#forms" icon={Building2} title="Folder preview" status="As the catalogue shows it" />
        <Tile href="#forms" icon={Settings} title="Settings" status="Founder account" />
      </TileGrid>
      <div className="max-w-[880px]">
        <h3 className={H2}>Feed</h3>
        <ol className="mt-4 border-t border-rule">
          {feed.map(({ startup, update }) => (
            <li key={update.id} className="border-b border-rule py-5">
              <div className="flex items-center gap-3">
                <StartupMark id={startup.id} name={startup.name} size={40} />
                <a href="#top" className={cn(LINK, TOUCH_LINK, "text-[15px] font-semibold tracking-[-0.01em] no-underline hover:underline")}>
                  {startup.name}
                </a>
                <time dateTime={update.created_at} className={cn(META, "ml-auto")}>
                  {formatDate(update.created_at)}
                </time>
              </div>
              <h4 className={cn(H3, "mt-3")}>{update.title}</h4>
              <p className={cn(BODY, "mt-1.5 max-w-[66ch]")}>{update.body}</p>
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}

export { PAGE };
