"use client";

import { localApi } from "../../local-api";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Shell, Status, fmt, type TeamView } from "../../ui";

type Result =
  | { kind: "noround" | "noteam" | "unknown" }
  | {
      kind: "found" | "final" | "already" | "wrong" | "done";
      view: Extract<TeamView, { kind: "status" }>;
      place?: number;
    };

// Opened by a hiding-spot sticker: /purple/s/1 … /purple/s/4
export function SpotSticker() {
  const { spot } = useParams<{ spot: string }>();
  const [res, setRes] = useState<Result | null>(null);
  const sent = useRef(false);

  useEffect(() => {
    if (sent.current) return; // a tap must only count once
    sent.current = true;
    localApi("/purple/api/tap", { method: "POST", body: JSON.stringify({ spot }) })
      .then((r) => r.json())
      .then(setRes);
  }, [spot]);

  if (!res)
    return (
      <Shell>
        <p className="text-lg text-zinc-500">Checking…</p>
      </Shell>
    );

  switch (res.kind) {
    case "unknown":
      return (
        <Shell>
          <h1 className="text-3xl font-semibold">This sticker isn&apos;t part of the hunt.</h1>
        </Shell>
      );
    case "noround":
      return (
        <Shell>
          <h1 className="text-3xl font-semibold">No hunt is running.</h1>
          <p className="text-lg">Ask the host to start one.</p>
        </Shell>
      );
    case "noteam":
      return (
        <Shell>
          <h1 className="text-3xl font-semibold">Pick a team first.</h1>
          <p className="text-lg">Tap your team card with this phone, then come back.</p>
        </Shell>
      );
    case "found":
      return (
        <Shell tone="good">
          <h1 className="text-4xl font-semibold tracking-tight">Found it!</h1>
          <Status view={res.view} />
        </Shell>
      );
    case "final":
      return (
        <Shell tone="win">
          <p className="text-7xl">🏆</p>
          <h1 className="text-4xl font-semibold tracking-tight">
            {res.place === 1 ? "You got there first!" : "You made it!"}
          </h1>
          <p className="text-lg">
            {res.view.teamName} reached the final destination in <b>{fmt(res.view.seconds)}</b>
            {res.view.wrong > 0 && <>, including {res.view.wrong} wrong-tap penalties</>}.
          </p>
          <Link href="/purple/board" className="text-purple-700 underline dark:text-purple-300">
            See the scoreboard
          </Link>
        </Shell>
      );
    case "wrong":
      return (
        <Shell tone="bad">
          <h1 className="text-4xl font-semibold tracking-tight">Not here!</h1>
          <p className="text-lg">This isn&apos;t the spot your riddle points to. +15 seconds. Read it again:</p>
          <Status view={res.view} />
        </Shell>
      );
    case "already":
      return (
        <Shell>
          <h1 className="text-3xl font-semibold tracking-tight">You&apos;ve already found this one.</h1>
          <Status view={res.view} />
        </Shell>
      );
    case "done":
      return (
        <Shell>
          <h1 className="text-3xl font-semibold tracking-tight">Your hunt is over.</h1>
          <Status view={res.view} />
        </Shell>
      );
  }
}
