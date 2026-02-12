"use client";

import {
	flexRender,
	getCoreRowModel,
	getPaginationRowModel,
	getSortedRowModel,
	type SortingState,
	useReactTable,
} from "@tanstack/react-table";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { DataTablePagination } from "@/components/ui/data-table-pagination";
import {
	Table,
	TableBody,
	TableCell,
	TableHead,
	TableHeader,
	TableRow,
} from "@/components/ui/table";
import { getScheduleColumns, type ScheduleListItem } from "./schedule-columns";

interface SchedulesTableProps {
	data: ScheduleListItem[];
	organizationId: string;
	onEdit: (scheduleId: string) => void;
	onDelete: (scheduleId: string, scheduleName: string) => void;
}

export function SchedulesTable({
	data,
	organizationId,
	onEdit,
	onDelete,
}: SchedulesTableProps) {
	const router = useRouter();
	const [sorting, setSorting] = useState<SortingState>([]);

	const columns = useMemo(
		() => getScheduleColumns({ organizationId, onEdit, onDelete }),
		[organizationId, onEdit, onDelete],
	);

	const table = useReactTable({
		data,
		columns,
		getCoreRowModel: getCoreRowModel(),
		getPaginationRowModel: getPaginationRowModel(),
		getSortedRowModel: getSortedRowModel(),
		onSortingChange: setSorting,
		initialState: {
			pagination: {
				pageSize: 10,
			},
		},
		state: {
			sorting,
		},
	});

	return (
		<div className="space-y-4">
			<div className="rounded-md border">
				<Table>
					<TableHeader>
						{table.getHeaderGroups().map((headerGroup) => (
							<TableRow key={headerGroup.id}>
								{headerGroup.headers.map((header) => {
									return (
										<TableHead
											className={
												header.column.columnDef.meta
													? String(header.column.columnDef.meta.className)
													: ""
											}
											key={header.id}
										>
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
										router.push(`/dashboard/schedules/${row.original.id}`)
									}
								>
									{row.getVisibleCells().map((cell) => (
										<TableCell
											className={
												cell.column.columnDef.meta
													? String(cell.column.columnDef.meta.className)
													: ""
											}
											key={cell.id}
										>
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
									colSpan={columns.length}
								>
									No results.
								</TableCell>
							</TableRow>
						)}
					</TableBody>
				</Table>
			</div>
			<DataTablePagination table={table} />
		</div>
	);
}
