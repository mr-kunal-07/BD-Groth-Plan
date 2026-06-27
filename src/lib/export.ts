import * as XLSX from "xlsx";
import { STATUS_LABEL, SEVERITY_LABEL } from "./constants";

export type SubmissionRow = {
  id: string;
  full_name: string;
  mobile_number: string;
  startup_name: string;
  linkedin_url: string;
  status: string;
  created_at: string;
  problems?: { category: string; title: string; severity: string; description: string }[];
};

function flatten(rows: SubmissionRow[]) {
  return rows.map((r) => ({
    "Submission Date": new Date(r.created_at).toLocaleString(),
    "Founder Name": r.full_name,
    "Startup Name": r.startup_name,
    "Phone Number": r.mobile_number,
    LinkedIn: r.linkedin_url,
    Status: STATUS_LABEL[r.status as keyof typeof STATUS_LABEL] ?? r.status,
    "Number of Problems": r.problems?.length ?? 0,
    Problems:
      r.problems
        ?.map(
          (p) =>
            `[${SEVERITY_LABEL[p.severity as keyof typeof SEVERITY_LABEL] ?? p.severity}] ${p.category} — ${p.title}`,
        )
        .join(" | ") ?? "",
  }));
}

export function exportCSV(rows: SubmissionRow[], filename = "submissions.csv") {
  const flat = flatten(rows);
  if (!flat.length) return;
  const headers = Object.keys(flat[0]);
  const csv = [
    headers.join(","),
    ...flat.map((r) =>
      headers
        .map((h) => {
          const v = String((r as Record<string, unknown>)[h] ?? "").replace(/"/g, '""');
          return `"${v}"`;
        })
        .join(","),
    ),
  ].join("\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  download(blob, filename);
}

export function exportXLSX(rows: SubmissionRow[], filename = "submissions.xlsx") {
  const flat = flatten(rows);
  const ws = XLSX.utils.json_to_sheet(flat);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, "Submissions");
  XLSX.writeFile(wb, filename);
}

function download(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  URL.revokeObjectURL(url);
}
