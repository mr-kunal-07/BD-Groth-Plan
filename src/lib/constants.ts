export const CATEGORIES = [
  "Business",
  "Operations",
  "Finance",
  "Marketing",
  "Sales",
  "Strategy",
  "Branding",
  "Product Development",
  "Customer Acquisition",
  "Customer Retention",
  "Team Management",
  "Leadership",
  "Technology",
  "AI & Automation",
  "Fundraising",
  "Legal",
  "Compliance",
  "Other",
] as const;

export type Category = (typeof CATEGORIES)[number];

export const SEVERITIES = ["low", "medium", "high", "critical"] as const;
export type Severity = (typeof SEVERITIES)[number];

export const SEVERITY_LABEL: Record<Severity, string> = {
  low: "Low",
  medium: "Medium",
  high: "High",
  critical: "Critical",
};

export const STATUSES = ["new", "in_review", "contacted", "resolved", "archived"] as const;
export type Status = (typeof STATUSES)[number];

export const STATUS_LABEL: Record<Status, string> = {
  new: "New",
  in_review: "In Review",
  contacted: "Contacted",
  resolved: "Resolved",
  archived: "Archived",
};
