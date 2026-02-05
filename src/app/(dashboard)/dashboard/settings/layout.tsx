"use client";

import { useEffect } from "react";

import { usePageHeader } from "../../_components/page-header-context";
import { SettingsSidebar } from "./_components/settings-sidebar";

export default function SettingsLayout({
	children,
}: {
	children: React.ReactNode;
}) {
	const { setHeader } = usePageHeader();

	useEffect(() => {
		setHeader({
			title: "Settings",
			breadcrumbs: [{ label: "Settings" }],
		});
	}, [setHeader]);

	return (
		<div className="flex min-h-full">
			<SettingsSidebar />
			<div className="flex-1 pl-6">{children}</div>
		</div>
	);
}
