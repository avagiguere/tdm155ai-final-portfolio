"use client";

import Link from "next/link";
import type { ReactNode } from "react";

export type TeamView =
  | { kind: "noround"; team: string; teamName: string }
  | {
      kind: "status";
      team: string;
      teamName: string;
      round: number;
      step: number;
      total: number;
      isFinalNext: boolean;
      riddle: string | null;
      wrong: number;
      finished: boolean;
      seconds: number;
    };

export function Shell({ children, tone = "plain" }: { children: ReactNode; tone?: "plain" | "good" | "bad" | "win" }) {
  const bg = {
    plain: "",
    good: "bg-emerald-50 dark:bg-emerald-950",
    bad: "bg-rose-50 dark:bg-rose-950",
    win: "bg-amber-50 dark:bg-amber-950",
  }[tone];
  return (
    <div className={`flex flex-1 flex-col ${bg}`}>
      <main className="mx-auto flex w-full max-w-md flex-1 flex-col gap-6 px-6 py-12">
        <p className="text-sm uppercase tracking-widest text-purple-600 dark:text-purple-400">
          <Link href="/purple">Tag Trail</Link>
        </p>
        {children}
      </main>
    </div>
  );
}

export function Progress({ step, total }: { step: number; total: number }) {
  return (
    <div className="flex gap-2" aria-label={`${step} of ${total} found`}>
      {Array.from({ length: total }, (_, i) => (
        <span
          key={i}
          className={`h-3 flex-1 rounded-full ${i < step ? "bg-purple-600" : "bg-zinc-200 dark:bg-zinc-800"} ${
            i === total - 1 ? "ring-2 ring-amber-400" : ""
          }`}
        />
      ))}
    </div>
  );
}

export function fmt(seconds: number) {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m}:${String(s).padStart(2, "0")}`;
}

// The current clue, or what to do if there isn't one.
export function Status({ view }: { view: TeamView }) {
  if (view.kind === "noround") {
    return (
      <p className="text-lg text-zinc-600 dark:text-zinc-400">
        You&apos;re on <b>{view.teamName}</b>. No hunt is running yet. Wait for the host to start one, then tap your team
        card again.
      </p>
    );
  }
  if (view.finished) {
    return (
      <div className="flex flex-col gap-3">
        <Progress step={view.step} total={view.total} />
        <p className="text-lg">
          {view.teamName} finished in <b>{fmt(view.seconds)}</b>
          {view.wrong > 0 && <> (with {view.wrong} wrong taps)</>}.
        </p>
        <Link href="/purple/board" className="text-purple-700 underline dark:text-purple-300">
          See the scoreboard
        </Link>
      </div>
    );
  }
  return (
    <div className="flex flex-col gap-4">
      <Progress step={view.step} total={view.total} />
      <p className="text-sm uppercase tracking-widest text-zinc-500">
        {view.isFinalNext ? "Final destination" : `Clue ${view.step + 1} of ${view.total}`} · {view.teamName}
      </p>
      <blockquote className="rounded-2xl border-l-4 border-purple-500 bg-purple-50 px-5 py-6 font-serif text-2xl leading-snug text-purple-950 dark:bg-purple-950 dark:text-purple-50">
        {view.riddle}
      </blockquote>
      <p className="text-zinc-600 dark:text-zinc-400">Find that spot and tap the sticker hidden there.</p>
    </div>
  );
}
