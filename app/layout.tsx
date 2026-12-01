import type { Metadata, Viewport } from "next";
import { Analytics } from "@vercel/analytics/next";
import { ThemeProvider } from "@/components/theme-provider";
import "./globals.css";
import AunSignature from "@/components/AunSignature";

export const metadata: Metadata = {
	title: {
		default: "Developer Lens",
		template: "%s | Developer Lens",
	},
	manifest: "/manifest.json",
	description:
		"Visualiseer je jaarlijkse GitHub-commits, pull requests en ontwikkelpatronen in een compact overzicht.",
	applicationName: "Developer Lens",
	keywords: [
		"Developer Lens",
		"GitHub",
		"heatmap",
		"commits",
		"pull requests",
		"activiteit",
		"ontwikkelaar",
	],
	icons: { apple: "/icons/icon-192x192.png" },
	openGraph: {
		type: "website",
		locale: "nl_NL",
		siteName: "Developer Lens",
		title: "Developer Lens",
		description:
			"Visualiseer je jaarlijkse GitHub-commits, pull requests en ontwikkelpatronen in een compact overzicht.",
	},
	twitter: {
		card: "summary_large_image",
		title: "Developer Lens",
		description:
			"Visualiseer je jaarlijkse GitHub-commits, pull requests en ontwikkelpatronen in een compact overzicht.",
	},
	robots: {
		index: true,
		follow: true,
	},
};

export const viewport: Viewport = {
	themeColor: [
		{ media: "(prefers-color-scheme: light)", color: "#ffffff" },
		{ media: "(prefers-color-scheme: dark)", color: "#09090b" },
	],
};

export default function RootLayout({
	children,
}: Readonly<{
	children: React.ReactNode;
}>) {
	return (
		<html lang="nl" className="h-full" suppressHydrationWarning>
			<body className="flex min-h-full flex-col bg-background text-foreground">
				<ThemeProvider
					attribute="class"
					defaultTheme="system"
					enableSystem
					disableTransitionOnChange
				>
					<div className="flex min-h-screen w-full flex-1 flex-col items-center justify-between px-4 pb-8 md:px-10 lg:px-16 xl:px-24 2xl:px-32">
						<div className="flex w-full flex-1 flex-col items-center justify-center">
							{children}
						</div>
						<AunSignature href="https://www.aundevelopment.dev/?utm_source=developer-lens&utm_medium=referral" />
					</div>
				</ThemeProvider>
				<Analytics />
			</body>
		</html>
	);
}
