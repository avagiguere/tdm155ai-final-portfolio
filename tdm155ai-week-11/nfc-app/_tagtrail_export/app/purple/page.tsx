"use client";

import { localApi } from "./local-api";
import Link from "next/link";
import { useEffect, useState } from "react";
import { Shell, Status, type TeamView } from "./ui";

export default function Page() {
  const [view, setView] = useState<TeamView | { kind: "noteam" } | null>(null);
  useEffect(() => {
    localApi("/purple/api/me")
      .then((r) => r.json())
      .then(setView);
  }, []);

  return (
    <Shell>
      <h1 className="text-4xl font-semibold tracking-tight">Tag Trail</h1>
      {view && view.kind !== "noteam" ? (
        <Status view={view} />
      ) : (
        <div className="flex flex-col gap-3 text-lg text-zinc-700 dark:text-zinc-300">
          <p>A riddle hunt with NFC tags. Two teams race along different paths to the same hidden final spot.</p>
          <ol className="list-decimal space-y-2 pl-6">
            <li>
              Tap your <b>team card</b> to join and get your first riddle.
            </li>
            <li>Solve it, find the spot, and tap the sticker hidden there.</li>
            <li>Right sticker: the next riddle. Wrong sticker: a 15-second penalty.</li>
            <li>The last riddle leads to the final destination. First team there wins.</li>
          </ol>
        </div>
      )}
      <nav className="mt-auto flex gap-4 text-purple-700 underline dark:text-purple-300">
        <Link href="/purple/board">Scoreboard</Link>
        <Link href="/purple/host">Host</Link>
      </nav>
    </Shell>
  );
}
