import {
  defineDocs,
  defineCollections,
  defineConfig,
  frontmatterSchema,
} from 'fumadocs-mdx/config';
import { z } from 'zod';

export const docs = defineDocs({
  dir: 'content/docs',
});

/**
 * Blog collection with strict Zod schema validation.
 * Reading time is calculated at runtime in get-posts.ts since
 * fumadocs-mdx doesn't support transform hooks like content-collections.
 */
export const blog = defineCollections({
  type: 'doc',
  dir: 'content/blog',
  schema: frontmatterSchema.extend({
    title: z.string().min(10).max(100),
    description: z.string().min(50).max(200),
    date: z.coerce.date(),
    author: z.string(),
    categories: z.array(z.string()).min(1).max(3),
    image: z.string().optional(),
    published: z.boolean().default(true),
  }),
});

export default defineConfig();
