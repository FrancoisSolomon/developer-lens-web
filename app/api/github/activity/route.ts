import { NextResponse } from "next/server";

import { auth, getServerAccessToken } from "@/auth";
import { getGitHubActivity } from "@/lib/github";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
	const session = await auth();

	if (!session?.user) {
		return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
	}

	const { searchParams } = new URL(request.url);
	const currentYear = new Date().getFullYear();
	const rawYear = searchParams.get("year");
	const year = rawYear === null ? currentYear : Number(rawYear);

	if (!Number.isInteger(year) || year < 2000 || year > currentYear) {
		return NextResponse.json({ error: "Invalid year" }, { status: 400 });
	}

	const accessToken = await getServerAccessToken();
	if (!accessToken) {
		return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
	}

	const snapshot = await getGitHubActivity({
		year,
		login: session.user.login ?? session.user.name ?? "developer",
		name: session.user.name,
		avatarUrl: session.user.avatarUrl ?? session.user.image,
		accessToken,
	});

	return NextResponse.json(snapshot, {
		headers: {
			"Cache-Control": "private, no-store",
		},
	});
}
