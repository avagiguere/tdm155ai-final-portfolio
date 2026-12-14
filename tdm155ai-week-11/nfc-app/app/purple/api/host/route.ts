import { connection } from "next/server";
import { hostView, newRound, writeSpots, type Spot } from "../../game";

export async function GET() {
  await connection();
  return Response.json(await hostView());
}

export async function POST(req: Request) {
  const body = await req.json();
  try {
    if (body.action === "new") {
      await newRound();
    } else if (body.action === "spots") {
      const spots: Spot[] = (body.spots as Spot[]).map((s) => ({
        id: String(s.id),
        name: String(s.name).trim(),
        riddles: s.riddles.map(String).map((r) => r.trim()).filter(Boolean),
      }));
      await writeSpots(spots);
    } else {
      return Response.json({ error: "Unknown action" }, { status: 400 });
    }
  } catch (e) {
    return Response.json({ error: (e as Error).message }, { status: 400 });
  }
  return Response.json(await hostView());
}
