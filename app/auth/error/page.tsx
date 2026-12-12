import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { AuthCard } from "@/components/auth/auth-card";
import { AUTH_LINK, authButtonClass } from "@/components/auth/styles";
import { CardPage } from "@/components/card-page";

export const metadata: Metadata = {
  title: "Something went wrong",
  description: "An email link couldn't be opened.",
  robots: { index: false, follow: false },
};

type SearchParams = Promise<Record<string, string | string[] | undefined>>;
type Flow = "signup" | "recovery";
type Action = { label: string; href: string };

const SIGN_IN: Action = { label: "Sign in", href: "/auth/login" };
const NEW_RESET_LINK: Action = { label: "Request a new reset link", href: "/auth/forgot-password" };
const NEW_CONFIRMATION: Action = { label: "Send a new confirmation email", href: "/auth/sign-up-success" };

/** What each reason from /auth/confirm means, and the way forward for each kind of email. */
const REASONS: Record<string, { title: string; body: Record<Flow, string>; actions: Record<Flow, [Action, Action?]> }> = {
  link_expired: {
    title: "This link has expired",
    body: {
      signup:
        "Links in our emails work once, for a limited time. If you've already confirmed your email, sign in. If not, send yourself a new confirmation email.",
      recovery: "Reset links work once, for a limited time. Request a new one and open it in this browser.",
    },
    actions: { signup: [SIGN_IN, NEW_CONFIRMATION], recovery: [NEW_RESET_LINK, SIGN_IN] },
  },
  link_invalid: {
    title: "This link doesn't work",
    body: {
      signup:
        "It may be incomplete or already used. Open it straight from the email. If you've already confirmed your email, sign in.",
      recovery: "It may be incomplete or already used. Request a new reset link and open it straight from the email.",
    },
    actions: { signup: [SIGN_IN, NEW_CONFIRMATION], recovery: [NEW_RESET_LINK, SIGN_IN] },
  },
  other_browser: {
    title: "Open the link in the same browser",
    body: {
      signup:
        "Confirmation links finish in the browser where you created your account. Your email is most likely confirmed already, so try signing in here.",
      recovery:
        "Reset links only work in the browser where you asked for them. Request a new link from this browser, or open the email in the other one.",
    },
    actions: { signup: [SIGN_IN, NEW_CONFIRMATION], recovery: [NEW_RESET_LINK, SIGN_IN] },
  },
  missing_link: {
    title: "This link is incomplete",
    body: {
      signup: "Open the link straight from the email, or copy the whole address into your browser.",
      recovery: "Open the link straight from the email, or copy the whole address into your browser.",
    },
    actions: { signup: [SIGN_IN, NEW_CONFIRMATION], recovery: [NEW_RESET_LINK, SIGN_IN] },
  },
  rate_limited: {
    title: "Too many attempts",
    body: {
      signup: "Wait a few minutes, then open the link again.",
      recovery: "Wait a few minutes, then open the link again.",
    },
    actions: { signup: [SIGN_IN], recovery: [SIGN_IN] },
  },
};

/** The shape of the reasons /auth/confirm sends (letters, digits, underscores). */
const REASON_SHAPE = /^[a-z0-9_]{1,64}$/;

function first(value: string | string[] | undefined) {
  return typeof value === "string" ? value : Array.isArray(value) ? value[0] : undefined;
}

function Actions({ actions }: { actions: [Action, Action?] }) {
  const [primary, secondary] = actions;
  return (
    <div className="flex flex-col gap-3">
      <Link href={primary.href} className={authButtonClass()}>
        {primary.label}
      </Link>
      {secondary && (
        <Link href={secondary.href} className={authButtonClass("secondary")}>
          {secondary.label}
        </Link>
      )}
    </div>
  );
}

async function ErrorDetails({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams;
  // Only known reasons are explained. Anything else gets the general message,
  // and nothing from the URL is shown, so a crafted link can't put its own
  // words on this page. /auth/confirm logs the underlying error.
  const raw = first(params.error) ?? "";
  const reason = REASON_SHAPE.test(raw) ? raw : "";
  const flow: Flow = first(params.flow) === "recovery" ? "recovery" : "signup";
  const known = reason && Object.hasOwn(REASONS, reason) ? REASONS[reason] : undefined;

  if (known) {
    return (
      <AuthCard title={known.title} description={known.body[flow]}>
        <Actions actions={known.actions[flow]} />
      </AuthCard>
    );
  }

  return (
    <AuthCard
      title="Something went wrong"
      description="We couldn't finish that step. Open the link from the email again, or sign in."
    >
      <Actions actions={[SIGN_IN]} />
    </AuthCard>
  );
}

export default function Page({ searchParams }: { searchParams: SearchParams }) {
  return (
    <CardPage maxWidth="md">
      <Suspense
        fallback={
          <AuthCard title="Something went wrong" description="Loading the details…">
            <p className="text-sm leading-5">
              <Link href="/auth/login" className={AUTH_LINK}>
                Sign in
              </Link>
            </p>
          </AuthCard>
        }
      >
        <ErrorDetails searchParams={searchParams} />
      </Suspense>
    </CardPage>
  );
}
