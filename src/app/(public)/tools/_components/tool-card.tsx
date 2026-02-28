import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import type { Tool } from "@/lib/constants/tools";

export function ToolCard({ tool }: { tool: Tool }) {
	const Icon = tool.icon;

	return (
		<Link
			className="group flex h-full flex-col rounded-xl border border-border bg-card p-6 transition-all duration-200 hover:-translate-y-1 hover:border-purple-500/30 hover:shadow-[0_0_24px_oklch(0.65_0.22_285_/_0.1)]"
			href={tool.href}
		>
			<div className="mb-4 inline-flex self-start rounded-lg border border-purple-500/20 bg-purple-500/10 p-3">
				<Icon className="size-6 text-purple-400" />
			</div>
			<h3 className="mb-2 font-semibold text-lg">{tool.title}</h3>
			<p className="mb-4 flex-1 text-muted-foreground text-sm">
				{tool.shortDescription}
			</p>
			<div className="flex flex-wrap gap-2">
				{tool.keywords.map((keyword) => (
					<Badge className="text-xs" key={keyword} variant="secondary">
						{keyword}
					</Badge>
				))}
			</div>
		</Link>
	);
}
