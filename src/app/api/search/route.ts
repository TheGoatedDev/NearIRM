import { createFromSource } from "fumadocs-core/search/server";
import { source } from "@/app/docs/source";

export const { GET } = createFromSource(source);
