import type { MDXComponents } from "mdx/types";
import Image from "next/image";
import Link from "next/link";
import type { ComponentPropsWithoutRef, ReactNode } from "react";
import {
  AlertCircle,
  AlertTriangle,
  ExternalLink,
  Hash,
  Info,
} from "lucide-react";

import { cn } from "@/lib/utils";

/**
 * Slugify text for heading IDs.
 */
function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/\s+/g, "-")
    .replace(/[^\w-]/g, "");
}

/**
 * Extract text content from React children.
 */
function getTextContent(children: ReactNode): string {
  if (typeof children === "string") return children;
  if (typeof children === "number") return String(children);
  if (Array.isArray(children)) {
    return children.map(getTextContent).join("");
  }
  if (
    children &&
    typeof children === "object" &&
    "props" in children
  ) {
    const props = children.props as Record<string, unknown>;
    if (props && "children" in props) {
      return getTextContent(props.children as ReactNode);
    }
  }
  return "";
}

// =============================================================================
// Headings with anchor links
// =============================================================================

interface HeadingProps extends ComponentPropsWithoutRef<"h1"> {
  children?: ReactNode;
}

function createHeading(level: 1 | 2 | 3 | 4 | 5 | 6) {
  const sizeClasses: Record<number, string> = {
    1: "text-3xl",
    2: "text-2xl",
    3: "text-xl",
    4: "text-lg",
    5: "text-base",
    6: "text-base",
  };

  const marginClasses: Record<number, string> = {
    1: "mt-8 mb-4",
    2: "mt-8 mb-4",
    3: "mt-6 mb-3",
    4: "mt-4 mb-2",
    5: "mt-4 mb-2",
    6: "mt-4 mb-2",
  };

  const Component = ({ children, className, ...props }: HeadingProps) => {
    const text = getTextContent(children);
    const id = slugify(text);
    const Tag = `h${level}` as const;

    return (
      <Tag
        id={id}
        className={cn(
          "group scroll-mt-20 font-bold tracking-tight",
          sizeClasses[level],
          marginClasses[level],
          className
        )}
        {...props}
      >
        <a
          href={`#${id}`}
          className="inline-flex items-center gap-2 no-underline"
        >
          {children}
          <Hash
            className="size-4 opacity-0 transition-opacity group-hover:opacity-50"
            aria-hidden="true"
          />
        </a>
      </Tag>
    );
  };
  Component.displayName = `Heading${level}`;

  return Component;
}

// =============================================================================
// Code blocks
// =============================================================================

interface CodeProps extends ComponentPropsWithoutRef<"code"> {
  children?: ReactNode;
}

function Code({ children, className, ...props }: CodeProps) {
  // Check if this is an inline code element (not inside a pre block)
  // When inside pre, className often includes language info like "language-js"
  const isInline = !className?.includes("language-");

  if (isInline) {
    return (
      <code
        className={cn(
          "rounded bg-muted px-1.5 py-0.5 font-mono text-sm",
          className
        )}
        {...props}
      >
        {children}
      </code>
    );
  }

  return (
    <code className={cn("font-mono text-sm", className)} {...props}>
      {children}
    </code>
  );
}

interface PreProps extends ComponentPropsWithoutRef<"pre"> {
  children?: ReactNode;
}

function Pre({ children, className, ...props }: PreProps) {
  return (
    <pre
      className={cn(
        "my-4 overflow-x-auto rounded-lg bg-muted p-4 font-mono text-sm",
        className
      )}
      {...props}
    >
      {children}
    </pre>
  );
}

// =============================================================================
// Callout component (uses shadcn Alert pattern)
// =============================================================================

interface CalloutProps {
  type?: CalloutType;
  title?: string;
  children?: ReactNode;
}

type CalloutType = "note" | "info" | "warning" | "danger";

interface CalloutConfig {
  icon: typeof Info;
  className: string;
  defaultTitle: string;
}

const calloutConfig: Record<CalloutType, CalloutConfig> = {
  note: {
    icon: Info,
    className: "border-border bg-background text-foreground",
    defaultTitle: "Note",
  },
  info: {
    icon: Info,
    className: "border-blue-500/50 bg-blue-500/10 text-blue-700 dark:text-blue-300",
    defaultTitle: "Info",
  },
  warning: {
    icon: AlertTriangle,
    className:
      "border-yellow-500/50 bg-yellow-500/10 text-yellow-700 dark:text-yellow-300",
    defaultTitle: "Warning",
  },
  danger: {
    icon: AlertCircle,
    className: "border-destructive/50 bg-destructive/10 text-destructive",
    defaultTitle: "Danger",
  },
};

function Callout({ type = "note", title, children }: CalloutProps) {
  const { icon: Icon, className, defaultTitle } = calloutConfig[type];

  return (
    <div
      className={cn(
        "relative my-4 w-full rounded-lg border px-4 py-3 text-sm [&>svg+div]:translate-y-[-3px] [&>svg]:absolute [&>svg]:left-4 [&>svg]:top-4 [&>svg~*]:pl-7",
        className
      )}
      role="alert"
    >
      <Icon className="size-4" />
      <div>
        {title && (
          <h5 className="mb-1 font-medium leading-none tracking-tight">
            {title || defaultTitle}
          </h5>
        )}
        <div className="text-sm [&_p]:leading-relaxed">{children}</div>
      </div>
    </div>
  );
}

// =============================================================================
// Links
// =============================================================================

interface AnchorProps extends ComponentPropsWithoutRef<"a"> {
  children?: ReactNode;
}

function Anchor({ href, children, className, ...props }: AnchorProps) {
  if (!href) {
    return <span className={className}>{children}</span>;
  }

  // Internal link
  if (href.startsWith("/") || href.startsWith("#")) {
    return (
      <Link
        href={href}
        className={cn(
          "text-primary underline underline-offset-4 hover:text-primary/80",
          className
        )}
        {...props}
      >
        {children}
      </Link>
    );
  }

  // External link
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className={cn(
        "inline-flex items-center gap-1 text-primary underline underline-offset-4 hover:text-primary/80",
        className
      )}
      {...props}
    >
      {children}
      <ExternalLink className="size-3" aria-hidden="true" />
    </a>
  );
}

// =============================================================================
// Images
// =============================================================================

interface MDXImageProps {
  src?: string;
  alt?: string;
  caption?: string;
  className?: string;
}

function MDXImage({ src, alt, caption, className }: MDXImageProps) {
  if (!src) return null;

  // For external images or images without known dimensions, use img tag
  const isExternal = src.startsWith("http");

  if (isExternal) {
    return (
      <figure className="my-6">
        {/* biome-ignore lint/nursery/noImgElement: external images need regular img tag */}
        <img
          src={src}
          alt={alt || ""}
          className={cn("rounded-lg", className)}
        />
        {caption && (
          <figcaption className="mt-2 text-center text-sm text-muted-foreground">
            {caption}
          </figcaption>
        )}
      </figure>
    );
  }

  // For local images, use Next.js Image
  return (
    <figure className="my-6">
      <Image
        src={src}
        alt={alt || ""}
        width={800}
        height={450}
        className={cn("rounded-lg", className)}
      />
      {caption && (
        <figcaption className="mt-2 text-center text-sm text-muted-foreground">
          {caption}
        </figcaption>
      )}
    </figure>
  );
}

// =============================================================================
// Tables
// =============================================================================

interface TableProps extends ComponentPropsWithoutRef<"table"> {
  children?: ReactNode;
}

function Table({ children, className, ...props }: TableProps) {
  return (
    <div className="my-6 overflow-x-auto">
      <table className={cn("w-full", className)} {...props}>
        {children}
      </table>
    </div>
  );
}

// =============================================================================
// Blockquote
// =============================================================================

interface BlockquoteProps extends ComponentPropsWithoutRef<"blockquote"> {
  children?: ReactNode;
}

function Blockquote({ children, className, ...props }: BlockquoteProps) {
  return (
    <blockquote
      className={cn(
        "my-6 border-l-4 border-primary pl-4 italic text-muted-foreground",
        className
      )}
      {...props}
    >
      {children}
    </blockquote>
  );
}

// =============================================================================
// Paragraph (to avoid nested p tags when images are children)
// =============================================================================

interface ParagraphProps extends ComponentPropsWithoutRef<"p"> {
  children?: ReactNode;
}

function Paragraph({ children, className, ...props }: ParagraphProps) {
  // Check if children contain an img element (MDX transforms images inside paragraphs)
  // If so, render as div to avoid invalid HTML
  const hasImageChild =
    Array.isArray(children) &&
    children.some(
      (child) =>
        child &&
        typeof child === "object" &&
        "type" in child &&
        (child.type === "img" || child.type === MDXImage)
    );

  if (hasImageChild) {
    return (
      <div className={className} {...props}>
        {children}
      </div>
    );
  }

  return (
    <p className={className} {...props}>
      {children}
    </p>
  );
}

// =============================================================================
// Export MDX components
// =============================================================================

export const mdxComponents: MDXComponents = {
  // Headings
  h1: createHeading(1),
  h2: createHeading(2),
  h3: createHeading(3),
  h4: createHeading(4),
  h5: createHeading(5),
  h6: createHeading(6),

  // Code
  code: Code,
  pre: Pre,

  // Links
  a: Anchor,

  // Images
  img: MDXImage,

  // Tables
  table: Table,

  // Blockquote
  blockquote: Blockquote,

  // Paragraph
  p: Paragraph,

  // Custom components
  Callout,
};
