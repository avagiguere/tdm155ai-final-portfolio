import { teamView } from "../../game";
import { getTeam } from "../team-cookie";

export async function GET() {
  const team = await getTeam();
  return Response.json(team ? teamView(team) : { kind: "noteam" });
}
