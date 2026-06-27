import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  AlertTriangle,
  CalendarDays,
  Download,
  Filter,
  Inbox,
  Loader2,
  MoreHorizontal,
  Search,
  Trash2,
  Users,
} from "lucide-react";
import { toast } from "sonner";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { SeverityChip, StatusBadge } from "@/components/badges";
import { supabase } from "@/integrations/supabase/client";
import { CATEGORIES, SEVERITIES, STATUSES, STATUS_LABEL, type Status } from "@/lib/constants";
import { exportCSV, exportXLSX } from "@/lib/export";

export const Route = createFileRoute("/_authenticated/admin/")({
  component: AdminDashboard,
});

type Submission = {
  id: string;
  full_name: string;
  mobile_number: string;
  startup_name: string;
  linkedin_url: string;
  status: Status;
  created_at: string;
  updated_at: string;
  problems: { id: string; category: string; title: string; severity: string; description: string }[];
};

function AdminDashboard() {
  const qc = useQueryClient();
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [categoryFilter, setCategoryFilter] = useState<string>("all");
  const [severityFilter, setSeverityFilter] = useState<string>("all");
  const [sortBy, setSortBy] = useState<"created_at" | "full_name" | "startup_name">("created_at");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("desc");
  const [page, setPage] = useState(1);
  const pageSize = 10;

  const { data, isLoading } = useQuery({
    queryKey: ["submissions"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("submissions")
        .select("*, problems(*)")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data as Submission[];
    },
  });

  const submissions = data ?? [];

  const stats = useMemo(() => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const month = new Date();
    month.setDate(1);
    month.setHours(0, 0, 0, 0);
    let totalProblems = 0;
    let critical = 0;
    let todayCount = 0;
    let monthCount = 0;
    for (const s of submissions) {
      totalProblems += s.problems?.length ?? 0;
      for (const p of s.problems ?? []) if (p.severity === "critical") critical++;
      const d = new Date(s.created_at);
      if (d >= today) todayCount++;
      if (d >= month) monthCount++;
    }
    return {
      total: submissions.length,
      totalProblems,
      critical,
      today: todayCount,
      month: monthCount,
    };
  }, [submissions]);

  const charts = useMemo(() => {
    const byCategory: Record<string, number> = {};
    const bySeverity: Record<string, number> = { low: 0, medium: 0, high: 0, critical: 0 };
    const byDay: Record<string, number> = {};
    for (const s of submissions) {
      const d = new Date(s.created_at).toISOString().slice(0, 10);
      byDay[d] = (byDay[d] ?? 0) + 1;
      for (const p of s.problems ?? []) {
        byCategory[p.category] = (byCategory[p.category] ?? 0) + 1;
        bySeverity[p.severity] = (bySeverity[p.severity] ?? 0) + 1;
      }
    }
    const last14 = Array.from({ length: 14 }, (_, i) => {
      const d = new Date();
      d.setDate(d.getDate() - (13 - i));
      const key = d.toISOString().slice(0, 10);
      return { date: key.slice(5), value: byDay[key] ?? 0 };
    });
    const catData = Object.entries(byCategory)
      .map(([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value);
    const sevData = (["low", "medium", "high", "critical"] as const).map((k) => ({
      name: k,
      value: bySeverity[k] ?? 0,
    }));
    return { catData, sevData, last14, topCats: catData.slice(0, 5) };
  }, [submissions]);

  const filtered = useMemo(() => {
    let rows = submissions;
    if (search) {
      const q = search.toLowerCase();
      rows = rows.filter(
        (r) =>
          r.full_name.toLowerCase().includes(q) ||
          r.startup_name.toLowerCase().includes(q) ||
          r.mobile_number.toLowerCase().includes(q) ||
          r.linkedin_url.toLowerCase().includes(q) ||
          r.problems?.some((p) =>
            (p.title + " " + p.category + " " + p.description).toLowerCase().includes(q),
          ),
      );
    }
    if (statusFilter !== "all") rows = rows.filter((r) => r.status === statusFilter);
    if (categoryFilter !== "all")
      rows = rows.filter((r) => r.problems?.some((p) => p.category === categoryFilter));
    if (severityFilter !== "all")
      rows = rows.filter((r) => r.problems?.some((p) => p.severity === severityFilter));
    rows = [...rows].sort((a, b) => {
      const av = a[sortBy] as string;
      const bv = b[sortBy] as string;
      const cmp = av < bv ? -1 : av > bv ? 1 : 0;
      return sortDir === "asc" ? cmp : -cmp;
    });
    return rows;
  }, [submissions, search, statusFilter, categoryFilter, severityFilter, sortBy, sortDir]);

  const paged = filtered.slice((page - 1) * pageSize, page * pageSize);
  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));

  const updateStatus = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: Status }) => {
      const { error } = await supabase.from("submissions").update({ status }).eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Status updated");
      qc.invalidateQueries({ queryKey: ["submissions"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const remove = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("submissions").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Submission deleted");
      qc.invalidateQueries({ queryKey: ["submissions"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const recent = submissions.slice(0, 5);

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Dashboard</h1>
        <p className="text-sm text-muted-foreground">Overview of all startup assessments.</p>
      </div>

      {/* Stat cards */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        <StatCard label="Total Submissions" value={stats.total} icon={Users} loading={isLoading} />
        <StatCard label="Total Problems" value={stats.totalProblems} icon={Inbox} loading={isLoading} />
        <StatCard
          label="Critical Problems"
          value={stats.critical}
          icon={AlertTriangle}
          loading={isLoading}
          accent="destructive"
        />
        <StatCard label="Today" value={stats.today} icon={CalendarDays} loading={isLoading} />
        <StatCard label="This Month" value={stats.month} icon={CalendarDays} loading={isLoading} />
      </div>

      {/* Charts */}
      <div className="grid gap-4 lg:grid-cols-3">
        <ChartCard title="Daily Submissions (14d)">
          <ResponsiveContainer width="100%" height={220}>
            <LineChart data={charts.last14}>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" opacity={0.3} />
              <XAxis dataKey="date" fontSize={11} />
              <YAxis fontSize={11} allowDecimals={false} />
              <Tooltip />
              <Line type="monotone" dataKey="value" stroke="var(--primary)" strokeWidth={2} dot={false} />
            </LineChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard title="Severity Distribution">
          <ResponsiveContainer width="100%" height={220}>
            <PieChart>
              <Pie data={charts.sevData} dataKey="value" nameKey="name" innerRadius={45} outerRadius={80}>
                {charts.sevData.map((_, i) => (
                  <Cell key={i} fill={["#10b981", "#f59e0b", "#f97316", "#ef4444"][i]} />
                ))}
              </Pie>
              <Legend />
              <Tooltip />
            </PieChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard title="Top Categories">
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={charts.topCats} layout="vertical">
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" opacity={0.3} />
              <XAxis type="number" fontSize={11} allowDecimals={false} />
              <YAxis type="category" dataKey="name" fontSize={11} width={110} />
              <Tooltip />
              <Bar dataKey="value" fill="var(--primary)" radius={[0, 4, 4, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>
      </div>

      <ChartCard title="Problems by Category">
        <ResponsiveContainer width="100%" height={260}>
          <BarChart data={charts.catData}>
            <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" opacity={0.3} />
            <XAxis dataKey="name" fontSize={10} angle={-25} textAnchor="end" height={70} />
            <YAxis fontSize={11} allowDecimals={false} />
            <Tooltip />
            <Bar dataKey="value" fill="var(--primary)" radius={[4, 4, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </ChartCard>

      {/* Recent */}
      <div className="rounded-2xl border bg-card p-5 shadow-card">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="font-semibold">Recent Submissions</h2>
        </div>
        {isLoading ? (
          <div className="space-y-2">
            {Array.from({ length: 3 }).map((_, i) => (
              <Skeleton key={i} className="h-12 w-full" />
            ))}
          </div>
        ) : recent.length === 0 ? (
          <EmptyState />
        ) : (
          <ul className="divide-y">
            {recent.map((s) => (
              <li key={s.id} className="flex items-center justify-between gap-3 py-3">
                <Link
                  to="/admin/submissions/$id"
                  params={{ id: s.id }}
                  className="flex-1 min-w-0"
                >
                  <div className="truncate font-medium">{s.startup_name}</div>
                  <div className="truncate text-xs text-muted-foreground">
                    {s.full_name} • {s.problems?.length ?? 0} problems
                  </div>
                </Link>
                <StatusBadge value={s.status} />
                <span className="hidden text-xs text-muted-foreground sm:inline">
                  {new Date(s.created_at).toLocaleDateString()}
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* Submission table */}
      <div className="rounded-2xl border bg-card shadow-card">
        <div className="flex flex-wrap items-center gap-2 border-b p-4">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="Search submissions..."
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              className="pl-9"
            />
          </div>
          <Select value={statusFilter} onValueChange={(v) => { setStatusFilter(v); setPage(1); }}>
            <SelectTrigger className="w-[140px]">
              <Filter className="mr-1 size-3.5" />
              <SelectValue placeholder="Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All statuses</SelectItem>
              {STATUSES.map((s) => (
                <SelectItem key={s} value={s}>{STATUS_LABEL[s]}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={categoryFilter} onValueChange={(v) => { setCategoryFilter(v); setPage(1); }}>
            <SelectTrigger className="w-[160px]">
              <SelectValue placeholder="Category" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All categories</SelectItem>
              {CATEGORIES.map((c) => (
                <SelectItem key={c} value={c}>{c}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={severityFilter} onValueChange={(v) => { setSeverityFilter(v); setPage(1); }}>
            <SelectTrigger className="w-[140px]">
              <SelectValue placeholder="Severity" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All severities</SelectItem>
              {SEVERITIES.map((s) => (
                <SelectItem key={s} value={s} className="capitalize">{s}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" size="sm">
                <Download className="mr-1 size-4" /> Export
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onClick={() => exportCSV(filtered, "submissions-filtered.csv")}>
                CSV (filtered)
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => exportXLSX(filtered, "submissions-filtered.xlsx")}>
                Excel (filtered)
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => exportCSV(submissions, "submissions-all.csv")}>
                CSV (all)
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => exportXLSX(submissions, "submissions-all.xlsx")}>
                Excel (all)
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>

        <div className="overflow-x-auto">
          <Table>
            <TableHeader className="sticky top-0 bg-card">
              <TableRow>
                <SortHeader label="Date" sortKey="created_at" current={sortBy} dir={sortDir} onSort={(k, d) => { setSortBy(k); setSortDir(d); }} />
                <SortHeader label="Founder" sortKey="full_name" current={sortBy} dir={sortDir} onSort={(k, d) => { setSortBy(k); setSortDir(d); }} />
                <SortHeader label="Startup" sortKey="startup_name" current={sortBy} dir={sortDir} onSort={(k, d) => { setSortBy(k); setSortDir(d); }} />
                <TableHead>Phone</TableHead>
                <TableHead>LinkedIn</TableHead>
                <TableHead className="text-center">Problems</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                Array.from({ length: 5 }).map((_, i) => (
                  <TableRow key={i}>
                    {Array.from({ length: 8 }).map((__, j) => (
                      <TableCell key={j}><Skeleton className="h-4 w-full" /></TableCell>
                    ))}
                  </TableRow>
                ))
              ) : paged.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={8}><EmptyState /></TableCell>
                </TableRow>
              ) : (
                paged.map((s) => (
                  <TableRow key={s.id}>
                    <TableCell className="whitespace-nowrap text-sm">
                      {new Date(s.created_at).toLocaleDateString()}
                    </TableCell>
                    <TableCell className="font-medium">{s.full_name}</TableCell>
                    <TableCell>{s.startup_name}</TableCell>
                    <TableCell className="text-sm text-muted-foreground">{s.mobile_number}</TableCell>
                    <TableCell className="max-w-[160px] truncate text-sm">
                      <a href={s.linkedin_url} target="_blank" rel="noreferrer" className="text-primary hover:underline">
                        Profile
                      </a>
                    </TableCell>
                    <TableCell className="text-center text-sm">{s.problems?.length ?? 0}</TableCell>
                    <TableCell>
                      <Select
                        value={s.status}
                        onValueChange={(v) => updateStatus.mutate({ id: s.id, status: v as Status })}
                      >
                        <SelectTrigger className="h-8 w-[130px]">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {STATUSES.map((st) => (
                            <SelectItem key={st} value={st}>{STATUS_LABEL[st]}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </TableCell>
                    <TableCell className="text-right">
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="icon">
                            <MoreHorizontal className="size-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem asChild>
                            <Link to="/admin/submissions/$id" params={{ id: s.id }}>View</Link>
                          </DropdownMenuItem>
                          <DropdownMenuItem asChild>
                            <Link to="/admin/submissions/$id" params={{ id: s.id }}>Edit</Link>
                          </DropdownMenuItem>
                          <AlertDialog>
                            <AlertDialogTrigger asChild>
                              <DropdownMenuItem onSelect={(e) => e.preventDefault()} className="text-destructive">
                                <Trash2 className="mr-2 size-4" /> Delete
                              </DropdownMenuItem>
                            </AlertDialogTrigger>
                            <AlertDialogContent>
                              <AlertDialogHeader>
                                <AlertDialogTitle>Delete submission?</AlertDialogTitle>
                                <AlertDialogDescription>
                                  This permanently removes the submission and all its problems.
                                </AlertDialogDescription>
                              </AlertDialogHeader>
                              <AlertDialogFooter>
                                <AlertDialogCancel>Cancel</AlertDialogCancel>
                                <AlertDialogAction onClick={() => remove.mutate(s.id)}>
                                  Delete
                                </AlertDialogAction>
                              </AlertDialogFooter>
                            </AlertDialogContent>
                          </AlertDialog>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>

        <div className="flex items-center justify-between gap-2 border-t p-3 text-sm">
          <span className="text-muted-foreground">
            {filtered.length} result{filtered.length === 1 ? "" : "s"}
          </span>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" disabled={page === 1} onClick={() => setPage((p) => p - 1)}>
              Previous
            </Button>
            <span className="text-xs text-muted-foreground">
              Page {page} of {totalPages}
            </span>
            <Button variant="outline" size="sm" disabled={page >= totalPages} onClick={() => setPage((p) => p + 1)}>
              Next
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}

function StatCard({
  label,
  value,
  icon: Icon,
  loading,
  accent,
}: {
  label: string;
  value: number;
  icon: React.ComponentType<{ className?: string }>;
  loading?: boolean;
  accent?: "destructive";
}) {
  return (
    <div className="rounded-2xl border bg-card p-5 shadow-card">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-xs font-medium text-muted-foreground">{label}</p>
          {loading ? (
            <Skeleton className="mt-2 h-7 w-16" />
          ) : (
            <p className="mt-1 text-2xl font-semibold tracking-tight">{value}</p>
          )}
        </div>
        <div
          className={
            accent === "destructive"
              ? "flex size-9 items-center justify-center rounded-lg bg-destructive/10 text-destructive"
              : "flex size-9 items-center justify-center rounded-lg bg-accent text-accent-foreground"
          }
        >
          <Icon className="size-4" />
        </div>
      </div>
    </div>
  );
}

function ChartCard({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="rounded-2xl border bg-card p-5 shadow-card">
      <h2 className="mb-3 text-sm font-semibold">{title}</h2>
      {children}
    </div>
  );
}

function EmptyState() {
  return (
    <div className="flex flex-col items-center justify-center gap-2 py-10 text-center">
      <Inbox className="size-8 text-muted-foreground" />
      <p className="text-sm text-muted-foreground">No submissions match your filters.</p>
    </div>
  );
}

function SortHeader({
  label,
  sortKey,
  current,
  dir,
  onSort,
}: {
  label: string;
  sortKey: "created_at" | "full_name" | "startup_name";
  current: string;
  dir: "asc" | "desc";
  onSort: (k: "created_at" | "full_name" | "startup_name", d: "asc" | "desc") => void;
}) {
  const active = current === sortKey;
  return (
    <TableHead>
      <button
        className="inline-flex items-center gap-1 font-medium hover:text-foreground"
        onClick={() => onSort(sortKey, active && dir === "desc" ? "asc" : "desc")}
      >
        {label}
        {active && <span className="text-xs">{dir === "desc" ? "↓" : "↑"}</span>}
      </button>
    </TableHead>
  );
}

// quiet unused import warning if any
void Loader2;
