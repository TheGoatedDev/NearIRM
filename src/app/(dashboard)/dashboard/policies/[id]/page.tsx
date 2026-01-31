import type { Metadata } from "next";
import { PolicyDetailContent } from "./_components/policy-detail-content";

export const metadata: Metadata = {
	title: "Edit Policy",
};

export default async function EditPolicyPage({
	params,
}: {
	params: Promise<{ id: string }>;
}) {
	const { id } = await params;
	return <PolicyDetailContent mode="edit" policyId={id} />;
}
