import type { Metadata } from "next";
import { PoliciesPageContent } from "./_components/policies-page-content";

export const metadata: Metadata = {
	title: "Policies",
	description: "Manage notification policies and escalation rules",
};

export default function PoliciesPage() {
	return <PoliciesPageContent />;
}
