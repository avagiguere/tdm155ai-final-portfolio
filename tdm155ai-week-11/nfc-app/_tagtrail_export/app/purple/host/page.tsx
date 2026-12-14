"use client";

import { localApi } from "../local-api";
import Link from "next/link";
import { useEffect, useState } from "react";
import { Shell } from "../ui";

type Spot = { id: string; name: string; riddles: string[] };
type Host = {
  round: number | null;
  spots: Spot[];
  finalSpot?: string;
  routes?: { team: string; route: string[] }[];
};

// For whoever hides the stickers: start rounds, edit spots and riddles, see which URL goes on which tag.
export default function HostPage() {
  const [host, setHost] = useState<Host | null>(null);
  const [drafts, setDrafts] = useState<{ id: string; name: string; riddles: string }[]>([]);
  const [showRoutes, setShowRoutes] = useState(false);
  const [msg, setMsg] = useState("");
  const [origin, setOrigin] = useState("");

  const apply = (h: Host) => {
    setHost(h);
    setDrafts(h.spots.map((s) => ({ id: s.id, name: s.name, riddles: s.riddles.join("\n") })));
  };

  useEffect(() => {
    localApi("/purple/api/host")
      .then((r) => r.json())
      .then((h) => {
        setOrigin(window.location.origin);
        apply(h);
      });
  }, []);

  const post = async (body: object, done: string) => {
    const r = await localApi("/purple/api/host", { method: "POST", body: JSON.stringify(body) });
    const data = await r.json();
    if (!r.ok) return setMsg(data.error);
    apply(data);
    setMsg(done);
  };

  if (!host) return <Shell>{null}</Shell>;

  const cards = [
    { label: "Team A card", path: "/purple/team/a" },
    { label: "Team B card", path: "/purple/team/b" },
    ...host.spots.map((s) => ({ label: `Sticker ${s.id}: hide at ${s.name}`, path: `/purple/s/${s.id}` })),
  ];

  return (
    <Shell>
      <h1 className="text-4xl font-semibold tracking-tight">Host</h1>

      <section className="flex flex-col gap-3">
        <button
          onClick={() => {
            if (host.round && !confirm("Start a new round? The current one ends.")) return;
            post({ action: "new" }, "New round started. Teams tap their cards for the first riddle.");
          }}
          className="rounded-xl bg-purple-600 px-5 py-4 text-lg font-medium text-white active:bg-purple-700"
        >
          {host.round ? `Start a new round (now on round ${host.round})` : "Start the hunt"}
        </button>
        {msg && <p className="text-emerald-700 dark:text-emerald-400">{msg}</p>}
        {host.round && (
          <div className="flex flex-col gap-2">
            <button onClick={() => setShowRoutes(!showRoutes)} className="self-start text-purple-700 underline dark:text-purple-300">
              {showRoutes ? "Hide routes" : "Show routes (spoilers)"}
            </button>
            {showRoutes && (
              <div className="rounded-xl bg-zinc-100 p-4 text-sm dark:bg-zinc-900">
                <p>
                  Final destination: <b>{host.finalSpot}</b>
                </p>
                {host.routes?.map((r) => (
                  <p key={r.team}>
                    {r.team}: {r.route.join(" → ")}
                  </p>
                ))}
              </div>
            )}
          </div>
        )}
        <Link href="/purple/board" className="text-purple-700 underline dark:text-purple-300">
          Open the scoreboard
        </Link>
      </section>

      <section className="flex flex-col gap-4">
        <h2 className="text-2xl font-semibold">Spots and riddles</h2>
        <p className="text-zinc-600 dark:text-zinc-400">
          Each sticker is hidden at one spot. Write riddles that lead to that spot, one per line. Each round picks one at
          random. Saving applies from the next round.
        </p>
        {drafts.map((d, i) => (
          <div key={d.id} className="flex flex-col gap-2 rounded-2xl border border-zinc-200 p-4 dark:border-zinc-800">
            <label className="text-sm font-medium text-zinc-500">Sticker {d.id}: where it&apos;s hidden</label>
            <input
              value={d.name}
              onChange={(e) => setDrafts(drafts.map((x, j) => (j === i ? { ...x, name: e.target.value } : x)))}
              className="rounded-lg border border-zinc-300 bg-transparent px-3 py-2 dark:border-zinc-700"
            />
            <label className="text-sm font-medium text-zinc-500">Riddles (one per line)</label>
            <textarea
              value={d.riddles}
              rows={4}
              onChange={(e) => setDrafts(drafts.map((x, j) => (j === i ? { ...x, riddles: e.target.value } : x)))}
              className="rounded-lg border border-zinc-300 bg-transparent px-3 py-2 dark:border-zinc-700"
            />
          </div>
        ))}
        <button
          onClick={() =>
            post(
              { action: "spots", spots: drafts.map((d) => ({ ...d, riddles: d.riddles.split("\n") })) },
              "Saved. Start a new round to use them.",
            )
          }
          className="rounded-xl border border-purple-600 px-5 py-3 font-medium text-purple-700 dark:text-purple-300"
        >
          Save spots and riddles
        </button>
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="text-2xl font-semibold">What to write on each tag</h2>
        <p className="text-zinc-600 dark:text-zinc-400">
          These use this page&apos;s address. If you&apos;re on localhost, open this page through the tunnel URL first so the
          links work on phones.
        </p>
        <ul className="flex flex-col gap-2 text-sm">
          {cards.map((c) => (
            <li key={c.path} className="rounded-lg bg-zinc-100 p-3 dark:bg-zinc-900">
              <div className="font-medium">{c.label}</div>
              <Link href={c.path} className="break-all text-purple-700 underline dark:text-purple-300">Tap it (opens {c.path})</Link>
            </li>
          ))}
        </ul>
      </section>
    </Shell>
  );
}
