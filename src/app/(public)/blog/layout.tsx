import type { ReactNode } from "react";
import { RootProvider } from "fumadocs-ui/provider/next";
import "fumadocs-ui/style.css";

/**
 * Blog layout that provides fumadocs styling for MDX content.
 * Imports fumadocs-ui styles for proper heading, code block, and prose rendering.
 */
export default function BlogLayout({ children }: { children: ReactNode }) {
  return <RootProvider>{children}</RootProvider>;
}
