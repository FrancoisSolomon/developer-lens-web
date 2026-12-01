import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
	return {
		name: "Developer Lens",
		short_name: "Developer Lens",
		description:
			"Visualiseer je jaarlijkse GitHub-commits, pull requests en ontwikkelpatronen.",
		start_url: "/",
		display: "standalone",
		background_color: "#09090b",
		theme_color: "#7CCF00",
		lang: "nl",
		icons: [
			{
				src: "/favicon.ico",
				sizes: "any",
				type: "image/x-icon",
			},
		],
	};
}