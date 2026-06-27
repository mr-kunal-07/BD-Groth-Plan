import { createFileRoute, Link } from "@tanstack/react-router";
import { CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SiteFooter, SiteHeader } from "@/components/site/header";

export const Route = createFileRoute("/assessment_/success")({
  head: () => ({
    meta: [{ title: "Assessment submitted — Growth Portal" }],
  }),
  component: SuccessPage,
});

function SuccessPage() {
  return (
    <div className="flex min-h-screen flex-col bg-gradient-hero">
      <SiteHeader />
      <main className="flex flex-1 items-center justify-center px-4 py-16">
        <div className="max-w-lg rounded-2xl border bg-card p-10 text-center shadow-elevated">
          <div className="mx-auto mb-5 flex size-16 items-center justify-center rounded-full bg-gradient-primary text-white shadow-glow">
            <CheckCircle2 className="size-8" />
          </div>
          <h1 className="text-2xl font-semibold tracking-tight">Assessment received</h1>
          <p className="mt-2 text-muted-foreground">
            Thanks for sharing your startup&apos;s story. Our team will review your submission and
            reach out shortly with next steps.
          </p>
          <div className="mt-8">
            <Button asChild>
              <Link to="/">Return Home</Link>
            </Button>
          </div>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
