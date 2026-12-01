import type { NextConfig } from "next";
import withPWA from "next-pwa";

const nextConfig: NextConfig = {
	reactStrictMode: true,
	turbopack: {},
	images: {
		remotePatterns: [
			{
				protocol: "https",
				hostname: "avatars.githubusercontent.com",
			},
			{
				protocol: "https",
				hostname: "api.dicebear.com",
			},
		],
	},
	async headers() {
		const securityHeaders = [
			{ key: "X-Content-Type-Options", value: "nosniff" },
			{ key: "X-Frame-Options", value: "DENY" },
			{ key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
			{
				key: "Permissions-Policy",
				value: "camera=(), microphone=(), geolocation=()",
			},
			{ key: "Cross-Origin-Opener-Policy", value: "same-origin" },
		];

		if (process.env.NODE_ENV === "production") {
			securityHeaders.push({
				key: "Strict-Transport-Security",
				value: "max-age=31536000",
			});
		}

		return [{ source: "/:path*", headers: securityHeaders }];
	},
};

export default withPWA({
	dest: "public",
	register: true,
	skipWaiting: true,
	disable: process.env.NODE_ENV === "development",
})(nextConfig);