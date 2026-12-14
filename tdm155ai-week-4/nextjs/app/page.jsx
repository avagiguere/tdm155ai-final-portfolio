import Link from "next/link";
import { course, readGroups, readHome } from "../lib/content.mjs";
import Markdown from "./components/Markdown.jsx";
import { Confidence, SiteFooter } from "./components/Chrome.jsx";

// Read the Markdown on each request so new lists appear on refresh.
export const dynamic = "force-dynamic";

// The home page is the list of lists: every group, every list in it, one line each.
export default async function Home() {
  const [home, allGroups] = await Promise.all([readHome(), readGroups()]);
  // Activities and projects are featured separately from the research lists.
  const features = (Array.isArray(home?.data?.features) ? home.data.features : []).flatMap((entry) => {
    const [groupKey, slug] = String(entry?.page || "").split("/");
    const doc = allGroups.find((group) => group.key === groupKey)?.docs.find((doc) => doc.slug === slug);
    return doc ? [{ doc, groupKey, label: entry.label, description: entry.description || doc.description, big: entry.big === true }] : [];
  });
  const featuredGroups = new Set(features.map((feature) => feature.groupKey));
  const groups = allGroups.filter((group) => !featuredGroups.has(group.key));
  const intro = home?.content.replace(/^\s*#\s+[^\n]+(?:\r?\n|$)/, "").split(/^##\s/m)[0].trim();
  const total = groups.reduce((sum, group) => sum + group.docs.length, 0);
  return (
    <>
      <main id="main">
        <section className="hero" aria-labelledby="week-title">
          <p className="eyebrow">{course.code} · {course.title} · {course.week}</p>
          <h1 id="week-title">{course.theme}<span className="sr-only">: </span><span className="hero-sub">a list of lists</span></h1>
          <p className="hero-meta">{course.date} · {total} {total === 1 ? "list" : "lists"} in {groups.length} {groups.length === 1 ? "group" : "groups"}</p>
          {intro && <div className="prose hero-intro"><Markdown doc={home} source={intro} /></div>}
          {features.length > 0 && <p className="hero-jump"><a href="#the-lists">Jump to the lists ↓</a></p>}
          <p className="hero-jump"><Link href="/gallery">See what we made · Output gallery →</Link></p>
        </section>
        {features.length > 0 && (
          <section className="activities" id="activities" aria-labelledby="the-activities">
            <header className="section-head">
              <p className="eyebrow">Part 1</p>
              <h2 id="the-activities">The activities</h2>
              <p>Four activities, in the order we’ll do them in class.</p>
            </header>
            <div className="activity-cards">
              {features.map(({ doc, label, description, big }, index) => (
                <Link className={big ? "activity-card activity-card-big" : "activity-card"} href={doc.href} key={doc.href}>
                  <span className="activity-number" aria-hidden="true">{index + 1}</span>
                  <span className="eyebrow">{label || "Activity"}</span>
                  <span className="activity-title">{doc.title} <span aria-hidden="true">→</span></span>
                  {description && <span className="activity-description">{description}</span>}
                </Link>
              ))}
            </div>
          </section>
        )}
        <section className="lists-section" id="lists" aria-labelledby="the-lists">
        <header className="section-head">
          <p className="eyebrow">Part 2</p>
          <h2 id="the-lists">The lists</h2>
          <p>{total} lists in {groups.length} groups. Each says what it counts and as of when.</p>
        </header>
        {groups.length > 0 && (
          <nav className="group-tiles" aria-label="Groups">
            {groups.map((group, index) => (
              <Link className="group-tile" href={group.href} key={group.key}>
                <span className="eyebrow">{String(index + 1).padStart(2, "0")} · {group.docs.length} {group.docs.length === 1 ? "list" : "lists"}</span>
                <h2>{group.title}</h2>
                {group.description && <p>{group.description}</p>}
              </Link>
            ))}
          </nav>
        )}
        <section className="lists-index" aria-label="Every list">
          {groups.map((group) => (
            <section className="index-group" key={group.key} id={group.key}>
              <h2><Link href={group.href}>{group.title}</Link></h2>
              {group.docs.map((doc) => (
                <Link className="index-row" href={doc.href} key={doc.href}>
                  <span className="index-title">{doc.title}</span>
                  <span className="index-metric">{[doc.platform, doc.metric, doc.asOf && `as of ${doc.asOf}`].filter(Boolean).join(" · ")}</span>
                  {doc.confidence ? <Confidence value={doc.confidence} /> : <span />}
                </Link>
              ))}
              {group.docs.length === 0 && <p className="index-empty">Nothing here yet.</p>}
            </section>
          ))}
          {groups.length === 0 && <p className="index-empty">The first lists are on their way.</p>}
        </section>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
