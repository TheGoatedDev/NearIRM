import { headers } from "next/headers";
import { redirect } from "next/navigation";

import { auth } from "@/server/better-auth";
import { getSession } from "@/server/better-auth/server";

import { DashboardContent } from "./_components/dashboard-content";

export default async function Home() {
	const session = await getSession();

	if (!session) {
		redirect("/auth");
	}

	const signOutAction = async () => {
		"use server";
		await auth.api.signOut({
			headers: await headers(),
		});
		redirect("/");
	};

	return (
		<DashboardContent
			signOutAction={signOutAction}
			user={{
				name: session.user?.name,
				email: session.user?.email,
				image: session.user?.image,
			}}
		/>
	);
}
