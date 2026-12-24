export type ContactInput = { name: string; email: string; subject: string; message: string };
export type ContactField = keyof ContactInput;
export type FieldError = "required" | "email" | "short" | "long";
export type ContactResponse = { ok: true } | { ok: false; code: "invalid" | "rate" | "not_configured" | "send_failed"; fields?: Partial<Record<ContactField, FieldError>> };

const max: Record<ContactField, number> = { name: 100, email: 200, subject: 150, message: 5000 };

/** Used by both the form and the API route, so the rules cannot drift apart. */
export function validateContact(v: ContactInput) {
  const errors: Partial<Record<ContactField, FieldError>> = {};
  for (const key of Object.keys(max) as ContactField[]) {
    const s = v[key].trim();
    if (!s) errors[key] = "required";
    else if (s.length > max[key]) errors[key] = "long";
  }
  if (!errors.email && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.email.trim())) errors.email = "email";
  if (!errors.message && v.message.trim().length < 10) errors.message = "short";
  return errors;
}
