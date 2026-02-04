"use client";

import {
	createContext,
	type ReactNode,
	useCallback,
	useContext,
	useEffect,
	useState,
} from "react";

interface Breadcrumb {
	label: string;
	href?: string;
}

interface PageHeaderState {
	breadcrumbs: Breadcrumb[];
	title: string;
	actions?: ReactNode;
}

interface PageHeaderContextValue {
	state: PageHeaderState;
	setHeader: (state: PageHeaderState) => void;
}

const PageHeaderContext = createContext<PageHeaderContextValue | null>(null);

export function PageHeaderProvider({ children }: { children: ReactNode }) {
	const [state, setState] = useState<PageHeaderState>({
		breadcrumbs: [],
		title: "Dashboard",
	});

	const setHeader = useCallback((newState: PageHeaderState) => {
		setState(newState);
	}, []);

	return (
		<PageHeaderContext.Provider value={{ state, setHeader }}>
			{children}
		</PageHeaderContext.Provider>
	);
}

export function usePageHeader() {
	const context = useContext(PageHeaderContext);
	if (!context) {
		throw new Error("usePageHeader must be used within PageHeaderProvider");
	}
	return context;
}

// Hook for pages to set their header content
export function useSetPageHeader(header: Omit<PageHeaderState, "actions">) {
	const { setHeader } = usePageHeader();
	const breadcrumbsKey = JSON.stringify(header.breadcrumbs);

	useEffect(() => {
		setHeader(header);
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [header.title, breadcrumbsKey, setHeader]);
}
