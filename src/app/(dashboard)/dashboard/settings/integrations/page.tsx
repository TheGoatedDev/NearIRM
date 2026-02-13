"use client";

import { Plus, Webhook } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { authClient } from "@/server/better-auth/client";
import { api } from "@/trpc/react";
import { CreateIntegrationDialog } from "../_components/create-integration-dialog";
import { IntegrationCard } from "../_components/integration-card";

export default function IntegrationsPage() {
	const [createDialogOpen, setCreateDialogOpen] = useState(false);
	const { data: activeOrg } = authClient.useActiveOrganization();
	const utils = api.useUtils();

	const { data: integrations, isLoading } = api.integrations.list.useQuery(
		{ organizationId: activeOrg?.id ?? "" },
		{ enabled: !!activeOrg?.id },
	);

	const handleIntegrationDeleted = () => {
		utils.integrations.list.invalidate();
	};

	const handleIntegrationCreated = () => {
		utils.integrations.list.invalidate();
	};

	if (!activeOrg) {
		return (
			<div className="space-y-6">
				<div>
					<h2 className="font-semibold text-lg">Integrations</h2>
					<p className="text-muted-foreground text-sm">
						Please select an organization to manage integrations.
					</p>
				</div>
			</div>
		);
	}

	return (
		<div className="space-y-6">
			<div className="flex items-center justify-between">
				<div>
					<h2 className="font-semibold text-lg">Integrations</h2>
					<p className="text-muted-foreground text-sm">
						Manage webhook integrations for receiving alerts
					</p>
				</div>
				<Button onClick={() => setCreateDialogOpen(true)}>
					<Plus className="size-4" />
					Add Integration
				</Button>
			</div>

			{isLoading ? (
				<div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
					{[1, 2, 3].map((i) => (
						<Card key={i}>
							<CardContent className="p-6">
								<div className="space-y-4">
									<Skeleton className="h-6 w-24" />
									<Skeleton className="h-4 w-32" />
									<Skeleton className="h-4 w-full" />
									<Skeleton className="h-8 w-full" />
								</div>
							</CardContent>
						</Card>
					))}
				</div>
			) : integrations && integrations.length > 0 ? (
				<div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
					{integrations.map(
						(integration: NonNullable<typeof integrations>[number]) => (
							<IntegrationCard
								integration={integration}
								key={integration.id}
								onDeleted={handleIntegrationDeleted}
								organizationId={activeOrg.id}
							/>
						),
					)}
				</div>
			) : (
				<Card className="border-dashed">
					<CardContent className="flex flex-col items-center justify-center py-12 text-center">
						<Webhook className="size-12 text-muted-foreground/50" />
						<h3 className="mt-4 font-medium text-lg">No integrations</h3>
						<p className="mt-2 text-muted-foreground text-sm">
							Create an integration to start receiving alerts from external
							sources.
						</p>
						<Button className="mt-4" onClick={() => setCreateDialogOpen(true)}>
							<Plus className="size-4" />
							Create Integration
						</Button>
					</CardContent>
				</Card>
			)}

			<CreateIntegrationDialog
				onCreated={handleIntegrationCreated}
				onOpenChange={setCreateDialogOpen}
				open={createDialogOpen}
				organizationId={activeOrg.id}
			/>
		</div>
	);
}
