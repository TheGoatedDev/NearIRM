import type { Metadata } from "next";
import { PolicyDetailContent } from "../[id]/_components/policy-detail-content";

export const metadata: Metadata = {
	title: "Create Policy",
};

export default function CreatePolicyPage() {
	return <PolicyDetailContent mode="create" />;
}
