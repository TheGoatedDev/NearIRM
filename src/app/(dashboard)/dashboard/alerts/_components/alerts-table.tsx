"use client";

import {
	type ColumnFiltersState,
	flexRender,
	getCoreRowModel,
	getFilteredRowModel,
	getPaginationRowModel,
	getSortedRowModel,
	type RowSelectionState,
	type SortingState,
	useReactTable,
} from "@tanstack/react-table";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { DataTablePagination } from "@/components/ui/data-table-pagination";
import {
	Table,
	TableBody,
	TableCell,
	TableHead,
	TableHeader,
	TableRow,
} from "@/components/ui/table";
import { type AlertListItem, alertColumns } from "./alert-columns";
import { BulkActionsBar } from "./bulk-actions-bar";

interface AlertsTableProps {
	data: AlertListItem[];
	columnFilters: ColumnFiltersState;
	globalFilter: string;
	onRefresh: () => void;
}

export function AlertsTable({
	data,
	columnFilters,
	globalFilter,
	onRefresh,
}: AlertsTableProps) {
	const router = useRouter();
	const [sorting, setSorting] = useState<SortingState>([]);
	const [rowSelection, setRowSelection] = useState<RowSelectionState>({});

	const table = useReactTable({
		data,
		columns: alertColumns,
		getCoreRowModel: getCoreRowModel(),
		getFilteredRowModel: getFilteredRowModel(),
		getPaginationRowModel: getPaginationRowModel(),
		getSortedRowModel: getSortedRowModel(),
		onSortingChange: setSorting,
		onRowSelectionChange: setRowSelection,
		enableRowSelection: true,
		initialState: {
			pagination: {
				pageSize: 10,
			},
		},
		state: {
			sorting,
			columnFilters,
			globalFilter,
			rowSelection,
		},
		globalFilterFn: (row, _columnId, filterValue) => {
			const alertname = row.getValue("alertname") as string;
			const labels = row.original.labels;
			const searchLower = String(filterValue).toLowerCase();

			// Search in alertname
			if (alertname.toLowerCase().includes(searchLower)) {
				return true;
			}

			// Search in labels (both keys and values)
			if (labels) {
				for (const [key, value] of Object.entries(labels)) {
					if (
						key.toLowerCase().includes(searchLower) ||
						String(value).toLowerCase().includes(searchLower)
					) {
						return true;
					}
				}
			}

			return false;
		},
	});

	// Compute selected alert data
	const selectedRows = table.getSelectedRowModel().rows;
	const selectedAlertIds = selectedRows.map((r) => r.original.id);
	const selectedAlerts = selectedRows.map((r) => r.original);

	// Handle bulk action completion
	const handleComplete = () => {
		setRowSelection({});
		onRefresh();
	};

	return (
		<div className="space-y-4">
			<div className="rounded-md border">
				<Table>
					<TableHeader>
						{table.getHeaderGroups().map((headerGroup) => (
							<TableRow key={headerGroup.id}>
								{headerGroup.headers.map((header) => {
									return (
										<TableHead key={header.id}>
											{header.isPlaceholder
												? null
												: flexRender(
														header.column.columnDef.header,
														header.getContext(),
													)}
										</TableHead>
									);
								})}
							</TableRow>
						))}
					</TableHeader>
					<TableBody>
						{table.getRowModel().rows?.length ? (
							table.getRowModel().rows.map((row) => (
								<TableRow
									className="cursor-pointer hover:bg-muted/50"
									data-state={row.getIsSelected() && "selected"}
									key={row.id}
									onClick={() =>
										router.push(`/dashboard/alerts/${row.original.id}`)
									}
								>
									{row.getVisibleCells().map((cell) => (
										<TableCell key={cell.id}>
											{flexRender(
												cell.column.columnDef.cell,
												cell.getContext(),
											)}
										</TableCell>
									))}
								</TableRow>
							))
						) : (
							<TableRow>
								<TableCell
									className="h-24 text-center"
									colSpan={alertColumns.length}
								>
									No alerts found.
								</TableCell>
							</TableRow>
						)}
					</TableBody>
				</Table>
			</div>
			{selectedAlertIds.length > 0 && (
				<BulkActionsBar
					onComplete={handleComplete}
					selectedAlertIds={selectedAlertIds}
					selectedAlerts={selectedAlerts}
				/>
			)}
			<DataTablePagination table={table} />
		</div>
	);
}
