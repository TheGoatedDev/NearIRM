import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function HomePage() {
	return (
		<main className="flex min-h-screen flex-col items-center justify-center bg-background px-4">
			<div className="text-center space-y-6">
				<h1 className="font-bold text-5xl tracking-tight">NearIRM</h1>
				<p className="text-muted-foreground text-xl max-w-2xl">
					Simple, reliable alert routing for incident response teams
				</p>
				<div className="flex gap-4 justify-center pt-4">
					<Button asChild size="lg">
						<Link href="/signup">Get Started</Link>
					</Button>
					<Button asChild size="lg" variant="outline">
						<Link href="/dashboard">Dashboard</Link>
					</Button>
				</div>
			</div>
		</main>
	);
}
