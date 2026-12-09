import { redirect } from "next/navigation";

// The founder edits everything on /dashboard now (their dossier, edited in
// place), so this older address leads there.
export default function Page() {
  redirect("/dashboard");
}
