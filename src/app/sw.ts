/// <reference no-default-lib="true" />
/// <reference lib="esnext" />
/// <reference lib="webworker" />
import type { PrecacheEntry, SerwistGlobalConfig } from "serwist";
import { CacheFirst, Serwist } from "serwist";

declare global {
	interface WorkerGlobalScope extends SerwistGlobalConfig {
		__SW_MANIFEST: (PrecacheEntry | string)[] | undefined;
	}
}

declare const self: ServiceWorkerGlobalScope;

const serwist = new Serwist({
	precacheEntries: self.__SW_MANIFEST,
	skipWaiting: true,
	clientsClaim: true,
	// Disable navigation preload to prevent caching navigation responses
	navigationPreload: false,
	// Only cache static assets (fonts, images), NOT HTML/navigation
	runtimeCaching: [
		{
			// Cache fonts
			matcher: ({ request }) => request.destination === "font",
			handler: new CacheFirst({
				cacheName: "fonts",
			}),
		},
		{
			// Cache images
			matcher: ({ request }) => request.destination === "image",
			handler: new CacheFirst({
				cacheName: "images",
			}),
		},
	],
	// No offline fallback for navigation - let the server handle it
});

// Push notification handling
self.addEventListener("push", (event) => {
	const payload = event.data ? event.data.json() : {};
	const title = payload.title || "New alert";
	const options = {
		body: payload.body || "",
		data: payload.data || {},
	};
	event.waitUntil(self.registration.showNotification(title, options));
});

self.addEventListener("notificationclick", (event) => {
	event.notification.close();
	const url = event.notification.data?.url || "/";
	event.waitUntil(self.clients.openWindow(url));
});

serwist.addEventListeners();
