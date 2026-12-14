import "./globals.css";

export const metadata = {
  title: { default: "Voice Teleprompter", template: "%s · Voice Teleprompter" },
  description: "A teleprompter that follows your voice, with a camera view and on-screen effects triggered by words and gestures.",
};

export const viewport = { colorScheme: "dark", themeColor: "#121412" };

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
