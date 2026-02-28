import { Calendar } from "lucide-react";
import { Button } from "@/components/ui/button";

export function DemoCTA({ className }: { className?: string }) {
	return (
		<Button asChild className={className} size="lg" variant="outline">
			<a
				href="https://cal.com/tomburridge/nearirm-demo"
				rel="noopener noreferrer"
				target="_blank"
			>
				<Calendar className="mr-2 h-4 w-4" />
				Book a demo
			</a>
		</Button>
	);
}
