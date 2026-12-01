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
	active = false,
	onClick,
	index = 0,
}: {
	label: string;
	value: number;
	icon: React.ReactNode;
	active?: boolean;
	onClick?: () => void;
	index?: number;
}) {
	return (
		<motion.button
			type="button"
			onClick={onClick}
			aria-pressed={active}
			initial={{ opacity: 0, y: 10 }}
			animate={{ opacity: 1, y: 0 }}
			whileHover={{ y: -1 }}
			transition={{
				duration: 0.3,
				delay: 0.1 + index * 0.06,
				ease: [0.22, 1, 0.36, 1],
			}}
			className={`flex min-w-0 cursor-pointer flex-col gap-1 rounded-lg border px-4 py-3 text-left transition-colors duration-150 ${
				active
					? "border-[#7CCF00]/60 bg-[#7CCF00]/12 hover:bg-[#7CCF00]/18"
					: "border-border/50 bg-muted/20 hover:bg-muted/35"
			}`}
		>
			<div className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
				<span className="shrink-0 text-[#7CCF00]">{icon}</span>
				<span className="truncate">{label}</span>
			</div>
			<p className="text-xl font-semibold tracking-tight text-foreground">
				{value}
			</p>
		</motion.button>
	);
}

export function CompactHeatmapPanel({
	snapshot,
}: {
	snapshot: GitHubActivitySnapshot;
}) {
	const [filter, setFilter] = useState<ActivityFilter>("both");
	const [highlightActiveDays, setHighlightActiveDays] = useState(false);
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

	const todayIso = useMemo(() => {
		const now = new Date();
		return toIsoDateUtc(
			new Date(
				Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()),
			),
		);
	}, []);

	const activeDay =
		filteredDays.find((day) => day.date === selectedDate) ??
		filteredDays.find((day) => day.date === todayIso) ??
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
			initial={{ opacity: 0, y: 16, scale: 0.99 }}
			animate={{ opacity: 1, y: 0, scale: 1 }}
			transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
			className="relative mx-auto w-full min-w-0 rounded-2xl border border-border/60 bg-card/85 p-4 shadow-xl backdrop-blur-2xl sm:p-6 md:w-4/5 lg:w-3/5 xl:w-4/5 xl:max-w-5xl dark:shadow-none"
		>
			<div className="flex flex-col gap-5">
				<div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
					<div className="flex min-w-0 items-center gap-3.5">
						<Image
							src={snapshot.profile.avatarUrl}
							alt={snapshot.profile.login}
							width={48}
							height={48}
							unoptimized
							className="h-11 w-11 shrink-0 rounded-lg border border-[#7CCF00]/30 object-cover sm:h-12 sm:w-12"
						/>
						<div className="min-w-0 space-y-0.5">
							<span className="inline-block rounded-md border border-border/60 bg-muted/40 px-2 py-0.5 text-xs font-medium text-muted-foreground">
								Activiteit {snapshot.year}
							</span>
							<h1 className="truncate text-lg font-semibold text-foreground sm:text-xl">
								{snapshot.profile.login}
							</h1>
						</div>
					</div>

					<div className="flex w-full items-center justify-end gap-2 sm:w-auto">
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
							className="inline-flex flex-1 cursor-pointer items-center justify-center gap-2 rounded-md border border-border/70 bg-muted/40 px-3 py-1.5 text-xs font-medium text-muted-foreground transition-colors duration-150 hover:bg-muted hover:text-foreground disabled:pointer-events-none disabled:opacity-50 sm:flex-initial"
						>
							<Copy className="h-3.5 w-3.5 shrink-0" />
							<span>{copyingImage ? "Gekopieerd" : "Kopieer afbeelding"}</span>
						</button>

						<button
							type="button"
							onClick={() => signOut({ callbackUrl: "/" })}
							className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-md border border-border/70 bg-muted/40 px-3 py-1.5 text-xs font-medium text-muted-foreground transition-colors duration-150 hover:bg-muted hover:text-foreground"
						>
							<LogOut className="h-3.5 w-3.5 shrink-0" />
							<span>Uitloggen</span>
						</button>
					</div>
				</div>

				<div className="flex items-center justify-between gap-3 border-t border-border/50 pt-4">
					<span className="text-xs font-medium text-muted-foreground">
						Geselecteerde dag
					</span>

					<div className="inline-flex min-h-7 items-center gap-2 rounded-md border border-border/60 bg-muted/30 px-3 py-1 text-xs font-medium text-foreground">
						<Calendar className="h-3.5 w-3.5 shrink-0 text-[#7CCF00]" />
						<AnimatePresence mode="wait" initial={false}>
							{activeDay ? (
								<motion.span
									key={`${activeDay.date}-${activeTotal}`}
									initial={{ opacity: 0, y: -4 }}
									animate={{ opacity: 1, y: 0 }}
									exit={{ opacity: 0, y: 4 }}
									transition={{ duration: 0.15, ease: "easeOut" }}
									className="truncate"
								>
									{formatDateNL(activeDay.date)} · {activeTotal} acties
								</motion.span>
							) : (
								<motion.span
									key="select-day"
									initial={{ opacity: 0 }}
									animate={{ opacity: 1 }}
									exit={{ opacity: 0 }}
									transition={{ duration: 0.15 }}
								>
									Selecteer een dag
								</motion.span>
							)}
						</AnimatePresence>
					</div>
				</div>

				<div className="z-50 w-full min-w-0 rounded-lg border border-border/50 bg-muted/15 p-3 sm:p-4">
					<ActivityHeatmap
						days={filteredDays}
						filter={filter}
						selectedDate={selectedDate}
						highlightActiveDays={highlightActiveDays}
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

				<div className="grid w-full grid-cols-1 gap-2.5 sm:grid-cols-3 sm:gap-3">
					<StatItem
						label="Commits"
						value={snapshot.stats.totalCommits}
						icon={<GitCommit className="h-4 w-4" />}
						active={!highlightActiveDays && filter === "commits"}
						onClick={() => {
							setHighlightActiveDays(false);
							setFilter((prev) => (prev === "commits" ? "both" : "commits"));
						}}
						index={0}
					/>
					<StatItem
						label="Pull Requests"
						value={snapshot.stats.totalPullRequests}
						icon={<GitPullRequest className="h-4 w-4" />}
						active={!highlightActiveDays && filter === "pull-requests"}
						onClick={() => {
							setHighlightActiveDays(false);
							setFilter((prev) =>
								prev === "pull-requests" ? "both" : "pull-requests",
							);
						}}
						index={1}
					/>
					<StatItem
						label="Actieve dagen"
						value={snapshot.stats.activeDays}
						icon={<Calendar className="h-4 w-4" />}
						active={highlightActiveDays}
						onClick={() => {
							setFilter("both");
							setHighlightActiveDays((prev) => !prev);
						}}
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
				<DialogContent className="w-[calc(100vw-2rem)] max-w-none rounded-2xl border border-border/60 bg-card/85 p-4 text-foreground shadow-xl backdrop-blur-2xl sm:max-w-none sm:p-6 md:w-4/5 lg:w-3/5 xl:w-4/5 xl:max-w-5xl dark:shadow-none">
					<DialogHeader className="gap-1.5 pr-8 text-left">
						<span className="inline-block w-fit rounded-md border border-border/70 bg-muted/40 px-2.5 py-1 text-xs font-medium text-muted-foreground sm:text-sm">
							Activiteitsdetails
						</span>
						<DialogTitle className="text-xl font-semibold text-foreground sm:text-2xl">
							{formatDateNL(dialogDay?.date)}
						</DialogTitle>
						<DialogDescription className="text-sm text-muted-foreground sm:text-base">
							{commitItems.length} commits
						</DialogDescription>
					</DialogHeader>

					{commitItems.length > 0 ? (
						<div className="grid max-h-[55vh] grid-cols-1 gap-3.5 overflow-y-auto pr-1 sm:grid-cols-2 2xl:grid-cols-3">
							{commitItems.map((item) => (
								<Link
									key={item.url}
									href={item.url}
									target="_blank"
									rel="noreferrer"
									className="flex flex-col justify-between gap-2.5 rounded-lg border border-border/40 bg-muted/25 p-4 transition-colors duration-150 hover:bg-muted/40"
								>
									<p className="text-base font-medium leading-snug text-foreground">
										{item.message ?? item.title}
									</p>
									<div className="flex items-center gap-2 text-sm text-muted-foreground">
										<span className="truncate">{item.repo}</span>
										<ExternalLink className="h-4 w-4 shrink-0 text-[#7CCF00]" />
									</div>
								</Link>
							))}
						</div>
					) : (
						<p className="rounded-lg bg-muted/25 p-4 text-base text-muted-foreground">
							Geen commits op deze dag.
						</p>
					)}
				</DialogContent>
			</Dialog>
		</motion.div>
	);
}