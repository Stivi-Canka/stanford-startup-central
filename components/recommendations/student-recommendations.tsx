import Link from "next/link";
import { EmptyState, LoadError, OPPORTUNITIES_PATH } from "@/components/dashboard/investor/states";
import { H3, LINK, META } from "@/components/paper/tokens";
import { getOwnStudentProfile, type Viewer } from "@/lib/auth";
import { recommendForStudent } from "@/lib/recommendations";
import { cn } from "@/lib/utils";
import { FolderReasons, RoleRows, SUBHEAD } from "./parts";

// "Recommended for you" on the student Opportunities tab: open roles and
// startups picked from the student's own profile (opportunities, expertise,
// industries, location, commitment), each with one reason. Reads the session:
// render inside <Suspense>.

export async function StudentRecommendations({ viewer }: { viewer: Viewer }) {
  const profile = await getOwnStudentProfile(viewer.id);
  if (!profile) return null;
  const profileBase = viewer.roles.length > 1 ? "/dashboard/profile?role=student" : "/dashboard/profile";
  const result = await recommendForStudent(viewer.id, profile);

  const missing = [
    profile.opportunities.length === 0 ? { label: "opportunities", anchor: "opportunities" } : null,
    profile.expertise.length === 0 ? { label: "expertise", anchor: "expertise" } : null,
    profile.preferred_industries.length === 0 ? { label: "industries", anchor: "industries" } : null,
  ].filter((m): m is { label: string; anchor: string } => m !== null);

  return (
    <section aria-labelledby="recommended-title">
      <h2 id="recommended-title" className={H3}>
        Recommended for you
      </h2>
      <p className="mt-1 max-w-[60ch] text-[15px] leading-[22px] text-ink-2">
        Open roles and startups that fit your profile. Only you see these.
      </p>
      <div className="mt-6">
        <Body result={result} profileBase={profileBase} missing={missing} />
      </div>
    </section>
  );
}

function Body({
  result,
  profileBase,
  missing,
}: {
  result: Awaited<ReturnType<typeof recommendForStudent>>;
  profileBase: string;
  missing: { label: string; anchor: string }[];
}) {
  if (result.status === "error") {
    return <LoadError message="Couldn't load your recommendations." retryHref={OPPORTUNITIES_PATH} />;
  }
  if (!result.hasInputs) {
    return (
      <EmptyState
        title="Tell us what you're looking for"
        message="Add the opportunities you want, your expertise and the industries you care about. We'll suggest open roles and startups here."
        action={{ href: `${profileBase}#opportunities`, label: "Edit your profile" }}
      />
    );
  }

  const { roles, startups } = result;
  const hint =
    missing.length > 0 ? (
      <p className={cn(META, "mt-4")}>
        For better suggestions, add your{" "}
        {missing.map((m, i) => (
          <span key={m.anchor}>
            {i > 0 && (i === missing.length - 1 ? " and " : ", ")}
            <Link href={`${profileBase}#${m.anchor}`} className={LINK}>
              {m.label}
            </Link>
          </span>
        ))}
        .
      </p>
    ) : null;

  if (roles.length === 0 && startups.length === 0) {
    return (
      <>
        <EmptyState
          title="Nothing matches yet"
          message="No open roles or startups fit your profile right now. New ones are added all the time."
          action={{ href: "/startups", label: "Browse startups" }}
        />
        {hint}
      </>
    );
  }

  return (
    <div className="space-y-10">
      {roles.length > 0 && (
        <div>
          <h3 className={SUBHEAD}>Open roles</h3>
          <div className="mt-3">
            <RoleRows roles={roles} />
          </div>
        </div>
      )}
      {startups.length > 0 && (
        <div>
          <h3 className={SUBHEAD}>Startups to follow</h3>
          <div className="mt-4">
            <FolderReasons items={startups} nameAs="span" />
          </div>
        </div>
      )}
      {hint}
    </div>
  );
}
