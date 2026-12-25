import "./env";
import { eq } from "drizzle-orm";
import { stdin, stdout } from "node:process";
import { createInterface } from "node:readline/promises";
import { db, schema } from "@/db";
import { auth, MIN_PASSWORD, studioReady } from "@/lib/auth";

/** npm run admin:create | admin:password | admin:reset-2fa. Whoever can run this already holds the database address. */
const command = process.argv[2];

async function ask(question: string) {
  const rl = createInterface({ input: stdin, output: stdout });
  const answer = (await rl.question(question)).trim();
  rl.close();
  return answer;
}
/** Typed without being shown. */
async function secret(question: string): Promise<string> {
  stdout.write(question);
  stdin.setRawMode(true); stdin.resume(); stdin.setEncoding("utf8");
  return new Promise((resolve) => {
    let value = "";
    const read = (chunk: string) => {
      for (const c of chunk) {
        if (c === "\r" || c === "\n") { stdin.setRawMode(false); stdin.pause(); stdin.off("data", read); stdout.write("\n"); return resolve(value); }
        if (c === "\u0003") { stdout.write("\n"); process.exit(1); }
        if (c === "\u007f" || c === "\b") value = value.slice(0, -1); else if (c >= " ") value += c;
      }
    };
    stdin.on("data", read);
  });
}
async function newPassword() {
  for (;;) {
    const one = await secret(`Mot de passe (${MIN_PASSWORD} caractères minimum, rien ne s'affiche) : `);
    if (one.length < MIN_PASSWORD) { console.log("Trop court."); continue; }
    if (one === await secret("Encore une fois : ")) return one;
    console.log("Les deux saisies sont différentes.");
  }
}

async function main() {
  if (!stdin.isTTY) throw new Error("Cette commande pose des questions : lancez-la dans un terminal.");
  if (!studioReady()) throw new Error("DATABASE_URL et BETTER_AUTH_SECRET (32 caractères minimum) doivent être dans .env.local.");
  const ctx = await auth().$context;
  const [admin] = await db().select().from(schema.user).where(eq(schema.user.role, "admin")).limit(1);

  if (command === "create") {
    if (admin) throw new Error(`Un administrateur existe déjà : ${admin.email}. Pour changer son mot de passe : npm run admin:password`);
    const name = await ask("Nom affiché : "), email = (await ask("Email : ")).toLowerCase();
    if (!name || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) throw new Error("Nom ou email invalide.");
    const password = await ctx.password.hash(await newPassword());
    const user = await ctx.internalAdapter.createUser({ name, email, emailVerified: true, role: "admin" }, { method: "admin" });
    await ctx.internalAdapter.linkAccount({ userId: user.id, accountId: user.id, providerId: "credential", password });
    return console.log(`\nCompte créé pour ${email}. Connectez-vous sur /admin/login : la double vérification s'activera à la première connexion.`);
  }
  if (!admin) throw new Error("Aucun administrateur. Lancez d'abord : npm run admin:create");
  if (command === "password") {
    await ctx.internalAdapter.updatePassword(admin.id, await ctx.password.hash(await newPassword()));
    await db().delete(schema.session).where(eq(schema.session.userId, admin.id));
    return console.log("\nMot de passe changé. Toutes les sessions sont fermées.");
  }
  if (command === "reset-2fa") {
    if ((await ask(`Désactiver la double vérification de ${admin.email} ? Tapez oui : `)) !== "oui") return console.log("Rien n'a changé.");
    await db().delete(schema.twoFactor).where(eq(schema.twoFactor.userId, admin.id));
    await db().update(schema.user).set({ twoFactorEnabled: false }).where(eq(schema.user.id, admin.id));
    await db().delete(schema.session).where(eq(schema.session.userId, admin.id));
    return console.log("Double vérification désactivée. Elle vous sera redemandée à la prochaine connexion.");
  }
  throw new Error("Commande inconnue.");
}
main().then(() => process.exit(0), (error) => { console.error(`\n${error instanceof Error ? error.message : error}`); process.exit(1); });
