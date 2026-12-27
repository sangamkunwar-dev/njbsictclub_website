import { useMemo, useState } from "react";
import { Download, FileSpreadsheet } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { AdminRecord } from "@/lib/store";
import {
  billYears,
  billsForYear,
  downloadYearlyBillsSheet,
  latestBillYear,
} from "@/lib/yearly-bills-sheet";

export function YearlyBillsSheet({
  records,
  currentYear = new Date().getFullYear(),
}: {
  records: AdminRecord[];
  currentYear?: number;
}) {
  const years = useMemo(() => billYears(records, currentYear), [records, currentYear]);
  const [pickedYear, setPickedYear] = useState<string | null>(null);
  const defaultYear = useMemo(() => {
    const latest = latestBillYear(records);
    return latest ?? currentYear;
  }, [records, currentYear]);
  const year = pickedYear ?? String(defaultYear);

  const bills = useMemo(() => billsForYear(records, Number(year)), [records, year]);
  const total = useMemo(
    () =>
      bills.reduce(
        (sum, bill) => sum + (typeof bill.amount === "number" ? bill.amount : 0),
        0,
      ),
    [bills],
  );

  const handleDownload = () => {
    if (bills.length === 0) {
      toast.error(`No bills recorded in ${year}`);
      return;
    }
    try {
      const sheet = downloadYearlyBillsSheet(records, Number(year));
      toast.success(`Downloaded ${sheet.count} bill${sheet.count === 1 ? "" : "s"} from ${year}`);
    } catch {
      toast.error("Could not create the sheet");
    }
  };

  return (
    <section
      aria-label="Yearly bill sheet"
      className="mb-5 rounded-xl border border-border/70 bg-muted/30 p-4"
    >
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex min-w-0 items-start gap-3">
          <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
            <FileSpreadsheet className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <h3 className="font-medium">Yearly bill sheet</h3>
            <p className="mt-0.5 text-sm text-muted-foreground">
              Download every bill from one year as an Excel sheet (.xlsx), with totals and a
              monthly summary.
            </p>
            <p className="mt-2 text-xs text-muted-foreground" aria-live="polite">
              {bills.length === 0
                ? `No bills recorded in ${year}.`
                : `${bills.length} bill${bills.length === 1 ? "" : "s"} in ${year} · Total ${total.toLocaleString()}`}
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Select value={year} onValueChange={setPickedYear}>
            <SelectTrigger className="w-28" aria-label="Bill year">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {years.map((option) => (
                <SelectItem key={option} value={String(option)}>
                  {option}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Button size="sm" onClick={handleDownload} disabled={bills.length === 0}>
            <Download className="mr-1.5 h-4 w-4" />
            Download sheet
          </Button>
        </div>
      </div>
    </section>
  );
}
