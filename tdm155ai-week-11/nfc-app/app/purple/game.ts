// Server-side game state for the purple hunt. Imported only by route handlers.
import { promises as fs } from "fs";
import path from "path";

export type Spot = { id: string; name: string; riddles: string[] };
export type TeamId = "a" | "b";

export const TEAMS: Record<TeamId, string> = { a: "Team A", b: "Team B" };
export const PENALTY_SECONDS = 15;

type TeamState = {
  route: string[]; // spot ids, last one is the final destination
  riddles: string[]; // riddle text for each stop in route
  step: number; // index into route of the spot they're looking for
  wrong: number;
  finishedAt: number | null;
};

type Round = {
  id: number;
  startedAt: number;
  finalSpot: string;
  teams: Record<TeamId, TeamState>;
};

const SPOTS_FILE = path.join(process.cwd(), "app", "purple", "spots.json");

// Kept on globalThis so it survives dev-server hot reloads. Lost when the server restarts.
const g = globalThis as unknown as { __purpleRound?: Round | null };

export async function readSpots(): Promise<Spot[]> {
  return JSON.parse(await fs.readFile(SPOTS_FILE, "utf8"));
}

export async function writeSpots(spots: Spot[]) {
  await fs.writeFile(SPOTS_FILE, JSON.stringify(spots, null, 2) + "\n");
}

function shuffle<T>(xs: T[]): T[] {
  const a = [...xs];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

const pick = <T,>(xs: T[]): T => xs[Math.floor(Math.random() * xs.length)];

export async function newRound(): Promise<Round> {
  const spots = (await readSpots()).filter((s) => s.riddles.some((r) => r.trim()));
  if (spots.length < 2) throw new Error("Need at least two spots with a riddle.");
  const byId = new Map(spots.map((s) => [s.id, s]));
  const final = pick(spots);
  const others = spots.filter((s) => s.id !== final.id).map((s) => s.id);

  const makeTeam = (): TeamState => {
    const route = [...shuffle(others), final.id];
    return {
      route,
      riddles: route.map((id) => pick(byId.get(id)!.riddles.filter((r) => r.trim()))),
      step: 0,
      wrong: 0,
      finishedAt: null,
    };
  };
  const a = makeTeam();
  let b = makeTeam();
  // With 3+ stops before the final, give the two teams different first stops so they split up.
  for (let i = 0; i < 10 && others.length > 1 && a.route[0] === b.route[0]; i++) b = makeTeam();

  const round: Round = {
    id: (g.__purpleRound?.id ?? 0) + 1,
    startedAt: Date.now(),
    finalSpot: final.id,
    teams: { a, b },
  };
  g.__purpleRound = round;
  return round;
}

export function getRound(): Round | null {
  return g.__purpleRound ?? null;
}

export function isTeam(x: unknown): x is TeamId {
  return x === "a" || x === "b";
}

function elapsed(round: Round, t: TeamState) {
  const end = t.finishedAt ?? Date.now();
  return Math.round((end - round.startedAt) / 1000) + t.wrong * PENALTY_SECONDS;
}

// What a team's phone shows: where they are and the riddle for the next spot.
export function teamView(team: TeamId) {
  const round = getRound();
  if (!round) return { kind: "noround" as const, team, teamName: TEAMS[team] };
  const t = round.teams[team];
  const total = t.route.length;
  const done = t.finishedAt !== null;
  return {
    kind: "status" as const,
    team,
    teamName: TEAMS[team],
    round: round.id,
    step: t.step,
    total,
    isFinalNext: !done && t.step === total - 1,
    riddle: done ? null : t.riddles[t.step],
    wrong: t.wrong,
    finished: done,
    seconds: elapsed(round, t),
  };
}

export type TapResult =
  | { kind: "noround" }
  | { kind: "noteam" }
  | { kind: "unknown" }
  | { kind: "found" | "final" | "already" | "wrong" | "done"; view: ReturnType<typeof teamView>; place?: number };

export async function tap(team: TeamId | null, spotId: string): Promise<TapResult> {
  const spots = await readSpots();
  if (!spots.some((s) => s.id === spotId)) return { kind: "unknown" };
  const round = getRound();
  if (!round) return { kind: "noround" };
  if (!team) return { kind: "noteam" };
  const t = round.teams[team];

  if (t.finishedAt !== null) return { kind: "done", view: teamView(team) };

  if (t.route[t.step] === spotId) {
    t.step++;
    if (t.step === t.route.length) {
      t.finishedAt = Date.now();
      const other = round.teams[team === "a" ? "b" : "a"];
      const place = other.finishedAt !== null && other.finishedAt < t.finishedAt ? 2 : 1;
      return { kind: "final", view: teamView(team), place };
    }
    return { kind: "found", view: teamView(team) };
  }
  if (t.route.slice(0, t.step).includes(spotId)) return { kind: "already", view: teamView(team) };
  t.wrong++;
  return { kind: "wrong", view: teamView(team) };
}

// For the scoreboard: progress only, no riddles or answers.
export function boardView() {
  const round = getRound();
  if (!round) return { round: null };
  return {
    round: round.id,
    startedAt: round.startedAt,
    teams: (Object.keys(TEAMS) as TeamId[]).map((id) => {
      const t = round.teams[id];
      return {
        id,
        name: TEAMS[id],
        step: t.step,
        total: t.route.length,
        wrong: t.wrong,
        finished: t.finishedAt !== null,
        finishedAt: t.finishedAt,
        seconds: elapsed(round, t),
      };
    }),
  };
}

// For the host only: the full routes, so they can check things.
export async function hostView() {
  const round = getRound();
  const spots = await readSpots();
  const name = (id: string) => spots.find((s) => s.id === id)?.name ?? id;
  if (!round) return { round: null, spots };
  return {
    round: round.id,
    spots,
    finalSpot: name(round.finalSpot),
    routes: (Object.keys(TEAMS) as TeamId[]).map((id) => ({
      team: TEAMS[id],
      route: round.teams[id].route.map(name),
    })),
  };
}
