"use client";

import dynamic from "next/dynamic";
import { ICON_BUTTON } from "./styles";

/** The account menu in its own script, so signed-out visitors never download it. */
export const AccountMenu = dynamic(() => import("./account-menu").then((module) => module.AccountMenu), {
  loading: () => <span aria-hidden="true" className={ICON_BUTTON.scene} />,
});
