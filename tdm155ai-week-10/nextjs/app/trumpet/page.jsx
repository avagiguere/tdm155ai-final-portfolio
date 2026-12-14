import { SiteHeader } from "../components/Chrome.jsx";
import HandTrumpet from "../../lib/trumpet/HandTrumpet.jsx";
import "../../lib/cv/cv.css";
import "../../lib/trumpet/trumpet.css";

export const metadata = { title: "Air trumpet", description: "Play a trumpet with two hands: one sets the pitch, the other presses the valves." };

export default function TrumpetPage() {
  return (
    <>
      <SiteHeader current="experiments" />
      <main id="main" className="cv-page">
        <div className="cv-head">
          <p className="eyebrow">Experiments · Air trumpet</p>
          <h1>One hand for the lips, one for the valves.</h1>
          <p className="cv-lede">Like a real trumpet, the note comes from two things. Your <b>pitch hand</b> (left of the screen) is your lips: raise it to climb through the trumpet's natural notes, and make a fist to stop. Your <b>valve hand</b> (right of the screen) presses the three valves: curl your index, middle, and ring fingers to press valves 1, 2, and 3, each lowering the note. Change the rules in <code>lib/trumpet/trumpet.js</code>, the sound in <code>lib/trumpet/synth.js</code>.</p>
        </div>
        <HandTrumpet />
      </main>
    </>
  );
}
