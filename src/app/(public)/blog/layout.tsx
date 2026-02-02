import type { ReactNode } from "react";

/**
 * Blog layout - simple passthrough.
 * MDX styling is now handled by custom components in mdx-components.tsx.
 */
export default function BlogLayout({ children }: { children: ReactNode }) {
  return <>{children}</>;
}
