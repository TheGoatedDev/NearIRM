"use client";

import { Menu } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
	Sheet,
	SheetClose,
	SheetContent,
	SheetFooter,
	SheetHeader,
	SheetTitle,
	SheetTrigger,
} from "@/components/ui/sheet";
import { navLinks } from "@/lib/constants/nav-links";
import { DemoCTA } from "./demo-cta";

interface MobileNavProps {
	isAuthenticated: boolean;
}

export function MobileNav({ isAuthenticated }: MobileNavProps) {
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
								className="font-medium text-foreground text-xl transition-colors duration-200 hover:text-purple-400"
								href={link.href}
							>
								{link.label}
							</Link>
						</SheetClose>
					))}
				</nav>

				{/* CTA Buttons */}
				<SheetFooter className="mt-auto flex-col gap-2">
					{isAuthenticated ? (
						<SheetClose asChild>
							<Button asChild className="w-full">
								<Link href="/dashboard">Dashboard</Link>
							</Button>
						</SheetClose>
					) : (
						<>
							<SheetClose asChild>
								<Button asChild className="w-full" variant="ghost">
									<Link href="/login">Login</Link>
								</Button>
							</SheetClose>
							<DemoCTA className="w-full" />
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
