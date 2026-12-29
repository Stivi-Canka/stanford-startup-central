import type { Metadata } from "next";
import { Suspense } from "react";
import { AdminBackLink, AdminPage, AdminSkeleton, AdminTabs } from "@/components/admin/admin-shell";
import { EventForm } from "@/components/admin/event-form";
import { H2 } from "@/components/paper/tokens";
import { recordAdminView, requireAdmin } from "@/lib/admin";

export const metadata: Metadata = { title: "New event | Admin", robots: { index: false, follow: false } };

// /admin/events/new: create an event (a draft until published).
export default function NewEventPage() {
  return (
    <AdminPage>
      <Suspense fallback={<AdminSkeleton current="events" shape="form" title="New event" back />}>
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
      <AdminBackLink href="/admin/events">All events</AdminBackLink>
      <h2 className={`${H2} mb-8`}>New event</h2>
      <EventForm />
    </>
  );
}
