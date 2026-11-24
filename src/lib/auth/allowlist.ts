// Only emails listed in ALLOWED_EMAILS (comma-separated) may use the app.
// An empty or missing list allows nobody.
export function isAllowedEmail(email: string): boolean {
  const allowed = (process.env.ALLOWED_EMAILS ?? "")
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
  return allowed.includes(email.toLowerCase());
}
