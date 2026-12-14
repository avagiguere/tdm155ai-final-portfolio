import Link from "next/link";
import { notFound } from "next/navigation";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import rehypeSlug from "rehype-slug";
import { collections, label, markdownHref, pageHref, readCollection } from "../../../lib/content.mjs";
import CodeBlock from "../../components/CodeBlock.jsx";

// Read the Markdown on each request so edits and new files appear on refresh.
export const dynamic = "force-dynamic";

export async function generateMetadata({ params }) {
  const { collection, slug = [] } = await params;
  if (!Object.hasOwn(collections, collection)) return {};
  const docs = await readCollection(collection);
  const doc = docs.find((entry) => entry.slug.join("/") === slug.join("/"));
  return { title: doc?.title || (slug[0] ? label(slug[0]) : collections[collection].title) };
}

export default async function ContentPage({ params }) {
  const { collection, slug = [] } = await params;
  if (!Object.hasOwn(collections, collection) || slug.length > 2) notFound();
  const info = collections[collection];
  const docs = await readCollection(collection);
  const doc = docs.find((entry) => entry.slug.join("/") === slug.join("/"));
  const groups = [...new Set(docs.map((entry) => entry.group))];
  const isGroup = slug.length === 1 && groups.includes(slug[0]);
  if (slug.length && !doc && !isGroup) notFound();
  const visibleGroups = isGroup ? [slug[0]] : groups;
  const title = doc?.title || (isGroup ? label(slug[0]) : info.title);

  return (
    <>
      <header className="site-header">
        <Link className="wordmark" href="/">tdm155ai <span>week 2</span></Link>
        <nav aria-label="Main navigation">
          {Object.entries(collections).map(([key, value]) => <Link key={key} href={`/${key}`} aria-current={key === collection ? "true" : undefined}>{value.title}</Link>)}
        </nav>
      </header>
      <div className="content-shell">
        <aside className="sidebar">
          <Link className="eyebrow sidebar-title" href={`/${collection}`}>{info.number} / {info.title}</Link>
          <nav aria-label={`${info.title} contents`}>
            {groups.map((group) => (
              <div className="sidebar-group" key={group}>
                <Link className="group-label" href={pageHref(collection, group ? [group] : [])}>{group ? label(group) : "Overview"}</Link>
                {docs.filter((entry) => entry.group === group).map((entry) => <Link className="sidebar-link" key={entry.href} href={entry.href} aria-current={doc?.href === entry.href ? "page" : undefined}>{entry.title}</Link>)}
              </div>
            ))}
          </nav>
        </aside>
        <main id="main" className="content-main">
          <nav className="breadcrumbs" aria-label="Breadcrumb">
            <Link href="/">Home</Link><span>/</span><Link href={`/${collection}`}>{info.title}</Link>
            {slug.length > 0 && <><span>/</span>{doc && doc.group ? <Link href={pageHref(collection, [doc.group])}>{label(doc.group)}</Link> : <span>{title}</span>}</>}
          </nav>
          <header className="page-heading">
            <p className="eyebrow">Week 02 / {doc ? "Reading" : "Collection"}</p>
            <h1>{title}</h1>
            {(doc?.description || !doc) && <p className="lede">{doc ? doc.description : isGroup ? `${docs.filter((entry) => entry.group === slug[0]).length} notes to explore.` : info.description}</p>}
          </header>
          {doc ? (
            <>
              <article className="prose">
                <ReactMarkdown remarkPlugins={[remarkGfm]} rehypePlugins={[rehypeSlug]} components={{
                  a: ({ href, children }) => <a href={markdownHref(href, doc.href)}>{children}</a>,
                  pre: ({ children }) => <CodeBlock>{children}</CodeBlock>,
                }}>{doc.content.replace(/^\s*#\s+[^\n]+(?:\r?\n|$)/, "")}</ReactMarkdown>
              </article>
              <div className="article-end"><Link href={pageHref(collection, doc.group ? [doc.group] : [])}>← Back to {doc.group ? label(doc.group) : info.title}</Link></div>
            </>
          ) : (
            <div className="document-groups">
              {visibleGroups.map((group) => (
                <section className="document-group" key={group}>
                  <h2>{group ? label(group) : "Overview"}</h2>
                  {docs.filter((entry) => entry.group === group).map((entry, index) => (
                    <Link className="document-link" key={entry.href} href={entry.href}>
                      <span className="document-number">{String(index + 1).padStart(2, "0")}</span>
                      <div><h3>{entry.title}</h3>{entry.description && <p>{entry.description}</p>}</div>
                      <span className="document-arrow" aria-hidden="true">↗</span>
                    </Link>
                  ))}
                </section>
              ))}
              {docs.length === 0 && <p className="lede">The first notes are on their way.</p>}
            </div>
          )}
        </main>
      </div>
      <footer className="site-footer"><Link href="/">TDM155AI · Week 2</Link><span>Tools of the AI trade</span></footer>
    </>
  );
}
