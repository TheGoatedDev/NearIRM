"use client";

interface Policy {
	id: string;
	name: string;
	description: string | null;
	position: number;
	isActive: boolean;
	isDefault: boolean;
	stepCount: number;
}

interface PoliciesListProps {
	organizationId: string;
	policies: Policy[];
}

export function PoliciesList({ policies }: PoliciesListProps) {
	// Placeholder - full implementation in Task 3
	return (
		<div className="space-y-2">
			{policies.map((policy) => (
				<div
					key={policy.id}
					className="rounded-lg border p-4"
				>
					<span className="font-medium">{policy.name}</span>
				</div>
			))}
		</div>
	);
}
