import { Suspense } from "react";
import { Shell } from "../../ui";
import { SpotSticker } from "./sticker";

export default function Page() {
  return (
    <Suspense fallback={<Shell>{null}</Shell>}>
      <SpotSticker />
    </Suspense>
  );
}

export const dynamicParams = false;
export function generateStaticParams() { return ["1","2","3","4"].map((v) => ({ spot: v })); }
