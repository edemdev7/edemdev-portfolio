import { notFound } from "next/navigation";

export const dynamicParams = true;
/** Any unknown address inside a language lands on that language's 404. */
export default function Unknown() { notFound(); }
