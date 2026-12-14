import { cookies } from "next/headers";
import { isTeam, type TeamId } from "../game";

const NAME = "purple_team";

export async function getTeam(): Promise<TeamId | null> {
  const v = (await cookies()).get(NAME)?.value;
  return isTeam(v) ? v : null;
}

export async function setTeam(team: TeamId) {
  (await cookies()).set(NAME, team, {
    path: "/purple",
    maxAge: 60 * 60 * 24 * 30,
    sameSite: "lax",
    httpOnly: true,
  });
}
