import type { Metadata } from "next";
import { redirect } from "next/navigation";
import * as motion from "framer-motion/client";

import { auth, getServerAccessToken } from "@/auth";
import { CompactHeatmapPanel } from "@/components/CompactHeatmapPanel";
import { getGitHubActivity } from "@/lib/github";

export const dynamic = "force-dynamic";

type UsernamePageProps = {
	params: Promise<{ username?: string }>;
};

export async function generateMetadata({
	params,
}: UsernamePageProps): Promise<Metadata> {
	const resolvedParams = await params;
	const username = resolvedParams?.username ?? "ontwikkelaar";
	const year = new Date().getFullYear();

	return {
		title: `${username} | Developer Lens`,
		description: `Volg de GitHub-activiteit van ${username} in ${year}. Bekijk commits, pull requests en ontwikkelpatronen op Developer Lens.`,
		openGraph: {
			title: `${username} | Developer Lens`,
			description: `GitHub-activiteitsinzichten voor ${username} in ${year}.`,
		},
		twitter: {
			card: "summary_large_image",
			title: `${username} | Developer Lens`,
			description: `GitHub-activiteitsinzichten voor ${username} in ${year}.`,
		},
	};
}

export default async function UsernamePage({ params }: UsernamePageProps) {
	const resolvedParams = await params;
	const username = resolvedParams?.username;

	if (!username) {
		redirect("/");
	}

	const session = await auth();

	if (!session?.user) {
		redirect("/");
	}

	const accessToken = await getServerAccessToken();
	if (!accessToken) {
		redirect("/");
	}

	const login = session.user.login ?? session.user.name ?? "ontwikkelaar";

	if (username.toLowerCase() !== login.toLowerCase()) {
		redirect(`/${login}`);
	}

	const snapshot = await getGitHubActivity({
		year: new Date().getFullYear(),
		login,
		name: session.user.name,
		avatarUrl: session.user.avatarUrl ?? session.user.image,
		accessToken,
	});

	return (
		<motion.main
			initial={{ opacity: 0, y: 10 }}
			animate={{ opacity: 1, y: 0 }}
			transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
			className="flex w-full flex-1 items-center justify-center"
		>
			<CompactHeatmapPanel snapshot={snapshot} />
		</motion.main>
	);
}