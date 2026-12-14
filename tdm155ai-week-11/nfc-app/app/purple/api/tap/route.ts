import { tap } from "../../game";
import { getTeam } from "../team-cookie";

// A hiding-spot sticker was tapped.
export async function POST(req: Request) {
  const { spot } = await req.json();
  return Response.json(await tap(await getTeam(), String(spot)));
}
