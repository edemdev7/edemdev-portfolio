import { auth, studioReady } from "@/lib/auth";

/** Only what the studio uses. Registration, password recovery by email and the rest do not exist from outside. */
const OPEN = new Set([
  "sign-in/email", "sign-out", "get-session", "change-password", "list-sessions", "revoke-other-sessions",
  "two-factor/enable", "two-factor/verify-totp", "two-factor/verify-backup-code", "two-factor/generate-backup-codes",
]);

async function handle(req: Request, { params }: { params: Promise<{ all: string[] }> }) {
  if (!OPEN.has((await params).all.join("/"))) return Response.json({ message: "Not found" }, { status: 404 });
  if (!studioReady()) return Response.json({ message: "Not configured" }, { status: 503 });
  return auth().handler(req);
}
export { handle as GET, handle as POST };
