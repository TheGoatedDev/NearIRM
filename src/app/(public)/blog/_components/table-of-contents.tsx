import type { TOCItemType } from "fumadocs-core/toc";

interface TableOfContentsProps {
  toc: TOCItemType[];
}

/**
 * Table of Contents sidebar component for blog posts.
 *
 * Renders a sticky sidebar with heading links for navigation.
 * Hidden on mobile, shown on desktop (lg:block).
 *
 * Indentation based on heading depth:
 * - h2 (depth 2): no indent
 * - h3 (depth 3): 0.75rem indent
 * - h4+ (depth 4+): 1.5rem indent
 */
export function TableOfContents({ toc }: TableOfContentsProps) {
  if (toc.length === 0) {
    return null;
  }

  return (
    <nav className="sticky top-24 hidden lg:block">
      <h4 className="mb-4 font-semibold text-sm text-foreground">
        On this page
      </h4>
      <ul className="space-y-2 text-sm">
        {toc.map((item) => {
          // Calculate indent based on depth (h2=2, h3=3, etc.)
          const indent =
            item.depth === 2 ? 0 : item.depth === 3 ? 0.75 : 1.5;

          return (
            <li key={item.url} style={{ paddingLeft: `${indent}rem` }}>
              <a
                href={item.url}
                className="block text-muted-foreground transition-colors hover:text-foreground"
              >
                {item.title}
              </a>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
