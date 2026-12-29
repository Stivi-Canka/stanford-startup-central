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
const NEW_RESET_LINK: Action = { label: "New reset link", href: "/auth/forgot-password" };
const NEW_CONFIRMATION: Action = { label: "Resend confirmation", href: "/auth/sign-up-success" };

/** What each reason from /auth/confirm means, and the way forward for each kind of email. */
const REASONS: Record<string, { title: string; body: Record<Flow, string>; actions: Record<Flow, [Action, Action?]> }> = {
  link_expired: {
    title: "Link expired",
    body: {
      signup: "Sign in or get a new link.",
      recovery: "Get a new reset link.",
    },
    actions: { signup: [SIGN_IN, NEW_CONFIRMATION], recovery: [NEW_RESET_LINK, SIGN_IN] },
  },
  link_invalid: {
    title: "Invalid link",
    body: {
      signup: "Open it straight from your email.",
      recovery: "Open it straight from your email.",
    },
    actions: { signup: [SIGN_IN, NEW_CONFIRMATION], recovery: [NEW_RESET_LINK, SIGN_IN] },
  },
  other_browser: {
    title: "Different browser",
    body: {
      signup: "Open the link where you signed up.",
      recovery: "Open the link where you asked for it.",
    },
    actions: { signup: [SIGN_IN, NEW_CONFIRMATION], recovery: [NEW_RESET_LINK, SIGN_IN] },
  },
  missing_link: {
    title: "Incomplete link",
    body: {
      signup: "Open the full link from your email.",
      recovery: "Open the full link from your email.",
    },
    actions: { signup: [SIGN_IN, NEW_CONFIRMATION], recovery: [NEW_RESET_LINK, SIGN_IN] },
  },
  rate_limited: {
    title: "Too many attempts",
    body: {
      signup: "Wait a few minutes, then try again.",
      recovery: "Wait a few minutes, then try again.",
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
  if (first(params.flow) === "google") {
    return (
      <AuthCard title="Google sign-in stopped" description="Try again, or use your email and password.">
        <Actions actions={[SIGN_IN]} />
      </AuthCard>
    );
  }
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
      title="Link didn't work"
      description="Open it again from your email."
    >
      <Actions actions={flow === "recovery" ? [NEW_RESET_LINK, SIGN_IN] : [SIGN_IN]} />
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
