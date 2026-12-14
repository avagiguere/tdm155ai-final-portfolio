import Display from "../../lib/teleprompter/Display.jsx";
import "../../lib/teleprompter/teleprompter.css";

export const metadata = { title: "Talent window" };

// The talent window: open it from the main page, put it on the presenter's screen, press F.
export default function DisplayPage() {
  return <Display />;
}
