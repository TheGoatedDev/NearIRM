/**
 * Author registry for blog posts.
 *
 * Each author has a unique key that is referenced in blog post frontmatter.
 * Add new authors here as needed.
 */
export interface Author {
  name: string;
  avatar: string;
  bio?: string;
}

export const AUTHORS = {
  team: {
    name: "NearIRM Team",
    avatar: "/team/nearirm-logo.png",
    bio: "Building simpler incident response for modern teams.",
  },
  "jane-doe": {
    name: "Jane Doe",
    avatar: "/team/jane-doe.png",
    bio: "Principal Engineer with 10 years in incident response.",
  },
  "john-smith": {
    name: "John Smith",
    avatar: "/team/john-smith.png",
    bio: "Product lead focused on developer experience.",
  },
} as const satisfies Record<string, Author>;

export type AuthorId = keyof typeof AUTHORS;

/**
 * Get author details by ID.
 * Falls back to team author if not found.
 */
export function getAuthor(id: string): Author {
  if (id in AUTHORS) {
    return AUTHORS[id as AuthorId];
  }
  return AUTHORS.team;
}
