"use client";
import { useRef, useState, type FormEvent } from "react";
import { authClient } from "@/lib/auth-client";
import { explain } from "./errors";

type Step = "password" | "code" | "backup";

export function LoginForm({ next }: { next: string }) {
  const [step, setStep] = useState<Step>("password");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const code = useRef<HTMLInputElement>(null);

  const open = () => window.location.assign(next); // a full load: the server checks the new session
  const show = (s: Step) => { setStep(s); setError(""); window.setTimeout(() => code.current?.focus()); };

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget), field = (k: string) => String(form.get(k) ?? "").trim();
    setBusy(true); setError("");
    try {
      if (step === "password") {
        const { data, error: bad } = await authClient.signIn.email({ email: field("email"), password: String(form.get("password") ?? "") });
        if (bad) return setError(explain(bad, "Email ou mot de passe incorrect."));
        if (data && "twoFactorRedirect" in data && data.twoFactorRedirect) return show("code");
        return open();
      }
      const trustDevice = form.get("trust") === "on";
      const { error: bad } = step === "code"
        ? await authClient.twoFactor.verifyTotp({ code: field("code").replace(/\s/g, ""), trustDevice })
        : await authClient.twoFactor.verifyBackupCode({ code: field("code"), trustDevice });
      if (bad) { code.current?.select(); return setError(explain(bad, step === "code" ? "Ce code est incorrect ou a expiré. Utilisez celui affiché en ce moment." : "Ce code de secours est incorrect ou a déjà servi.")); }
      open();
    } catch { setError(explain({}, "")); } finally { setBusy(false); }
  }

  return (
    <form onSubmit={submit} className="mt-7 grid gap-5" key={step}>
      {step === "password" ? (
        <>
          <label className="st-field"><span>Email</span><input name="email" type="email" autoComplete="username" required autoFocus aria-invalid={!!error} /></label>
          <label className="st-field"><span>Mot de passe</span><input name="password" type="password" autoComplete="current-password" required aria-invalid={!!error} /></label>
        </>
      ) : (
        <>
          <p className="text-soft">{step === "code" ? "Ouvrez votre application d'authentification et saisissez le code à 6 chiffres." : "Saisissez l'un des codes enregistrés à l'activation. Chaque code ne sert qu'une fois."}</p>
          <label className={`st-field ${step === "code" ? "code" : ""}`}><span>{step === "code" ? "Code" : "Code de secours"}</span>
            <input ref={code} name="code" required aria-invalid={!!error} autoComplete="one-time-code" {...(step === "code" ? { inputMode: "numeric" as const, pattern: "[0-9 ]{6,7}", maxLength: 7 } : {})} /></label>
          <label className="flex min-h-11 items-center gap-3"><input type="checkbox" name="trust" className="size-5 accent-[#b98cff]" />Ne plus demander sur cet appareil pendant 30 jours</label>
        </>
      )}
      {error && <p role="alert" className="notice">{error}</p>}
      <button type="submit" disabled={busy} className="btn btn-solid">{busy ? "Vérification…" : step === "password" ? "Se connecter" : "Valider le code"}</button>
      {step === "code" && <button type="button" onClick={() => show("backup")} className="link justify-self-start py-2">Je n&apos;ai pas mon téléphone</button>}
      {step === "backup" && <button type="button" onClick={() => show("code")} className="link justify-self-start py-2">Utiliser l&apos;application</button>}
    </form>
  );
}
