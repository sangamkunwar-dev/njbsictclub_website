import { supabase } from "@/integrations/supabase/client";
import { MEMBER_EMAIL_DOMAIN, usernameToEmail } from "@/lib/member-accounts";

// Admin-created member logins use <username>@njbsict.club inside Supabase Auth.
// The real contact email they were added with lives in app_data so members can
// sign in with either their username (member ID) or their email.
const MEMBER_EMAILS_KEY = "member_login_emails";
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export type MemberLoginEmail = {
  username: string;
  email: string;
};

function normalizeRows(value: unknown): MemberLoginEmail[] {
  if (!Array.isArray(value)) return [];
  const rows: MemberLoginEmail[] = [];
  for (const item of value) {
    if (!item || typeof item !== "object") continue;
    const { username, email } = item as { username?: unknown; email?: unknown };
    if (typeof username !== "string" || typeof email !== "string") continue;
    const normalizedUsername = username.trim().toLowerCase();
    const normalizedEmail = email.trim().toLowerCase();
    if (!normalizedUsername || !EMAIL_PATTERN.test(normalizedEmail)) continue;
    rows.push({ username: normalizedUsername, email: normalizedEmail });
  }
  return rows;
}

export async function fetchMemberLoginEmails(): Promise<MemberLoginEmail[]> {
  try {
    const { data, error } = await supabase
      .from("app_data")
      .select("value")
      .eq("key", MEMBER_EMAILS_KEY)
      .maybeSingle();
    if (error) {
      console.error("[member-login-emails] failed to load emails:", error.message);
      return [];
    }
    return normalizeRows(data?.value);
  } catch (err) {
    console.error("[member-login-emails] failed to load emails:", err);
    return [];
  }
}

export async function findMemberLoginByEmail(email: string): Promise<MemberLoginEmail | null> {
  const wanted = email.trim().toLowerCase();
  if (!wanted) return null;
  const rows = await fetchMemberLoginEmails();
  return rows.find((row) => row.email === wanted) ?? null;
}

export async function resolveSignInEmail(identifier: string): Promise<string> {
  const value = identifier.trim().toLowerCase();
  const isClubDomain = value.endsWith(`@${MEMBER_EMAIL_DOMAIN}`);
  if (value.includes("@") && !isClubDomain) {
    const match = await findMemberLoginByEmail(value);
    if (match) return usernameToEmail(match.username);
  }
  return usernameToEmail(value);
}

export async function saveMemberLoginEmail(username: string, email?: string) {
  const normalizedUsername = username.trim().toLowerCase();
  if (!normalizedUsername) return;
  const normalizedEmail = (email ?? "").trim().toLowerCase();

  const rows = await fetchMemberLoginEmails();
  if (normalizedEmail) {
    if (!EMAIL_PATTERN.test(normalizedEmail)) {
      throw new Error("Enter a valid member email address.");
    }
    if (normalizedEmail.endsWith(`@${MEMBER_EMAIL_DOMAIN}`)) {
      throw new Error(`Use the member's personal email, not an @${MEMBER_EMAIL_DOMAIN} address.`);
    }
    const conflict = rows.find(
      (row) => row.email === normalizedEmail && row.username !== normalizedUsername,
    );
    if (conflict) {
      throw new Error(`That email is already linked to ${conflict.username}.`);
    }
  }

  const next = rows.filter((row) => row.username !== normalizedUsername);
  if (normalizedEmail) next.push({ username: normalizedUsername, email: normalizedEmail });

  const { error } = await supabase
    .from("app_data")
    .upsert({ key: MEMBER_EMAILS_KEY, value: next as never }, { onConflict: "key" });
  if (error) throw new Error("Could not save the member email. Please try again.");
}

export async function removeMemberLoginEmail(username: string) {
  const normalizedUsername = username.trim().toLowerCase();
  if (!normalizedUsername) return;
  const rows = await fetchMemberLoginEmails();
  const next = rows.filter((row) => row.username !== normalizedUsername);
  if (next.length === rows.length) return;
  const { error } = await supabase
    .from("app_data")
    .upsert({ key: MEMBER_EMAILS_KEY, value: next as never }, { onConflict: "key" });
  if (error) throw new Error("Could not update member emails. Please try again.");
}
