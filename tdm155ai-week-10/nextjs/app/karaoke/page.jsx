import { SiteFooter, SiteHeader } from "../components/Chrome.jsx";
import Karaoke from "../../lib/karaoke/Karaoke.jsx";
import "../../lib/stage/stage.css";
import "../../lib/stage/controls.css";
import "../../lib/cv/cv.css";
import "../../lib/karaoke/karaoke.css";

export const metadata = { title: "Karaoke", description: "Sing along, do the dance moves the song asks for, and shout the call-outs: camera, mic, and stage together." };

export default function KaraokePage() {
  return (
    <>
      <SiteHeader current="experiments" />
      <main id="main" className="ctl-shell">
        <div className="ctl-head">
          <div>
            <p className="eyebrow">Experiments · Karaoke</p>
            <h1>Sing it, move it, shout it</h1>
            <p>The words light up on the beat. When a dance move pops up, do it: the camera checks with MediaPipe Pose. When a call-out comes, shout it: the mic checks with Chrome's speech recognition. Each line goes to the stage as a surtitle, and every hit fires a sound.</p>
          </div>
        </div>
        <Karaoke />
      </main>
      <SiteFooter />
    </>
  );
}
