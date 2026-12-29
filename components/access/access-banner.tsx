import Link from "next/link";
import { buttonClass } from "@/components/paper/button";
import { CARD, SMALL } from "@/components/paper/tokens";
import { reapply } from "@/lib/access";
import { rolesToVerify, type Viewer } from "@/lib/auth";
import { formatAbsoluteDate } from "@/lib/dates";
import { roleLabel } from "@/lib/profiles";
import { cn } from "@/lib/utils";

// What an account is waiting on, at the top of its dashboard: a Stanford email
// to verify, or an investor application to send, wait for or send again. One
// line and its next step; nothing once every chosen role is open.

type Message = { title: string; body: string; action?: { href: string; label: string } };

function messageFor(viewer: Viewer, nowMs: number): Message | null {
  const waiting = rolesToVerify(viewer);
  if (waiting.length > 0) {
    return {
      title: "Verify your Stanford email",
      body: `It opens your ${waiting.map(roleLabel).join(" and ")} tools.`,
      action: { href: `/onboarding?role=${waiting[0]}`, label: "Verify" },
    };
  }
  const { investor } = viewer;
  if (investor.status === "pending") {
    return { title: "Your investor application is in", body: "An admin is reviewing it. We'll notify you here." };
  }
  if (!viewer.chosenRoles.includes("investor")) return null;
  if (investor.status === "none") {
    return {
      title: "Apply as an investor",
      body: "An admin approves investors before they can request intros.",
      action: { href: "/onboarding?role=investor", label: "Apply" },
    };
  }
  if (investor.status === "declined") {
    const again = reapply(investor, nowMs);
    const reason = investor.reason ? `${investor.reason} ` : "";
    return {
      title: "Your investor application was declined",
      body: again.can
        ? `${reason}You can apply once more.`
        : `${reason}${again.from ? `You can apply again on ${formatAbsoluteDate(again.from)}.` : ""}`.trim() || "You can still follow startups.",
      action: again.can ? { href: "/onboarding?role=investor", label: "Apply again" } : undefined,
    };
  }
  return null;
}

/** Render after the viewer is loaded (getViewer() has awaited io(), so the clock is per request). */
export function AccessBanner({ viewer, className }: { viewer: Viewer; className?: string }) {
  const message = messageFor(viewer, Date.now());
  if (!message) return null;
  return (
    <section
      aria-label="Your account"
      className={cn(CARD, "flex flex-wrap items-center justify-between gap-x-6 gap-y-3 px-5 py-4", className)}
    >
      <div className="min-w-0 flex-1 basis-64">
        <h2 className={cn(SMALL, "font-semibold")}>{message.title}</h2>
        <p className={cn(SMALL, "mt-0.5 break-words text-ink-2")}>{message.body}</p>
      </div>
      {message.action && (
        <Link href={message.action.href} className={buttonClass({ size: "sm" })}>
          {message.action.label}
        </Link>
      )}
    </section>
  );
}
