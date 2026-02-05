import { headers } from "next/headers";
import { redirect } from "next/navigation";

import { auth } from "@/server/better-auth";
import { getSession } from "@/server/better-auth/server";

import { AuthenticatedLayoutClient } from "./_components/authenticated-layout-client";

export default async function DashboardLayout({
	children,
}: {
	children: React.ReactNode;
}) {
	console.log("[DashboardLayout] Checking session...");
	const session = await getSession();
	console.log("[DashboardLayout] Session:", session ? "found" : "null");

	if (!session) {
		console.log("[DashboardLayout] No session, redirecting to /login");
		redirect("/login");
	}
	console.log("[DashboardLayout] Session valid, rendering dashboard");

	const signOutAction = async () => {
		"use server";
		await auth.api.signOut({
			headers: await headers(),
		});
		redirect("/login");
	};

	return (
		<AuthenticatedLayoutClient
			signOutAction={signOutAction}
			user={{
				name: session.user?.name,
				email: session.user?.email,
				image: session.user?.image,
			}}
		>
			{children}
		</AuthenticatedLayoutClient>
	);
}
