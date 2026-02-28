"use client";

import { Check, Copy, Download } from "lucide-react";
import { useCallback, useState } from "react";
import { Button } from "@/components/ui/button";

interface ExportButtonProps {
	content: string;
	filename: string;
}

export function ExportButton({ content, filename }: ExportButtonProps) {
	const [copied, setCopied] = useState(false);

	const handleCopy = useCallback(async () => {
		await navigator.clipboard.writeText(content);
		setCopied(true);
		setTimeout(() => setCopied(false), 2000);
	}, [content]);

	const handleDownload = useCallback(() => {
		const blob = new Blob([content], { type: "text/markdown" });
		const url = URL.createObjectURL(blob);
		const a = document.createElement("a");
		a.href = url;
		a.download = `${filename}.md`;
		a.click();
		URL.revokeObjectURL(url);
	}, [content, filename]);

	return (
		<div className="flex gap-2">
			<Button onClick={handleCopy} size="sm" variant="outline">
				{copied ? (
					<Check className="mr-2 size-4" />
				) : (
					<Copy className="mr-2 size-4" />
				)}
				{copied ? "Copied" : "Copy"}
			</Button>
			<Button onClick={handleDownload} size="sm" variant="outline">
				<Download className="mr-2 size-4" />
				Download
			</Button>
		</div>
	);
}
