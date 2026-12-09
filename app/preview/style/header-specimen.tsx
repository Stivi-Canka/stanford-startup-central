"use client";

import { X } from "lucide-react";
import { buttonClass } from "@/components/paper/button";
import { menuToggleClass } from "@/components/paper/header";
import { LABEL, META } from "@/components/paper/tokens";
import { cn } from "@/lib/utils";
import { HeaderPreview } from "./catalogue-demo";

// TEMPORARY (design-v2 style tile): the header signed in, and the phone menu
// (DESIGN.md §6.1). The phone menu is a static copy at phone size here.

const ROW =
  "flex h-14 items-center border-b border-rule text-[17px] font-semibold text-ink";

export function HeaderSpecimen() {
  return (
    <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_390px]">
      <div>
        <p className={cn(LABEL, "mb-2")}>Signed in (open the account menu)</p>
        <div className="rounded-[2px] border border-rule bg-paper">
          <HeaderPreview signedIn />
        </div>
      </div>
      <div>
        <p className={cn(LABEL, "mb-2")}>Phone menu</p>
        <div aria-hidden="true" className="h-[520px] w-full max-w-[390px] overflow-hidden rounded-[2px] border border-rule bg-paper">
          <div className="flex h-14 items-center justify-between px-5">
            <span className="text-[17px] font-[650] tracking-[-0.01em] text-ink">Stanford Startup Central</span>
            <span className={menuToggleClass("paper")}>
              <X strokeWidth={1.5} />
            </span>
          </div>
          <div className="px-5 pt-4">
            <div className={cn(ROW, "border-t")}>Browse startups</div>
            <div className={ROW}>Dashboard</div>
            <div className={ROW}>Settings</div>
            <div className={ROW}>About</div>
            <div className="mt-6">
              <span className={buttonClass({ variant: "secondary", className: "w-full" })}>Sign out</span>
            </div>
            <p className={cn(META, "mt-8")}>A student-led project of Stanford Founders Club.</p>
          </div>
        </div>
      </div>
    </div>
  );
}
