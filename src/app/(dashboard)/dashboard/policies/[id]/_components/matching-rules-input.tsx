"use client";

import { Check, ChevronDown, X } from "lucide-react";
import { useCallback, useRef, useState } from "react";
import { Badge } from "@/components/ui/badge";
import {
	Popover,
	PopoverContent,
	PopoverTrigger,
} from "@/components/ui/popover";
import { cn } from "@/lib/utils";

interface MatchingRulesInputProps {
	type: "severity" | "source" | "label";
	value: string[];
	onChange: (value: string[]) => void;
	placeholder?: string;
}

// Severity colors for badges
const severityColors: Record<string, string> = {
	critical: "bg-red-500/10 text-red-600 border-red-500/20",
	high: "bg-orange-500/10 text-orange-600 border-orange-500/20",
	medium: "bg-yellow-500/10 text-yellow-600 border-yellow-500/20",
	low: "bg-blue-500/10 text-blue-600 border-blue-500/20",
	info: "bg-gray-500/10 text-gray-600 border-gray-500/20",
};

// Predefined suggestions
const suggestions: Record<MatchingRulesInputProps["type"], string[]> = {
	severity: ["critical", "high", "medium", "low", "info"],
	source: ["grafana", "signoz", "prometheus", "datadog", "sentry", "custom"],
	label: [], // Labels use key:value format, no predefined suggestions
};

export function MatchingRulesInput({
	type,
	value,
	onChange,
	placeholder,
}: MatchingRulesInputProps) {
	const [open, setOpen] = useState(false);
	const [inputValue, setInputValue] = useState("");
	const inputRef = useRef<HTMLInputElement>(null);

	const availableSuggestions = suggestions[type].filter(
		(s) =>
			!value.includes(s) && s.toLowerCase().includes(inputValue.toLowerCase()),
	);

	const handleSelect = useCallback(
		(selected: string) => {
			if (!value.includes(selected)) {
				onChange([...value, selected]);
			}
			setInputValue("");
			inputRef.current?.focus();
		},
		[value, onChange],
	);

	const handleRemove = useCallback(
		(tag: string) => {
			onChange(value.filter((v) => v !== tag));
		},
		[value, onChange],
	);

	const handleKeyDown = useCallback(
		(e: React.KeyboardEvent) => {
			if (e.key === "Enter" && inputValue.trim()) {
				e.preventDefault();
				const trimmedValue = inputValue.trim();

				// For labels, validate key:value or key:* format
				if (type === "label") {
					if (!trimmedValue.includes(":")) {
						return; // Invalid label format
					}
				}

				// For source, allow custom values
				// For severity, only allow predefined values
				if (
					type === "severity" &&
					!suggestions.severity.includes(trimmedValue)
				) {
					return;
				}

				if (!value.includes(trimmedValue)) {
					onChange([...value, trimmedValue]);
				}
				setInputValue("");
			}

			if (e.key === "Backspace" && !inputValue && value.length > 0) {
				onChange(value.slice(0, -1));
			}

			if (e.key === "Escape") {
				setOpen(false);
			}
		},
		[inputValue, value, onChange, type],
	);

	const formatLabelDisplay = (label: string): string => {
		const [key, val] = label.split(":");
		if (val === "*") {
			return `${key} exists`;
		}
		return `${key} = ${val}`;
	};

	const getDefaultPlaceholder = (): string => {
		switch (type) {
			case "severity":
				return "Select severity levels...";
			case "source":
				return "Select or type sources...";
			case "label":
				return "Type key:value or key:* ...";
		}
	};

	return (
		<Popover onOpenChange={setOpen} open={open}>
			<PopoverTrigger asChild>
				{/* biome-ignore lint/a11y/useSemanticElements: Custom multi-select with focusable input inside requires div wrapper */}
				<div
					className={cn(
						"flex min-h-[42px] w-full flex-wrap items-center gap-1.5 rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background",
						"focus-within:ring-2 focus-within:ring-ring focus-within:ring-offset-2",
						"cursor-text",
					)}
					onClick={() => inputRef.current?.focus()}
					onKeyDown={(e) => {
						if (e.key === "Enter" || e.key === " ") {
							inputRef.current?.focus();
						}
					}}
					role="button"
					tabIndex={0}
				>
					{value.map((tag) => (
						<Badge
							className={cn(
								"gap-1 pr-1",
								type === "severity" && severityColors[tag],
							)}
							key={tag}
							variant="secondary"
						>
							{type === "label" ? formatLabelDisplay(tag) : tag}
							<button
								className="ml-1 rounded-full p-0.5 hover:bg-secondary-foreground/20"
								onClick={(e) => {
									e.stopPropagation();
									handleRemove(tag);
								}}
								type="button"
							>
								<X className="size-3" />
								<span className="sr-only">Remove {tag}</span>
							</button>
						</Badge>
					))}
					<input
						className="min-w-[120px] flex-1 bg-transparent outline-none placeholder:text-muted-foreground"
						onChange={(e) => {
							setInputValue(e.target.value);
							if (!open) setOpen(true);
						}}
						onFocus={() => setOpen(true)}
						onKeyDown={handleKeyDown}
						placeholder={
							value.length === 0 ? (placeholder ?? getDefaultPlaceholder()) : ""
						}
						ref={inputRef}
						type="text"
						value={inputValue}
					/>
					<ChevronDown className="size-4 shrink-0 opacity-50" />
				</div>
			</PopoverTrigger>

			<PopoverContent
				align="start"
				className="w-[--radix-popover-trigger-width] p-0"
				onOpenAutoFocus={(e) => e.preventDefault()}
			>
				{type === "label" ? (
					<div className="p-3 text-muted-foreground text-sm">
						<p>
							Type labels in{" "}
							<code className="rounded bg-muted px-1">key:value</code> format.
						</p>
						<p className="mt-1">
							Use <code className="rounded bg-muted px-1">key:*</code> to match
							any value (exists).
						</p>
						<p className="mt-2">Press Enter to add.</p>
					</div>
				) : availableSuggestions.length > 0 ? (
					<div className="max-h-60 overflow-y-auto">
						{availableSuggestions.map((suggestion) => {
							const isSelected = value.includes(suggestion);
							return (
								<button
									className={cn(
										"relative flex w-full cursor-pointer select-none items-center px-3 py-2 text-sm outline-none",
										"hover:bg-accent hover:text-accent-foreground",
										"focus:bg-accent focus:text-accent-foreground",
										isSelected && "bg-accent",
									)}
									key={suggestion}
									onClick={() => handleSelect(suggestion)}
									type="button"
								>
									<Check
										className={cn(
											"mr-2 size-4",
											isSelected ? "opacity-100" : "opacity-0",
										)}
									/>
									<span
										className={cn(
											type === "severity" && severityColors[suggestion],
											type === "severity" && "rounded px-1.5 py-0.5",
										)}
									>
										{suggestion}
									</span>
								</button>
							);
						})}
					</div>
				) : (
					<div className="p-3 text-muted-foreground text-sm">
						{inputValue ? (
							type === "source" ? (
								<p>Press Enter to add &quot;{inputValue}&quot;</p>
							) : (
								<p>No results found.</p>
							)
						) : (
							<p>All options selected.</p>
						)}
					</div>
				)}
			</PopoverContent>
		</Popover>
	);
}
