"use client";
import { useState, type FormEvent } from "react";
import { authClient } from "@/lib/auth-client";
import { explain } from "./errors";

const WRONG = "Mot de passe incorrect.";
const value = (e: FormEvent<HTMLFormElement>, k: string) => String(new FormData(e.currentTarget).get(k) ?? "");

export function Security({ active, email }: { active: boolean; email: string }) {
  return active ? <Settings /> : <Activate email={email} />;
}

function Codes({ codes }: { codes: string[] }) {
  const [copied, setCopied] = useState(false);
  const save = () => {
    const url = URL.createObjectURL(new Blob([`Codes de secours EDEMDEV Studio\nChaque code ne sert qu'une fois.\n\n${codes.join("\n")}\n`], { type: "text/plain" }));
    Object.assign(document.createElement("a"), { href: url, download: "codes-de-secours-edemdev.txt" }).click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };
  return (
    <div className="mt-4 rounded bg-(--panel) p-5">
      <ul className="codes">{codes.map((c) => <li key={c}>{c}</li>)}</ul>
      <div className="mt-4 flex flex-wrap gap-3">
        <button type="button" onClick={save} className="btn btn-line">Télécharger les codes</button>
        <button type="button" onClick={() => void navigator.clipboard.writeText(codes.join("\n")).then(() => setCopied(true))} className="btn btn-line">{copied ? "Copiés" : "Copier"}</button>
      </div>
    </div>
  );
}

/** First visit: the studio stays closed until this is done. */
function Activate({ email }: { email: string }) {
  const [setup, setSetup] = useState<{ image: string; key: string; codes: string[] }>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function begin(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const password = value(e, "password");
    setBusy(true); setError("");
    try {
      const { data, error: bad } = await authClient.twoFactor.enable({ password });
      if (bad || !data || !("totpURI" in data)) return setError(explain(bad ?? { status: 500 }, WRONG));
      // Drawn here, in the browser: the key never goes through another service.
      const { toDataURL } = await import("qrcode");
      setSetup({ image: await toDataURL(data.totpURI, { margin: 2, width: 232 }), key: new URL(data.totpURI).searchParams.get("secret") ?? "", codes: data.backupCodes });
    } catch { setError(explain({}, "")); } finally { setBusy(false); }
  }
  async function confirm(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const code = value(e, "code").replace(/\s/g, "");
    setBusy(true); setError("");
    try {
      const { error: bad } = await authClient.twoFactor.verifyTotp({ code });
      if (bad) return setError(explain(bad, "Ce code est incorrect ou a expiré. Utilisez celui affiché en ce moment."));
      window.location.assign("/admin/blog");
    } catch { setError(explain({}, "")); } finally { setBusy(false); }
  }

  return (
    <>
      <h1 className="st-title">Activez la double vérification</h1>
      <p className="mt-3 max-w-[60ch] text-soft">Le studio s&apos;ouvrira ensuite. À chaque connexion, un code de votre téléphone s&apos;ajoutera au mot de passe : une personne qui le volerait n&apos;entrerait pas.</p>
      {!setup ? (
        <form onSubmit={begin} className="mt-8 grid max-w-sm gap-5">
          <input type="email" autoComplete="username" value={email} readOnly hidden />
          <label className="st-field"><span>Confirmez votre mot de passe</span><input name="password" type="password" autoComplete="current-password" required aria-invalid={!!error} /></label>
          {error && <p role="alert" className="notice">{error}</p>}
          <button type="submit" disabled={busy} className="btn btn-solid">{busy ? "Préparation…" : "Commencer"}</button>
        </form>
      ) : (
        <ol className="mt-8 grid max-w-3xl gap-10">
          <li><h2>1. Scannez ce code</h2>
            <p className="mt-2 text-soft">Avec Google Authenticator, Microsoft Authenticator ou une application équivalente.</p>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={setup.image} width={232} height={232} alt="Code QR à scanner avec l'application d'authentification" className="mt-4 rounded" />
            <p className="mt-3 text-soft">Sans appareil photo, saisissez cette clé : <span className="font-semibold break-all text-ink select-all" data-key>{setup.key}</span></p></li>
          <li><h2>2. Gardez ces codes de secours</h2>
            <p className="mt-2 max-w-[60ch] text-soft">Ils remplacent le téléphone s&apos;il est perdu. Ils ne seront plus affichés : rangez-les ailleurs que sur ce téléphone.</p>
            <Codes codes={setup.codes} /></li>
          <li><h2>3. Vérifiez</h2>
            <form onSubmit={confirm} className="mt-4 grid max-w-sm gap-5">
              <label className="st-field code"><span>Code à 6 chiffres</span><input name="code" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9 ]{6,7}" maxLength={7} required aria-invalid={!!error} /></label>
              {error && <p role="alert" className="notice">{error}</p>}
              <button type="submit" disabled={busy} className="btn btn-solid">{busy ? "Vérification…" : "Activer et ouvrir le studio"}</button>
            </form></li>
        </ol>
      )}
    </>
  );
}

function Settings() {
  const [state, setState] = useState<{ form?: "codes" | "password"; busy?: boolean; error?: string; done?: string; codes?: string[] }>({});

  async function renew(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const password = value(e, "password");
    setState({ form: "codes", busy: true });
    try {
      const { data, error } = await authClient.twoFactor.generateBackupCodes({ password });
      setState(error || !data ? { form: "codes", error: explain(error ?? { status: 500 }, WRONG) } : { form: "codes", codes: data.backupCodes });
    } catch { setState({ form: "codes", error: explain({}, "") }); }
  }
  async function change(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget, currentPassword = value(e, "current"), newPassword = value(e, "new");
    if (newPassword !== value(e, "again")) return setState({ form: "password", error: "Les deux nouveaux mots de passe sont différents." });
    setState({ form: "password", busy: true });
    try {
      const { error } = await authClient.changePassword({ currentPassword, newPassword, revokeOtherSessions: true });
      if (error) return setState({ form: "password", error: explain(error, "Mot de passe actuel incorrect.") });
      form.reset();
      setState({ form: "password", done: "Mot de passe changé. Vos autres appareils sont déconnectés." });
    } catch { setState({ form: "password", error: explain({}, "") }); }
  }
  const say = (form: "codes" | "password") => state.form === form && (
    <>{state.error && <p role="alert" className="notice">{state.error}</p>}{state.done && <p role="status" className="notice good">{state.done}</p>}</>
  );

  return (
    <>
      <h1 className="st-title">Sécurité</h1>
      <p className="notice good mt-5 inline-block">La double vérification est active.</p>
      <div className="mt-10 grid gap-x-16 gap-y-12 md:grid-cols-2">
        <section><h2>Mot de passe</h2>
          <form onSubmit={change} className="mt-4 grid gap-5">
            <label className="st-field"><span>Mot de passe actuel</span><input name="current" type="password" autoComplete="current-password" required /></label>
            <label className="st-field"><span>Nouveau mot de passe, 12 caractères minimum</span><input name="new" type="password" autoComplete="new-password" minLength={12} maxLength={128} required /></label>
            <label className="st-field"><span>Encore une fois</span><input name="again" type="password" autoComplete="new-password" required /></label>
            {say("password")}
            <button type="submit" disabled={state.busy} className="btn btn-solid justify-self-start">Changer le mot de passe</button>
          </form></section>
        <section><h2>Codes de secours</h2>
          <p className="mt-2 text-soft">De nouveaux codes annulent tous les précédents.</p>
          {state.codes ? <Codes codes={state.codes} /> : (
            <form onSubmit={renew} className="mt-4 grid gap-5">
              <label className="st-field"><span>Mot de passe</span><input name="password" type="password" autoComplete="current-password" required /></label>
              {say("codes")}
              <button type="submit" disabled={state.busy} className="btn btn-line justify-self-start">Créer de nouveaux codes</button>
            </form>
          )}</section>
      </div>
    </>
  );
}
