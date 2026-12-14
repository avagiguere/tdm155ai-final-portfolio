import { Suspense } from "react";
import { Shell } from "../../ui";
import { TeamCard } from "./team-card";

export default function Page() {
  return (
    <Suspense fallback={<Shell>{null}</Shell>}>
      <TeamCard />
    </Suspense>
  );
}

export const dynamicParams = false;
export function generateStaticParams() { return ["a","b"].map((v) => ({ team: v })); }
