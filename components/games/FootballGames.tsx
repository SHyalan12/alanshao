"use client";

import { useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import Ball from "@/components/games/Ball";
import { useLanguage } from "@/components/LanguageContext";
import { content } from "@/lib/content";
import { setMuted, unlockSound, useMuted } from "@/components/games/sound";

// The football corner of the Life page. It starts as one quiet bar; opening it reveals the two games,
// and pressing Play swaps the pair for the game itself.

type GameId = "keepy" | "penalty";

const GAMES: { id: GameId; emoji: string }[] = [
  { id: "keepy", emoji: "⚽" },
  { id: "penalty", emoji: "🧤" },
];

function GameLoading() {
  const { lang } = useLanguage();
  return (
    <div className="flex items-center justify-center w-full aspect-[4/5] sm:aspect-[4/3] max-h-[75svh] rounded-lg border border-gray-100 dark:border-gray-700 bg-white/60 dark:bg-white/5 text-sm text-gray-400 dark:text-gray-500">
      {content[lang].life.games.loading}
    </div>
  );
}

// Each game is only downloaded once a visitor presses Play
const KeepyUppy = dynamic(() => import("./KeepyUppy"), { ssr: false, loading: GameLoading });
const PenaltyShootout = dynamic(() => import("./PenaltyShootout"), { ssr: false, loading: GameLoading });

export default function FootballGames() {
  const { lang } = useLanguage();
  const t = content[lang].life.games;
  const muted = useMuted();
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState<GameId | null>(null);

  const stageRef = useRef<HTMLDivElement>(null);
  const backRef = useRef<HTMLButtonElement>(null);
  const playRefs = useRef<Record<GameId, HTMLButtonElement | null>>({ keepy: null, penalty: null });
  const lastGame = useRef<GameId | null>(null);

  // Keep keyboard focus and the viewport with the visitor as the pair of games swaps for one game and back
  useEffect(() => {
    if (!active) {
      if (lastGame.current) playRefs.current[lastGame.current]?.focus({ preventScroll: true });
      lastGame.current = null;
      return;
    }
    lastGame.current = active;
    backRef.current?.focus({ preventScroll: true });

    const stage = stageRef.current;
    if (!stage) return;
    const bringIntoView = () => {
      const rect = stage.getBoundingClientRect();
      if (rect.top < 80 || rect.bottom > window.innerHeight) {
        const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        stage.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "start" });
      }
    };
    // The game arrives a moment after its loading box and can be taller, so check again as the stage settles
    const observer = new ResizeObserver(bringIntoView);
    observer.observe(stage);
    const settled = window.setTimeout(() => observer.disconnect(), 2000);

    // Escape leaves the game from anywhere on the page, not only while focus is inside it
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setActive(null);
    };
    document.addEventListener("keydown", onKeyDown);

    return () => {
      observer.disconnect();
      window.clearTimeout(settled);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [active]);

  const toggle = () => {
    // Folding the section away also ends whatever game is running
    if (open) setActive(null);
    setOpen(!open);
  };

  const play = (id: GameId) => {
    unlockSound();
    setActive(id);
  };

  return (
    <section aria-labelledby="football-games-heading">
      <h2 id="football-games-heading">
        <button
          type="button"
          onClick={toggle}
          aria-expanded={open}
          aria-controls="football-games-panel"
          className="group flex w-full items-center gap-4 px-5 py-4 text-left bg-white/60 dark:bg-white/5 backdrop-blur-sm border border-gray-100 dark:border-gray-700 rounded-lg hover:border-gray-300 dark:hover:border-gray-500 hover:bg-white/80 dark:hover:bg-white/10 transition-all cursor-pointer"
        >
          <span className="block w-9 h-9 shrink-0 transition-transform duration-500 ease-out group-hover:-translate-y-1 group-hover:rotate-[72deg]">
            <Ball className="w-full h-full" />
          </span>
          <span className="grow min-w-0">
            <span className="block font-serif text-lg font-semibold text-gray-900 dark:text-gray-100 group-hover:text-barca-red transition-colors">
              {t.heading}
            </span>
            <span className="block text-xs tracking-widest uppercase text-gray-400 dark:text-gray-500">{t.subtitle}</span>
          </span>
          <svg
            width="20"
            height="20"
            viewBox="0 0 20 20"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
            className={
              open
                ? "shrink-0 text-gray-400 dark:text-gray-500 transition-transform duration-300 rotate-180"
                : "shrink-0 text-gray-400 dark:text-gray-500 transition-transform duration-300"
            }
          >
            <polyline points="5 8 10 13 15 8" />
          </svg>
        </button>
      </h2>

      {/* Animating the grid row from 0fr to 1fr slides the panel open without needing to know its height */}
      <div
        id="football-games-panel"
        className={
          open
            ? "grid grid-rows-[1fr] transition-[grid-template-rows] duration-300 ease-out motion-reduce:transition-none"
            : "grid grid-rows-[0fr] transition-[grid-template-rows] duration-300 ease-out motion-reduce:transition-none"
        }
      >
        {/* The small side padding leaves room for focus rings, which the clipping would otherwise cut off */}
        <div className="min-h-0 overflow-hidden -mx-1 px-1" inert={!open}>
          <div className="pt-4 pb-1">
            {active === null ? (
              <div className="grid gap-4 sm:grid-cols-2">
                {GAMES.map(({ id, emoji }) => (
                  <div
                    key={id}
                    className="flex flex-col p-5 bg-white/60 dark:bg-white/5 backdrop-blur-sm border border-gray-100 dark:border-gray-700 rounded-lg"
                  >
                    <h3 className="font-serif text-lg font-semibold text-gray-900 dark:text-gray-100 mb-1">
                      <span aria-hidden="true" className="mr-2">{emoji}</span>
                      {t[id].title}
                    </h3>
                    <p className="text-gray-400 dark:text-gray-500 text-sm leading-relaxed mb-4 grow">{t[id].desc}</p>
                    <button
                      type="button"
                      ref={(el) => {
                        playRefs.current[id] = el;
                      }}
                      onClick={() => play(id)}
                      aria-label={`${t.play}: ${t[id].title}`}
                      className="self-start px-6 py-2.5 bg-barca-blue text-white dark:text-gray-950 text-sm tracking-wide rounded hover:bg-barca-blue-hover transition-colors cursor-pointer"
                    >
                      {t.play}
                    </button>
                  </div>
                ))}
              </div>
            ) : (
              <div ref={stageRef} className="scroll-mt-24">
                <div className="flex items-center justify-between gap-3 mb-3">
                  <button
                    type="button"
                    ref={backRef}
                    onClick={() => setActive(null)}
                    className="text-sm text-gray-400 dark:text-gray-500 hover:text-barca-blue transition-colors cursor-pointer"
                  >
                    {t.back}
                  </button>
                  <h3 className="font-serif text-lg font-semibold text-gray-900 dark:text-gray-100 truncate">{t[active].title}</h3>
                  <button
                    type="button"
                    onClick={() => setMuted(!muted)}
                    aria-label={muted ? t.unmute : t.mute}
                    title={muted ? t.unmute : t.mute}
                    className="p-2 -mr-2 text-gray-400 dark:text-gray-500 hover:text-barca-blue transition-colors cursor-pointer"
                  >
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
                      {muted ? (
                        <>
                          <line x1="22" y1="9" x2="16" y2="15" />
                          <line x1="16" y1="9" x2="22" y2="15" />
                        </>
                      ) : (
                        <>
                          <path d="M15.54 8.46a5 5 0 0 1 0 7.07" />
                          <path d="M18.36 5.64a9 9 0 0 1 0 12.73" />
                        </>
                      )}
                    </svg>
                  </button>
                </div>
                {active === "keepy" ? <KeepyUppy /> : <PenaltyShootout />}
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
