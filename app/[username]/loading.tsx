"use client";

import type { CSSProperties } from "react";
import { motion } from "framer-motion";
import { Calendar, GitCommit, GitPullRequest } from "lucide-react";

const statPlaceholders = [
	{ label: "Commits", icon: <GitCommit className="h-4 w-4" /> },
	{ label: "Pull Requests", icon: <GitPullRequest className="h-4 w-4" /> },
	{ label: "Actieve dagen", icon: <Calendar className="h-4 w-4" /> },
];

const monthSkeletonSlots = [
	{ col: 0, width: "w-7" },
	{ col: 4, width: "w-7" },
	{ col: 8, width: "w-7" },
	{ col: 13, width: "w-7" },
	{ col: 17, width: "w-7" },
	{ col: 22, width: "w-7" },
	{ col: 26, width: "w-7" },
	{ col: 30, width: "w-7" },
	{ col: 35, width: "w-7" },
	{ col: 39, width: "w-7" },
	{ col: 44, width: "w-7" },
	{ col: 48, width: "w-7" },
];

const weekColumns = Array.from({ length: 53 });
const dayRows = Array.from({ length: 7 });

const skeletonGridStyle = {
	gridTemplateColumns: "repeat(53, minmax(0, 1fr))",
} as CSSProperties;

export default function Loading() {
	return (
		<main className="relative flex w-full flex-1 items-center justify-center overflow-hidden bg-background py-6">
			<div
				aria-hidden="true"
				className="pointer-events-none absolute top-0 left-1/2 h-85 w-195 -translate-x-1/2 rounded-full bg-[#7CCF00]/15 blur-3xl"
			/>

			<motion.div
				initial={{ opacity: 0, y: 16, scale: 0.99 }}
				animate={{ opacity: 1, y: 0, scale: 1 }}
				transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
				className="relative mx-auto w-full min-w-0 rounded-2xl border border-border/60 bg-card/85 p-4 shadow-xl backdrop-blur-2xl sm:p-6 md:w-4/5 lg:w-3/5 xl:w-4/5 xl:max-w-5xl dark:shadow-none"
			>
				<div className="flex flex-col gap-5">
					<div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
						<div className="flex min-w-0 items-center gap-3.5">
							<div className="h-11 w-11 shrink-0 animate-pulse rounded-lg border border-[#7CCF00]/20 bg-[#7CCF00]/10 sm:h-12 sm:w-12" />
							<div className="min-w-0 space-y-1">
								<div className="h-5 w-24 animate-pulse rounded-md bg-muted/60" />
								<div className="h-6 w-36 animate-pulse rounded-md bg-muted" />
							</div>
						</div>

						<div className="flex w-full items-center justify-end gap-2 sm:w-auto">
							<div className="h-8 flex-1 animate-pulse rounded-md bg-muted/60 sm:w-32 sm:flex-initial" />
							<div className="h-8 w-24 animate-pulse rounded-md bg-muted/60" />
						</div>
					</div>

					<div className="flex items-center justify-between gap-3 border-t border-border/50 pt-4">
						<div className="h-4 w-28 animate-pulse rounded bg-muted/50" />
						<div className="h-7 w-40 animate-pulse rounded-md border border-border/60 bg-muted/30" />
					</div>

					<div className="w-full min-w-0 space-y-2 rounded-lg border border-border/50 bg-muted/15 p-3 sm:p-4">
						<div className="flex items-center justify-end gap-2 text-xs text-muted-foreground/50">
							<span>Minder</span>
							<div className="flex items-center gap-1">
								{[0, 1, 2, 3, 4].map((level) => (
									<span
										key={level}
										className="aspect-square h-2.5 w-2.5 shrink-0 animate-pulse rounded-[0.1rem] bg-[#7CCF00]/25 sm:h-3 sm:w-3"
									/>
								))}
							</div>
							<span>Meer</span>
						</div>

						<div className="w-full overflow-x-auto py-2 xl:overflow-visible">
							<div className="my-0.5 w-full min-w-160 space-y-1 xl:min-w-0">
								<div style={skeletonGridStyle} className="grid w-full gap-1">
									{weekColumns.map((_, weekIndex) => {
										const monthSlot = monthSkeletonSlots.find(
											(slot) => slot.col === weekIndex,
										);
										return (
											<div
												key={weekIndex}
												className="relative flex h-4 items-center overflow-visible"
											>
												{monthSlot ? (
													<div
														className={`h-3 ${monthSlot.width} animate-pulse rounded bg-muted/60`}
													/>
												) : null}
											</div>
										);
									})}
								</div>

								<div style={skeletonGridStyle} className="grid w-full gap-1">
									{weekColumns.map((_, weekIndex) => (
										<div
											key={weekIndex}
											className="grid w-full grid-rows-7 gap-1"
										>
											{dayRows.map((__, dayIndex) => (
												<motion.div
													key={dayIndex}
													initial={{ opacity: 0.35 }}
													animate={{ opacity: [0.35, 0.75, 0.35] }}
													transition={{
														duration: 1.8,
														repeat: Infinity,
														delay: Math.min(weekIndex * 0.015, 0.6),
														ease: "easeInOut",
													}}
													className="aspect-square w-full rounded-[0.1rem] bg-muted/70"
												/>
											))}
										</div>
									))}
								</div>
							</div>
						</div>
					</div>

					<div className="grid w-full grid-cols-1 gap-2.5 sm:grid-cols-3 sm:gap-3">
						{statPlaceholders.map((stat) => (
							<div
								key={stat.label}
								className="flex min-w-0 flex-col gap-1 rounded-lg border border-border/50 bg-muted/20 px-4 py-3"
							>
								<div className="flex items-center gap-2 text-xs font-medium text-muted-foreground/70">
									<span className="shrink-0 text-[#7CCF00]/70">
										{stat.icon}
									</span>
									<span className="truncate">{stat.label}</span>
								</div>
								<div className="h-7 w-14 animate-pulse rounded-md bg-muted" />
							</div>
						))}
					</div>
				</div>
			</motion.div>
		</main>
	);
}