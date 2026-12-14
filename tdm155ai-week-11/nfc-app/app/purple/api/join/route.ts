import { isTeam, teamView } from "../../game";
import { setTeam } from "../team-cookie";

// A team card was tapped: this phone now plays for that team.
export async function POST(req: Request) {
  const { team } = await req.json();
  if (!isTeam(team)) return Response.json({ error: "Unknown team" }, { status: 400 });
  await setTeam(team);
  return Response.json(teamView(team));
}
