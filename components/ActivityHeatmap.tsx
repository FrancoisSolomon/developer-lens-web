"use client";

import type { CSSProperties } from "react";
import { motion } from "framer-motion";
import type { ActivityDay, ActivityFilter } from "@/lib/github";

const legendLevels = [0, 1, 2, 3, 4] as const;

const monthLabels = [
	"Jan",
	"Feb",
	"Mrt",
	"Apr",
	"Mei",
	"Jun",
	"Jul",
	"Aug",
	"Sep",
	"Okt",
	"Nov",
	"Dec",
];

const intensityClasses = [
	"bg-muted/70 hover:bg-muted",
	"bg-[#7CCF00]/25 hover:bg-[#7CCF00]/35",
	"bg-[#7CCF00]/50 hover:bg-[#7CCF00]/65",
	"bg-[#7CCF00]/75 hover:bg-[#7CCF00]/90",
	"bg-[#7CCF00] hover:bg-[#8be300]",
];

function getIntensity(total: number) {
	if (total === 0) return 0;
	if (total <= 2) return 1;
	if (total <= 5) return 2;
	if (total <= 9) return 3;
	return 4;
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

function addUtcDays(date: Date, days: number): Date {
	return new Date(
		Date.UTC(
			date.getUTCFullYear(),
			date.getUTCMonth(),
			date.getUTCDate() + days,
		),
	);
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

export function ActivityHeatmap({
	days,
	filter,
	selectedDate,
	highlightActiveDays = false,
	onSelect,
	onDayClick,
	canClickDay,
}: {
	days: ActivityDay[];
	filter: ActivityFilter;
	selectedDate: string | null;
	highlightActiveDays?: boolean;
	onSelect: (day: ActivityDay) => void;
	onDayClick?: (day: ActivityDay) => void;
	canClickDay?: (day: ActivityDay) => boolean;
}) {
	const validDays = days.filter((day) => day.date && parseIsoDateUtc(day.date));

	const now = new Date();
	const endDate = new Date(
		Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()),
	);
	const startDate = getOneYearAgoUtc(endDate);

	const gridStart = addUtcDays(startDate, -startDate.getUTCDay());

	const dayMap = new Map<string, ActivityDay>();
	for (const day of validDays) {
		const parsed = parseIsoDateUtc(day.date);
		if (parsed) {
			dayMap.set(toIsoDateUtc(parsed), day);
		}
	}

	const allCells: Array<ActivityDay | null> = [];
	let cursor = new Date(gridStart);
	while (cursor <= endDate) {
		const iso = toIsoDateUtc(cursor);
		if (cursor < startDate) {
			allCells.push(null);
		} else {
			const existing = dayMap.get(iso);
			if (existing) {
				allCells.push({
					...existing,
					date: iso,
				});
			} else {
				allCells.push({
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
		}
		cursor = addUtcDays(cursor, 1);
	}

	const weeks: Array<Array<ActivityDay | null>> = [];
	for (let i = 0; i < allCells.length; i += 7) {
		const chunk = allCells.slice(i, i + 7);
		const weekColumn = Array.from(
			{ length: 7 },
			(_, idx) => chunk[idx] ?? null,
		);
		weeks.push(weekColumn);
	}

	const columns = Math.max(weeks.length, 1);

	let lastLabelWeek = -3;
	const monthByWeek = weeks.map((week, weekIndex) => {
		const firstOfMonth = week.find((day) => day?.date?.endsWith("-01"));
		const targetDateStr =
			firstOfMonth?.date ??
			(weekIndex === 0 ? toIsoDateUtc(startDate) : undefined);

		if (!targetDateStr) return null;

		const parsed = parseIsoDateUtc(targetDateStr);
		if (!parsed) return null;

		if (weekIndex - lastLabelWeek < 2) return null;
		if (weekIndex >= columns - 2) return null;

		const label = monthLabels[parsed.getUTCMonth()];
		if (!label) return null;

		lastLabelWeek = weekIndex;
		return { weekIndex, label };
	});

	const gridStyle = {
		gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))`,
	} as CSSProperties;

	return (
		<div className="w-full min-w-0 space-y-2">
			<div className="flex items-center justify-end gap-2 text-xs text-muted-foreground">
				<span>Minder</span>
				<div className="flex items-center gap-1">
					{legendLevels.map((level) => (
						<span
							key={level}
							className={`aspect-square h-2.5 w-2.5 shrink-0 rounded-[0.1rem] sm:h-3 sm:w-3 ${intensityClasses[level]}`}
						/>
					))}
				</div>
				<span>Meer</span>
			</div>

			<div className="w-full overflow-x-auto py-2 xl:overflow-visible">
				<div className="my-0.5 w-full min-w-160 space-y-1 xl:min-w-0">
					<div style={gridStyle} className="grid w-full gap-1">
						{monthByWeek.map((month, weekIndex) => (
							<div
								key={weekIndex}
								className="relative flex h-4 items-center overflow-visible"
							>
								{month ? (
									<motion.span
										initial={{ opacity: 0, y: -4 }}
										animate={{ opacity: 1, y: 0 }}
										transition={{
											duration: 0.3,
											delay: Math.min(weekIndex * 0.01, 0.35),
											ease: [0.22, 1, 0.36, 1],
										}}
										className="whitespace-nowrap text-[11px] font-medium text-muted-foreground sm:text-xs"
									>
										{month.label}
									</motion.span>
								) : null}
							</div>
						))}
					</div>

					<div style={gridStyle} className="grid w-full gap-1">
						{weeks.map((week, weekIndex) => (
							<div key={weekIndex} className="grid w-full grid-cols-1 gap-1">
								{week.map((day, dayIndex) => {
									if (!day) {
										return (
											<div
												key={`${weekIndex}-${dayIndex}`}
												className="aspect-square w-full"
											/>
										);
									}

									const clickable = canClickDay ? canClickDay(day) : true;
									const total =
										filter === "commits"
											? day.commits
											: filter === "pull-requests"
												? day.pullRequests
												: day.commits + day.pullRequests;

									const isActiveDay =
										day.active || day.commits + day.pullRequests > 0;
									const intensity = highlightActiveDays
										? isActiveDay
											? 3
											: 0
										: getIntensity(total);
									const isSelected = selectedDate === day.date;

									return (
										<motion.button
											key={day.date}
											type="button"
											aria-label={`${day.date}: ${total} acties`}
											aria-disabled={!clickable}
											initial={{ opacity: 0, scale: 0.7 }}
											animate={{
												opacity: 1,
												scale: isSelected ? 1.1 : 1,
											}}
											transition={{
												duration: 0.25,
												delay: Math.min(weekIndex * 0.008, 0.35),
												ease: [0.22, 1, 0.36, 1],
											}}
											whileHover={{ scale: 1.1 }}
											onClick={() => {
												if (!clickable) return;
												onSelect(day);
												onDayClick?.(day);
											}}
											onMouseEnter={() => onSelect(day)}
											className={`aspect-square w-full origin-center rounded-[0.1rem] transition-colors duration-150 ${
												intensityClasses[intensity]
											} ${
												isSelected
													? "z-20 ring-1 ring-inset ring-foreground/80"
													: "hover:z-20 hover:ring-1 hover:ring-inset hover:ring-foreground/60"
											} ${clickable ? "cursor-pointer" : "cursor-default"}`}
										/>
									);
								})}
							</div>
						))}
					</div>
				</div>
			</div>
		</div>
	);
}