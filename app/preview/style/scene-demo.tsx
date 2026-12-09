"use client";

import { useState } from "react";
import { Button, buttonClass } from "@/components/paper/button";
import { Field, Input } from "@/components/paper/field";
import { LINK, META, TOUCH_LINK } from "@/components/paper/tokens";
import { cn } from "@/lib/utils";
import { HeaderPreview } from "./catalogue-demo";

// TEMPORARY (design-v2 style tile): Print components on the Scene. The sky
// here is a static stand-in (the real pages draw PageSky behind it): the
// header in its Scene tone, the hero's two buttons, and the sign-in card.

const SKY =
  "radial-gradient(circle at 50% 50%, rgb(150 165 210 / 0.14) 1px, transparent 1.5px) 0 0 / 8px 8px, linear-gradient(180deg, #0a0f24 0%, #111933 62%, #04060b 100%)";

export function SceneDemo() {
  const [email, setEmail] = useState("");
  return (
    <>
    <p className={cn(META, "mb-3")}>The sky is a flat stand-in here. The sign-in pages keep their own animated sky.</p>
    <div className="relative overflow-hidden rounded-[2px] text-paper-board" style={{ background: SKY }}>
      <HeaderPreview tone="scene" />
      <div className="grid gap-10 px-5 pb-12 pt-6 sm:px-8 lg:grid-cols-[minmax(0,1fr)_400px] lg:px-12 lg:pb-16">
        <div className="self-end">
          <p className="text-[40px] font-bold leading-[44px] tracking-[-0.02em] text-paper-board sm:text-5xl sm:leading-[52px]">
            Stanford Startup Central
          </p>
          <p className="mt-3 max-w-xl text-lg leading-7 text-paper-board/[0.72]">Follow what Stanford founders are building, update by update.</p>
          <div className="mt-6 flex flex-wrap gap-3">
            <a href="#top" className={buttonClass({ scene: true })}>
              Browse startups
            </a>
            <a href="#editor" className={buttonClass({ variant: "secondary", scene: true })}>
              Add your startup
            </a>
          </div>
          <p className="mt-6 text-[13px] text-paper-board/60">A student-led project of Stanford Founders Club.</p>
        </div>

        <form
          aria-labelledby="scene-card-title"
          onSubmit={(e) => e.preventDefault()}
          className="sky-avoid w-full max-w-[400px] rounded-[2px] bg-paper-sheet p-6 text-ink shadow-scene sm:p-8"
        >
          <h3 id="scene-card-title" className="text-2xl font-bold leading-[30px] tracking-[-0.02em] text-ink">
            Sign in
          </h3>
          <div className="mt-6 space-y-5">
            <Field id="scene-email" label="Email">
              {(control) => <Input {...control} type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@stanford.edu" />}
            </Field>
            <Field id="scene-password" label="Password">
              {(control) => <Input {...control} type="password" autoComplete="current-password" />}
            </Field>
          </div>
          <Button type="submit" className="mt-6 w-full">
            Sign in
          </Button>
          <div className="mt-5 flex flex-wrap items-center justify-between gap-3 text-sm">
            <a href="#scene" className={cn(LINK, TOUCH_LINK)}>
              Forgot password?
            </a>
            <p className="text-ink-2">
              New here?{" "}
              <a href="#scene" className={cn(LINK, TOUCH_LINK)}>
                Create an account
              </a>
            </p>
          </div>
          <p className={cn(META, "mt-6")}>A student-led project of Stanford Founders Club.</p>
        </form>
      </div>
    </div>
    </>
  );
}
