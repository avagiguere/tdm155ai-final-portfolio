import { SiteFooter, SiteHeader } from "../components/Chrome.jsx";
import Teleprompter from "../../lib/teleprompter/Teleprompter.jsx";
import "../../lib/stage/controls.css";
import "../../lib/teleprompter/teleprompter.css";

export const metadata = { title: "Teleprompter", description: "A teleprompter that listens and scrolls with the presenter's voice, holds while they ad-lib, and catches up when they return." };

export default function TeleprompterPage() {
  return (
    <>
      <SiteHeader current="experiments" />
      <main id="main" className="ctl-shell">
        <div className="ctl-head">
          <div>
            <p className="eyebrow">Live production · Teleprompter</p>
            <h1>A prompter that follows your voice</h1>
            <p>Read, and the script scrolls with you. Ad-lib, and it waits. Skip a line, and it finds you again. Open the talent window on the screen in front of the presenter; this page is for the operator.</p>
          </div>
        </div>
        <Teleprompter />
      </main>
      <SiteFooter />
    </>
  );
}
