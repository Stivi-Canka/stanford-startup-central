import Link from "next/link";
import { Button } from "./ui/button";
import { createClient } from "@/lib/supabase/server";
import { LogoutButton } from "./logout-button";

/** Full-width 44px buttons for the phone menu, with the site's gold focus ring. */
const MENU_BUTTON =
  "h-11 w-full text-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-200";

/**
 * Sign in / Sign up, or the signed-in user's email and Log out. Reads cookies,
 * so it needs a <Suspense> parent. `"inline"` (default) is the header row;
 * `"menu"` stacks full-width buttons for the phone menu.
 */
export async function AuthButton({ variant = "inline" }: { variant?: "inline" | "menu" }) {
  const supabase = await createClient();

  // You can also use getUser() which will be slower.
  const { data } = await supabase.auth.getClaims();

  const user = data?.claims;

  if (variant === "menu") {
    return user ? (
      <div className="flex flex-col gap-3">
        <p className="truncate px-3 text-sm text-zinc-300">
          Signed in as <span className="font-medium text-white">{user.email}</span>
        </p>
        <LogoutButton className={MENU_BUTTON} />
      </div>
    ) : (
      <div className="flex flex-col gap-2">
        <Button asChild variant="outline" className={MENU_BUTTON}>
          <Link href="/auth/login">Sign in</Link>
        </Button>
        <Button asChild className={MENU_BUTTON}>
          <Link href="/auth/sign-up">Sign up</Link>
        </Button>
      </div>
    );
  }

  return user ? (
    <div className="flex min-w-0 items-center gap-4">
      {/* Only on wide screens, so the header still fits with the links and the sky toggle. */}
      <span className="hidden max-w-[14rem] truncate xl:inline">Hey, {user.email}!</span>
      <LogoutButton size="sm" />
    </div>
  ) : (
    <div className="flex gap-2">
      <Button asChild size="sm" variant={"outline"}>
        <Link href="/auth/login">Sign in</Link>
      </Button>
      <Button asChild size="sm" variant={"default"}>
        <Link href="/auth/sign-up">Sign up</Link>
      </Button>
    </div>
  );
}
