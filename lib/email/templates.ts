// Email templates (Milestone 7): pure functions from an outbox payload to a
// subject, a plain-text body and a minimal HTML body. No I/O, no clock.
//
// Rules: every value from the database is escaped in HTML and trimmed for
// subjects; links only ever point at this site (the origin passed in plus a
// same-site path built here from validated slugs, ids and tokens); no images,
// no tracking pixels; plain text always comes with the HTML.

import { DISCLAIMER, SITE_NAME } from "@/lib/site";
import { sectorLabel, stageLabel } from "@/lib/startups";

export type EmailContent = { subject: string; text: string; html: string };

/** A built email plus its one-click unsubscribe URL when it has one. */
export type BuiltEmail = EmailContent & { unsubscribeUrl?: string };

export const PREFERENCES_PATH = "/dashboard/account#notifications";
export const NOTIFICATIONS_PATH = "/dashboard/notifications";

// ---------------------------------------------------------------------------
// Validation and cleaning
// ---------------------------------------------------------------------------

const TOKEN = /^[A-Za-z0-9_-]{32,128}$/;
const SLUG = /^[a-z0-9]+(-[a-z0-9]+)*$/;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

type Obj = Record<string, unknown>;

const asObj = (v: unknown): Obj => (v && typeof v === "object" && !Array.isArray(v) ? (v as Obj) : {});
const asArray = (v: unknown): unknown[] => (Array.isArray(v) ? v : []);

/** A one-line string from user data: control characters and runs of whitespace collapsed, capped. */
function clean(v: unknown, max: number): string | null {
  if (typeof v !== "string") return null;
  const s = v.replace(/[\u0000-\u001f\u007f-\u009f\u2028\u2029]+/g, " ").replace(/\s+/g, " ").trim();
  if (!s) return null;
  const chars = Array.from(s);
  return chars.length > max ? `${chars.slice(0, max - 1).join("").trimEnd()}…` : s;
}

const token = (v: unknown): string | null => (typeof v === "string" && TOKEN.test(v) ? v : null);
const slug = (v: unknown): string | null => (typeof v === "string" && v.length <= 100 && SLUG.test(v) ? v : null);
const uuid = (v: unknown): string | null => (typeof v === "string" && UUID.test(v) ? v.toLowerCase() : null);

/** Escape text for HTML element content and double-quoted attributes. */
export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/** An absolute URL on this site. `path` is always built here, never taken from data. */
function link(origin: string, path: string): string {
  return `${origin.replace(/\/+$/, "")}${path}`;
}

function formatDay(iso: unknown): string | null {
  if (typeof iso !== "string") return null;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return null;
  return new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", timeZone: "America/Los_Angeles" }).format(d);
}

// ---------------------------------------------------------------------------
// Layout
// ---------------------------------------------------------------------------

const FONT = "-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif";
const INK = "#1C1B19";
const INK_2 = "#48453F";
const INK_3 = "#605B53";
const GOLD = "#D6AF4D";
const GOLD_INK = "#7A5A12";
const RULE = "#CFCBC2";

/** A block of an email body: a paragraph, a list of linked items, or a section heading. */
type Block =
  | { type: "p"; text: string }
  | { type: "h2"; text: string }
  | { type: "items"; items: { title: string; href: string; lines: string[] }[] };

type Layout = {
  subject: string;
  heading: string;
  preheader: string;
  blocks: Block[];
  cta: { label: string; href: string };
  /** Footer lines in plain words (why they got it, what to do if not them). */
  footnote: string;
  /** Unsubscribe and preferences links, for notification and digest emails. */
  manage?: { unsubscribeUrl: string; preferencesUrl: string };
};

function renderText(l: Layout): string {
  const out: string[] = [l.heading, ""];
  for (const b of l.blocks) {
    if (b.type === "p") out.push(b.text, "");
    else if (b.type === "h2") out.push(b.text, "");
    else {
      for (const item of b.items) {
        out.push(`- ${item.title}`);
        for (const line of item.lines) out.push(`  ${line}`);
        out.push(`  ${item.href}`, "");
      }
    }
  }
  out.push(`${l.cta.label}: ${l.cta.href}`, "", "--", l.footnote);
  if (l.manage) {
    out.push(`Unsubscribe: ${l.manage.unsubscribeUrl}`, `Email preferences: ${l.manage.preferencesUrl}`);
  }
  out.push("", `${SITE_NAME}. ${DISCLAIMER}`);
  return out.join("\n");
}

function renderHtml(l: Layout): string {
  const e = escapeHtml;
  const p = (text: string, style = "") =>
    `<p style="margin:0 0 16px;font-family:${FONT};font-size:16px;line-height:24px;color:${INK};${style}">${e(text)}</p>`;
  const body = l.blocks
    .map((b) => {
      if (b.type === "p") return p(b.text);
      if (b.type === "h2") {
        return `<h2 style="margin:24px 0 8px;font-family:${FONT};font-size:14px;line-height:20px;font-weight:600;color:${INK_2};">${e(b.text)}</h2>`;
      }
      const items = b.items
        .map(
          (item) =>
            `<li style="margin:0;padding:12px 0;border-top:1px solid ${RULE};">` +
            `<a href="${e(item.href)}" style="font-family:${FONT};font-size:16px;line-height:24px;font-weight:600;color:${INK};text-decoration:underline;text-decoration-color:${GOLD};">${e(item.title)}</a>` +
            item.lines
              .map(
                (line) =>
                  `<div style="font-family:${FONT};font-size:14px;line-height:20px;color:${INK_2};margin-top:2px;">${e(line)}</div>`,
              )
              .join("") +
            `</li>`,
        )
        .join("");
      return `<ul style="list-style:none;margin:0 0 16px;padding:0;border-bottom:1px solid ${RULE};">${items}</ul>`;
    })
    .join("");

  const small = (inner: string) =>
    `<p style="margin:0 0 8px;font-family:${FONT};font-size:13px;line-height:20px;color:${INK_3};">${inner}</p>`;
  const footerLink = (href: string, label: string) =>
    `<a href="${e(href)}" style="color:${GOLD_INK};text-decoration:underline;">${e(label)}</a>`;

  return [
    `<!doctype html>`,
    `<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">`,
    `<meta name="color-scheme" content="light"><meta name="supported-color-schemes" content="light">`,
    `<title>${e(l.subject)}</title></head>`,
    `<body style="margin:0;padding:0;background:#ffffff;color:${INK};">`,
    `<div style="display:none;max-height:0;overflow:hidden;opacity:0;color:#ffffff;">${e(l.preheader)}</div>`,
    `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:#ffffff;">`,
    `<tr><td align="center" style="padding:32px 16px;">`,
    `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:560px;">`,
    `<tr><td style="font-family:${FONT};font-size:14px;line-height:20px;font-weight:600;color:${INK};padding-bottom:12px;">${e(SITE_NAME)}</td></tr>`,
    `<tr><td style="padding-bottom:24px;"><div style="height:2px;line-height:2px;font-size:0;background:${GOLD};">&nbsp;</div></td></tr>`,
    `<tr><td>`,
    `<h1 style="margin:0 0 16px;font-family:${FONT};font-size:24px;line-height:30px;font-weight:700;color:${INK};">${e(l.heading)}</h1>`,
    body,
    `<p style="margin:8px 0 24px;"><a href="${e(l.cta.href)}" style="display:inline-block;background:${INK};color:#ffffff;font-family:${FONT};font-size:15px;line-height:20px;font-weight:600;text-decoration:none;padding:12px 20px;border-radius:6px;">${e(l.cta.label)}</a></p>`,
    small(`Or open this link: ${footerLink(l.cta.href, l.cta.href)}`),
    `</td></tr>`,
    `<tr><td style="padding-top:24px;border-top:1px solid ${RULE};">`,
    small(e(l.footnote)),
    l.manage
      ? small(
          `${footerLink(l.manage.unsubscribeUrl, "Unsubscribe")} &nbsp;&middot;&nbsp; ${footerLink(l.manage.preferencesUrl, "Email preferences")}`,
        )
      : "",
    small(e(`${SITE_NAME}. ${DISCLAIMER}`)),
    `</td></tr></table></td></tr></table></body></html>`,
  ].join("");
}

function render(l: Layout): EmailContent {
  return { subject: l.subject, text: renderText(l), html: renderHtml(l) };
}

/**
 * Footer links. `k` only tells the unsubscribe page what to describe before
 * the button is pressed; the token alone decides what is turned off.
 */
function manageLinks(origin: string, unsubscribeToken: string, scope: "digest" | "notifications") {
  return {
    unsubscribeUrl: link(origin, `/email/unsubscribe?t=${encodeURIComponent(unsubscribeToken)}&k=${scope}`),
    preferencesUrl: link(origin, PREFERENCES_PATH),
  };
}

/** The one-click (RFC 8058) unsubscribe endpoint for an email's List-Unsubscribe header. */
function oneClickUrl(origin: string, unsubscribeToken: string) {
  return link(origin, `/api/email/unsubscribe?t=${encodeURIComponent(unsubscribeToken)}`);
}

// ---------------------------------------------------------------------------
// Notification emails
// ---------------------------------------------------------------------------

type NotificationCopy = { subject: string; heading?: string; body: string[]; cta: { label: string; path: string } };

function notificationCopy(kind: string, details: Obj): NotificationCopy {
  const name = clean(details.startup_name, 80) ?? "A startup";
  const role = clean(details.role_title, 80);
  const startupSlug = slug(details.startup_slug);
  const inbox = { label: "Open your inbox", path: "/dashboard/startup/inbox" };
  const intros = { label: "See your intros", path: "/dashboard/intros" };

  switch (kind) {
    case "intro_request":
      return {
        subject: `New intro request for ${name}`,
        body: [`An investor requested an intro to ${name}. Review their note in your inbox.`],
        cta: inbox,
      };
    case "interest":
      return {
        subject: `New student interest in ${name}`,
        body: [`A student expressed interest in ${name}. Review their profile in your inbox.`],
        cta: inbox,
      };
    case "intro_accepted":
      return {
        subject: `${name} accepted your request`,
        body: [`${name} accepted your request. Contact details are available on your intros page.`],
        cta: intros,
      };
    case "intro_declined":
      return {
        subject: `Update on your request to ${name}`,
        body: [`${name} declined your request at this time.`],
        cta: intros,
      };
    case "role_interest":
      return {
        subject: role ? `New application for ${role}` : `New application for ${name}`,
        heading: role ? `New application for ${role} at ${name}` : `New application for ${name}`,
        body: ["A student submitted an application. Review it in your inbox."],
        cta: { label: "Review application", path: "/dashboard/startup/inbox" },
      };
    case "application_status": {
      const opportunities = { label: "View applications", path: "/dashboard/opportunities" };
      if (details.application_status === "contacted") {
        return {
          subject: `${name} contacted you`,
          heading: role ? `${name} contacted you about ${role}` : `${name} contacted you about your application`,
          body: [`${name} wants to connect. Their contact details are available on your applications page.`],
          cta: opportunities,
        };
      }
      if (details.application_status === "not_a_fit") {
        return {
          subject: `Update on your application to ${name}`,
          body: [
            role
              ? `${name} reviewed your application for ${role} and is not moving forward at this time.`
              : `${name} reviewed your application and is not moving forward at this time.`,
          ],
          cta: { label: "Browse open roles", path: "/dashboard/opportunities" },
        };
      }
      return {
        subject: `Update on your application to ${name}`,
        body: [`${name} updated your application status.`],
        cta: opportunities,
      };
    }
    case "cofounder_match":
      return {
        subject: "New cofounder match",
        body: ["You have a mutual cofounder match. View their details on your matches page."],
        cta: { label: "View matches", path: "/dashboard/matches" },
      };
    case "event_status": {
      const title = clean(details.event_title, 120) ?? "An event";
      const eventId = uuid(details.event_id);
      const cta = eventId
        ? { label: "View event", path: `/events/${eventId}` }
        : { label: "Open notifications", path: NOTIFICATIONS_PATH };
      switch (details.event_status) {
        case "accepted":
          return { subject: `Accepted: ${title}`, body: [`Your application to ${title} was accepted.`], cta };
        case "waitlisted":
          return {
            subject: `Waitlisted: ${title}`,
            body: [`Your application to ${title} is on the waitlist.`],
            cta,
          };
        case "not_selected":
          return {
            subject: `Update on ${title}`,
            body: [`Your application to ${title} was not selected this cycle.`],
            cta,
          };
        default:
          return { subject: `Update on ${title}`, body: [`Your application to ${title} was updated.`], cta };
      }
    }
    case "startup_updates":
      return {
        subject: `${name} posted an update`,
        body: [`${name} posted a new update.`],
        cta: startupSlug
          ? { label: "Read update", path: `/startups/${startupSlug}` }
          : { label: "Open feed", path: "/dashboard/feed" },
      };
    default:
      return {
        subject: `New notification on ${SITE_NAME}`,
        body: ["You have a new notification."],
        cta: { label: "Open notifications", path: NOTIFICATIONS_PATH },
      };
  }
}

/** A notification email, or null when the payload can't be used (no unsubscribe token). */
export function notificationEmail(payload: unknown, origin: string): BuiltEmail | null {
  const p = asObj(payload);
  const unsubscribe = token(p.unsubscribe_token);
  if (!unsubscribe) return null;
  const kind = typeof p.kind === "string" ? p.kind : "";
  const copy = notificationCopy(kind, asObj(p.details));
  const updates = kind === "startup_updates";
  const content = render({
    subject: copy.subject,
    heading: copy.heading ?? copy.subject,
    preheader: copy.body[0] ?? copy.subject,
    blocks: copy.body.map((text) => ({ type: "p", text })),
    cta: { label: copy.cta.label, href: link(origin, copy.cta.path) },
    footnote: updates
      ? "You received this because update emails are enabled in your preferences."
      : "You received this because notification emails are enabled in your preferences.",
    manage: manageLinks(origin, unsubscribe, "notifications"),
  });
  return { ...content, unsubscribeUrl: oneClickUrl(origin, unsubscribe) };
}

// ---------------------------------------------------------------------------
// Weekly digest
// ---------------------------------------------------------------------------

export type DigestUpdate = { startupName: string; title: string; href: string; day: string | null };
export type DigestStartup = { name: string; oneLiner: string | null; reason: string | null; href: string };

/**
 * Why a startup is in the digest: the payload's `sectors` are only the ones
 * that overlap the reader's focus, and the stage counts only when the
 * database says it matches (`stage_match`).
 */
function digestReason(st: Obj): string | null {
  const sectors = asArray(st.sectors)
    .filter((v): v is string => typeof v === "string")
    .map(sectorLabel);
  const stage = st.stage_match === true && typeof st.stage === "string" ? stageLabel(st.stage) : null;
  if (sectors.length > 0) return `Matches your focus: ${[...sectors, ...(stage ? [stage] : [])].join(", ")}`;
  if (stage) return `Matches your stage focus: ${stage}`;
  return null;
}

/** The readable parts of a digest payload (also used by the digest preview). */
export function parseDigest(payload: unknown, origin: string): { updates: DigestUpdate[]; startups: DigestStartup[] } {
  const p = asObj(payload);
  const updates: DigestUpdate[] = [];
  for (const raw of asArray(p.updates)) {
    const u = asObj(raw);
    const s = slug(u.startup_slug);
    const title = clean(u.title, 120);
    if (!s || !title) continue;
    const id = uuid(u.update_id);
    updates.push({
      startupName: clean(u.startup_name, 80) ?? "A startup",
      title,
      href: link(origin, `/startups/${s}${id ? `#update-${id}` : ""}`),
      day: formatDay(u.created_at),
    });
  }
  const startups: DigestStartup[] = [];
  for (const raw of asArray(p.startups)) {
    const st = asObj(raw);
    const s = slug(st.slug);
    const name = clean(st.name, 80);
    if (!s || !name) continue;
    startups.push({
      name,
      oneLiner: clean(st.one_liner, 140),
      reason: digestReason(st),
      href: link(origin, `/startups/${s}`),
    });
  }
  return { updates, startups };
}

/** The weekly digest, or null when there's nothing to send or no unsubscribe token. */
export function digestEmail(payload: unknown, origin: string): BuiltEmail | null {
  const unsubscribe = token(asObj(payload).unsubscribe_token);
  if (!unsubscribe) return null;
  const { updates, startups } = parseDigest(payload, origin);
  if (updates.length === 0 && startups.length === 0) return null;

  const blocks: Block[] = [];
  const summary: string[] = [];
  if (updates.length > 0) summary.push(updates.length === 1 ? "1 update" : `${updates.length} updates`);
  if (startups.length > 0) summary.push(startups.length === 1 ? "1 new startup" : `${startups.length} new startups`);
  blocks.push({ type: "p", text: `This week: ${summary.join(" and ")}.` });
  if (updates.length > 0) {
    blocks.push({ type: "h2", text: "Updates from followed startups" });
    blocks.push({
      type: "items",
      items: updates.map((u) => ({
        title: `${u.startupName}: ${u.title}`,
        href: u.href,
        lines: u.day ? [u.day] : [],
      })),
    });
  }
  if (startups.length > 0) {
    blocks.push({ type: "h2", text: "Matching new startups" });
    blocks.push({
      type: "items",
      items: startups.map((s) => ({
        title: s.name,
        href: s.href,
        lines: [s.oneLiner, s.reason].filter((line): line is string => Boolean(line)),
      })),
    });
  }

  const content = render({
    subject: `Weekly digest | ${SITE_NAME}`,
    heading: "Weekly digest",
    preheader: `This week: ${summary.join(" and ")}.`,
    blocks,
    cta: { label: updates.length > 0 ? "Open feed" : "Browse startups", href: link(origin, updates.length > 0 ? "/dashboard/feed" : "/startups") },
    footnote: "You received this because the weekly digest is enabled in your preferences.",
    manage: manageLinks(origin, unsubscribe, "digest"),
  });
  return { ...content, unsubscribeUrl: oneClickUrl(origin, unsubscribe) };
}

// ---------------------------------------------------------------------------
// Secondary Stanford email verification
// ---------------------------------------------------------------------------

/** The verification link email for a secondary Stanford address, or null without a valid token. */
export function verifySecondaryEmail(payload: unknown, origin: string): BuiltEmail | null {
  const t = token(asObj(payload).token);
  if (!t) return null;
  return render({
    subject: "Confirm your Stanford email",
    heading: "Confirm your Stanford email",
    preheader: "Someone asked to add this address to their account.",
    blocks: [
      { type: "p", text: `Someone asked to add this address to their ${SITE_NAME} account. Confirm only if it was you.` },
      { type: "p", text: "This link expires in 24 hours." },
    ],
    cta: { label: "Confirm this address", href: link(origin, `/email/verify?t=${encodeURIComponent(t)}`) },
    footnote: "If you didn't ask for this, ignore this email. Nothing changes unless you open the link and press Confirm.",
  });
}

// ---------------------------------------------------------------------------
// Dispatch
// ---------------------------------------------------------------------------

/** Build the email for one outbox row, or null when the row can't be sent. */
export function buildEmail(kind: string, payload: unknown, origin: string): BuiltEmail | null {
  switch (kind) {
    case "notification":
      return notificationEmail(payload, origin);
    case "digest":
      return digestEmail(payload, origin);
    case "verify_secondary":
      return verifySecondaryEmail(payload, origin);
    default:
      return null;
  }
}
