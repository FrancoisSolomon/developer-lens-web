"use client";

import type { ReactNode } from "react";
import { motion } from "framer-motion";

export function LoginCardMotion({ children }: { children: ReactNode }) {
	return (
		<motion.div
			initial={{ opacity: 0, y: 18, scale: 0.985 }}
			animate={{ opacity: 1, y: 0, scale: 1 }}
			transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
			className="relative w-full rounded-2xl border border-border/60 bg-card/80 shadow-xl backdrop-blur-2xl dark:shadow-none"
		>
			{children}
		</motion.div>
	);
}

export function BrandLogoMotion() {
	return (
		<motion.div
			initial={{ opacity: 0, scale: 0.85, rotate: -8 }}
			animate={{ opacity: 1, scale: 1, rotate: 0 }}
			transition={{ duration: 0.5, delay: 0.08, ease: [0.22, 1, 0.36, 1] }}
			whileHover={{ scale: 1.06, rotate: 3 }}
			className="flex h-8 w-8 items-center justify-center"
		>
			<svg
				width="2160"
				height="2160"
				viewBox="0 0 2160 2160"
				fill="none"
				xmlns="http://www.w3.org/2000/svg"
				className="h-full w-full"
			>
				<path
					d="M0.0439453 2160H0V2159.96L0.0439453 2160ZM2160 859.087L859.087 2160H0.508789L2160 0.508789V859.087ZM2160 2160H1000.51L2160 1000.51V2160ZM0 2019.09V1160.51L1160.51 0H2019.09L0 2019.09ZM0 1019.09V0H1019.09L0 1019.09Z"
					fill="#7CCF00"
				/>
			</svg>
		</motion.div>
	);
}