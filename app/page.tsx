import { redirect } from "next/navigation";
import * as motion from "framer-motion/client";

import { auth } from "@/auth";
import { GitHubSignInButton } from "@/components/GitHubSignInButton";
import { BrandLogoMotion, LoginCardMotion } from "@/components/Motion";

export default async function Home() {
	const session = await auth();

	if (session?.user) {
		redirect(`/${session.user.login ?? session.user.name ?? "ontwikkelaar"}`);
	}

	return (
		<main className="relative flex w-full flex-1 items-center justify-center overflow-hidden bg-background py-6">
			<motion.div
				aria-hidden="true"
				initial={{ opacity: 0, scale: 0.9 }}
				animate={{ opacity: 1, scale: 1 }}
				transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
				className="pointer-events-none absolute top-0 left-1/2 h-85 w-195 -translate-x-1/2 rounded-full bg-[#7CCF00]/15 blur-3xl"
			/>

			<div className="relative mx-auto w-full md:w-[calc((100vw-5rem)*0.45)] lg:w-[calc((100vw-8rem)*0.45)] xl:w-[calc((100vw-12rem)*0.45)] 2xl:w-[calc((100vw-16rem)*0.45)]">
				<LoginCardMotion>
					<div className="px-6 pt-7 pb-5 sm:px-8">
						<div className="mb-6 flex items-center justify-between">
							<BrandLogoMotion />

							<motion.span
								initial={{ opacity: 0, y: -6 }}
								animate={{ opacity: 1, y: 0 }}
								transition={{ duration: 0.35, delay: 0.12 }}
								className="rounded-md border border-border/70 bg-muted/40 px-2.5 py-1 text-xs font-medium text-muted-foreground"
							>
								v2.0.0 · {new Date().getFullYear()}
							</motion.span>
						</div>

						<motion.div
							initial={{ opacity: 0, y: 10 }}
							animate={{ opacity: 1, y: 0 }}
							transition={{
								duration: 0.4,
								delay: 0.16,
								ease: [0.22, 1, 0.36, 1],
							}}
							className="space-y-1.5"
						>
							<h1 className="text-2xl font-semibold text-foreground">
								Developer Lens
							</h1>
							<p className="text-sm text-muted-foreground">
								Visualiseer je jaarlijkse commits en pull requests met heldere,
								gerichte inzichten.
							</p>
						</motion.div>
					</div>

					<motion.div
						initial={{ opacity: 0, y: 12 }}
						animate={{ opacity: 1, y: 0 }}
						transition={{
							duration: 0.4,
							delay: 0.24,
							ease: [0.22, 1, 0.36, 1],
						}}
						className="px-6 pt-1 pb-7 sm:px-8"
					>
						<GitHubSignInButton />
					</motion.div>
				</LoginCardMotion>
			</div>
		</main>
	);
}