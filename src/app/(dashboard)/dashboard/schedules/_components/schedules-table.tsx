"use client";

import {
	getCoreRowModel,
	getSortedRowModel,
	useReactTable,
	type SortingState,
	flexRender,
} from "@tanstack/react-table";
import { useRouter } from "next/navigation";
import { useState } from "react";
import {
	Table,
	TableBody,
	TableCell,
	TableHead,
	TableHeader,
	TableRow,
} from "@/components/ui/table";
import { scheduleColumns, type ScheduleListItem } from "./schedule-columns";

interface SchedulesTableProps {
	data: ScheduleListItem[];
}

export function SchedulesTable({ data }: SchedulesTableProps) {
	const router = useRouter();
	const [sorting, setSorting] = useState<SortingState>([]);

	const table = useReactTable({
		data,
		columns: scheduleColumns,
		getCoreRowModel: getCoreRowModel(),
		getSortedRowModel: getSortedRowModel(),
		onSortingChange: setSorting,
		state: {
			sorting,
		},
	});

	return (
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
								onClick={() => router.push(`/schedules/${row.original.id}`)}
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
								colSpan={scheduleColumns.length}
							>
								No results.
							</TableCell>
						</TableRow>
					)}
				</TableBody>
			</Table>
		</div>
	);
}
