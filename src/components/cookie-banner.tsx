import { useEffect, useState } from "react";
import { Cookie, X, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";

const KEY = "ict-cookie-consent";

export function CookieBanner() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;
    if (!localStorage.getItem(KEY)) setVisible(true);
  }, []);

  const decide = (choice: "accepted" | "rejected") => {
    localStorage.setItem(KEY, choice);
    window.dispatchEvent(
      new CustomEvent("njbs:cookie-consent", { detail: { analytics: choice === "accepted" } }),
    );
    setVisible(false);
  };

  if (!visible) return null;

  return (
    <div className="fixed inset-x-0 bottom-0 z-[60] p-2 sm:p-3 md:p-5 pointer-events-none">
      <div className="pointer-events-auto mx-auto max-w-4xl rounded-2xl sm:rounded-3xl border border-border/60 bg-card/95 p-3 sm:p-4 shadow-elegant backdrop-blur-xl md:p-5 flex flex-col md:flex-row md:items-center gap-3 md:gap-4">
        <div className="flex items-start gap-2.5 sm:gap-3 flex-1">
          <div className="flex h-8 w-8 sm:h-9 sm:w-9 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
            <ShieldCheck className="h-4 w-4" />
          </div>
          <div className="min-w-0 text-xs sm:text-sm">
            <p className="font-semibold tracking-tight">Your privacy, your choice</p>
            <p className="mt-0.5 sm:mt-1 text-[11px] leading-4 sm:text-xs sm:leading-5 text-muted-foreground">
              We use essential storage to keep NJBS ICT Club secure and working. Choose Accept to
              enable privacy-respecting usage analytics and improve the experience, or Reject to
              keep analytics off.
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2 justify-end shrink-0">
          <Button variant="outline" size="sm" className="h-8 px-2.5 text-xs sm:h-8" onClick={() => decide("rejected")}>
            Reject
          </Button>
          <Button
            size="sm"
            onClick={() => decide("accepted")}
            className="h-8 px-2.5 text-xs sm:h-8 bg-gradient-primary"
          >
            Accept
          </Button>
          <button
            onClick={() => decide("rejected")}
            aria-label="Close"
            className="ml-1 text-muted-foreground hover:text-foreground md:hidden"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
