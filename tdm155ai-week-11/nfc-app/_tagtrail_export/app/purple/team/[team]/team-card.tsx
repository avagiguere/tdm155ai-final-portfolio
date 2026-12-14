"use client";

import { localApi } from "../../local-api";
import { useParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Shell, Status, type TeamView } from "../../ui";

// Opened by a team card: /purple/team/a or /purple/team/b
export function TeamCard() {
  const { team } = useParams<{ team: string }>();
  const [view, setView] = useState<TeamView | null>(null);
  const [error, setError] = useState(false);
  const sent = useRef(false);

  useEffect(() => {
    if (sent.current) return;
    sent.current = true;
    localApi("/purple/api/join", { method: "POST", body: JSON.stringify({ team }) })
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then(setView)
      .catch(() => setError(true));
  }, [team]);

  return (
    <Shell>
      {error && <h1 className="text-3xl font-semibold">That isn&apos;t a team card.</h1>}
      {view && (
        <>
          <h1 className="text-4xl font-semibold tracking-tight">{view.teamName}</h1>
          <Status view={view} />
        </>
      )}
    </Shell>
  );
}
