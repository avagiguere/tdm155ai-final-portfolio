import Link from "next/link";
import images from "../../data/gallery.json";
import { readGroups } from "../../lib/content.mjs";
import { SiteFooter, SiteHeader } from "../components/Chrome.jsx";

export const metadata = {
  title: "Output gallery",
  description: "AI-generated images, meme remixes, and experiments from week 4.",
};

export default async function Gallery() {
  const groups = await readGroups();
  return (
    <>
      <SiteHeader groups={groups} current="gallery" />
      <main id="main" className="gallery-main">
        <nav className="breadcrumbs" aria-label="Breadcrumb">
          <Link href="/">Home</Link><span>/</span><span>Output gallery</span>
        </nav>
        <header className="page-heading gallery-heading">
          <p className="eyebrow">The experiments · {images.length} {images.length === 1 ? "image" : "images"}</p>
          <h1>Output gallery</h1>
          <p className="lede">The things we made: meme remixes, generated images, and ideas worth another look.</p>
        </header>
        {images.length ? (
          <div className="gallery-grid">
            {images.map((item, index) => (
              <article className="gallery-card" key={item.id}>
                <a className="gallery-image" href={item.src} target="_blank" rel="noreferrer" aria-label={`Open ${item.title} at full size (new tab)`}>
                  <img src={item.src} alt={item.alt} loading={index === 0 ? "eager" : "lazy"} decoding="async" />
                  <span className="gallery-expand" aria-hidden="true">Full size ↗</span>
                </a>
                <div className="gallery-caption">
                  <p className="eyebrow">Experiment {String(index + 1).padStart(2, "0")}{item.provider && ` · ${item.provider}`}</p>
                  <h2>{item.title}</h2>
                  {item.description && <p className="gallery-description">{item.description}</p>}
                  <div className="gallery-details">
                    <span>{item.model}{item.created && <time dateTime={item.created}>{new Date(item.created).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" })}</time>}</span>
                    <a href={item.src} download={`${item.title.replace(/[^a-z0-9]+/gi, '-').replace(/-$/, '').toLowerCase()}${item.src.slice(item.src.lastIndexOf('.'))}`}>Download image ↓</a>
                  </div>
                </div>
              </article>
            ))}
          </div>
        ) : (
          <div className="gallery-empty"><h2>A little room for experimentation.</h2><p>The first images will appear here soon.</p><Link href="/assignments/meme-remixes">Try a meme remix →</Link></div>
        )}
      </main>
      <SiteFooter />
    </>
  );
}
