import { DocsLayout } from 'fumadocs-ui/layouts/docs';
import { RootProvider } from 'fumadocs-ui/provider/next';
import type { ReactNode } from 'react';
import { source } from './source';
import "fumadocs-ui/style.css";
import Link from 'next/link';

export default function Layout({ children }: { children: ReactNode }) {
  return (
    <RootProvider>
      <DocsLayout
        tree={source.pageTree}
        nav={{
          title: (
            <Link href="/" className="font-semibold">
              NearIRM
            </Link>
          ),
          links: [
            { label: 'Home', href: '/', external: false },
            { label: 'Pricing', href: '/pricing', external: false },
            { label: 'Dashboard', href: '/dashboard', external: false },
          ],
        }}
        sidebar={{
          defaultOpenLevel: 1,
        }}
      >
        {children}
      </DocsLayout>
    </RootProvider>
  );
}
