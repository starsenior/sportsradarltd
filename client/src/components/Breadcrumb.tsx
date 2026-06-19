import { Link } from "wouter";
import { ChevronRight, Home } from "lucide-react";

interface BreadcrumbItem {
  name: string;
  url: string;
}

interface BreadcrumbProps {
  items: BreadcrumbItem[];
}

export function Breadcrumb({ items }: BreadcrumbProps) {
  // Always include Home as the first item
  const allItems = [{ name: "Home", url: "/" }, ...items];

  return (
    <nav aria-label="Breadcrumb" className="mb-6">
      <ol className="flex items-center space-x-2 text-sm text-muted-foreground">
        {allItems.map((item, index) => {
          const isLast = index === allItems.length - 1;
          const isHome = index === 0;

          return (
            <li key={item.url} className="flex items-center">
              {index > 0 && (
                <ChevronRight className="h-4 w-4 mx-2 flex-shrink-0" />
              )}
              {isLast ? (
                <span className="font-medium text-foreground" aria-current="page">
                  {isHome && <Home className="h-4 w-4 inline mr-1" />}
                  {item.name}
                </span>
              ) : (
                <Link href={item.url}>
                  <a className="hover:text-foreground transition-colors flex items-center">
                    {isHome && <Home className="h-4 w-4 inline mr-1" />}
                    {item.name}
                  </a>
                </Link>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
