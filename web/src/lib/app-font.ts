import { Inter } from "next/font/google";

/** Interface typeface for everything behind sign-in. The public site keeps its own fonts. */
export const inter = Inter({ variable: "--font-inter", subsets: ["latin"], display: "swap" });

/** Root class of every workspace and access screen: activates the ".app" tokens in globals.css. */
export const appRoot = `${inter.variable} app`;
