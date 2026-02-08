'use client';

import { useEffect } from 'react';

declare global {
	interface Window {
		__HYDRATED__?: boolean;
	}
}

/**
 * Invisible component that sets a global flag when React hydration completes.
 * Used by E2E tests to wait for hydration before interacting with the page.
 */
export function HydrationMarker(): null {
	useEffect(() => {
		window.__HYDRATED__ = true;
	}, []);
	return null;
}
