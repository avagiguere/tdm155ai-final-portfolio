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
