import localFont from "next/font/local";

const anybody = localFont({ src: "./anybody.woff2", variable: "--font-anybody", weight: "100 900", declarations: [{ prop: "font-stretch", value: "50% 150%" }], display: "swap" });
const schibsted = localFont({ src: "./schibsted-grotesk.woff2", variable: "--font-schibsted", weight: "400 900", display: "swap" });
export const fontVariables = `${anybody.variable} ${schibsted.variable}`;
