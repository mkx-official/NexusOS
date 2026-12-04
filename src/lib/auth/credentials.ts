/** Normalise login input: trim both fields, lowercase the email. Returns null if either is empty. */
export function normalizeCredentials(input: { email?: unknown; password?: unknown } | null | undefined) {
  const email = typeof input?.email === 'string' ? input.email.trim().toLowerCase() : '';
  const password = typeof input?.password === 'string' ? input.password.trim() : '';
  if (!email || !password) return null;
  return { email, password };
}
