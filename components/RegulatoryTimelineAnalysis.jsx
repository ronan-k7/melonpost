import { Fragment } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight, CalendarDays, Check, Clock3, HelpCircle } from "lucide-react";
import { articleHref, categoryHref, formatDate } from "@/lib/content";
import { absoluteUrl } from "@/lib/site";
import JsonLd from "./JsonLd";
import ShareTools from "./ShareTools";
import { StoryCard } from "./StoryCard";
import styles from "./RegulatoryTimelineAnalysis.module.css";

/*
  "Regulatory timeline" analysis template (template: "regulatory-timeline").
  Built for opinion / analysis pieces that turn on a sequence of dates.
  Server component - the only client JavaScript is the share buttons.

  Optional fields in the article JSON (each is rendered only when present):
    kicker          label above the headline (default "Opinion and Analysis")
    editorNote      short disclosure shown under the header
    coreQuestion    the one question the piece turns on
    chronology[]    { date, kind: "defense" | "government" | "record", title, text, ref }
    recordGuide     { established[], disputed[] }
    pullQuotes[]    { afterSection, text }   (text must be a sentence from the body)
    closing         closing sentence shown in a closing band
    sources[]       { ref, title, note, url }
    body.sections[] { id, title, paragraphs[] }
  Citation markers such as [4] or [6, 7] inside paragraphs become links to the source list.
*/

const KIND_LABEL = {
  defense: "Defense account",
  government: "Government allegation",
  record: "Court and public record",
};

function hostOf(url) {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return "";
  }
}

function withCitations(text) {
  return String(text)
    .split(/(\[\d+(?:\s*,\s*\d+)*\])/g)
    .map((part, index) => {
      const match = part.match(/^\[(\d+(?:\s*,\s*\d+)*)\]$/);
      if (!match) return <Fragment key={index}>{part}</Fragment>;
      const refs = match[1].split(/\s*,\s*/);
      return (
        <sup className={styles.cite} key={index}>
          [
          {refs.map((ref, i) => (
            <Fragment key={ref}>
              {i > 0 ? ", " : ""}
              <a href={`#src-${ref}`} aria-label={`Source ${ref}`}>
                {ref}
              </a>
            </Fragment>
          ))}
          ]
        </sup>
      );
    });
}

export default function RegulatoryTimelineAnalysis({ article, author, related, schema, breadcrumbs }) {
  const sections = article.body?.sections || [];
  const chronology = Array.isArray(article.chronology) ? article.chronology : [];
  const guide = article.recordGuide || null;
  const sources = Array.isArray(article.sources) ? article.sources : [];
  const quotes = Array.isArray(article.pullQuotes) ? article.pullQuotes : [];
  const url = absoluteUrl(articleHref(article));
  const kicker = article.kicker || "Opinion and Analysis";
  const usedKinds = [...new Set(chronology.map((step) => step.kind))].filter((k) => KIND_LABEL[k]);

  return (
    <article className={styles.page}>
      <JsonLd data={schema} />
      <JsonLd data={breadcrumbs} />

      {/* ---------- Masthead ---------- */}
      <header className={styles.masthead}>
        <nav className={styles.crumbs} aria-label="Breadcrumb">
          <Link href="/">Home</Link>
          <span aria-hidden="true">/</span>
          <Link href={categoryHref(article.category)}>{article.category}</Link>
          <span aria-hidden="true">/</span>
          <span>{kicker}</span>
        </nav>

        <div className={styles.mastGrid}>
          <div className={styles.mastCopy}>
            <p className={styles.kicker}>
              <span>{kicker}</span>
              <time dateTime={article.publishedAt}>{formatDate(article.publishedAt)}</time>
            </p>
            <h1 className={styles.title}>{article.title}</h1>
            <p className={styles.standfirst}>{article.excerpt}</p>

            <div className={styles.byline}>
              {author ? (
                <Link href={`/author/${author.slug}`} className={styles.author}>
                  <Image src={author.image} alt="" width={44} height={44} />
                  <span>
                    <strong>{author.name}</strong>
                    <small>{author.role}</small>
                  </span>
                </Link>
              ) : null}
              <span className={styles.meta}>
                <CalendarDays size={15} aria-hidden="true" />
                {article.dateline ? `${article.dateline}` : formatDate(article.publishedAt)}
              </span>
              {article.readingTime ? (
                <span className={styles.meta}>
                  <Clock3 size={15} aria-hidden="true" />
                  {article.readingTime} min read
                </span>
              ) : null}
            </div>
          </div>

          {article.image ? (
            <figure className={styles.figure}>
              <Image
                src={article.image}
                alt={article.imageAlt || ""}
                width={article.imageWidth}
                height={article.imageHeight}
                priority
                sizes="(max-width: 980px) 100vw, 520px"
              />
              {article.imageCaption ? <figcaption>{article.imageCaption}</figcaption> : null}
            </figure>
          ) : null}
        </div>
      </header>

      {article.editorNote ? (
        <aside className={styles.editorNote} aria-label="Editor's note">
          <strong>Editor&apos;s note</strong>
          <p>{article.editorNote}</p>
        </aside>
      ) : null}

      {/* ---------- Chronology ribbon ---------- */}
      {chronology.length > 0 ? (
        <section className={styles.chrono} aria-labelledby="chrono-title">
          <div className={styles.chronoHead}>
            <div>
              <p className={styles.eyebrow}>The sequence at issue</p>
              <h2 id="chrono-title">Dates, in order</h2>
            </div>
            <ul className={styles.legend} aria-label="Key to the chronology">
              {usedKinds.map((kind) => (
                <li key={kind} data-kind={kind}>
                  <i aria-hidden="true" />
                  {KIND_LABEL[kind]}
                </li>
              ))}
            </ul>
          </div>

          {article.coreQuestion ? (
            <div className={styles.question}>
              <HelpCircle size={26} strokeWidth={1.4} aria-hidden="true" />
              <p>
                <small>The question the piece turns on</small>
                {article.coreQuestion}
              </p>
            </div>
          ) : null}

          <ol className={styles.track}>
            {chronology.map((step) => (
              <li key={`${step.date}-${step.title}`} data-kind={step.kind}>
                <time>{step.date}</time>
                <h3>{step.title}</h3>
                <p>{step.text}</p>
                {step.ref ? (
                  <span className={styles.stepRef}>{withCitations(`[${step.ref}]`)}</span>
                ) : null}
              </li>
            ))}
          </ol>
        </section>
      ) : null}

      {/* ---------- Reading layout ---------- */}
      <div className={styles.layout}>
        <div className={styles.notes}>
          {sections.map((section, index) => (
            <Fragment key={section.id}>
              <section className={styles.note} id={section.id}>
                <header>
                  <span>{String(index + 1).padStart(2, "0")}</span>
                  <h2>{section.title}</h2>
                </header>
                <div>
                  {section.paragraphs.map((paragraph, i) => (
                    <p key={i} className={index === 0 && i === 0 ? styles.lede : undefined}>
                      {withCitations(paragraph)}
                    </p>
                  ))}
                </div>
              </section>
              {quotes
                .filter((quote) => quote.afterSection === section.id)
                .map((quote) => (
                  <blockquote className={styles.pull} key={quote.text}>
                    <p>{quote.text}</p>
                  </blockquote>
                ))}
            </Fragment>
          ))}

          {article.closing ? (
            <div className={styles.closing}>
              <small>The closing question</small>
              <p>{article.closing}</p>
            </div>
          ) : null}
        </div>

        <aside className={styles.side}>
          {guide ? (
            <section className={styles.guide} aria-labelledby="guide-title">
              <h2 id="guide-title">Reader&apos;s guide</h2>
              <div className={styles.guideBlock} data-tone="established">
                <h3>
                  <Check size={15} aria-hidden="true" /> On the record
                </h3>
                <ul>
                  {(guide.established || []).map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </div>
              <div className={styles.guideBlock} data-tone="disputed">
                <h3>
                  <span aria-hidden="true">?</span> Still disputed
                </h3>
                <ul>
                  {(guide.disputed || []).map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </div>
            </section>
          ) : null}

          <nav className={styles.contents} aria-labelledby="contents-title">
            <h2 id="contents-title">In this analysis</h2>
            <ol>
              {sections.map((section, index) => (
                <li key={section.id}>
                  <span>{String(index + 1).padStart(2, "0")}</span>
                  <a href={`#${section.id}`}>{section.title}</a>
                </li>
              ))}
              {sources.length > 0 ? (
                <li>
                  <span>
                    <ArrowUpRight size={12} aria-hidden="true" />
                  </span>
                  <a href="#sources">The record</a>
                </li>
              ) : null}
            </ol>
          </nav>
        </aside>
      </div>

      {/* ---------- Source records ---------- */}
      {sources.length > 0 ? (
        <section className={styles.records} id="sources" aria-labelledby="sources-title">
          <p className={styles.eyebrow}>Sources cited</p>
          <h2 id="sources-title">The record</h2>
          <ol>
            {sources.map((source) => (
              <li key={source.ref} id={`src-${source.ref}`}>
                <span className={styles.badge}>{source.ref}</span>
                <div>
                  <a href={source.url} target="_blank" rel="noopener noreferrer">
                    {source.title} <ArrowUpRight size={14} aria-hidden="true" />
                  </a>
                  {source.note ? <p>{source.note}</p> : null}
                  <small>{hostOf(source.url)}</small>
                </div>
              </li>
            ))}
          </ol>
        </section>
      ) : null}

      {/* ---------- Footer: share, tags, author ---------- */}
      <div className={styles.foot}>
        <ShareTools title={article.title} url={url} />
        {Array.isArray(article.tags) && article.tags.length > 0 ? (
          <nav className={styles.tags} aria-label="Article tags">
            <strong>Tags</strong>
            {article.tags.map((tag) => (
              <Link key={tag} href={`/search?q=${encodeURIComponent(tag)}`}>
                {tag}
              </Link>
            ))}
          </nav>
        ) : null}
        {author ? (
          <section className={styles.authorBox}>
            <Image src={author.image} alt={author.name} width={84} height={84} />
            <div>
              <small>Written by</small>
              <h2>
                <Link href={`/author/${author.slug}`}>{author.name}</Link>
              </h2>
              {author.bio ? <p>{author.bio}</p> : null}
            </div>
          </section>
        ) : null}
      </div>

      {related?.length > 0 ? (
        <section className={styles.related} aria-labelledby="related-title">
          <h2 id="related-title">Continue reading</h2>
          <div>
            {related.slice(0, 4).map((item) => (
              <StoryCard article={item} key={item.slug} />
            ))}
          </div>
        </section>
      ) : null}
    </article>
  );
}
