import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Suspense } from "react";
import { AdminPage, AdminSkeleton, AdminTabs } from "@/components/admin/admin-shell";
import { EventForm } from "@/components/admin/event-form";
import { buttonClass } from "@/components/paper/button";
import { H2 } from "@/components/paper/tokens";
import { recordAdminView, requireAdmin } from "@/lib/admin";

export const metadata: Metadata = { title: "Admin", robots: { index: false, follow: false } };

// /admin/events/new: create an event (a draft until published).
export default function NewEventPage() {
  return (
    <AdminPage context="New event">
      <Suspense fallback={<AdminSkeleton />}>
        <Content />
      </Suspense>
    </AdminPage>
  );
}

async function Content() {
  await requireAdmin();
  await recordAdminView("view new event");
  return (
    <>
      <AdminTabs current="events" />
      <Link href="/admin/events" className={buttonClass({ variant: "quiet", size: "sm", className: "-ml-3.5 mb-4" })}>
        <ArrowLeft aria-hidden="true" strokeWidth={1.5} />
        All events
      </Link>
      <h2 className={`${H2} mb-8`}>New event</h2>
      <EventForm />
    </>
  );
}
