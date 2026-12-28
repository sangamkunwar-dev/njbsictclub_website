import { useEffect, useState } from "react";
import QRCode from "qrcode";
import { BadgeCheck, Printer, QrCode } from "lucide-react";
import { Button } from "@/components/ui/button";
import { LOGO_URL } from "@/components/logo";
import { cn } from "@/lib/utils";
import { emailToUsername } from "@/lib/member-accounts";
import type { AppUser } from "@/components/auth-provider";

function formatDate(value: string | Date) {
  const date = value instanceof Date ? value : new Date(value);
  return Number.isNaN(date.getTime())
    ? "—"
    : date.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
}

export function JoiningReceipt({ user, className }: { user: AppUser; className?: string }) {
  const memberId = (user.memberId ?? "").toUpperCase();
  const username =
    user.username ??
    (user.email ? emailToUsername(user.email) : memberId.toLowerCase()) ??
    memberId.toLowerCase();
  const joined = new Date(user.createdAt);
  const joinedYear = Number.isNaN(joined.getTime()) ? "" : String(joined.getFullYear());
  const idTail = (memberId || user.id)
    .replace(/[^a-z0-9]/gi, "")
    .slice(-6)
    .toUpperCase();
  const receiptNo = `NJBS-JN-${joinedYear}-${idTail}`;
  const issuedLabel = formatDate(new Date());

  const [qrUrl, setQrUrl] = useState("");

  useEffect(() => {
    if (!memberId) return;
    let cancelled = false;
    QRCode.toDataURL(memberId, { margin: 0, width: 240 })
      .then((url) => {
        if (!cancelled) setQrUrl(url);
      })
      .catch(() => {
        if (!cancelled) setQrUrl("");
      });
    return () => {
      cancelled = true;
    };
  }, [memberId]);

  return (
    <section
      id="joining-receipt"
      aria-label={`Joining receipt for ${user.name}`}
      className={cn(
        "overflow-hidden rounded-2xl border border-border/70 bg-card text-card-foreground shadow-card",
        className,
      )}
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border/60 px-5 py-4 sm:px-6">
        <div className="flex min-w-0 items-center gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-black ring-1 ring-border/60">
            <img src={LOGO_URL} alt="" className="h-full w-full object-cover" />
          </span>
          <div className="min-w-0">
            <p className="font-display text-sm font-bold tracking-tight">ICT Club of NJBS</p>
            <p className="text-[10px] uppercase tracking-[0.18em] text-muted-foreground">
              Nawa Jyoti English Boarding School
            </p>
          </div>
        </div>
        <div className="text-left sm:text-right">
          <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-primary">
            Joining receipt
          </p>
          <p className="font-mono text-xs text-muted-foreground">{receiptNo}</p>
        </div>
      </div>

      <div className="grid sm:grid-cols-[minmax(0,1fr)_auto]">
        <div className="min-w-0 px-5 py-5 sm:px-6">
          <p className="text-[10px] uppercase tracking-[0.18em] text-muted-foreground">Member</p>
          <h2 className="font-display text-xl font-bold tracking-tight break-words sm:text-2xl">
            {user.name}
          </h2>
          <span className="mt-2 inline-flex items-center gap-1.5 rounded-full border border-success/30 bg-success/10 px-2.5 py-0.5 text-[11px] font-medium text-success">
            <BadgeCheck className="h-3.5 w-3.5" />
            Active member
          </span>

          <dl className="mt-5 grid gap-x-6 gap-y-3 border-t border-dashed border-border pt-4 sm:grid-cols-2">
            <div className="min-w-0">
              <dt className="text-[10px] uppercase tracking-[0.18em] text-muted-foreground">
                Member ID
              </dt>
              <dd className="font-mono text-sm font-semibold break-all">{memberId || "—"}</dd>
            </div>
            <div className="min-w-0">
              <dt className="text-[10px] uppercase tracking-[0.18em] text-muted-foreground">
                Username
              </dt>
              <dd className="font-mono text-sm break-all">{username}</dd>
            </div>
            <div>
              <dt className="text-[10px] uppercase tracking-[0.18em] text-muted-foreground">
                Joined on
              </dt>
              <dd className="text-sm font-medium">{formatDate(user.createdAt)}</dd>
            </div>
            <div>
              <dt className="text-[10px] uppercase tracking-[0.18em] text-muted-foreground">
                Receipt issued
              </dt>
              <dd className="text-sm font-medium">{issuedLabel}</dd>
            </div>
          </dl>

          <p className="mt-4 text-xs leading-relaxed text-muted-foreground">
            Official proof of membership in the ICT Club of NJBS. Scan this member pass at club
            meetings to check in.
          </p>
        </div>

        <div className="flex items-center justify-between gap-4 border-t border-dashed border-border px-5 py-5 sm:flex-col sm:justify-center sm:border-t-0 sm:border-l sm:px-6">
          {qrUrl ? (
            <img
              src={qrUrl}
              alt={`Member pass QR code for ${memberId || username}`}
              className="h-24 w-24 shrink-0 rounded-lg border border-border/60 bg-white p-1.5 sm:h-28 sm:w-28"
            />
          ) : (
            <div
              aria-hidden="true"
              className="h-24 w-24 shrink-0 rounded-lg border border-dashed border-border sm:h-28 sm:w-28"
            />
          )}
          <div className="text-right sm:text-center">
            <p className="inline-flex items-center gap-1.5 text-[10px] uppercase tracking-[0.2em] text-muted-foreground">
              <QrCode className="h-3 w-3" /> Member pass
            </p>
            <p className="mt-1 font-mono text-xs font-semibold break-all">{memberId}</p>
          </div>
        </div>
      </div>

      <div className="receipt-no-print flex flex-wrap items-center justify-between gap-3 border-t border-border/60 bg-surface/60 px-5 py-3 sm:px-6">
        <span className="text-[11px] text-muted-foreground">
          Signed in as <span className="font-mono">{username}</span>
        </span>
        <Button size="sm" variant="outline" onClick={() => window.print()}>
          <Printer className="mr-1.5 h-3.5 w-3.5" />
          Print receipt
        </Button>
      </div>
    </section>
  );
}
