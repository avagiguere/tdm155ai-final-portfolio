import Display from "../../../lib/teleprompter/Display.jsx";
import "../../../lib/teleprompter/teleprompter.css";

export const metadata = { title: "Prompter (talent)" };

// The talent window: open it from /teleprompter, put it on the presenter's screen, press F.
export default function PrompterDisplayPage() {
  return <Display />;
}
