"use client";

import { Menu } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { authClient } from "@/server/better-auth/client";
import {
	Sheet,
	SheetClose,
	SheetContent,
	SheetFooter,
	SheetHeader,
	SheetTitle,
	SheetTrigger,
} from "@/components/ui/sheet";

const navLinks = [
	{ href: "/features", label: "Features" },
	{ href: "/pricing", label: "Pricing" },
	{ href: "/docs", label: "Docs" },
	{ href: "/blog", label: "Blog" },
] as const;

export function MobileNav() {
	const { data: session } = authClient.useSession();
	const [open, setOpen] = useState(false);

	return (
		<Sheet onOpenChange={setOpen} open={open}>
			<SheetTrigger asChild>
				<Button className="md:hidden" size="icon" variant="ghost">
					<Menu className="size-6" />
					<span className="sr-only">Toggle menu</span>
				</Button>
			</SheetTrigger>
			<SheetContent className="flex w-[300px] flex-col" side="left">
				<SheetHeader>
					<SheetTitle>Navigation</SheetTitle>
				</SheetHeader>

				{/* Navigation Links */}
				<nav className="flex flex-col gap-4 py-4">
					{navLinks.map((link) => (
						<SheetClose asChild key={link.href}>
							<Link
								className="text-foreground text-lg transition-colors hover:text-purple-400"
								href={link.href}
							>
								{link.label}
							</Link>
						</SheetClose>
					))}
				</nav>

				{/* CTA Buttons */}
				<SheetFooter className="mt-auto flex-col gap-2">
					{session ? (
						<SheetClose asChild>
							<Button asChild className="w-full">
								<Link href="/dashboard">Dashboard</Link>
							</Button>
						</SheetClose>
					) : (
						<>
							<SheetClose asChild>
								<Button asChild className="w-full" variant="outline">
									<Link href="/login">Login</Link>
								</Button>
							</SheetClose>
							<SheetClose asChild>
								<Button asChild className="w-full">
									<Link href="/signup">Sign Up</Link>
								</Button>
							</SheetClose>
						</>
					)}
				</SheetFooter>
			</SheetContent>
		</Sheet>
	);
}
