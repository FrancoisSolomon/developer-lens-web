"use client";

import Image from "next/image";
import Link from "next/link";
import { useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
	Calendar,
	Copy,
	ExternalLink,
	GitCommit,
	GitPullRequest,
	LogOut,
} from "lucide-react";
import { signOut } from "next-auth/react";

import { ActivityHeatmap } from "@/components/ActivityHeatmap";
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogHeader,
	DialogTitle,
} from "@/components/ui/dialog";
import type {
	ActivityDay,
	ActivityFilter,
	GitHubActivitySnapshot,
} from "@/lib/github";

const filterOptions: Array<{ value: ActivityFilter; label: string }> = [
	{ value: "both", label: "Beide" },
	{ value: "commits", label: "Commits" },
	{ value: "pull-requests", label: "Pull Requests" },
];

const dutchMonths = [
	"januari",
	"februari",
	"maart",
	"april",
	"mei",
	"juni",
	"juli",
	"augustus",
	"september",
	"oktober",
	"november",
	"december",
];

function formatDateNL(dateStr?: string | null) {
	if (!dateStr) return "";
	const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateStr.trim());
	if (!match) return dateStr;
	const year = Number(match[1]);
	const monthIndex = Number(match[2]) - 1;
	const day = Number(match[3]);
	const monthName = dutchMonths[monthIndex];
	if (!monthName) return dateStr;
	return `${day} ${monthName} ${year}`;
}

function parseIsoDateUtc(dateStr: string): Date | null {
	const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateStr.trim());
	if (!match) return null;
	const year = Number(match[1]);
	const month = Number(match[2]) - 1;
	const day = Number(match[3]);
	const date = new Date(Date.UTC(year, month, day));
	if (
		date.getUTCFullYear() !== year ||
		date.getUTCMonth() !== month ||
		date.getUTCDate() !== day
	) {
		return null;
	}
	return date;
}

function toIsoDateUtc(date: Date): string {
	const year = date.getUTCFullYear();
	const month = String(date.getUTCMonth() + 1).padStart(2, "0");
	const day = String(date.getUTCDate()).padStart(2, "0");
	return `${year}-${month}-${day}`;
}

function getOneYearAgoUtc(endDate: Date): Date {
	const year = endDate.getUTCFullYear() - 1;
	const month = endDate.getUTCMonth();
	const day = endDate.getUTCDate();
	const candidate = new Date(Date.UTC(year, month, day));
	if (candidate.getUTCMonth() !== month) {
		return new Date(Date.UTC(year, month + 1, 0));
	}
	return candidate;
}

async function renderCardBlob(node: HTMLDivElement): Promise<Blob | null> {
	const htmlToImage = await import("html-to-image");

	await new Promise<void>((resolve) =>
		requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
	);

	const rect = node.getBoundingClientRect();
	const width = Math.ceil(rect.width);
	const height = Math.ceil(rect.height);

	const computedStyle = window.getComputedStyle(node);
	const backgroundColor =
		computedStyle.backgroundColor &&
		computedStyle.backgroundColor !== "rgba(0, 0, 0, 0)" &&
		computedStyle.backgroundColor !== "transparent"
			? computedStyle.backgroundColor
			: "#0c0e09";

	return htmlToImage.toBlob(node, {
		cacheBust: true,
		pixelRatio: 2,
		canvasWidth: width * 2,
		canvasHeight: height * 2,
		backgroundColor,
		style: {
			transform: "none",
			margin: "0",
			maxWidth: "none",
			opacity: "1",
			backdropFilter: "none",
		},
		filter: (el) => {
			if (el instanceof HTMLElement && el.dataset.exportIgnore === "true") {
				return false;
			}
			return true;
		},
	});
}

function StatItem({
	label,
	value,
	icon,
	index = 0,
}: {
	label: string;
	value: number;
	icon: React.ReactNode;
	index?: number;
}) {
	return (
		<motion.div
			initial={{ opacity: 0, y: 12 }}
			animate={{ opacity: 1, y: 0 }}
			whileHover={{ y: -2 }}
			transition={{
				duration: 0.35,
				delay: 0.15 + index * 0.07,
				ease: [0.22, 1, 0.36, 1],
			}}
			className="flex flex-col gap-1 rounded-xl bg-muted/25 px-4 py-3 transition-colors duration-200 hover:bg-muted/40"
		>
			<div className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
				<span className="text-[#7CCF00]">{icon}</span>
				<span>{label}</span>
			</div>
			<p className="text-xl font-semibold text-foreground">{value}</p>
		</motion.div>
	);
}

export function CompactHeatmapPanel({
	snapshot,
}: {
	snapshot: GitHubActivitySnapshot;
}) {
	const [filter, setFilter] = useState<ActivityFilter>("both");
	const [selectedDate, setSelectedDate] = useState<string | null>(null);
	const [dialogDate, setDialogDate] = useState<string | null>(null);
	const heatmapRef = useRef<HTMLDivElement | null>(null);
	const [copyingImage, setCopyingImage] = useState(false);

	const normalizedDays = useMemo(() => {
		const dayMap = new Map<string, ActivityDay>();
		for (const day of snapshot.days) {
			if (!day.date) continue;
			const parsed = parseIsoDateUtc(day.date);
			if (parsed) {
				dayMap.set(toIsoDateUtc(parsed), day);
			}
		}

		const now = new Date();
		const endDate = new Date(
			Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()),
		);
		const startDate = getOneYearAgoUtc(endDate);

		const result: ActivityDay[] = [];
		const cursor = new Date(startDate);
		while (cursor <= endDate) {
			const iso = toIsoDateUtc(cursor);
			const existing = dayMap.get(iso);
			if (existing) {
				result.push({
					...existing,
					date: iso,
				});
			} else {
				result.push({
					date: iso,
					commits: 0,
					pullRequests: 0,
					active: false,
					weekIndex: 0,
					dayIndex: cursor.getUTCDay(),
					monthIndex: cursor.getUTCMonth(),
					items: [],
				});
			}
			cursor.setUTCDate(cursor.getUTCDate() + 1);
		}
		return result;
	}, [snapshot.days]);

	const filteredDays = useMemo(() => {
		return normalizedDays.map((day) => ({
			...day,
			commits: filter === "pull-requests" ? 0 : day.commits,
			pullRequests: filter === "commits" ? 0 : day.pullRequests,
		}));
	}, [normalizedDays, filter]);

	const activeDay =
		filteredDays.find((day) => day.date === selectedDate) ??
		filteredDays.find((day) => day.date === "2026-12-01") ??
		filteredDays[filteredDays.length - 1] ??
		null;

	const dialogDay = filteredDays.find((day) => day.date === dialogDate) ?? null;

	const commitItems = (dialogDay?.items ?? []).filter(
		(item) => item.kind === "commit",
	);

	const activeTotal = activeDay
		? activeDay.commits + activeDay.pullRequests
		: 0;

	return (
		<motion.div
			ref={heatmapRef}
			initial={{ opacity: 0, y: 18, scale: 0.985 }}
			animate={{ opacity: 1, y: 0, scale: 1 }}
			transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
			className="relative mx-auto w-full rounded-2xl border border-border/60 bg-card/80 p-5 shadow-xl backdrop-blur-2xl sm:p-6 md:w-3/5 dark:shadow-none"
		>
			<div className="flex flex-col gap-5">
				<div className="flex flex-wrap items-center justify-between gap-4">
					<div className="flex items-center gap-3.5">
						<Image
							src={snapshot.profile.avatarUrl}
							alt={snapshot.profile.login}
							width={48}
							height={48}
							unoptimized
							className="h-12 w-12 rounded-xl border border-[#7CCF00]/30 object-cover"
						/>
						<div className="space-y-0.5">
							<span className="inline-block rounded-md border border-border/70 bg-muted/40 px-2 py-0.5 text-xs font-medium text-muted-foreground">
								Activiteit {snapshot.year}
							</span>
							<h1 className="text-xl font-semibold text-foreground">
								{snapshot.profile.login}
							</h1>
						</div>
					</div>

					<div className="inline-flex flex-wrap items-center gap-2">
						<button
							type="button"
							onClick={async () => {
								if (!heatmapRef.current) return;
								setCopyingImage(true);
								try {
									const blob = await renderCardBlob(heatmapRef.current);
									if (!blob) return;

									const hasClipboardItem =
										typeof (
											window as unknown as Window & { ClipboardItem?: unknown }
										).ClipboardItem !== "undefined";

									if (navigator.clipboard && hasClipboardItem) {
										await navigator.clipboard.write([
											new ClipboardItem({ [blob.type]: blob }),
										]);
									} else {
										const url = URL.createObjectURL(blob);
										const a = document.createElement("a");
										a.href = url;
										a.download = `${snapshot.profile.login}-heatmap.png`;
										document.body.appendChild(a);
										a.click();
										a.remove();
										URL.revokeObjectURL(url);
									}
								} finally {
									setTimeout(() => setCopyingImage(false), 800);
								}
							}}
							disabled={copyingImage}
							aria-busy={copyingImage}
							aria-label="Afbeelding kopiëren"
							className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-border/70 bg-muted/40 px-3 py-1.5 text-xs font-medium text-muted-foreground transition-colors duration-200 hover:bg-muted hover:text-foreground disabled:pointer-events-none disabled:opacity-50"
						>
							<Copy className="h-3.5 w-3.5" />
							<span className="hidden sm:inline">
								{copyingImage ? "Gekopieerd" : "Kopieer afbeelding"}
							</span>
						</button>

						<button
							type="button"
							onClick={() => signOut({ callbackUrl: "/" })}
							className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-border/70 bg-muted/40 px-3 py-1.5 text-xs font-medium text-muted-foreground transition-colors duration-200 hover:bg-muted hover:text-foreground"
						>
							<LogOut className="h-3.5 w-3.5" />
							<span className="hidden sm:inline">Uitloggen</span>
						</button>
					</div>
				</div>

				<div className="flex flex-col items-center justify-between gap-3 sm:flex-row">
					<div className="inline-flex items-center gap-1 rounded-xl border border-border/60 bg-muted/30 p-1">
						{filterOptions.map((option) => {
							const active = filter === option.value;
							return (
								<button
									key={option.value}
									type="button"
									onClick={() => setFilter(option.value)}
									className={`relative cursor-pointer rounded-lg px-3.5 py-1 text-xs font-medium transition-colors duration-200 ${
										active
											? "text-foreground"
											: "text-muted-foreground hover:text-foreground"
									}`}
								>
									{active && (
										<motion.span
											layoutId="heatmap-filter-pill"
											transition={{
												type: "spring",
												stiffness: 420,
												damping: 32,
											}}
											className="absolute inset-0 rounded-lg bg-background shadow-sm"
										/>
									)}
									<span className="relative z-10">{option.label}</span>
								</button>
							);
						})}
					</div>

					<div className="inline-flex min-h-7 items-center gap-2 rounded-lg border border-border/60 bg-muted/30 px-3 py-1 text-xs font-medium text-foreground">
						<Calendar className="h-3.5 w-3.5 shrink-0 text-[#7CCF00]" />
						<AnimatePresence mode="wait" initial={false}>
							{activeDay ? (
								<motion.span
									key={`${activeDay.date}-${activeTotal}`}
									initial={{ opacity: 0, y: -4 }}
									animate={{ opacity: 1, y: 0 }}
									exit={{ opacity: 0, y: 4 }}
									transition={{ duration: 0.16, ease: "easeOut" }}
								>
									{formatDateNL(activeDay.date)} · {activeTotal} acties
								</motion.span>
							) : (
								<motion.span
									key="select-day"
									initial={{ opacity: 0 }}
									animate={{ opacity: 1 }}
									exit={{ opacity: 0 }}
									transition={{ duration: 0.16 }}
								>
									Selecteer een dag
								</motion.span>
							)}
						</AnimatePresence>
					</div>
				</div>

				<div className="z-50 w-full rounded-xl bg-muted/15 p-3.5 sm:p-4">
					<ActivityHeatmap
						days={filteredDays}
						filter={filter}
						selectedDate={selectedDate}
						onSelect={(day: ActivityDay) => setSelectedDate(day.date)}
						canClickDay={(day: ActivityDay) =>
							day.items.some((item) => item.kind === "commit")
						}
						onDayClick={(day: ActivityDay) => {
							setSelectedDate(day.date);
							setDialogDate(day.date);
						}}
					/>
				</div>

				<div className="grid w-full gap-3 border-t border-border/60 pt-4 sm:grid-cols-3">
					<StatItem
						label="Commits"
						value={snapshot.stats.totalCommits}
						icon={<GitCommit className="h-4 w-4" />}
						index={0}
					/>
					<StatItem
						label="Pull Requests"
						value={snapshot.stats.totalPullRequests}
						icon={<GitPullRequest className="h-4 w-4" />}
						index={1}
					/>
					<StatItem
						label="Actieve dagen"
						value={snapshot.stats.activeDays}
						icon={<Calendar className="h-4 w-4" />}
						index={2}
					/>
				</div>
			</div>

			<Dialog
				open={Boolean(dialogDay)}
				onOpenChange={(open) => {
					if (!open) setDialogDate(null);
				}}
			>
				<DialogContent className="w-[calc(100vw-2rem)] max-w-none rounded-2xl border border-border/60 bg-card/80 p-5 text-foreground shadow-xl backdrop-blur-2xl sm:max-w-none sm:p-6 md:w-[calc((100vw-5rem)*0.6)] lg:w-[calc((100vw-8rem)*0.6)] xl:w-[calc((100vw-12rem)*0.6)] 2xl:w-[calc((100vw-16rem)*0.6)] dark:shadow-none">
					<DialogHeader className="gap-1 pr-8 text-left">
						<span className="inline-block w-fit rounded-md border border-border/70 bg-muted/40 px-2 py-0.5 text-xs font-medium text-muted-foreground">
							Activiteitsdetails
						</span>
						<DialogTitle className="text-xl font-semibold text-foreground">
							{formatDateNL(dialogDay?.date)}
						</DialogTitle>
						<DialogDescription className="text-xs text-muted-foreground">
							{commitItems.length} commits
						</DialogDescription>
					</DialogHeader>

					{commitItems.length > 0 ? (
						<div className="grid max-h-[50vh] grid-cols-1 gap-3 overflow-y-auto pr-1 sm:grid-cols-2 2xl:grid-cols-3">
							{commitItems.map((item) => (
								<Link
									key={item.url}
									href={item.url}
									target="_blank"
									rel="noreferrer"
									className="flex flex-col justify-between gap-2 rounded-xl bg-muted/25 p-3.5 transition-colors duration-200 hover:bg-muted/40"
								>
									<p className="text-sm font-medium text-foreground">
										{item.message ?? item.title}
									</p>
									<div className="flex items-center gap-2 text-xs text-muted-foreground">
										<span className="truncate">{item.repo}</span>
										<ExternalLink className="h-3.5 w-3.5 shrink-0 text-[#7CCF00]" />
									</div>
								</Link>
							))}
						</div>
					) : (
						<p className="rounded-xl bg-muted/25 p-4 text-sm text-muted-foreground">
							Geen commits op deze dag.
						</p>
					)}
				</DialogContent>
			</Dialog>
		</motion.div>
	);
}
