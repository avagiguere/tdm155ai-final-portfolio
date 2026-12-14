import Teleprompter from "../lib/teleprompter/Teleprompter.jsx";
import "../lib/ui/controls.css";
import "../lib/teleprompter/teleprompter.css";

export default function Home() {
  return (
    <main id="main" className="ctl-shell">
      <div className="ctl-head">
        <div>
          <p className="eyebrow">Live production · Teleprompter</p>
          <h1>A prompter that follows your voice</h1>
          <p>Read, and the script scrolls with you. Ad-lib, and it waits. Skip a line, and it finds you again. Turn on the camera to see yourself next to the words, and mark words in the script to fire on-screen effects as you say them. This page is for the operator; open the talent window on the screen in front of the presenter.</p>
        </div>
      </div>
      <Teleprompter />
    </main>
  );
}
