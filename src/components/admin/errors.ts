type Failure = { status?: number; code?: string } | null | undefined;

/** What went wrong, and what to do. Never says whether an email exists. */
export function explain(error: Failure, wrong: string) {
  if (!error) return "";
  if (error.status === 429 || error.code === "TOO_MANY_ATTEMPTS_REQUEST_NEW_CODE" || /LOCKED/.test(error.code ?? "")) return "Trop d'essais. Attendez quelques minutes avant de recommencer.";
  if (error.status === 503 || (error.status ?? 0) >= 500) return "Le serveur ou la base de données ne répond pas. Réessayez dans un instant.";
  if (error.code === "INVALID_ORIGIN") return "Cette adresse n'est pas autorisée à se connecter. En ligne, BETTER_AUTH_URL doit être exactement l'adresse affichée dans le navigateur.";
  if (error.status === 400 || error.status === 401 || error.status === 403) return wrong;
  return "Connexion impossible. Vérifiez votre réseau, puis réessayez.";
}
