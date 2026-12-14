import { connection } from "next/server";
import { boardView } from "../../game";

export async function GET() {
  await connection();
  return Response.json(boardView());
}
