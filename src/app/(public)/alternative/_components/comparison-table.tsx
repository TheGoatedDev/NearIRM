import { Check, X } from "lucide-react";

interface ComparisonRow {
	feature: string;
	competitor: string;
	nearirm: string;
}

interface ComparisonTableProps {
	competitorName: string;
	rows: ComparisonRow[];
}

export function ComparisonTable({
	competitorName,
	rows,
}: ComparisonTableProps) {
	return (
		<div className="overflow-hidden overflow-x-auto rounded-xl border bg-card">
			<table className="w-full min-w-[500px]">
				<thead className="sticky top-0 bg-muted/50">
					<tr className="border-b">
						<th className="p-4 text-left font-semibold">Feature</th>
						<th className="p-4 text-center font-semibold text-muted-foreground">
							{competitorName}
						</th>
						<th className="p-4 text-center font-semibold text-primary">
							NearIRM
						</th>
					</tr>
				</thead>
				<tbody>
					{rows.map((row, index) => (
						<tr
							className={`transition-colors duration-200 hover:bg-card/80 ${
								index % 2 === 0 ? "bg-background" : "bg-muted/20"
							} ${index < rows.length - 1 ? "border-b" : ""}`}
							key={`${row.feature}-${index}`}
						>
							<td className="p-4 font-medium">{row.feature}</td>
							<td className="p-4 text-center">
								<div className="flex items-center justify-center gap-2 text-muted-foreground">
									<X className="h-5 w-5 shrink-0 text-red-500" />
									<span className="text-sm">{row.competitor}</span>
								</div>
							</td>
							<td className="p-4 text-center">
								<div className="flex items-center justify-center gap-2">
									<Check className="h-5 w-5 shrink-0 text-green-500" />
									<span className="text-sm">{row.nearirm}</span>
								</div>
							</td>
						</tr>
					))}
				</tbody>
			</table>
		</div>
	);
}
