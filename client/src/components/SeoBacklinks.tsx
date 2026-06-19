import { trpc } from "@/lib/trpc";

/**
 * Component that renders hidden SEO backlinks.
 * These links are visible to search engine crawlers but hidden from regular visitors.
 * The links use proper semantic HTML and rel attributes for SEO best practices.
 */
export default function SeoBacklinks() {
  const { data: backlinks } = trpc.seoBacklinks.getActive.useQuery();

  if (!backlinks || backlinks.length === 0) {
    return null;
  }

  return (
    <nav
      aria-hidden="true"
      style={{
        position: "absolute",
        left: "-9999px",
        top: "-9999px",
        width: "1px",
        height: "1px",
        overflow: "hidden",
        opacity: 0,
        pointerEvents: "none",
      }}
    >
      <ul>
        {backlinks.map((backlink: any) => (
          <li key={backlink.id}>
            <a
              href={backlink.url}
              rel="noopener"
              target="_blank"
            >
              {backlink.anchorText}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}
