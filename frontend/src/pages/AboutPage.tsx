/**
 * "Om lanbilder" (`/om/`) and the logos/press page (`/om/press/`), PAGE-01. The texts and pictures are
 * in `shared/aboutPages.ts`, which the static HTML is written from too.
 *
 * @module frontend/src/pages
 */
import { useLayoutEffect, useState } from "react";
import { Link, useLocation, useNavigationType } from "react-router-dom";
import { useDocumentHead } from "@/hooks/useDocumentHead";
import { useTheme } from "@/contexts/ThemeContext";
import {
  aboutPhotoSrc,
  inlineParts,
  LINK_SNIPPETS,
  LOGO_GROUPS,
} from "../../../shared/aboutPages";
import type {
  AboutBlock,
  AboutPage as AboutPageData,
  AboutPhoto,
} from "../../../shared/aboutPages";
import "./AboutPage.css";

const ASSETS = import.meta.glob<string>("../assets/press/*.{png,jpg}", {
  eager: true,
  query: "?url",
  import: "default",
});
const asset = (name: string): string => ASSETS[`../assets/press/${name}`] ?? "";

function Inline({ text }: { text: string }) {
  return inlineParts(text).map((part) => {
    if (typeof part === "string") return part;
    return part.href.startsWith("/") ? (
      <Link key={part.href} to={part.href}>
        {part.label}
      </Link>
    ) : (
      <a key={part.href} href={part.href}>
        {part.label}
      </a>
    );
  });
}

function Picture({
  photo,
  sizes,
  hero = false,
}: {
  photo: AboutPhoto;
  sizes: string;
  hero?: boolean;
}) {
  const src = aboutPhotoSrc(photo);
  const shownWidth = photo.resized ? 1024 : photo.width;
  return (
    <img
      src={src}
      srcSet={`/g2data/thumbnails/${photo.thumb} 400w, ${src} ${shownWidth}w`}
      sizes={sizes}
      width={photo.width}
      height={photo.height}
      alt={photo.alt}
      loading={hero ? "eager" : "lazy"}
      fetchPriority={hero ? "high" : undefined}
    />
  );
}

function Photos({ photos, hero }: { photos: AboutPhoto[]; hero?: boolean }) {
  const count = photos.length;
  return (
    <div
      className={`about-photos about-photos--${count}${hero ? " about-photos--hero" : ""}`}
    >
      {photos.map((photo) => (
        <figure key={photo.urlPath}>
          <Link to={photo.page}>
            <Picture
              photo={photo}
              hero={hero}
              sizes={
                hero
                  ? "(max-width: 1000px) 100vw, 960px"
                  : `(max-width: 700px) ${count > 1 ? "50vw" : "100vw"}, ${Math.round(720 / count)}px`
              }
            />
          </Link>
          <figcaption>
            {photo.caption}. {photo.credit}
          </figcaption>
        </figure>
      ))}
    </div>
  );
}

function Logos() {
  return LOGO_GROUPS.map((group) => (
    <section
      key={group.kind}
      className={`about-logos about-logos--${group.kind}`}
    >
      <h3>{group.title}</h3>
      <ul>
        {group.files.map((f) => (
          <li key={f.file}>
            <div
              className={
                f.dark ? "about-swatch about-swatch--dark" : "about-swatch"
              }
            >
              <img
                src={`/logo/${f.file}.svg`}
                width={f.width}
                height={f.height}
                alt={`lanbilder.se, ${group.title.toLowerCase()}: ${f.label.toLowerCase()}`}
              />
            </div>
            <p>
              {f.label}:{" "}
              <a
                href={`/logo/${f.file}.svg`}
                download
                aria-label={`${f.label}, SVG`}
              >
                SVG
              </a>
              {group.kind !== "icon" && (
                <>
                  {", "}
                  <a
                    href={asset(`${f.file}.png`)}
                    download={`${f.file}.png`}
                    aria-label={`${f.label}, PNG`}
                  >
                    PNG
                  </a>
                </>
              )}
            </p>
          </li>
        ))}
      </ul>
    </section>
  ));
}

function Snippet({ snippet }: { snippet: (typeof LINK_SNIPPETS)[number] }) {
  const [status, setStatus] = useState("");
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(snippet.html);
      setStatus("Kopierad");
    } catch {
      setStatus("Det gick inte, markera koden och kopiera den själv");
    }
  };
  return (
    <div className="about-snippet">
      <div
        className={
          snippet.dark ? "about-swatch about-swatch--dark" : "about-swatch"
        }
      >
        <img
          src={`/logo/${snippet.file}.svg`}
          width={snippet.width}
          height={snippet.height}
          alt=""
        />
      </div>
      <div className="about-snippet-code">
        <h3>{snippet.label}</h3>
        <pre tabIndex={0} aria-label={`Kod: ${snippet.label}`}>
          <code>{snippet.html}</code>
        </pre>
        <button type="button" onClick={() => void copy()}>
          Kopiera koden
        </button>{" "}
        <span role="status">{status}</span>
      </div>
    </div>
  );
}

function Mark({ text }: { text: string }) {
  const { isDark } = useTheme();
  return (
    <div className="about-mark">
      <img
        src={`/logo/lanbilder-mark-color${isDark ? "-dark" : ""}.svg`}
        width={160}
        height={160}
        alt="Lanbilders märke: en hall med rader av skärmar"
        loading="lazy"
      />
      <p>
        <Inline text={text} />
      </p>
    </div>
  );
}

function Block({ block }: { block: AboutBlock }) {
  switch (block.type) {
    case "h2":
      return <h2>{block.text}</h2>;
    case "lead":
      return (
        <p className="about-lead">
          <Inline text={block.text} />
        </p>
      );
    case "p":
      return (
        <p>
          <Inline text={block.text} />
        </p>
      );
    case "quote":
      return (
        <blockquote>
          <p>{block.text}</p>
        </blockquote>
      );
    case "photos":
      return <Photos photos={block.photos} hero={block.hero} />;
    case "downloads":
      return (
        <ul className="about-downloads">
          {block.photos.map((photo) => (
            <li key={photo.urlPath}>
              <Picture photo={photo} sizes="(max-width: 700px) 100vw, 460px" />
              <p>
                {photo.caption}.{" "}
                <a href={`/g2data/albums/${photo.urlPath}`} download>
                  Ladda ner ({photo.width} × {photo.height})
                </a>
              </p>
            </li>
          ))}
        </ul>
      );
    case "films":
      return (
        <ul className="about-films">
          {block.films.map((film) => (
            <li key={film.id}>
              <a href={`https://www.youtube.com/watch?v=${film.id}`}>
                <img
                  src={asset(`film-${film.id}.jpg`)}
                  width={400}
                  height={300}
                  alt=""
                  loading="lazy"
                />
                {film.title}
              </a>
            </li>
          ))}
        </ul>
      );
    case "facts":
      return (
        <dl>
          {block.facts.map(([label, value]) => (
            <div key={label}>
              <dt>{label}</dt>
              <dd>{value}</dd>
            </div>
          ))}
        </dl>
      );
    case "logos":
      return <Logos />;
    case "snippets":
      return LINK_SNIPPETS.map((s) => <Snippet key={s.file} snippet={s} />);
    case "mark":
      return <Mark text={block.text} />;
  }
}

/**
 * Props for the AboutPage component
 */
export interface AboutPageProps {
  page: AboutPageData;
}

/**
 * Shows one of the pages in `shared/aboutPages.ts`.
 *
 * @example
 * ```tsx
 * <AboutPage page={ABOUT_PAGE} />
 * ```
 */
export function AboutPage({ page }: AboutPageProps) {
  const navigationType = useNavigationType();
  const { key } = useLocation();
  // A followed link opens the page at the top; Back/Forward (POP) keeps the browser's own position.
  useLayoutEffect(() => {
    if (navigationType !== "POP") window.scrollTo(0, 0);
  }, [navigationType, key]);
  useDocumentHead({
    description: page.description,
    canonicalPath: page.path,
    ogTitle: page.title,
    ogImage: page.ogImage,
  });
  return (
    <article className="about-page" lang="sv">
      <h1>{page.title}</h1>
      {page.blocks.map((block, i) => (
        // the blocks are constants: their order never changes
        // eslint-disable-next-line @eslint-react/no-array-index-key
        <Block key={i} block={block} />
      ))}
    </article>
  );
}
