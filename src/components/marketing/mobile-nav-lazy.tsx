"use client";

import dynamic from "next/dynamic";

const MobileNav = dynamic(
	() => import("./mobile-nav").then((mod) => mod.MobileNav),
	{ ssr: false },
);

export function MobileNavLazy({
	isAuthenticated,
}: {
	isAuthenticated: boolean;
}) {
	return <MobileNav isAuthenticated={isAuthenticated} />;
}
