export default function OfflinePage() {
	return (
		<div className="flex min-h-screen flex-col items-center justify-center">
			<h1 className="font-bold text-2xl">You are offline</h1>
			<p className="mt-2 text-muted-foreground">
				Please check your internet connection.
			</p>
		</div>
	);
}
