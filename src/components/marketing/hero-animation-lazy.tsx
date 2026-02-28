"use client";

import dynamic from "next/dynamic";

const HeroAnimation = dynamic(
	() =>
		import("@/components/marketing/hero-animation").then(
			(mod) => mod.HeroAnimation,
		),
	{ ssr: false },
);

export function HeroAnimationLazy() {
	return <HeroAnimation />;
}
