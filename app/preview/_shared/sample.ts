import type { Founder, Sector, Stage } from "@/lib/startups";

// TEMPORARY (design-pass preview). Six made-up startups with updates, so every
// direction shows the same content. Dates are fixed, and "today" is fixed too,
// so the preview renders the same on the server and in the browser and never
// reads the clock.

export const PREVIEW_TODAY = "2026-12-08T18:00:00.000Z";

export type SampleUpdate = {
  id: string;
  title: string;
  body: string;
  created_at: string;
  updated_at: string;
};

export type SampleStartup = {
  id: string;
  slug: string;
  name: string;
  one_liner: string;
  website: string | null;
  stage: Stage;
  sectors: Sector[];
  location: string | null;
  founded_year: number | null;
  team_size: number | null;
  founders: Founder[];
  raising: boolean | null;
  logo_path: null;
  listed: boolean;
  created_at: string;
  updated_at: string;
  /** Newest first. */
  updates: SampleUpdate[];
};

const u = (id: string, date: string, title: string, body: string, editedDate?: string): SampleUpdate => ({
  id,
  title,
  body,
  created_at: `${date}T17:30:00.000Z`,
  updated_at: `${editedDate ?? date}T17:30:00.000Z`,
});

export const SAMPLE_STARTUPS: SampleStartup[] = [
  {
    id: "3f6c2a94-8b1e-4d27-9a35-6e0f1c7d2b48",
    slug: "lagunita-water",
    name: "Lagunita Water",
    one_liner: "Acoustic sensors that find leaks in city water mains before they burst.",
    website: "https://example.com/lagunita",
    stage: "seed",
    sectors: ["climate", "hardware"],
    location: "Palo Alto, CA",
    founded_year: 2025,
    team_size: 5,
    founders: [
      { name: "Maya Okafor", program: "MS Civil Engineering '25" },
      { name: "Daniel Reyes", program: "BS Electrical Engineering '24" },
    ],
    raising: true,
    logo_path: null,
    listed: true,
    created_at: "2026-09-02T16:00:00.000Z",
    updated_at: "2026-12-02T17:30:00.000Z",
    updates: [
      u(
        "lw-4",
        "2026-12-02",
        "Pilot extended to 40 km of pipe",
        "Our first city pilot grew from 12 to 40 km of mains after we flagged three leaks that their crews confirmed. We're hiring a field engineer in January.",
      ),
      u(
        "lw-3",
        "2026-11-14",
        "Sensor revision B",
        "Rev B halves the power draw, so a unit now runs four years on one battery. Sixty units are in production for the larger pilot.",
        "2026-11-15",
      ),
      u(
        "lw-2",
        "2026-10-20",
        "We're raising a seed round",
        "We're raising $2.5M to run pilots in three more cities. If you invest in water or infrastructure, reach out through our website.",
      ),
      u(
        "lw-1",
        "2026-09-03",
        "First leak found",
        "Two weeks into the pilot, a sensor picked up a slow leak under a residential street. The crew fixed it before it reached the surface.",
      ),
    ],
  },
  {
    id: "a81d4c07-52f3-4e6b-b0a9-1d3e7f9c4a26",
    slug: "kestrel-health",
    name: "Kestrel Health",
    one_liner: "Daily check-ins for patients recovering at home after heart surgery.",
    website: "https://example.com/kestrel",
    stage: "pre_seed",
    sectors: ["health"],
    location: "Stanford, CA",
    founded_year: 2026,
    team_size: 3,
    founders: [
      { name: "Priya Natarajan", program: "MD '27" },
      { name: "Jonah Feld", program: "MS Computer Science '26" },
    ],
    raising: true,
    logo_path: null,
    listed: true,
    created_at: "2026-10-28T16:00:00.000Z",
    updated_at: "2026-11-30T17:30:00.000Z",
    updates: [
      u(
        "kh-2",
        "2026-11-30",
        "Twenty patients enrolled",
        "Our study with a cardiac rehab clinic reached twenty patients. Check-ins take under two minutes, and 18 of 20 patients answer every day.",
      ),
      u(
        "kh-1",
        "2026-11-04",
        "Study approved",
        "The review board approved our pilot study. Enrolment starts next week.",
      ),
    ],
  },
  {
    id: "c2e95b13-7a40-4f8d-8c61-5b2a0e4d9f73",
    slug: "foothill-robotics",
    name: "Foothill Robotics",
    one_liner: "Soft grippers that pick strawberries without bruising them.",
    website: "https://example.com/foothill",
    stage: "series_a_plus",
    sectors: ["hardware", "ai"],
    location: "Salinas, CA",
    founded_year: 2023,
    team_size: 18,
    founders: [
      { name: "Lena Brandt", program: "PhD Mechanical Engineering '23" },
      { name: "Tomás Aguilar", program: "MBA '24" },
      { name: "Grace Liu", program: "BS Symbolic Systems '22" },
    ],
    raising: false,
    logo_path: null,
    listed: true,
    created_at: "2026-08-12T16:00:00.000Z",
    updated_at: "2026-11-21T17:30:00.000Z",
    updates: [
      u(
        "fr-5",
        "2026-11-21",
        "Season wrap-up",
        "Twelve robots picked across 300 acres this season, with bruising under 2%. We're rebuilding the wrist for next year's varieties.",
      ),
      u("fr-4", "2026-10-30", "Night picking", "Robots now pick through the night with their own lights, which keeps berries cooler."),
      u("fr-3", "2026-10-09", "Second grower signed", "A second grower in the Pajaro Valley will run six robots next season."),
      u("fr-2", "2026-09-18", "New gripper", "Version four of the gripper is lighter and costs a third as much to make."),
      u("fr-1", "2026-08-14", "Hello from Salinas", "We're starting to post our progress here. Harvest season is in full swing."),
    ],
  },
  {
    id: "5d07e3a8-19c4-4b52-a7e6-82f1c0b9d365",
    slug: "ledgerline",
    name: "Ledgerline",
    one_liner: "Bookkeeping for student groups and small nonprofits, done from a phone.",
    website: null,
    stage: "pre_seed",
    sectors: ["fintech"],
    location: "Remote",
    founded_year: 2026,
    team_size: 2,
    founders: [{ name: "Sam Whitaker", program: "BS Economics '27" }],
    raising: null,
    logo_path: null,
    listed: true,
    created_at: "2026-09-20T16:00:00.000Z",
    updated_at: "2026-09-24T17:30:00.000Z",
    updates: [
      u(
        "ll-1",
        "2026-09-24",
        "Beta with eight student groups",
        "Eight student groups are tracking their budgets in Ledgerline this quarter. Receipts are the most used feature by far.",
      ),
    ],
  },
  {
    id: "e4b6a2d9-0f37-4c18-95ad-3c8e1b7f60d2",
    slug: "quad-compute",
    name: "Quad Compute",
    one_liner: "A compiler that runs large AI models on low-cost chips.",
    website: "https://example.com/quad",
    stage: "seed",
    sectors: ["ai", "deep_tech"],
    location: "San Francisco, CA",
    founded_year: 2025,
    team_size: 7,
    founders: [
      { name: "Arjun Mehta", program: "PhD Electrical Engineering '25" },
      { name: "Hannah Cole", program: "MS Computer Science '25" },
    ],
    raising: true,
    logo_path: null,
    listed: true,
    created_at: "2026-10-05T16:00:00.000Z",
    updated_at: "2026-12-06T17:30:00.000Z",
    updates: [
      u("qc-4", "2026-12-06", "3x faster on edge chips", "Our latest release runs a 7B-parameter model three times faster on the same hardware."),
      u("qc-3", "2026-11-25", "First paying customer", "A robotics company is running our compiler in production on its warehouse fleet."),
      u("qc-2", "2026-11-11", "Open-source runtime", "We released the runtime under an open-source licence. The compiler stays ours."),
      u("qc-1", "2026-10-15", "Raising our seed", "We're raising to grow the compiler team from four to ten engineers."),
    ],
  },
  {
    id: "8a3f1e6c-d742-4095-bb18-7e2c9d04a5f1",
    slug: "sandstone-learning",
    name: "Sandstone Learning",
    one_liner: "Practice problems that adapt to how each student reasons, not just what they get wrong.",
    website: null,
    stage: "idea",
    sectors: ["education"],
    location: "Stanford, CA",
    founded_year: 2026,
    team_size: 2,
    founders: [
      { name: "Olivia Park", program: "MA Education '27" },
      { name: "Marcus Bell", program: "BS Computer Science '27" },
    ],
    raising: false,
    logo_path: null,
    listed: true,
    created_at: "2026-12-01T16:00:00.000Z",
    updated_at: "2026-12-01T16:00:00.000Z",
    updates: [],
  },
];

/** The startup every direction shows open as a dossier, and the founder's own on the dashboard. */
export const SAMPLE_OPEN = SAMPLE_STARTUPS[0];

const DAY = 86_400_000;
const today = Date.parse(PREVIEW_TODAY);

/** Days between a timestamp and the preview's "today". */
export const daysAgo = (timestamp: string) => Math.floor((today - Date.parse(timestamp)) / DAY);

/**
 * Updates per week over the last `weeks` weeks, oldest first (the last bin is
 * this week). For signal lines and activity readouts.
 */
export function weeklyActivity(startup: SampleStartup, weeks = 13): number[] {
  const bins = Array.from({ length: weeks }, () => 0);
  for (const update of startup.updates) {
    const week = Math.floor(daysAgo(update.created_at) / 7);
    if (week >= 0 && week < weeks) bins[weeks - 1 - week] += 1;
  }
  return bins;
}

/** Updates in the last `days` days. */
export const recentCount = (startup: SampleStartup, days: number) =>
  startup.updates.filter((x) => daysAgo(x.created_at) < days).length;

/** "Dec 2", for compact dates in the current year. */
export function shortDate(timestamp: string) {
  return new Date(timestamp).toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" });
}

/** How many of the optional details a startup has filled in, like the dashboard's "7 of 9 details added". */
export function detailsFilled(s: SampleStartup) {
  const checks = [
    Boolean(s.website),
    Boolean(s.stage),
    s.sectors.length > 0,
    Boolean(s.location),
    s.founded_year !== null,
    s.team_size !== null,
    s.founders.length > 0,
    s.raising !== null,
    Boolean(s.logo_path),
  ];
  return { filled: checks.filter(Boolean).length, total: checks.length };
}
