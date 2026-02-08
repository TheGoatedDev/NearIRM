import type * as React from "react";

import { cn } from "@/lib/utils";

interface IPhoneMockupProps extends React.ComponentProps<"div"> {
	children?: React.ReactNode;
}

function IPhoneMockup({ className, children, ...props }: IPhoneMockupProps) {
	return (
		<div
			className={cn("relative w-full", className)}
			data-slot="iphone-mockup"
			style={{ aspectRatio: "433 / 882" }}
			{...props}
		>
			{/* SVG Phone Frame */}
			<svg
				className="absolute inset-0 h-full w-full"
				fill="none"
				viewBox="0 0 433 882"
				xmlns="http://www.w3.org/2000/svg"
			>
				{/* Outer frame */}
				<path
					className="fill-[#E5E5E5] dark:fill-[#404040]"
					d="M2 73C2 32.6832 34.6832 0 75 0H358C398.317 0 431 32.6832 431 73V809C431 849.317 398.317 882 358 882H75C34.6832 882 2 849.317 2 809V73Z"
				/>

				{/* Inner frame (screen bezel) */}
				<path
					className="fill-white dark:fill-[#262626]"
					d="M21.25 77.9286C21.25 47.9609 45.2109 23.75 75.1786 23.75H357.821C387.789 23.75 411.75 47.9609 411.75 77.9286V804.071C411.75 834.039 387.789 858.25 357.821 858.25H75.1786C45.2109 858.25 21.25 834.039 21.25 804.071V77.9286Z"
				/>

				{/* Side buttons */}
				{/* Left side - Silent switch */}
				<rect
					className="fill-[#CCCCCC] dark:fill-[#555555]"
					height="30"
					rx="2"
					width="5"
					x="-2"
					y="160"
				/>
				{/* Left side - Volume up */}
				<rect
					className="fill-[#CCCCCC] dark:fill-[#555555]"
					height="60"
					rx="2"
					width="5"
					x="-2"
					y="210"
				/>
				{/* Left side - Volume down */}
				<rect
					className="fill-[#CCCCCC] dark:fill-[#555555]"
					height="60"
					rx="2"
					width="5"
					x="-2"
					y="280"
				/>
				{/* Right side - Power button */}
				<rect
					className="fill-[#CCCCCC] dark:fill-[#555555]"
					height="80"
					rx="2"
					width="5"
					x="430"
					y="210"
				/>

				{/* Dynamic Island */}
				<g transform="translate(216.5, 40)">
					{/* Island background */}
					<rect
						className="fill-black dark:fill-black"
						height="25"
						rx="12.5"
						width="120"
						x="-60"
						y="-10"
					/>
					{/* Camera/sensor dot */}
					<circle className="fill-[#1a1a1a]" cx="-35" cy="2.5" r="4" />
				</g>
			</svg>

			{/* Screen content area for children */}
			<div
				className="absolute overflow-hidden"
				style={{
					left: "4.91%",
					top: "2.18%",
					width: "89.95%",
					height: "95.63%",
					borderRadius: "14.31% / 6.61%",
				}}
			>
				{children}
			</div>
		</div>
	);
}

export { IPhoneMockup };
