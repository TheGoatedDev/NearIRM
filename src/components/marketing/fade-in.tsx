"use client";

import { useEffect, useRef, useState } from "react";

interface FadeInProps {
	children: React.ReactNode;
	className?: string;
	delay?: number;
	as?: "div" | "section";
}

export function FadeIn({
	children,
	className = "",
	delay = 0,
	as: Tag = "div",
}: FadeInProps) {
	const ref = useRef<HTMLDivElement & HTMLElement>(null);
	const [visible, setVisible] = useState(false);

	useEffect(() => {
		const el = ref.current;
		if (!el) return;

		const observer = new IntersectionObserver(
			([entry]) => {
				if (entry?.isIntersecting) {
					setVisible(true);
					observer.disconnect();
				}
			},
			{ threshold: 0.1 },
		);

		observer.observe(el);
		return () => observer.disconnect();
	}, []);

	return (
		<Tag
			className={`${visible ? "animate-fade-up" : "opacity-0"} ${className}`}
			ref={ref as React.RefObject<HTMLDivElement & HTMLElement>}
			style={visible && delay ? { animationDelay: `${delay}ms` } : undefined}
		>
			{children}
		</Tag>
	);
}
