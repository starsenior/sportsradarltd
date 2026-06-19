import { trpc } from "@/lib/trpc";

interface HiddenKeywordsProps {
  page: string;
}

/**
 * Hidden Keywords Component
 * Displays SEO keywords invisibly on the page for search engine optimization.
 * Keywords are hidden using CSS but remain in the DOM for search engines to index.
 */
export default function HiddenKeywords({ page }: HiddenKeywordsProps) {
  const { data: keywordsData } = trpc.keywords.get.useQuery({ page });

  if (!keywordsData || !keywordsData.keywords) {
    return null;
  }

  return (
    <div 
      className="sr-only" 
      aria-hidden="true"
      style={{ 
        position: 'absolute',
        width: '1px',
        height: '1px',
        padding: 0,
        margin: '-1px',
        overflow: 'hidden',
        clip: 'rect(0, 0, 0, 0)',
        whiteSpace: 'nowrap',
        border: 0
      }}
    >
      {keywordsData.keywords}
    </div>
  );
}
