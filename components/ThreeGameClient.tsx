"use client";

import { useEffect, useRef } from "react";
import { createThreeGame, type ThreeGameHandle } from "@/game/createThreeGame";

interface ThreeGameClientProps {
  onConnectionChange?: (connected: boolean) => void;
}

export function ThreeGameClient({ onConnectionChange }: ThreeGameClientProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const gameRef = useRef<ThreeGameHandle | null>(null);

  useEffect(() => {
    if (!containerRef.current || gameRef.current) {
      return;
    }

    const game = createThreeGame(containerRef.current, {
      onConnectionChange
    });
    gameRef.current = game;

    return () => {
      game.dispose();
      gameRef.current = null;
    };
  }, [onConnectionChange]);

  return <div ref={containerRef} className="three-game-canvas" />;
}
