import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, ExternalLink, Loader2, Pencil, Plus, Save, Trash2 } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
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
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { SeverityChip, StatusBadge } from "@/components/badges";
import { supabase } from "@/integrations/supabase/client";
import { CATEGORIES, SEVERITIES, STATUSES, STATUS_LABEL, type Severity, type Status } from "@/lib/constants";

export const Route = createFileRoute("/_authenticated/admin/submissions/$id")({
  component: SubmissionDetail,
});

type Problem = {
  id: string;
  category: string;
  title: string;
  severity: Severity;
  description: string;
};
type SubmissionRow = {
  id: string;
  full_name: string;
  mobile_number: string;
  startup_name: string;
  linkedin_url: string;
  status: Status;
  internal_notes: string | null;
  created_at: string;
  updated_at: string;
  problems: Problem[];
};

function SubmissionDetail() {
  const { id } = Route.useParams();
  const qc = useQueryClient();
  const navigate = useNavigate();
  const [editing, setEditing] = useState<Problem | null>(null);
  const [adding, setAdding] = useState(false);
  const [notes, setNotes] = useState("");

  const { data, isLoading } = useQuery({
    queryKey: ["submission", id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("submissions")
        .select("*, problems(*)")
        .eq("id", id)
        .single();
      if (error) throw error;
      return data as SubmissionRow;
    },
  });

  // hydrate notes once
  useMemo(() => {
    if (data && notes === "") setNotes(data.internal_notes ?? "");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data?.id]);

  const updateStatus = useMutation({
    mutationFn: async (status: Status) => {
      const { error } = await supabase.from("submissions").update({ status }).eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Status updated");
      qc.invalidateQueries({ queryKey: ["submission", id] });
      qc.invalidateQueries({ queryKey: ["submissions"] });
    },
  });

  const saveNotes = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.from("submissions").update({ internal_notes: notes }).eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Notes saved");
      qc.invalidateQueries({ queryKey: ["submission", id] });
    },
  });

  const upsertProblem = useMutation({
    mutationFn: async (p: Partial<Problem> & { id?: string }) => {
      if (p.id) {
        const { error } = await supabase
          .from("problems")
          .update({
            category: p.category,
            title: p.title,
            severity: p.severity,
            description: p.description,
          })
          .eq("id", p.id);
        if (error) throw error;
      } else {
        const { error } = await supabase.from("problems").insert({
          submission_id: id,
          category: p.category!,
          title: p.title!,
          severity: p.severity!,
          description: p.description ?? "",
        });
        if (error) throw error;
      }
    },
    onSuccess: () => {
      toast.success("Problem saved");
      setEditing(null);
      setAdding(false);
      qc.invalidateQueries({ queryKey: ["submission", id] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const deleteProblem = useMutation({
    mutationFn: async (pid: string) => {
      const { error } = await supabase.from("problems").delete().eq("id", pid);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Problem deleted");
      qc.invalidateQueries({ queryKey: ["submission", id] });
    },
  });

  const deleteSubmission = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.from("submissions").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Submission deleted");
      navigate({ to: "/admin" });
    },
  });

  if (isLoading || !data) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-6 w-40" />
        <Skeleton className="h-32 w-full" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Button variant="ghost" size="sm" asChild>
          <Link to="/admin">
            <ArrowLeft className="mr-1 size-4" /> Back to dashboard
          </Link>
        </Button>
        <div className="flex items-center gap-2">
          <Select value={data.status} onValueChange={(v) => updateStatus.mutate(v as Status)}>
            <SelectTrigger className="w-[160px]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {STATUSES.map((s) => (
                <SelectItem key={s} value={s}>{STATUS_LABEL[s]}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button variant="outline" size="sm" className="text-destructive">
                <Trash2 className="mr-1 size-4" /> Delete
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Delete submission?</AlertDialogTitle>
                <AlertDialogDescription>This cannot be undone.</AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Cancel</AlertDialogCancel>
                <AlertDialogAction onClick={() => deleteSubmission.mutate()}>Delete</AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </div>
      </div>

      {/* Founder info */}
      <div className="rounded-2xl border bg-card p-6 shadow-card">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight">{data.startup_name}</h1>
            <p className="text-sm text-muted-foreground">Founder: {data.full_name}</p>
          </div>
          <StatusBadge value={data.status} />
        </div>
        <dl className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Info label="Phone">{data.mobile_number}</Info>
          <Info label="LinkedIn">
            <a href={data.linkedin_url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-primary hover:underline">
              Profile <ExternalLink className="size-3" />
            </a>
          </Info>
          <Info label="Submitted">{new Date(data.created_at).toLocaleString()}</Info>
          <Info label="Last updated">{new Date(data.updated_at).toLocaleString()}</Info>
        </dl>
      </div>

      {/* Problems */}
      <div className="rounded-2xl border bg-card shadow-card">
        <div className="flex items-center justify-between border-b p-5">
          <div>
            <h2 className="font-semibold">Business Challenges</h2>
            <p className="text-xs text-muted-foreground">{data.problems.length} total</p>
          </div>
          <Button size="sm" onClick={() => setAdding(true)}>
            <Plus className="mr-1 size-4" /> Add problem
          </Button>
        </div>
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Category</TableHead>
                <TableHead>Problem</TableHead>
                <TableHead>Severity</TableHead>
                <TableHead>Description</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.problems.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={5} className="py-8 text-center text-sm text-muted-foreground">
                    No problems recorded.
                  </TableCell>
                </TableRow>
              ) : (
                data.problems.map((p) => (
                  <TableRow key={p.id}>
                    <TableCell className="whitespace-nowrap text-sm">{p.category}</TableCell>
                    <TableCell className="font-medium">{p.title}</TableCell>
                    <TableCell><SeverityChip value={p.severity} /></TableCell>
                    <TableCell className="max-w-[400px] text-sm text-muted-foreground">
                      <p className="line-clamp-2">{p.description}</p>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-1">
                        <Button variant="ghost" size="icon" onClick={() => setEditing(p)}>
                          <Pencil className="size-4" />
                        </Button>
                        <AlertDialog>
                          <AlertDialogTrigger asChild>
                            <Button variant="ghost" size="icon" className="text-destructive">
                              <Trash2 className="size-4" />
                            </Button>
                          </AlertDialogTrigger>
                          <AlertDialogContent>
                            <AlertDialogHeader>
                              <AlertDialogTitle>Delete problem?</AlertDialogTitle>
                              <AlertDialogDescription>This cannot be undone.</AlertDialogDescription>
                            </AlertDialogHeader>
                            <AlertDialogFooter>
                              <AlertDialogCancel>Cancel</AlertDialogCancel>
                              <AlertDialogAction onClick={() => deleteProblem.mutate(p.id)}>
                                Delete
                              </AlertDialogAction>
                            </AlertDialogFooter>
                          </AlertDialogContent>
                        </AlertDialog>
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
      </div>

      {/* Notes */}
      <div className="rounded-2xl border bg-card p-6 shadow-card">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="font-semibold">Internal Notes</h2>
          <Button size="sm" variant="outline" onClick={() => saveNotes.mutate()} disabled={saveNotes.isPending}>
            {saveNotes.isPending ? <Loader2 className="mr-1 size-4 animate-spin" /> : <Save className="mr-1 size-4" />}
            Save notes
          </Button>
        </div>
        <Textarea
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          rows={5}
          placeholder="Add private notes for the team..."
        />
      </div>

      {/* Edit/add dialog */}
      <ProblemDialog
        open={!!editing || adding}
        initial={editing ?? undefined}
        onClose={() => {
          setEditing(null);
          setAdding(false);
        }}
        onSubmit={(p) => upsertProblem.mutate(p)}
        saving={upsertProblem.isPending}
      />
    </div>
  );
}

function Info({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <dt className="text-xs font-medium text-muted-foreground">{label}</dt>
      <dd className="mt-1 text-sm">{children}</dd>
    </div>
  );
}

function ProblemDialog({
  open,
  initial,
  onClose,
  onSubmit,
  saving,
}: {
  open: boolean;
  initial?: Problem;
  onClose: () => void;
  onSubmit: (p: Partial<Problem> & { id?: string }) => void;
  saving: boolean;
}) {
  const [form, setForm] = useState<Partial<Problem>>(initial ?? { severity: "medium" });
  useMemo(() => {
    setForm(initial ?? { severity: "medium" });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initial?.id, open]);

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{initial ? "Edit problem" : "Add problem"}</DialogTitle>
        </DialogHeader>
        <div className="grid gap-4">
          <div className="grid gap-1.5">
            <Label>Category</Label>
            <Select
              value={form.category}
              onValueChange={(v) => setForm((f) => ({ ...f, category: v }))}
            >
              <SelectTrigger><SelectValue placeholder="Choose..." /></SelectTrigger>
              <SelectContent>
                {CATEGORIES.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div className="grid gap-1.5">
            <Label>Problem title</Label>
            <Input
              value={form.title ?? ""}
              onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
            />
          </div>
          <div className="grid gap-1.5">
            <Label>Severity</Label>
            <Select
              value={form.severity}
              onValueChange={(v) => setForm((f) => ({ ...f, severity: v as Severity }))}
            >
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                {SEVERITIES.map((s) => <SelectItem key={s} value={s} className="capitalize">{s}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div className="grid gap-1.5">
            <Label>Description</Label>
            <Textarea
              rows={4}
              value={form.description ?? ""}
              onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
            />
          </div>
        </div>
        <DialogFooter>
          <Button variant="ghost" onClick={onClose}>Cancel</Button>
          <Button
            disabled={saving || !form.category || !form.title || !form.severity}
            onClick={() => onSubmit({ ...form, id: initial?.id })}
          >
            {saving ? <Loader2 className="mr-1 size-4 animate-spin" /> : null}
            Save
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// silence Trigger unused import
void DialogTrigger;
