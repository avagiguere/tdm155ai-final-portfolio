// Tag Trail without a server, for the portfolio map. The rules are the same as the original game.ts;
// the round, the spots and this phone's team live in localStorage, so every page on this device shares them.
import defaultSpots from "./spots.json";

type Spot = { id: string; name: string; riddles: string[] };
type TeamId = "a" | "b";
const TEAMS: Record<TeamId, string> = { a: "Team A", b: "Team B" };
const PENALTY_SECONDS = 15;
type TeamState = { route: string[]; riddles: string[]; step: number; wrong: number; finishedAt: number | null };
type Round = { id: number; startedAt: number; finalSpot: string; teams: Record<TeamId, TeamState> };

const load = <T,>(k: string, d: T): T => { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch { return d; } };
const save = (k: string, v: unknown) => localStorage.setItem(k, JSON.stringify(v));
const readSpots = (): Spot[] => load("tagtrail_spots", defaultSpots as Spot[]);
const getRound = (): Round | null => load("tagtrail_round", null);
const getTeam = (): TeamId | null => { const t = load<string | null>("tagtrail_team", null); return t === "a" || t === "b" ? t : null; };
const isTeam = (x: unknown): x is TeamId => x === "a" || x === "b";
const shuffle = <T,>(xs: T[]) => { const a = [...xs]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const pick = <T,>(xs: T[]) => xs[Math.floor(Math.random() * xs.length)];

function newRound() {
  const spots = readSpots().filter((s) => s.riddles.some((r) => r.trim()));
  if (spots.length < 2) throw new Error("Need at least two spots with a riddle.");
  const byId = new Map(spots.map((s) => [s.id, s]));
  const final = pick(spots);
  const others = spots.filter((s) => s.id !== final.id).map((s) => s.id);
  const makeTeam = (): TeamState => { const route = [...shuffle(others), final.id]; return { route, riddles: route.map((id) => pick(byId.get(id)!.riddles.filter((r) => r.trim()))), step: 0, wrong: 0, finishedAt: null }; };
  const a = makeTeam(); let b = makeTeam();
  for (let i = 0; i < 10 && others.length > 1 && a.route[0] === b.route[0]; i++) b = makeTeam();
  save("tagtrail_round", { id: (getRound()?.id ?? 0) + 1, startedAt: Date.now(), finalSpot: final.id, teams: { a, b } });
}
const elapsed = (r: Round, t: TeamState) => Math.round(((t.finishedAt ?? Date.now()) - r.startedAt) / 1000) + t.wrong * PENALTY_SECONDS;
function teamView(team: TeamId, round = getRound()) {
  if (!round) return { kind: "noround" as const, team, teamName: TEAMS[team] };
  const t = round.teams[team], total = t.route.length, done = t.finishedAt !== null;
  return { kind: "status" as const, team, teamName: TEAMS[team], round: round.id, step: t.step, total, isFinalNext: !done && t.step === total - 1, riddle: done ? null : t.riddles[t.step], wrong: t.wrong, finished: done, seconds: elapsed(round, t) };
}
function tap(team: TeamId | null, spotId: string) {
  if (!readSpots().some((s) => s.id === spotId)) return { kind: "unknown" };
  const round = getRound();
  if (!round) return { kind: "noround" };
  if (!team) return { kind: "noteam" };
  const t = round.teams[team];
  const result = (() => {
    if (t.finishedAt !== null) return { kind: "done" };
    if (t.route[t.step] === spotId) {
      t.step++;
      if (t.step === t.route.length) {
        t.finishedAt = Date.now();
        const other = round.teams[team === "a" ? "b" : "a"];
        return { kind: "final", place: other.finishedAt !== null && other.finishedAt < t.finishedAt ? 2 : 1 };
      }
      return { kind: "found" };
    }
    if (t.route.slice(0, t.step).includes(spotId)) return { kind: "already" };
    t.wrong++;
    return { kind: "wrong" };
  })();
  save("tagtrail_round", round);
  return { ...result, view: teamView(team, round) };
}
function boardView() {
  const round = getRound();
  if (!round) return { round: null };
  return { round: round.id, startedAt: round.startedAt, teams: (Object.keys(TEAMS) as TeamId[]).map((id) => { const t = round.teams[id]; return { id, name: TEAMS[id], step: t.step, total: t.route.length, wrong: t.wrong, finished: t.finishedAt !== null, finishedAt: t.finishedAt, seconds: elapsed(round, t) }; }) };
}
function hostView() {
  const round = getRound(), spots = readSpots();
  const name = (id: string) => spots.find((s) => s.id === id)?.name ?? id;
  if (!round) return { round: null, spots };
  return { round: round.id, spots, finalSpot: name(round.finalSpot), routes: (Object.keys(TEAMS) as TeamId[]).map((id) => ({ team: TEAMS[id], route: round.teams[id].route.map(name) })) };
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const reply = (data: unknown, status = 200) => Promise.resolve({ ok: status < 400, status, json: async (): Promise<any> => data });

export function localApi(url: string, init?: { method?: string; body?: string }) {
  const body = init?.body ? JSON.parse(init.body) : {};
  const route = url.replace(/^.*\/api\//, "");
  try {
    if (route === "board") return reply(boardView());
    if (route === "me") { const team = getTeam(); return reply(team ? teamView(team) : { kind: "noteam" }); }
    if (route === "join") { if (!isTeam(body.team)) return reply({ error: "Unknown team" }, 400); save("tagtrail_team", body.team); return reply(teamView(body.team)); }
    if (route === "tap") return reply(tap(getTeam(), String(body.spot)));
    if (route === "host") {
      if (init?.method === "POST") {
        if (body.action === "new") newRound();
        else if (body.action === "spots") save("tagtrail_spots", (body.spots as Spot[]).map((s) => ({ id: String(s.id), name: String(s.name).trim(), riddles: s.riddles.map(String).map((r) => r.trim()).filter(Boolean) })));
        else return reply({ error: "Unknown action" }, 400);
      }
      return reply(hostView());
    }
  } catch (e) { return reply({ error: (e as Error).message }, 400); }
  return reply({ error: "Not found" }, 404);
}
