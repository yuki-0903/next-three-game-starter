"use client";

import { useEffect } from "react";
import { preloadBgm } from "@/game/systems/Bgm";
import { preloadSfx } from "@/game/systems/Sfx";

export function BgmPlayer() {
  useEffect(() => {
    preloadBgm();
    preloadSfx();
  }, []);

  return null;
}
