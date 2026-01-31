"use client";

import { Check, Pencil, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { authClient } from "@/server/better-auth/client";

interface InlineEditInputProps {
	value: string;
	organizationId: string;
	onSaved?: (newValue: string) => void;
}

export function InlineEditInput({
	value,
	organizationId,
	onSaved,
}: InlineEditInputProps) {
	const [isEditing, setIsEditing] = useState(false);
	const [editValue, setEditValue] = useState(value);
	const [error, setError] = useState<string | null>(null);
	const [isSaving, setIsSaving] = useState(false);
	const inputRef = useRef<HTMLInputElement>(null);

	// Focus input when entering edit mode
	useEffect(() => {
		if (isEditing && inputRef.current) {
			inputRef.current.focus();
			inputRef.current.select();
		}
	}, [isEditing]);

	// Sync editValue with prop when not editing
	useEffect(() => {
		if (!isEditing) {
			setEditValue(value);
		}
	}, [value, isEditing]);

	const handleStartEdit = () => {
		setIsEditing(true);
		setEditValue(value);
		setError(null);
	};

	const validateName = (name: string): string | null => {
		const trimmed = name.trim();
		if (trimmed.length < 1) {
			return "Organization name is required";
		}
		if (trimmed.length > 100) {
			return "Organization name must be 100 characters or less";
		}
		return null;
	};

	const handleSave = async () => {
		const trimmedValue = editValue.trim();
		const validationError = validateName(trimmedValue);

		if (validationError) {
			setError(validationError);
			return;
		}

		// No change, just close
		if (trimmedValue === value) {
			setIsEditing(false);
			setError(null);
			return;
		}

		setIsSaving(true);
		setError(null);

		try {
			const result = await authClient.organization.update({
				organizationId,
				data: { name: trimmedValue },
			});

			if (result.error) {
				toast.error(result.error.message ?? "Failed to update organization name");
				return;
			}

			toast.success("Organization name updated");
			setIsEditing(false);
			onSaved?.(trimmedValue);
		} catch (err) {
			const message = err instanceof Error ? err.message : "An error occurred";
			toast.error(message);
		} finally {
			setIsSaving(false);
		}
	};

	const handleCancel = () => {
		setEditValue(value);
		setError(null);
		setIsEditing(false);
	};

	const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
		if (e.key === "Enter") {
			e.preventDefault();
			handleSave();
		} else if (e.key === "Escape") {
			e.preventDefault();
			handleCancel();
		}
	};

	if (isEditing) {
		return (
			<div className="flex flex-col gap-1">
				<div className="inline-flex items-center gap-2">
					<Input
						ref={inputRef}
						aria-invalid={!!error}
						className="h-8 w-64"
						disabled={isSaving}
						onChange={(e) => {
							setEditValue(e.target.value);
							setError(null);
						}}
						onKeyDown={handleKeyDown}
						value={editValue}
					/>
					<Button
						disabled={isSaving}
						onClick={handleSave}
						size="icon-sm"
						title="Save"
						variant="ghost"
					>
						<Check className="size-4" />
					</Button>
					<Button
						disabled={isSaving}
						onClick={handleCancel}
						size="icon-sm"
						title="Cancel"
						variant="ghost"
					>
						<X className="size-4" />
					</Button>
				</div>
				{error && (
					<p className="text-sm text-destructive">{error}</p>
				)}
			</div>
		);
	}

	return (
		<div className="group inline-flex items-center gap-2">
			<button
				className="text-lg font-semibold hover:underline focus:outline-none focus:underline"
				onClick={handleStartEdit}
				type="button"
			>
				{value}
			</button>
			<Button
				className="opacity-0 group-hover:opacity-100 group-focus-within:opacity-100"
				onClick={handleStartEdit}
				size="icon-sm"
				title="Edit organization name"
				variant="ghost"
			>
				<Pencil className="size-4" />
			</Button>
		</div>
	);
}
