import "@fontsource-variable/inter";
import "./globals.css";

export const metadata = {
  // Absolute base for the og:image and twitter:image that app/opengraph-image.png and app/twitter-image.png generate.
  metadataBase: new URL("https://tdm155ai-week-4.vercel.app"),
  openGraph: { title: "The Forms of Content: a list of lists", description: "TDM 155AI, week 4: the screens our hours go to, the companies they pay, how the platforms sort what's on them, the most popular things in each medium, and memes.", siteName: "TDM 155AI week 4", type: "website" },
  twitter: { card: "summary_large_image", title: "The Forms of Content: a list of lists" },
  title: { default: "The Forms of Content: a list of lists · TDM 155AI week 4", template: "%s · TDM 155AI week 4" },
  description: "TDM 155AI, week 4 (September 30, 2026): the forms of content. A list of lists: screens and attention, where the money comes from, how the platforms sort things, the most popular things, and memes.",
};

// Dark always: this site forces dark mode. Print pages are always light.
export const viewport = {
  colorScheme: "dark",
  themeColor: "#121412",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>
        <a className="skip-link" href="#main">Skip to content</a>
        {children}
      </body>
    </html>
  );
}
