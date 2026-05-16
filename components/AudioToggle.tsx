"use client";

import type { AudioSettings } from "@/game/systems/AudioSettings";
import { unlockSfx } from "@/game/systems/Sfx";

interface AudioToggleProps {
  settings: AudioSettings;
  onChange: (settings: AudioSettings) => void;
}

export function AudioToggle({ settings, onChange }: AudioToggleProps) {
  const toggleBgm = () => {
    unlockSfx();
    onChange({
      ...settings,
      bgmEnabled: !settings.bgmEnabled
    });
  };

  const toggleSe = () => {
    unlockSfx();
    onChange({
      ...settings,
      seEnabled: !settings.seEnabled
    });
  };

  return (
    <div className="hud__controls" aria-label="Audio settings">
      <button type="button" className="hud__button" aria-pressed={settings.bgmEnabled} onClick={toggleBgm}>
        BGM {settings.bgmEnabled ? "ON" : "OFF"}
      </button>
      <button type="button" className="hud__button" aria-pressed={settings.seEnabled} onClick={toggleSe}>
        SE {settings.seEnabled ? "ON" : "OFF"}
      </button>
    </div>
  );
}
