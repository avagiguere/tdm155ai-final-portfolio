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
