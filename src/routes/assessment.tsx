import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { ArrowLeft, ArrowRight, Loader2, Plus } from "lucide-react";
import { toast } from "sonner";
import { z } from "zod";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { SiteHeader, SiteFooter } from "@/components/site/header";
import { ChallengeCard, type ChallengeDraft } from "@/components/assessment/challenge-card";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/assessment")({
  head: () => ({
    meta: [
      { title: "Start your assessment — Growth Portal" },
      { name: "description", content: "Submit your startup details and business challenges." },
    ],
  }),
  component: AssessmentWizard,
});

const step1Schema = z.object({
  full_name: z.string().trim().min(2, "Full name is required").max(100),
  mobile_number: z
    .string()
    .trim()
    .min(7, "Enter a valid phone number")
    .max(20)
    .regex(/^[+]?[\d\s\-()]{7,20}$/, "Invalid phone number"),
  startup_name: z.string().trim().min(2, "Startup name is required").max(120),
  linkedin_url: z
    .string()
    .trim()
    .url("Must be a valid URL")
    .refine((v) => /linkedin\.com/i.test(v), "Must be a LinkedIn URL"),
});

type Step1 = z.infer<typeof step1Schema>;

const DRAFT_KEY = "growth-portal:draft-v1";

function uid() {
  return Math.random().toString(36).slice(2, 10);
}

function createSubmissionId() {
  if (typeof crypto.randomUUID === "function") return crypto.randomUUID();

  const bytes = crypto.getRandomValues(new Uint8Array(16));
  bytes[6] = (bytes[6] & 0x0f) | 0x40;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const hex = Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");

  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

function AssessmentWizard() {
  const navigate = useNavigate();
  const [step, setStep] = useState<1 | 2>(1);
  const [form, setForm] = useState<Step1>({
    full_name: "",
    mobile_number: "",
    startup_name: "",
    linkedin_url: "",
  });
  const [errors, setErrors] = useState<Partial<Record<keyof Step1, string>>>({});
  const [phoneWarning, setPhoneWarning] = useState<string | null>(null);
  const [challenges, setChallenges] = useState<ChallengeDraft[]>([
    { id: uid(), category: "", title: "", severity: "", description: "", saved: false },
  ]);
  const [submitting, setSubmitting] = useState(false);

  // Autosave
  useEffect(() => {
    try {
      const raw = localStorage.getItem(DRAFT_KEY);
      if (raw) {
        const data = JSON.parse(raw);
        if (data.form) setForm(data.form);
        if (data.challenges?.length) setChallenges(data.challenges);
      }
    } catch {
      /* noop */
    }
  }, []);

  useEffect(() => {
    const t = setTimeout(() => {
      localStorage.setItem(DRAFT_KEY, JSON.stringify({ form, challenges }));
    }, 300);
    return () => clearTimeout(t);
  }, [form, challenges]);

  // Phone duplicate check (debounced)
  useEffect(() => {
    setPhoneWarning(null);
    const phone = form.mobile_number.trim();
    if (phone.length < 7) return;
    const t = setTimeout(async () => {
      const { data } = await supabase.rpc("phone_exists", { _mobile: phone });
      if (data === true) setPhoneWarning("This phone number was already used in a submission.");
    }, 500);
    return () => clearTimeout(t);
  }, [form.mobile_number]);

  const savedChallenges = useMemo(() => challenges.filter((c) => c.saved), [challenges]);

  const progress = step === 1 ? 50 : 100;

  const validateStep1 = () => {
    const r = step1Schema.safeParse(form);
    if (!r.success) {
      const errs: Partial<Record<keyof Step1, string>> = {};
      for (const issue of r.error.issues) {
        const k = issue.path[0] as keyof Step1;
        if (!errs[k]) errs[k] = issue.message;
      }
      setErrors(errs);
      return false;
    }
    setErrors({});
    return true;
  };

  const submit = async () => {
    if (savedChallenges.length === 0) {
      toast.error("Please save at least one challenge.");
      return;
    }
    setSubmitting(true);

    try {
      const submissionId = createSubmissionId();
      const { error: subErr } = await supabase
        .from("submissions")
        .insert({
          id: submissionId,
          full_name: form.full_name.trim(),
          mobile_number: form.mobile_number.trim(),
          startup_name: form.startup_name.trim(),
          linkedin_url: form.linkedin_url.trim(),
        })
        .abortSignal(AbortSignal.timeout(15_000));

      if (subErr) {
        toast.error(subErr.message);
        return;
      }

      const rows = savedChallenges.map((c) => ({
        submission_id: submissionId,
        category: c.category,
        title: c.title.trim(),
        severity: c.severity as Exclude<ChallengeDraft["severity"], "">,
        description: c.description.trim(),
      }));
      const { error: pErr } = await supabase
        .from("problems")
        .insert(rows)
        .abortSignal(AbortSignal.timeout(15_000));

      if (pErr) {
        toast.error(pErr.message);
        return;
      }

      localStorage.removeItem(DRAFT_KEY);
      await navigate({ to: "/assessment/success" });
    } catch (error) {
      console.error("Assessment submission failed", error);
      const message =
        error instanceof DOMException && error.name === "TimeoutError"
          ? "The request timed out. Please check your connection and try again."
          : error instanceof Error
            ? error.message
            : "Submission failed. Please try again.";
      toast.error(message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col bg-gradient-hero">
      <SiteHeader />
      <main className="flex-1">
        <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6 lg:px-8">
          <div className="mb-8">
            <div className="mb-2 flex items-center justify-between text-sm">
              <span className="font-medium">Step {step} of 2</span>
              <span className="text-muted-foreground">
                {step === 1 ? "Founder & Startup" : "Business Challenges"}
              </span>
            </div>
            <Progress value={progress} className="h-1.5" />
          </div>

          {step === 1 && (
            <div className="rounded-2xl border bg-card p-6 shadow-card sm:p-8">
              <h1 className="text-2xl font-semibold tracking-tight">Tell us about you</h1>
              <p className="mt-1 text-sm text-muted-foreground">
                We'll use this to follow up on your assessment.
              </p>

              <div className="mt-6 grid gap-4 sm:grid-cols-2">
                <Field label="Full Name" error={errors.full_name}>
                  <Input
                    value={form.full_name}
                    onChange={(e) => setForm({ ...form, full_name: e.target.value })}
                    placeholder="Enter Your Name."
                  />
                </Field>
                <Field
                  label="Mobile Number"
                  error={errors.mobile_number}
                  hint={phoneWarning ?? undefined}
                >
                  <Input
                    value={form.mobile_number}
                    onChange={(e) => setForm({ ...form, mobile_number: e.target.value })}
                    placeholder="Enter Your Number"
                    inputMode="tel"
                  />
                </Field>
                <Field label="Startup Name" error={errors.startup_name}>
                  <Input
                    value={form.startup_name}
                    onChange={(e) => setForm({ ...form, startup_name: e.target.value })}
                    placeholder="Acme Inc."
                  />
                </Field>
                <Field label="LinkedIn Profile URL" error={errors.linkedin_url}>
                  <Input
                    value={form.linkedin_url}
                    onChange={(e) => setForm({ ...form, linkedin_url: e.target.value })}
                    placeholder="https://linkedin.com/in/janedoe"
                  />
                </Field>
              </div>

              <div className="mt-8 flex justify-end">
                <Button
                  onClick={() => {
                    if (validateStep1()) setStep(2);
                  }}
                >
                  Continue <ArrowRight className="ml-1 size-4" />
                </Button>
              </div>
            </div>
          )}

          {step === 2 && (
            <div>
              <div className="mb-6">
                <h1 className="text-2xl font-semibold tracking-tight">Your business challenges</h1>
                <p className="mt-1 text-sm text-muted-foreground">
                  Add at least one challenge. Be specific — it helps us help you.
                </p>
              </div>

              <div className="space-y-3">
                {challenges.map((c, i) => (
                  <ChallengeCard
                    key={c.id}
                    index={i}
                    value={c}
                    onChange={(next) =>
                      setChallenges((arr) => arr.map((x) => (x.id === c.id ? next : x)))
                    }
                    onDelete={() => setChallenges((arr) => arr.filter((x) => x.id !== c.id))}
                  />
                ))}
              </div>

              <div className="mt-4">
                <Button
                  variant="outline"
                  onClick={() =>
                    setChallenges((arr) => [
                      ...arr,
                      {
                        id: uid(),
                        category: "",
                        title: "",
                        severity: "",
                        description: "",
                        saved: false,
                      },
                    ])
                  }
                  className="w-full"
                >
                  <Plus className="mr-1 size-4" />
                  Add Another Problem
                </Button>
              </div>

              <div className="mt-8 flex items-center justify-between">
                <Button variant="ghost" onClick={() => setStep(1)}>
                  <ArrowLeft className="mr-1 size-4" /> Back
                </Button>
                <Button onClick={submit} disabled={submitting || savedChallenges.length === 0}>
                  {submitting ? <Loader2 className="mr-1 size-4 animate-spin" /> : null}
                  Submit Assessment
                </Button>
              </div>
            </div>
          )}
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}

function Field({
  label,
  error,
  hint,
  children,
}: {
  label: string;
  error?: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-1.5">
      <Label>{label}</Label>
      {children}
      {error && <p className="text-xs text-destructive">{error}</p>}
      {!error && hint && <p className="text-xs text-warning-foreground/80">{hint}</p>}
    </div>
  );
}
