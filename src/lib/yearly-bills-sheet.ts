import { strToU8, zipSync } from "fflate";
import type { AdminRecord } from "./store";

export type BillRecord = AdminRecord & { type: "bill" };

export const XLSX_MIME = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";

const MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

const BILL_STATUSES: Array<NonNullable<AdminRecord["status"]>> = [
  "paid",
  "pending",
  "submitted",
  "draft",
];

const XML_HEADER = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';

/* ---------- record helpers ---------- */

function pad2(value: number) {
  return String(value).padStart(2, "0");
}

function parseRecordDate(value: string): Date | null {
  const trimmed = value.trim();
  const dateOnly = /^(\d{4})-(\d{2})-(\d{2})/.exec(trimmed);
  if (dateOnly) {
    return new Date(Number(dateOnly[1]), Number(dateOnly[2]) - 1, Number(dateOnly[3]));
  }
  const parsed = new Date(trimmed);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

export function billYear(record: Pick<AdminRecord, "date">): number | null {
  const value = (record.date ?? "").trim();
  const match = /^(\d{4})/.exec(value);
  if (match) return Number(match[1]);
  return parseRecordDate(value)?.getFullYear() ?? null;
}

function billMonth(record: Pick<AdminRecord, "date">): number | null {
  const match = /^(\d{4})-(\d{1,2})/.exec((record.date ?? "").trim());
  if (match) return Number(match[2]) - 1;
  return parseRecordDate(record.date ?? "")?.getMonth() ?? null;
}

function formatDateOnly(value: string) {
  const parsed = parseRecordDate(value ?? "");
  if (!parsed) return value ?? "";
  return `${pad2(parsed.getDate())}/${pad2(parsed.getMonth() + 1)}/${parsed.getFullYear()}`;
}

function formatDateTime(value: string) {
  if (!value) return "";
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return value;
  return `${pad2(parsed.getDate())}/${pad2(parsed.getMonth() + 1)}/${parsed.getFullYear()} ${pad2(parsed.getHours())}:${pad2(parsed.getMinutes())}`;
}

function capitalize(value: string) {
  return value.charAt(0).toUpperCase() + value.slice(1);
}

function amountOf(bill: BillRecord) {
  return typeof bill.amount === "number" && Number.isFinite(bill.amount) ? bill.amount : 0;
}

/* ---------- public queries ---------- */

export function billsForYear(records: AdminRecord[], year: number): BillRecord[] {
  if (!Number.isFinite(year)) return [];
  return records
    .filter((record): record is BillRecord => record.type === "bill" && billYear(record) === year)
    .sort((a, b) => (a.date ?? "").localeCompare(b.date ?? "") || a.title.localeCompare(b.title));
}

export function billYears(records: AdminRecord[], currentYear = new Date().getFullYear()): number[] {
  const years = new Set<number>([currentYear]);
  for (const record of records) {
    if (record.type !== "bill") continue;
    const year = billYear(record);
    if (year) years.add(year);
  }
  return [...years].sort((a, b) => b - a);
}

export function latestBillYear(records: AdminRecord[]): number | null {
  let latest: number | null = null;
  for (const record of records) {
    if (record.type !== "bill") continue;
    const year = billYear(record);
    if (year && (latest === null || year > latest)) latest = year;
  }
  return latest;
}

/* ---------- xlsx cell / XML helpers ---------- */

const STYLE = {
  default: 0,
  title: 1,
  header: 2,
  text: 3,
  amount: 4,
  totalLabel: 5,
  totalAmount: 6,
  section: 7,
  note: 8,
} as const;

type StyledCell =
  | { kind: "text"; text: string; style: number }
  | { kind: "number"; value: number; style: number };

const text = (value: string, style: number = STYLE.text): StyledCell => ({
  kind: "text",
  text: value,
  style,
});
const number = (value: number, style: number = STYLE.text): StyledCell => ({
  kind: "number",
  value,
  style,
});
const amount = (value: number, style: number = STYLE.amount): StyledCell => ({
  kind: "number",
  value,
  style,
});

function escapeXml(value: string) {
  return value
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function columnLetter(index: number) {
  let n = index + 1;
  let label = "";
  while (n > 0) {
    const remainder = (n - 1) % 26;
    label = String.fromCharCode(65 + remainder) + label;
    n = Math.floor((n - 1) / 26);
  }
  return label;
}

function cellXml(ref: string, cell: StyledCell | null) {
  if (!cell) return "";
  if (cell.kind === "number") {
    const value = Number.isFinite(cell.value) ? cell.value : 0;
    return `<c r="${ref}" s="${cell.style}"><v>${value}</v></c>`;
  }
  return `<c r="${ref}" s="${cell.style}" t="inlineStr"><is><t xml:space="preserve">${escapeXml(cell.text)}</t></is></c>`;
}

type RowSpec = { cells: Array<StyledCell | null>; height?: number };

function renderSheet({
  rows,
  columns,
  freezeRows,
}: {
  rows: RowSpec[];
  columns: Array<{ width: number }>;
  freezeRows: number;
}) {
  const rowXml = rows
    .map((row, index) => {
      const rowNumber = index + 1;
      const cells = row.cells
        .map((cell, columnIndex) => cellXml(`${columnLetter(columnIndex)}${rowNumber}`, cell))
        .join("");
      const heightAttr = row.height
        ? ` ht="${row.height}" customHeight="1"`
        : "";
      return `<row r="${rowNumber}"${heightAttr}>${cells}</row>`;
    })
    .join("");

  const colsXml = columns
    .map(
      (column, index) =>
        `<col min="${index + 1}" max="${index + 1}" width="${column.width}" customWidth="1"/>`,
    )
    .join("");

  const lastCell = `${columnLetter(columns.length - 1)}${rows.length}`;
  const pane =
    freezeRows > 0
      ? `<pane ySplit="${freezeRows}" topLeftCell="A${freezeRows + 1}" activePane="bottomLeft" state="frozen"/>`
      : "";

  return (
    XML_HEADER +
    `<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">` +
    `<dimension ref="A1:${lastCell}"/>` +
    `<sheetViews><sheetView workbookViewId="0">${pane}</sheetView></sheetViews>` +
    `<sheetFormatPr defaultRowHeight="16"/>` +
    `<cols>${colsXml}</cols>` +
    `<sheetData>${rowXml}</sheetData>` +
    `<pageMargins left="0.4" right="0.4" top="0.5" bottom="0.5" header="0.3" footer="0.3"/>` +
    `</worksheet>`
  );
}

/* ---------- static workbook parts ---------- */

const STYLES_XML =
  XML_HEADER +
  `<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">` +
  `<numFmts count="1"><numFmt numFmtId="164" formatCode="#,##0.00"/></numFmts>` +
  `<fonts count="5">` +
  `<font><sz val="11"/><name val="Calibri"/></font>` +
  `<font><b/><sz val="14"/><name val="Calibri"/></font>` +
  `<font><b/><color rgb="FFFFFFFF"/><sz val="11"/><name val="Calibri"/></font>` +
  `<font><b/><sz val="11"/><name val="Calibri"/></font>` +
  `<font><i/><sz val="10"/><color rgb="FF64748B"/><name val="Calibri"/></font>` +
  `</fonts>` +
  `<fills count="4">` +
  `<fill><patternFill patternType="none"/></fill>` +
  `<fill><patternFill patternType="gray125"/></fill>` +
  `<fill><patternFill patternType="solid"><fgColor rgb="FF0F172A"/><bgColor indexed="64"/></patternFill></fill>` +
  `<fill><patternFill patternType="solid"><fgColor rgb="FFE2E8F0"/><bgColor indexed="64"/></patternFill></fill>` +
  `</fills>` +
  `<borders count="2">` +
  `<border><left/><right/><top/><bottom/><diagonal/></border>` +
  `<border><left style="thin"><color rgb="FFCBD5E1"/></left><right style="thin"><color rgb="FFCBD5E1"/></right><top style="thin"><color rgb="FFCBD5E1"/></top><bottom style="thin"><color rgb="FFCBD5E1"/></bottom><diagonal/></border>` +
  `</borders>` +
  `<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>` +
  `<cellXfs count="9">` +
  `<xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>` +
  `<xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1" applyAlignment="1"><alignment vertical="center"/></xf>` +
  `<xf numFmtId="0" fontId="2" fillId="2" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment vertical="center" wrapText="1"/></xf>` +
  `<xf numFmtId="0" fontId="0" fillId="0" borderId="1" xfId="0" applyBorder="1" applyAlignment="1"><alignment vertical="top" wrapText="1"/></xf>` +
  `<xf numFmtId="164" fontId="0" fillId="0" borderId="1" xfId="0" applyNumberFormat="1" applyBorder="1" applyAlignment="1"><alignment vertical="top" horizontal="right"/></xf>` +
  `<xf numFmtId="0" fontId="3" fillId="3" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment vertical="center"/></xf>` +
  `<xf numFmtId="164" fontId="3" fillId="3" borderId="1" xfId="0" applyNumberFormat="1" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment vertical="center" horizontal="right"/></xf>` +
  `<xf numFmtId="0" fontId="3" fillId="0" borderId="0" xfId="0" applyFont="1"/>` +
  `<xf numFmtId="0" fontId="4" fillId="0" borderId="0" xfId="0" applyFont="1"/>` +
  `</cellXfs>` +
  `</styleSheet>`;

function buildWorkbookXml(billSheetName: string) {
  return (
    XML_HEADER +
    `<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">` +
    `<sheets>` +
    `<sheet name="${escapeXml(billSheetName)}" sheetId="1" r:id="rId1"/>` +
    `<sheet name="Monthly summary" sheetId="2" r:id="rId2"/>` +
    `</sheets>` +
    `</workbook>`
  );
}

const WORKBOOK_RELS_XML =
  XML_HEADER +
  `<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">` +
  `<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/>` +
  `<Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet2.xml"/>` +
  `<Relationship Id="rId3" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>` +
  `</Relationships>`;

const ROOT_RELS_XML =
  XML_HEADER +
  `<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">` +
  `<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>` +
  `</Relationships>`;

const CONTENT_TYPES_XML =
  XML_HEADER +
  `<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">` +
  `<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>` +
  `<Default Extension="xml" ContentType="application/xml"/>` +
  `<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>` +
  `<Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>` +
  `<Override PartName="/xl/worksheets/sheet2.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>` +
  `<Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>` +
  `</Types>`;

/* ---------- workbook builder ---------- */

function buildBillsSheet(bills: BillRecord[], year: number, generatedAt: Date) {
  const totalAmount = bills.reduce((sum, bill) => sum + amountOf(bill), 0);

  const rows: RowSpec[] = [];
  rows.push({ cells: [text(`ICT Club of NJBS — Bills ${year}`, STYLE.title)], height: 24 });
  rows.push({
    cells: [
      text(
        `Generated ${formatDateTime(generatedAt.toISOString())} · ${bills.length} bill${bills.length === 1 ? "" : "s"} · Total ${totalAmount.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
        STYLE.note,
      ),
    ],
  });
  rows.push({ cells: [] });
  rows.push({
    cells: [
      "Date",
      "Title",
      "Status",
      "Amount",
      "Details",
      "Attachment",
      "Attachment link",
      "Created at",
    ].map((label) => text(label, STYLE.header)),
    height: 20,
  });

  for (const bill of bills) {
    rows.push({
      cells: [
        text(formatDateOnly(bill.date)),
        text(bill.title),
        text(bill.status ? capitalize(bill.status) : ""),
        typeof bill.amount === "number" && Number.isFinite(bill.amount)
          ? amount(bill.amount)
          : text(""),
        text(bill.description ?? ""),
        text(bill.attachment?.name ?? ""),
        text(bill.attachment?.url ?? ""),
        text(formatDateTime(bill.createdAt)),
      ],
    });
  }

  rows.push({
    cells: [
      text("Total", STYLE.totalLabel),
      text("", STYLE.totalLabel),
      text("", STYLE.totalLabel),
      amount(totalAmount, STYLE.totalAmount),
      text("", STYLE.totalLabel),
      text("", STYLE.totalLabel),
      text("", STYLE.totalLabel),
      text("", STYLE.totalLabel),
    ],
  });

  rows.push({ cells: [] });
  rows.push({ cells: [text("Summary by status", STYLE.section)] });
  rows.push({
    cells: ["Status", "Bills", "Total amount"].map((label) => text(label, STYLE.header)),
  });

  const statusGroups: Array<{ label: string; count: number; total: number }> = [];
  for (const status of BILL_STATUSES) {
    const group = bills.filter((bill) => bill.status === status);
    if (group.length === 0) continue;
    statusGroups.push({
      label: capitalize(status),
      count: group.length,
      total: group.reduce((sum, bill) => sum + amountOf(bill), 0),
    });
  }
  const noStatus = bills.filter((bill) => !bill.status);
  if (noStatus.length > 0) {
    statusGroups.push({
      label: "No status",
      count: noStatus.length,
      total: noStatus.reduce((sum, bill) => sum + amountOf(bill), 0),
    });
  }

  for (const group of statusGroups) {
    rows.push({
      cells: [text(group.label), number(group.count), amount(group.total)],
    });
  }

  const groupTotal = statusGroups.reduce((sum, group) => sum + group.total, 0);
  rows.push({
    cells: [
      text("Total", STYLE.totalLabel),
      number(bills.length, STYLE.totalLabel),
      amount(groupTotal, STYLE.totalAmount),
    ],
  });

  return renderSheet({
    rows,
    columns: [
      { width: 13 },
      { width: 32 },
      { width: 12 },
      { width: 14 },
      { width: 48 },
      { width: 24 },
      { width: 46 },
      { width: 20 },
    ],
    freezeRows: 4,
  });
}

function buildMonthlySheet(bills: BillRecord[], year: number) {
  const rows: RowSpec[] = [];
  rows.push({ cells: [text(`Monthly summary — ${year}`, STYLE.title)], height: 24 });
  rows.push({ cells: [text("Bills grouped by month, including paid and unpaid totals.", STYLE.note)] });
  rows.push({ cells: [] });
  rows.push({
    cells: ["Month", "Bills", "Total amount", "Paid", "Unpaid"].map((label) =>
      text(label, STYLE.header),
    ),
    height: 20,
  });

  const monthly = MONTHS.map((name, index) => {
    const group = bills.filter((bill) => billMonth(bill) === index);
    const total = group.reduce((sum, bill) => sum + amountOf(bill), 0);
    const paid = group
      .filter((bill) => bill.status === "paid")
      .reduce((sum, bill) => sum + amountOf(bill), 0);
    return { name, count: group.length, total, paid, unpaid: total - paid };
  });

  for (const month of monthly) {
    rows.push({
      cells: [
        text(month.name),
        number(month.count),
        amount(month.total),
        amount(month.paid),
        amount(month.unpaid),
      ],
    });
  }

  const totals = monthly.reduce(
    (acc, month) => ({
      count: acc.count + month.count,
      total: acc.total + month.total,
      paid: acc.paid + month.paid,
      unpaid: acc.unpaid + month.unpaid,
    }),
    { count: 0, total: 0, paid: 0, unpaid: 0 },
  );

  rows.push({
    cells: [
      text("Total", STYLE.totalLabel),
      number(totals.count, STYLE.totalLabel),
      amount(totals.total, STYLE.totalAmount),
      amount(totals.paid, STYLE.totalAmount),
      amount(totals.unpaid, STYLE.totalAmount),
    ],
  });

  return renderSheet({
    rows,
    columns: [{ width: 14 }, { width: 10 }, { width: 16 }, { width: 16 }, { width: 16 }],
    freezeRows: 4,
  });
}

export interface YearlyBillsSheet {
  blob: Blob;
  filename: string;
  count: number;
  total: number;
}

export function buildYearlyBillsSheet(
  records: AdminRecord[],
  year: number,
  generatedAt: Date = new Date(),
): YearlyBillsSheet {
  const bills = billsForYear(records, year);
  const total = bills.reduce((sum, bill) => sum + amountOf(bill), 0);

  const files: Record<string, Uint8Array> = {
    "[Content_Types].xml": strToU8(CONTENT_TYPES_XML),
    "_rels/.rels": strToU8(ROOT_RELS_XML),
    "xl/workbook.xml": strToU8(buildWorkbookXml(`Bills ${year}`)),
    "xl/_rels/workbook.xml.rels": strToU8(WORKBOOK_RELS_XML),
    "xl/styles.xml": strToU8(STYLES_XML),
    "xl/worksheets/sheet1.xml": strToU8(buildBillsSheet(bills, year, generatedAt)),
    "xl/worksheets/sheet2.xml": strToU8(buildMonthlySheet(bills, year)),
  };

  const zipped = zipSync(files, { level: 6 });

  return {
    blob: new Blob([new Uint8Array(zipped)], { type: XLSX_MIME }),
    filename: `njbs-ict-club-bills-${year}.xlsx`,
    count: bills.length,
    total,
  };
}

export function downloadYearlyBillsSheet(records: AdminRecord[], year: number): YearlyBillsSheet {
  const sheet = buildYearlyBillsSheet(records, year);
  const url = URL.createObjectURL(sheet.blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = sheet.filename;
  link.rel = "noopener";
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  return sheet;
}
