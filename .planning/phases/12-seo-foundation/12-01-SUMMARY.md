---
phase: 12-seo-foundation
plan: 01
subsystem: seo-metadata
tags: [seo, metadata, openGraph, twitter, takumi]
dependency-graph:
  requires: [11-marketing-layout]
  provides: [metadataBase, seo-packages, og-image-capability]
  affects: [12-02, 12-03]
tech-stack:
  added: [schema-dts@1.1.5, "@takumi-rs/image-response@0.66.13"]
  patterns: [metadataBase, title-template, serverExternalPackages]
key-files:
  created: []
  modified: [package.json, next.config.js, src/app/layout.tsx]
decisions:
  - id: seo-01
    decision: "Use @takumi-rs/image-response for OG images"
    rationale: "Native binary performance, handles serverless edge runtime"
  - id: seo-02
    decision: "Set metadataBase to https://irm.nearlunar.com"
    rationale: "Required for relative URL resolution in all metadata"
metrics:
  duration: 3min
  completed: 2026-02-01
---

# Phase 12 Plan 01: SEO Packages and Metadata Infrastructure Summary

**One-liner:** Installed schema-dts and Takumi for typed JSON-LD and OG images, configured metadataBase with title template and social defaults.

## What Was Built

### SEO Package Installation
- Installed `schema-dts@1.1.5` for type-safe JSON-LD structured data generation
- Installed `@takumi-rs/image-response@0.66.13` for high-performance OG image generation

### Next.js Configuration
- Added `@takumi-rs/core` to serverExternalPackages for native binary support
- Set `trailingSlash: false` for consistent URL structure

### Root Layout Metadata
- Added `metadataBase` pointing to `https://irm.nearlunar.com` for all relative URL resolution
- Configured title template `%s | NearIRM` with default `NearIRM`
- Added default OpenGraph configuration (website type, en_US locale, siteName)
- Added default Twitter card configuration (summary_large_image)
- Updated description to marketing messaging

## Commits

| Hash | Type | Description |
|------|------|-------------|
| c1adaf7 | chore | Install SEO packages and configure Next.js |
| 415e3db | feat | Configure metadataBase and SEO defaults in root layout |

## Files Changed

| File | Change |
|------|--------|
| package.json | Added schema-dts and @takumi-rs/image-response dependencies |
| pnpm-lock.yaml | Updated lockfile with new packages |
| next.config.js | Added @takumi-rs/core to serverExternalPackages, trailingSlash: false |
| src/app/layout.tsx | Added metadataBase, title template, openGraph, twitter defaults |

## Verification Results

- [x] `pnpm list schema-dts @takumi-rs/image-response` shows both packages
- [x] `grep "@takumi-rs/core" next.config.js` returns a match
- [x] `pnpm exec tsc --noEmit` passes without errors
- [x] `pnpm build` completes successfully

## Decisions Made

1. **Use @takumi-rs/image-response for OG images** - Native binary performance handles edge runtime and serverless deployment better than alternatives.

2. **Set metadataBase to production URL** - All relative URLs in metadata (images, canonical URLs) will resolve correctly in production.

3. **Title template at root level** - Child layouts can override with their own templates, but root provides the default format.

## Deviations from Plan

None - plan executed exactly as written.

## Next Phase Readiness

**Ready for 12-02:** JSON-LD structured data implementation
- schema-dts installed and ready for type-safe Organization/WebSite schemas
- metadataBase set for absolute URL generation in structured data

**Dependencies satisfied:**
- [x] SEO packages installed
- [x] Next.js configured for Takumi native binary
- [x] metadataBase established for URL resolution
