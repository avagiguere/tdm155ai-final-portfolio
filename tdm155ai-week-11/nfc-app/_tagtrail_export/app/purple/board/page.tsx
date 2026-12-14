"use client";

import { localApi } from "../local-api";
import { useEffect, useState } from "react";
import { Progress, Shell, fmt } from "../ui";

type Board =
  | { round: null }
  | {
      round: number;
      teams: {
        id: string;
        name: string;
        step: number;
        total: number;
        wrong: number;
        finished: boolean;
        finishedAt: number | null;
        seconds: number;
      }[];
    };

// Live progress for both teams. Good on a laptop or TV at the start line.
export default function BoardPage() {
  const [board, setBoard] = useState<Board | null>(null);

  useEffect(() => {
    const load = () =>
      localApi("/purple/api/board")
        .then((r) => r.json())
        .then(setBoard)
        .catch(() => {});
    load();
    const id = setInterval(load, 2000);
    return () => clearInterval(id);
  }, []);

  if (!board) return <Shell>{null}</Shell>;
  if (board.round === null)
    return (
      <Shell>
        <h1 className="text-4xl font-semibold tracking-tight">Scoreboard</h1>
        <p className="text-lg text-zinc-600 dark:text-zinc-400">No hunt running yet.</p>
      </Shell>
    );

  const finishers = board.teams.filter((t) => t.finished).sort((a, b) => a.finishedAt! - b.finishedAt!);

  return (
    <Shell>
      <h1 className="text-4xl font-semibold tracking-tight">Round {board.round}</h1>
      <ul className="flex flex-col gap-6">
        {board.teams.map((t) => {
          const place = finishers.indexOf(t) + 1;
          return (
            <li key={t.id} className="flex flex-col gap-2 rounded-2xl border border-zinc-200 p-5 dark:border-zinc-800">
              <div className="flex items-baseline justify-between">
                <span className="text-2xl font-semibold">
                  {place === 1 && "🏆 "}
                  {t.name}
                </span>
                <span className="font-mono text-xl tabular-nums">{fmt(t.seconds)}</span>
              </div>
              <Progress step={t.step} total={t.total} />
              <p className="text-zinc-600 dark:text-zinc-400">
                {t.finished ? `Finished${place ? `, ${place === 1 ? "1st" : "2nd"}` : ""}` : `${t.step} of ${t.total} found`}
                {t.wrong > 0 && ` · ${t.wrong} wrong (+${t.wrong * 15}s)`}
              </p>
            </li>
          );
        })}
      </ul>
    </Shell>
  );
}
