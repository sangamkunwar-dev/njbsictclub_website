import { createFileRoute, useNavigate, useSearch } from "@tanstack/react-router";
import { useState, useEffect } from "react";
import { CircleAlert, Eye, EyeOff, Github, Loader2 } from "lucide-react";
import { z } from "zod";
import { useServerFn } from "@tanstack/react-start";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { supabase } from "@/integrations/supabase/client";
import {
  usernameToEmail,
  MEMBER_EMAIL_DOMAIN,
  CLUB_ADMIN_EMAIL,
  CLUB_ADMIN_MEMBER_ID,
} from "@/lib/member-accounts";
import { requestMemberPasswordReset } from "@/lib/member-accounts.functions";
import { findMemberLoginByEmail, resolveSignInEmail } from "@/lib/member-login-emails";
import { cn } from "@/lib/utils";

import { toast } from "sonner";
import { useAuth } from "@/components/auth-provider";
import { Logo } from "@/components/logo";
import { GoogleIcon } from "@/components/google-icon";

export const Route = createFileRoute("/auth")({
  validateSearch: (s: Record<string, unknown>): { redirect?: string } => ({
    redirect: typeof s.redirect === "string" ? s.redirect : undefined,
  }),
  head: () => ({
    meta: [
      { title: "Sign in — ICT Club of NJBS" },
      {
        name: "description",
        content:
          "Sign in to RSVP for ICT Club events, track meetings and manage your member profile.",
      },
      { property: "og:title", content: "Sign in — ICT Club of NJBS" },
      {
        property: "og:description",
        content: "Sign in to RSVP for ICT Club events and access your member workspace.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: AuthPage,
});

const fieldClass =
  "h-11 rounded-xl border-input bg-background/60 px-3.5 shadow-none transition-[border-color,box-shadow,background-color] hover:border-primary/40 focus-visible:border-primary/60 focus-visible:bg-background focus-visible:ring-2 focus-visible:ring-primary/25";
const labelClass = "mb-1.5 block text-[13px] font-medium text-foreground/90";
const primaryButtonClass =
  "h-11 w-full rounded-xl bg-gradient-primary font-semibold shadow-lg shadow-primary/25 transition-all hover:shadow-glow hover:brightness-110 active:scale-[0.99] disabled:opacity-70";
const secondaryButtonClass =
  "h-11 rounded-xl border-input bg-background/50 font-medium transition-all hover:border-primary/40 hover:bg-primary/5 hover:text-foreground active:scale-[0.99]";

function AuthPage() {
  const nav = useNavigate();
  const { user } = useAuth();
  const { redirect } = useSearch({ from: "/auth" });

  useEffect(() => {
    if (!user) return;
    const destination =
      redirect || (user.role === "member" || user.role === "admin" ? "/dashboard" : "/");
    nav({ to: destination });
  }, [user, redirect, nav]);

  return (
    <main className="relative isolate flex min-h-[calc(100vh-8rem)] items-center justify-center overflow-hidden bg-hero px-4 py-12 sm:py-16">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-grid-subtle" />
      <Card className="group glass relative w-full max-w-md overflow-hidden rounded-3xl border-border/60 p-6 shadow-card transition-[transform,box-shadow,border-color] duration-300 ease-out hover:border-primary/35 hover:shadow-elegant motion-reduce:transition-none sm:p-8 md:hover:-translate-y-1">
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-[3px] bg-gradient-primary opacity-70 transition-opacity duration-300 group-hover:opacity-100"
        />
        <div className="flex justify-center mb-5">
          <Logo showText={false} className="scale-125" />
        </div>
        <h1 className="text-2xl font-bold font-display text-center text-balance">
          Welcome to ICT Club
        </h1>
        <p className="text-sm text-muted-foreground text-center mt-1.5 mb-7 leading-relaxed text-pretty">
          Sign in to RSVP for events and access your member dashboard.
        </p>

        <Tabs defaultValue="signin">
          <TabsList className="grid grid-cols-2 w-full h-11 rounded-xl bg-muted/80 p-1">
            <TabsTrigger
              value="signin"
              className="h-9 rounded-lg font-medium text-muted-foreground transition-all data-[state=active]:bg-card data-[state=active]:text-foreground data-[state=active]:shadow-sm"
            >
              Sign in
            </TabsTrigger>
            <TabsTrigger
              value="signup"
              className="h-9 rounded-lg font-medium text-muted-foreground transition-all data-[state=active]:bg-card data-[state=active]:text-foreground data-[state=active]:shadow-sm"
            >
              Sign up
            </TabsTrigger>
          </TabsList>
          <TabsContent value="signin" className="mt-0">
            <SignInForm />
          </TabsContent>
          <TabsContent value="signup" className="mt-0">
            <SignUpForm />
          </TabsContent>
        </Tabs>
      </Card>
    </main>
  );
}

function FormError({ message }: { message: string | null }) {
  if (!message) return null;
  return (
    <div
      role="alert"
      className="flex items-start gap-2 rounded-xl border border-destructive/30 bg-destructive/10 px-3.5 py-2.5 text-xs leading-relaxed text-destructive"
    >
      <CircleAlert className="mt-px h-4 w-4 shrink-0" aria-hidden="true" />
      <span>{message}</span>
    </div>
  );
}

function PasswordInput({
  id,
  value,
  onChange,
  autoComplete,
  minLength,
  describedBy,
}: {
  id: string;
  value: string;
  onChange: (value: string) => void;
  autoComplete: string;
  minLength?: number;
  describedBy?: string;
}) {
  const [visible, setVisible] = useState(false);
  return (
    <div className="relative">
      <Input
        id={id}
        type={visible ? "text" : "password"}
        autoComplete={autoComplete}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        minLength={minLength}
        aria-describedby={describedBy}
        required
        className={cn(fieldClass, "pr-11")}
      />
      <button
        type="button"
        onClick={() => setVisible((v) => !v)}
        aria-label={visible ? "Hide password" : "Show password"}
        aria-pressed={visible}
        className="absolute right-1.5 top-1/2 flex h-8 w-8 -translate-y-1/2 cursor-pointer items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        {visible ? (
          <EyeOff className="h-4 w-4" aria-hidden="true" />
        ) : (
          <Eye className="h-4 w-4" aria-hidden="true" />
        )}
      </button>
    </div>
  );
}

function OAuthButtons({
  dividerLabel,
  loading,
  oauthLoading,
  onSelect,
}: {
  dividerLabel: string;
  loading: boolean;
  oauthLoading: "google" | "github" | null;
  onSelect: (provider: "google" | "github") => void;
}) {
  const disabled = loading || oauthLoading !== null;
  return (
    <>
      <div className="flex items-center gap-3 py-1">
        <span className="h-px flex-1 bg-border" />
        <span className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
          {dividerLabel}
        </span>
        <span className="h-px flex-1 bg-border" />
      </div>
      <div className="grid grid-cols-2 gap-2.5">
        <Button
          type="button"
          variant="outline"
          disabled={disabled}
          onClick={() => onSelect("google")}
          className={secondaryButtonClass}
        >
          {oauthLoading === "google" ? (
            <>
              <Loader2 className="animate-spin" aria-hidden="true" />
              Connecting…
            </>
          ) : (
            <>
              <GoogleIcon className="h-4 w-4" /> Google
            </>
          )}
        </Button>
        <Button
          type="button"
          variant="outline"
          disabled={disabled}
          onClick={() => onSelect("github")}
          className={secondaryButtonClass}
        >
          {oauthLoading === "github" ? (
            <>
              <Loader2 className="animate-spin" aria-hidden="true" />
              Connecting…
            </>
          ) : (
            <>
              <Github aria-hidden="true" /> GitHub
            </>
          )}
        </Button>
      </div>
    </>
  );
}

const signInSchema = z.object({
  identifier: z.string().trim().min(2, "Enter your email or username").max(120),
  password: z.string().min(6, "Password must be at least 6 characters").max(100),
});

function SignInForm() {
  const [form, setForm] = useState({ identifier: "", password: "" });
  const [loading, setLoading] = useState(false);
  const [oauthLoading, setOauthLoading] = useState<"google" | "github" | null>(null);
  const [error, setError] = useState<string | null>(null);

  const signInWithOAuth = async (provider: "google" | "github") => {
    setOauthLoading(provider);
    const enteredEmail = form.identifier.trim().toLowerCase();
    const { error: oauthError } = await supabase.auth.signInWithOAuth({
      provider,
      options: {
        redirectTo: import.meta.env.VITE_SUPABASE_REDIRECT_URL || `${window.location.origin}/auth`,
        ...(provider === "google" && enteredEmail.includes("@")
          ? { queryParams: { login_hint: enteredEmail } }
          : {}),
      },
    });
    if (oauthError) {
      toast.error(
        `${provider === "google" ? "Google" : "GitHub"} sign-in is unavailable. Enable this provider in Supabase first.`,
      );
      setOauthLoading(null);
    }
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const r = signInSchema.safeParse(form);
    if (!r.success) {
      setError(r.error.issues[0].message);
      return;
    }
    setLoading(true);
    // Admin-created member logins use <username>@njbsict.club internally, while
    // members may type either their member ID/username or the email the admin saved.
    let loginEmail: string;
    try {
      loginEmail = await resolveSignInEmail(r.data.identifier);
    } catch {
      loginEmail = usernameToEmail(r.data.identifier);
    }
    const { error: signInError } = await supabase.auth.signInWithPassword({
      email: loginEmail,
      password: r.data.password,
    });
    setLoading(false);
    if (signInError) {
      const message = signInError.message.toLowerCase();
      if (message.includes("invalid login credentials")) {
        setError(
          ["admin", CLUB_ADMIN_MEMBER_ID.toLowerCase(), CLUB_ADMIN_EMAIL].includes(
            r.data.identifier.trim().toLowerCase(),
          )
            ? `Admin login failed. Use Google or ${CLUB_ADMIN_EMAIL} with the password configured in Supabase Auth.`
            : "Email, Member ID, username, or password is incorrect. Check the details given by the admin.",
        );
      } else if (message.includes("email not confirmed")) {
        setError("Please confirm this email address before signing in.");
      } else {
        setError("Sign-in is unavailable right now. Please try again.");
      }
    } else {
      toast.success("Welcome back!");
    }
  };

  return (
    <form onSubmit={submit} noValidate className="mt-5 space-y-4">
      <FormError message={error} />
      <div>
        <Label htmlFor="signin-identifier" className={labelClass}>
          Email, member ID, or username
        </Label>
        <Input
          id="signin-identifier"
          type="text"
          autoCapitalize="none"
          autoComplete="username"
          value={form.identifier}
          onChange={(e) => setForm({ ...form, identifier: e.target.value })}
          placeholder="you@example.com or NJBS121341234"
          required
          className={fieldClass}
        />
      </div>
      <div>
        <div className="mb-1.5 flex items-center justify-between gap-2">
          <Label htmlFor="signin-password" className="text-[13px] font-medium text-foreground/90">
            Password
          </Label>
          <ForgotPasswordDialog />
        </div>
        <PasswordInput
          id="signin-password"
          value={form.password}
          onChange={(password) => setForm((f) => ({ ...f, password }))}
          autoComplete="current-password"
        />
      </div>
      <Button type="submit" disabled={loading} className={primaryButtonClass}>
        {loading ? (
          <>
            <Loader2 className="animate-spin" aria-hidden="true" />
            Signing in…
          </>
        ) : (
          "Sign in"
        )}
      </Button>
      <OAuthButtons
        dividerLabel="or continue with"
        loading={loading}
        oauthLoading={oauthLoading}
        onSelect={signInWithOAuth}
      />
    </form>
  );
}

function ForgotPasswordDialog() {
  const requestReset = useServerFn(requestMemberPasswordReset);
  const [open, setOpen] = useState(false);
  const [identifier, setIdentifier] = useState("");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const value = identifier.trim().toLowerCase();
    if (value.length < 2) {
      toast.error("Enter your email, member ID, or username");
      return;
    }
    setBusy(true);
    try {
      const isRealEmail = value.includes("@") && !value.endsWith(`@${MEMBER_EMAIL_DOMAIN}`);
      if (isRealEmail) {
        const member = await findMemberLoginByEmail(value);
        if (member) {
          await requestReset({
            data: {
              username: member.username,
              note: [note.trim(), `Email: ${value}`].filter(Boolean).join(" · "),
            },
          });
          toast.success(
            "Recovery request sent. The club admin will send a secure reset link to the member's registered email.",
          );
        } else {
          const { error } = await supabase.auth.resetPasswordForEmail(value, {
            redirectTo: `${window.location.origin}/reset-password`,
          });
          if (error) throw new Error(error.message);
          toast.success("Reset link sent — check your inbox.");
        }
      } else {
        const isMemberId = /^(njb|njbs|member)[-_ ]?[a-z0-9]+$/i.test(value);
        const username = isMemberId
          ? undefined
          : value.endsWith(`@${MEMBER_EMAIL_DOMAIN}`)
            ? value.split("@")[0]
            : value;
        await requestReset({
          data: {
            username,
            memberId: isMemberId ? value.toUpperCase().replace(/[ ]+/g, "-") : undefined,
            note,
          },
        });
        toast.success(
          "Recovery request sent. The club admin will send a secure reset link to your registered email.",
        );
      }
      setOpen(false);
      setIdentifier("");
      setNote("");
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message.replace(/^Error:\s*/, "") : "Could not send the request",
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <button
          type="button"
          className="cursor-pointer rounded-md text-xs font-medium text-primary transition-colors hover:text-primary/80 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
        >
          Forgot password?
        </button>
      </DialogTrigger>
      <DialogContent className="max-w-sm">
        <DialogHeader>
          <DialogTitle>Recover your access</DialogTitle>
        </DialogHeader>
        <form onSubmit={submit} className="space-y-3">
          <div>
            <Label htmlFor="reset-identifier" className={labelClass}>
              Email, member ID, or username
            </Label>
            <Input
              id="reset-identifier"
              autoCapitalize="none"
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              placeholder="you@example.com or NJBS121348789"
              className={fieldClass}
            />
            <p className="mt-1.5 text-[11px] leading-relaxed text-muted-foreground">
              Visitor accounts receive a secure reset link by email. Member emails, IDs, and
              usernames are sent to the club admin, who shares a reset link with the member.
            </p>
          </div>
          <div>
            <Label htmlFor="reset-note" className={labelClass}>
              Message for the admin (optional)
            </Label>
            <Textarea
              id="reset-note"
              rows={3}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="How can we reach you? e.g. phone or class"
            />
          </div>
          <DialogFooter>
            <Button type="submit" disabled={busy} className={primaryButtonClass}>
              {busy ? (
                <>
                  <Loader2 className="animate-spin" aria-hidden="true" />
                  Sending…
                </>
              ) : (
                "Send recovery request"
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

const signUpSchema = z.object({
  name: z.string().trim().min(2, "Enter your full name").max(100),
  email: z.string().trim().email("Enter a valid email"),
  phone: z.string().trim().min(7, "Enter your phone number").max(30),
  className: z.string().trim().min(1, "Enter your class").max(80),
  password: z.string().min(6, "Password must be at least 6 characters").max(100),
});

function SignUpForm() {
  const [form, setForm] = useState({ name: "", email: "", phone: "", className: "", password: "" });
  const [loading, setLoading] = useState(false);
  const [oauthLoading, setOauthLoading] = useState<"google" | "github" | null>(null);
  const [error, setError] = useState<string | null>(null);

  const signUpWithOAuth = async (provider: "google" | "github") => {
    setOauthLoading(provider);
    const { error: oauthError } = await supabase.auth.signInWithOAuth({
      provider,
      options: {
        redirectTo: import.meta.env.VITE_SUPABASE_REDIRECT_URL || `${window.location.origin}/auth`,
        queryParams: { access_type: "offline", prompt: "consent" },
      },
    });
    if (oauthError) {
      toast.error(
        `${provider === "google" ? "Google" : "GitHub"} sign-up is unavailable. Enable this provider in Supabase first.`,
      );
      setOauthLoading(null);
    }
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const r = signUpSchema.safeParse(form);
    if (!r.success) {
      setError(r.error.issues[0].message);
      return;
    }
    setLoading(true);

    const { data, error: signUpError } = await supabase.auth.signUp({
      email: r.data.email,
      password: r.data.password,
      options: {
        emailRedirectTo:
          import.meta.env.VITE_SUPABASE_REDIRECT_URL || `${window.location.origin}/auth`,
        data: {
          full_name: r.data.name,
          role: "visitor",
          phone: r.data.phone,
          class_name: r.data.className,
        },
      },
    });
    setLoading(false);
    if (signUpError) {
      setError(signUpError.message);
      return;
    }
    toast.success(
      data.session
        ? "Account created — you're signed in as a visitor."
        : "Account created! Check your email to confirm, then sign in.",
    );
  };

  return (
    <form onSubmit={submit} noValidate className="mt-5 space-y-4">
      <FormError message={error} />
      <div>
        <Label htmlFor="signup-name" className={labelClass}>
          Full name
        </Label>
        <Input
          id="signup-name"
          autoComplete="name"
          value={form.name}
          onChange={(e) => setForm({ ...form, name: e.target.value })}
          required
          className={fieldClass}
        />
      </div>
      <div>
        <Label htmlFor="signup-email" className={labelClass}>
          Email
        </Label>
        <Input
          id="signup-email"
          type="email"
          autoComplete="email"
          value={form.email}
          onChange={(e) => setForm({ ...form, email: e.target.value })}
          required
          className={fieldClass}
        />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <Label htmlFor="signup-phone" className={labelClass}>
            Phone number
          </Label>
          <Input
            id="signup-phone"
            type="tel"
            autoComplete="tel"
            value={form.phone}
            onChange={(e) => setForm({ ...form, phone: e.target.value })}
            placeholder="98XXXXXXXX"
            required
            className={fieldClass}
          />
        </div>
        <div>
          <Label htmlFor="signup-class" className={labelClass}>
            Class
          </Label>
          <Input
            id="signup-class"
            value={form.className}
            onChange={(e) => setForm({ ...form, className: e.target.value })}
            placeholder="e.g. 10 A"
            required
            className={fieldClass}
          />
        </div>
      </div>
      <div>
        <Label htmlFor="signup-password" className={labelClass}>
          Password
        </Label>
        <PasswordInput
          id="signup-password"
          value={form.password}
          onChange={(password) => setForm((f) => ({ ...f, password }))}
          autoComplete="new-password"
          minLength={6}
          describedBy="signup-password-hint"
        />
        <p id="signup-password-hint" className="mt-1.5 text-[11px] text-muted-foreground">
          At least 6 characters.
        </p>
      </div>
      <Button
        type="submit"
        disabled={loading || oauthLoading !== null}
        className={primaryButtonClass}
      >
        {loading ? (
          <>
            <Loader2 className="animate-spin" aria-hidden="true" />
            Creating…
          </>
        ) : (
          "Create visitor account"
        )}
      </Button>
      <OAuthButtons
        dividerLabel="or sign up with"
        loading={loading}
        oauthLoading={oauthLoading}
        onSelect={signUpWithOAuth}
      />
      <p className="text-center text-[11px] leading-relaxed text-muted-foreground">
        Member logins with an NJBs ID are issued by club admins.
      </p>
    </form>
  );
}
