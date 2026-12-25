import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/admin";

export default async function Unknown() { await requireAdmin(); notFound(); }
