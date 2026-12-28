import { useCallback, useEffect, useState } from "react";
import { Download, KeyRound, Plus, RefreshCw, Trash2, Copy, Pencil, LifeBuoy } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  createMemberAccount,
  listMemberAccounts,
  deleteMemberAccount,
  setMemberPassword,
  updateMemberAccount,
} from "@/lib/member-accounts.functions";
import { randomMemberId, type MemberAccount } from "@/lib/member-accounts";
import {
  fetchMemberLoginEmails,
  removeMemberLoginEmail,
  saveMemberLoginEmail,
} from "@/lib/member-login-emails";
import { useSubmissions } from "@/lib/store";

function errMsg(e: unknown) {
  const m = e instanceof Error ? e.message : String(e);
  return m.replace(/^Error:\s*/, "");
}

export function MemberAccountsPanel() {
  const list = listMemberAccounts;
  const remove = deleteMemberAccount;
  const setPwd = setMemberPassword;
  const update = updateMemberAccount;

  const authToken = async () => {
    const { supabase } = await import("@/integrations/supabase/client");
    const { data, error } = await supabase.auth.getSession();
    if (error || !data.session?.access_token) {
      throw new Error("Your admin session has expired. Please sign in again.");
    }
    return data.session.access_token;
  };

  const [rows, setRows] = useState<MemberAccount[]>([]);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      const [data, emails] = await Promise.all([
        list({ data: { accessToken: await authToken() } }),
        fetchMemberLoginEmails(),
      ]);
      const emailByUsername = new Map(emails.map((entry) => [entry.username, entry.email]));
      const withEmails = (accounts: MemberAccount[]) =>
        accounts.map((account) => ({
          ...account,
          email: account.email || emailByUsername.get(account.username.toLowerCase()) || "",
        }));
      // ✅ FIX: Ensure the response is actually an array before setting state
      if (Array.isArray(data)) {
        setRows(withEmails(data));
      } else if (data && typeof data === "object" && "data" in data && Array.isArray(data.data)) {
        setRows(withEmails(data.data as MemberAccount[]));
      } else {
        setRows([]);
      }
    } catch (e) {
      toast.error(errMsg(e));
      setRows([]); // Fallback to empty array on fetch error
    } finally {
      setLoading(false);
    }
  }, [list]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const safeRows = Array.isArray(rows) ? rows : [];

  const exportMembers = () => {
    if (safeRows.length === 0) {
      toast.info("There are no member logins to export.");
      return;
    }

    const escapeCsv = (value: unknown) => {
      const text = String(value ?? "");
      return /[",\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
    };
    const headers = ["Username", "Email", "Full name", "Member ID", "Created"];
    const csv = [
      headers,
      ...safeRows.map((account) => [
        account.username,
        account.email ?? "",
        account.name,
        account.memberId,
        account.createdAt,
      ]),
    ]
      .map((row) => row.map(escapeCsv).join(","))
      .join("\r\n");
    const blob = new Blob([`\uFEFF${csv}`], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `member-logins-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
    toast.success("Member login sheet downloaded");
  };

  return (
    <div className="space-y-6">
      <Card className="p-4 sm:p-6 border-border/50">
        <div className="flex flex-col gap-3 mb-4 sm:flex-row sm:flex-wrap sm:items-start sm:justify-between">
          <div className="min-w-0">
            <h2 className="font-semibold flex items-center gap-2">
              <KeyRound className="h-4 w-4 shrink-0" />
              Member logins ({safeRows.length})
            </h2>
            <p className="text-xs text-muted-foreground mt-1">
              Create a username + password for each member, and add their email if you have it. They
              sign in on the Sign in tab with their Member ID, username, or that email — and their
              dashboard shows a joining receipt.
            </p>
          </div>
          <div className="flex flex-wrap gap-2 sm:shrink-0">
            <Button
              size="sm"
              variant="outline"
              onClick={exportMembers}
              disabled={loading || safeRows.length === 0}
            >
              <Download className="h-4 w-4 mr-1" />
              Export sheet
            </Button>
            <Button size="sm" variant="outline" onClick={() => void refresh()} disabled={loading}>
              <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
            </Button>
            <AccountDialog
              onSave={async (v) => {
                await createMemberAccount({ data: v });
                await saveMemberLoginEmail(v.username, v.email);
                toast.success(
                  v.email
                    ? `Login created for ${v.username} — they can sign in with their username or ${v.email}`
                    : `Login created for ${v.username}`,
                );
                await refresh();
              }}
              trigger={
                <Button size="sm" className="bg-gradient-primary">
                  <Plus className="h-4 w-4 mr-1" />
                  New login
                </Button>
              }
            />
          </div>
        </div>

        {loading ? (
          <p className="text-sm text-muted-foreground text-center py-8">Loading accounts…</p>
        ) : safeRows.length === 0 ? (
          <p className="text-sm text-muted-foreground text-center py-8">No member logins yet.</p>
        ) : (
          <div className="space-y-2">
            {safeRows.map((a) => (
              <div
                key={a.id}
                className="flex flex-col gap-2 rounded-lg border border-border/50 p-3 sm:grid sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center"
              >
                <div className="min-w-0 w-full">
                  <div className="flex flex-wrap items-center gap-2 min-w-0">
                    <span className="font-medium truncate">{a.name || a.username}</span>
                    <Badge variant="outline" className="font-mono text-[10px] shrink-0">
                      {a.memberId || "no ID"}
                    </Badge>
                  </div>
                  <div className="text-xs text-muted-foreground truncate">
                    username: <span className="font-mono">{a.username}</span>
                    {a.email ? (
                      <>
                        {" · "}email: <span className="font-mono">{a.email}</span>
                      </>
                    ) : null}
                  </div>
                </div>
                <div className="flex w-full items-center justify-end gap-0.5 sm:w-auto sm:shrink-0">
                  <Button
                    size="sm"
                    variant="ghost"
                    title="Copy username"
                    onClick={() => {
                      void navigator.clipboard.writeText(a.username);
                      toast.success("Username copied");
                    }}
                  >
                    <Copy className="h-3.5 w-3.5" />
                  </Button>
                  <EditAccountDialog
                    account={a}
                    onSave={async (v) => {
                      await update({
                        data: { userId: a.id, ...v },
                      });
                      await saveMemberLoginEmail(a.username, v.email);
                      toast.success("Member updated");
                      await refresh();
                    }}
                  />
                  <ResetPasswordDialog
                    username={a.username}
                    onSave={async (password) => {
                      await setPwd({
                        data: { userId: a.id, password, accessToken: await authToken() },
                      });
                      toast.success("Password updated");
                    }}
                  />
                  <Button
                    size="sm"
                    variant="ghost"
                    className="text-destructive"
                    onClick={() => {
                      if (!confirm(`Delete login "${a.username}"?`)) return;
                      void authToken()
                        .then((accessToken) => remove({ data: { userId: a.id, accessToken } }))
                        .then(() => removeMemberLoginEmail(a.username))
                        .then(() => {
                          toast.success("Login deleted");
                          return refresh();
                        })
                        .catch((e) => toast.error(errMsg(e)));
                    }}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>

      <ResetRequestsCard
        onSetPassword={async (userId, password) => {
          await setPwd({ data: { userId, password, accessToken: await authToken() } });
        }}
      />
    </div>
  );
}

function ResetRequestsCard({
  onSetPassword,
}: {
  onSetPassword: (userId: string, password: string) => Promise<void>;
}) {
  const { rows, loading, remove } = useSubmissions("password_reset_request");
  const safeRows = Array.isArray(rows) ? rows : [];

  return (
    <Card className="p-4 sm:p-6 border-border/50">
      <h2 className="font-semibold flex items-center gap-2">
        <LifeBuoy className="h-4 w-4 shrink-0" />
        Password reset requests ({safeRows.length})
      </h2>
      <p className="text-xs text-muted-foreground mt-1 mb-4">
        Members who forgot their password. Set a new one, tell them, then clear the request.
      </p>

      {loading ? (
        <p className="text-sm text-muted-foreground text-center py-6">Loading requests…</p>
      ) : safeRows.length === 0 ? (
        <p className="text-sm text-muted-foreground text-center py-6">No pending requests.</p>
      ) : (
        <div className="space-y-2">
          {safeRows.map((r) => {
            const d = (r.data || {}) as Record<string, string>;
            return (
              <div
                key={r.id}
                className="flex flex-col gap-2 rounded-lg border border-border/50 p-3 sm:grid sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center"
              >
                <div className="min-w-0 w-full">
                  <div className="flex flex-wrap items-center gap-2 min-w-0">
                    <span className="font-medium truncate">{d.name || d.username}</span>
                    <Badge variant="outline" className="font-mono text-[10px] shrink-0">
                      {d.memberId || "no ID"}
                    </Badge>
                  </div>
                  <div className="text-xs text-muted-foreground truncate">
                    username: <span className="font-mono">{d.username}</span> ·{" "}
                    {new Date(r.created_at).toLocaleString()}
                  </div>
                  {d.note && (
                    <p className="text-xs text-muted-foreground mt-1 break-words">{d.note}</p>
                  )}
                </div>
                <div className="flex w-full items-center justify-end gap-0.5 sm:w-auto sm:shrink-0">
                  <ResetPasswordDialog
                    username={d.username ?? ""}
                    onSave={async (password) => {
                      if (!d.userId) throw new Error("This request has no linked account");
                      await onSetPassword(d.userId, password);
                      toast.success("Password updated — share it with the member");
                    }}
                  />
                  <Button
                    size="sm"
                    variant="ghost"
                    className="text-destructive"
                    onClick={() => void remove(r.id)}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </Card>
  );
}

function AccountDialog({
  onSave,
  trigger,
}: {
  onSave: (v: {
    username: string;
    password: string;
    name: string;
    memberId: string;
    email: string;
  }) => Promise<void>;
  trigger: React.ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [form, setForm] = useState(() => {
    const id = randomMemberId();
    return { username: id, password: "", name: "", memberId: id, email: "" };
  });

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.memberId.trim() || form.password.length < 6) {
      toast.error("Member ID and a 6+ character password are required");
      return;
    }
    setBusy(true);
    try {
      const memberId = form.memberId.trim().toUpperCase();
      await onSave({
        ...form,
        username: memberId.toLowerCase(),
        memberId,
        email: form.email.trim(),
      });
      setOpen(false);
      const nextId = randomMemberId();
      setForm({ username: nextId, password: "", name: "", memberId: nextId, email: "" });
    } catch (err) {
      const message = errMsg(err);
      toast.error(
        message.includes("claims") || message.includes("Admin access")
          ? "Your admin session is invalid or expired. Sign in again."
          : message,
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent className="max-w-md max-h-[90vh] overflow-y-auto">
        <DialogDescription className="sr-only">
          Create and manage ICT Club member accounts
        </DialogDescription>
        <DialogHeader>
          <DialogTitle>New member login</DialogTitle>
        </DialogHeader>
        <form onSubmit={submit} className="space-y-3">
          <div>
            <Label htmlFor="member-login-name">Full name</Label>
            <Input
              id="member-login-name"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="Aayush Sharma"
            />
          </div>
          <div>
            <Label htmlFor="member-login-id">Member ID (used as username)</Label>
            <Input
              id="member-login-id"
              value={form.memberId}
              onChange={(e) =>
                setForm({ ...form, memberId: e.target.value, username: e.target.value })
              }
              placeholder="NJBS121341234"
              className="font-mono"
            />
            <p className="text-[11px] text-muted-foreground mt-1">
              The member signs in with this ID and the password set here. Their dashboard then shows
              a joining receipt.
            </p>
          </div>
          <div>
            <Label htmlFor="member-login-email">Member email (optional)</Label>
            <Input
              id="member-login-email"
              type="email"
              autoComplete="off"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              placeholder="member@example.com"
            />
            <p className="text-[11px] text-muted-foreground mt-1">
              If added, the member can sign in with this email or with their member ID / username.
            </p>
          </div>
          <div>
            <Label htmlFor="member-login-password">Password</Label>
            <Input
              id="member-login-password"
              type="password"
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              placeholder="min 6 characters"
            />
          </div>

          <DialogFooter>
            <Button type="submit" disabled={busy} className="bg-gradient-primary">
              {busy ? "Creating…" : "Create login"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function EditAccountDialog({
  account,
  onSave,
}: {
  account: MemberAccount;
  onSave: (v: { name: string; memberId: string; email: string }) => Promise<void>;
}) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [form, setForm] = useState({
    name: account.name,
    memberId: account.memberId,
    email: account.email ?? "",
  });

  useEffect(() => {
    if (open) {
      setForm({
        name: account.name,
        memberId: account.memberId,
        email: account.email ?? "",
      });
    }
  }, [open, account.name, account.memberId, account.email]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      await onSave(form);
      setOpen(false);
    } catch (err) {
      toast.error(errMsg(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm" variant="ghost" title="Edit member">
          <Pencil className="h-3.5 w-3.5" />
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-sm">
        <DialogDescription className="sr-only">
          Create and manage ICT Club member accounts
        </DialogDescription>
        <DialogHeader>
          <DialogTitle>Edit — {account.username}</DialogTitle>
        </DialogHeader>
        <form onSubmit={submit} className="space-y-3">
          <div>
            <Label htmlFor="edit-account-name">Full name</Label>
            <Input
              id="edit-account-name"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
            />
          </div>
          <div>
            <Label htmlFor="edit-account-id">Member ID</Label>
            <div className="flex gap-2">
              <Input
                id="edit-account-id"
                value={form.memberId}
                onChange={(e) => setForm({ ...form, memberId: e.target.value })}
                className="font-mono"
              />
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="shrink-0"
                onClick={() => setForm({ ...form, memberId: randomMemberId() })}
              >
                <RefreshCw className="h-4 w-4" />
              </Button>
            </div>
            <p className="text-[11px] text-muted-foreground mt-1">
              The sign-in username stays <span className="font-mono">{account.username}</span>.
            </p>
          </div>
          <div>
            <Label htmlFor={`edit-account-email-${account.id}`}>Member email (optional)</Label>
            <Input
              id={`edit-account-email-${account.id}`}
              type="email"
              autoComplete="off"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              placeholder="member@example.com"
            />
            <p className="text-[11px] text-muted-foreground mt-1">
              Lets the member sign in with their email as well as their member ID. Clear it to
              remove email sign-in.
            </p>
          </div>
          <DialogFooter>
            <Button type="submit" disabled={busy} className="bg-gradient-primary">
              {busy ? "Saving…" : "Save changes"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function ResetPasswordDialog({
  username,
  onSave,
}: {
  username: string;
  onSave: (password: string) => Promise<void>;
}) {
  const [open, setOpen] = useState(false);
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      await onSave(password);
      setOpen(false);
      setPassword("");
    } catch (err) {
      toast.error(errMsg(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm" variant="ghost" title="Change password">
          <KeyRound className="h-3.5 w-3.5" />
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-sm">
        <DialogDescription className="sr-only">
          Create and manage ICT Club member accounts
        </DialogDescription>
        <DialogHeader>
          <DialogTitle>Change password — {username}</DialogTitle>
        </DialogHeader>
        <form onSubmit={submit} className="space-y-3">
          <div>
            <Label htmlFor="reset-account-password">New password</Label>
            <Input
              id="reset-account-password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="min 6 characters"
            />
          </div>
          <DialogFooter>
            <Button
              type="submit"
              disabled={busy || password.length < 6}
              className="bg-gradient-primary"
            >
              {busy ? "Saving…" : "Save password"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
