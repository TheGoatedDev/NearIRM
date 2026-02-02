import { ImageResponse } from "@takumi-rs/image-response";

export async function GET(request: Request) {
	const { searchParams } = new URL(request.url);
	const title = searchParams.get("title") || "NearIRM";
	const description =
		searchParams.get("description") ||
		"Simple, reliable alert routing for incident response teams";

	return new ImageResponse(
		<div
			style={{
				background:
					"linear-gradient(135deg, #0f172a 0%, #1e1b4b 50%, #0f172a 100%)",
			}}
			tw="bg-slate-900 w-full h-full flex flex-col items-center justify-center p-16"
		>
			{/* Logo area - purple accent square */}
			<div tw="flex items-center mb-8">
				<div tw="w-16 h-16 bg-purple-500 rounded-xl mr-4 flex items-center justify-center">
					<span tw="text-white text-3xl font-bold">N</span>
				</div>
				<span tw="text-purple-400 text-3xl font-semibold">NearIRM</span>
			</div>

			{/* Title */}
			<h1 tw="text-5xl font-bold text-center text-white max-w-4xl leading-tight">
				{title}
			</h1>

			{/* Description */}
			<p tw="text-xl text-center text-slate-400 max-w-3xl mt-6">
				{description}
			</p>
		</div>,
		{
			width: 1200,
			height: 630,
		},
	);
}
