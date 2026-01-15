import { headers } from "next/headers";
import { redirect } from "next/navigation";

import { IrmDashboard } from "@/app/_components/irm-dashboard";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { auth } from "@/server/better-auth";
import { getSession } from "@/server/better-auth/server";

export default async function Home() {
	const session = await getSession();

	return (
		<main className="min-h-screen bg-background text-foreground">
			<div className="mx-auto flex w-full max-w-6xl flex-col gap-8 px-6 py-10">
				<header className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
					<div>
						<h1 className="font-semibold text-3xl">IRM Alerts</h1>
						<p className="text-muted-foreground">
							Multi-tenant incident notifications with org scoping.
						</p>
					</div>
					<div className="flex items-center gap-3">
						{session && (
							<span className="text-muted-foreground text-sm">
								{session.user?.email}
							</span>
						)}
						{!session ? (
							<form>
								<Button
									formAction={async () => {
										"use server";
										const res = await auth.api.signInSocial({
											body: {
												provider: "github",
												callbackURL: "/",
											},
										});
										if (!res.url) {
											throw new Error("No URL returned from signInSocial");
										}
										redirect(res.url);
									}}
									type="button"
								>
									Sign in with Github
								</Button>
							</form>
						) : (
							<form>
								<Button
									variant="outline"
									formAction={async () => {
										"use server";
										await auth.api.signOut({
											headers: await headers(),
										});
										redirect("/");
									}}
									type="button"
								>
									Sign out
								</Button>
							</form>
						)}
					</div>
				</header>

				{session ? (
					<IrmDashboard />
				) : (
					<Card>
						<CardHeader>
							<CardTitle>Sign in to manage alerts</CardTitle>
						</CardHeader>
						<CardContent>
							<p className="text-muted-foreground">
								Authenticate to create organizations, targets, and alert
								deliveries.
							</p>
						</CardContent>
					</Card>
				)}
			</div>
		</main>
	);
}
