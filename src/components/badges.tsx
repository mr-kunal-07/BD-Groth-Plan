import { cn } from "@/lib/utils";
import type { Severity } from "@/lib/constants";
import { SEVERITY_LABEL } from "@/lib/constants";

const styles: Record<Severity, string> = {
  low: "bg-emerald-500/10 text-emerald-700 border-emerald-500/30 dark:text-emerald-300",
  medium: "bg-amber-500/10 text-amber-700 border-amber-500/30 dark:text-amber-300",
  high: "bg-orange-500/10 text-orange-700 border-orange-500/30 dark:text-orange-300",
  critical: "bg-red-500/10 text-red-700 border-red-500/30 dark:text-red-300",
};

export function SeverityChip({ value, className }: { value: Severity; className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium",
        styles[value],
        className,
      )}
    >
      <span className="size-1.5 rounded-full bg-current" />
      {SEVERITY_LABEL[value]}
    </span>
  );
}

const statusStyles: Record<string, string> = {
  new: "bg-blue-500/10 text-blue-700 border-blue-500/30 dark:text-blue-300",
  in_review: "bg-purple-500/10 text-purple-700 border-purple-500/30 dark:text-purple-300",
  contacted: "bg-amber-500/10 text-amber-700 border-amber-500/30 dark:text-amber-300",
  resolved: "bg-emerald-500/10 text-emerald-700 border-emerald-500/30 dark:text-emerald-300",
  archived: "bg-muted text-muted-foreground border-border",
};

import { STATUS_LABEL, type Status } from "@/lib/constants";
export function StatusBadge({ value, className }: { value: Status; className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium",
        statusStyles[value],
        className,
      )}
    >
      {STATUS_LABEL[value]}
    </span>
  );
}
