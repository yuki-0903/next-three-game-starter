"use client";

import { useCallback, useMemo, useState } from "react";
import { AudioToggle } from "@/components/AudioToggle";
import { BgmPlayer } from "@/components/BgmPlayer";
import { ThreeGameClient } from "@/components/ThreeGameClient";
import { loadAudioSettings, saveAudioSettings, type AudioSettings } from "@/game/systems/AudioSettings";
import { startBgm, stopBgm } from "@/game/systems/Bgm";

export function GameShell() {
  const [isConnected, setIsConnected] = useState(false);
  const [audioSettings, setAudioSettings] = useState<AudioSettings>(() => loadAudioSettings());

  const statusLabel = useMemo(() => (isConnected ? "ONLINE" : "LOCAL"), [isConnected]);

  const updateAudioSettings = useCallback((nextSettings: AudioSettings) => {
    saveAudioSettings(nextSettings);
    setAudioSettings(nextSettings);

    if (nextSettings.bgmEnabled) {
      startBgm();
    } else {
      stopBgm();
    }
  }, []);

  return (
    <main className="app-shell">
      <BgmPlayer />
      <div className="orientation-stage">
        <section className="game-frame" aria-label="Next Three Game">
          <ThreeGameClient onConnectionChange={setIsConnected} />
          <div className="hud">
            <div className="hud__top">
              <div className="hud__brand">NEXT THREE GAME</div>
              <div className="hud__status">{statusLabel}</div>
            </div>
            <AudioToggle settings={audioSettings} onChange={updateAudioSettings} />
          </div>
          <div className="unsupported-screen" role="status">
            <div className="unsupported-screen__panel">
              <h1 className="unsupported-screen__title">PC WINDOW TOO SMALL</h1>
              <p className="unsupported-screen__body">横幅768pxより広い画面でプレイしてください。</p>
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}
