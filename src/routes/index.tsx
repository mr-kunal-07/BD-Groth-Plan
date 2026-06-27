import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, BarChart3, ShieldCheck, Sparkles, Workflow, Zap } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SiteFooter, SiteHeader } from "@/components/site/header";

export const Route = createFileRoute("/")({
  head: () => ({
    title: "Startup Growth Assessment Portal",
    meta: [
      {
        name: "description",
        content:
          "A premium assessment portal for startup founders. Map your business challenges and unlock structured growth.",
      },
      {
        name: "og:title",
        content: "Startup Growth Assessment Portal",
      },
      {
        name: "og:description",
        content:
          "A premium assessment portal for startup founders. Map your business challenges and unlock structured growth.",
      },
    ],
  }),
  component: LandingPage,
});

const features = [
  {
    icon: Workflow,
    title: "Two-step guided wizard",
    body: "A focused intake flow with autosave so founders never lose a draft mid-session.",
  },
  {
    icon: Sparkles,
    title: "Card-based challenges",
    body: "Capture unlimited business problems with category, severity, and rich context.",
  },
  {
    icon: BarChart3,
    title: "CRM-grade admin",
    body: "Sortable, filterable submissions with charts, exports, and status workflows.",
  },
  {
    icon: ShieldCheck,
    title: "Secure by default",
    body: "Role-protected dashboard. Public intake, private operations.",
  },
  {
    icon: Zap,
    title: "Fast and responsive",
    body: "Built on a modern stack. Optimized for desktop, tablet, and mobile.",
  },
];

function LandingPage() {
  return (
    <div className="flex min-h-screen flex-col bg-white">
      <SiteHeader />

      <main className="flex-1">
        {/* Hero Section */}
        <section className="relative overflow-hidden bg-gradient-to-br from-slate-50 via-white to-blue-50">
          <div className="absolute inset-0 -z-10 overflow-hidden">
            <div className="absolute -right-40 -top-40 h-80 w-80 rounded-full bg-blue-100/20 blur-3xl" />
            <div className="absolute -left-40 -bottom-40 h-80 w-80 rounded-full bg-purple-100/20 blur-3xl" />
          </div>

          <div className="mx-auto max-w-7xl px-4 py-24 sm:px-6 lg:px-8 lg:py-32">
            <div className="mx-auto max-w-3xl text-center">
              <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white/60 px-4 py-2 text-sm font-medium backdrop-blur-sm transition-all hover:bg-white/80 hover:border-slate-300">
                <span className="size-2 rounded-full bg-blue-600" />
                <span className="bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
                  Premium intake for ambitious founders
                </span>
              </div>

              <h1 className="mt-8 text-4xl font-bold tracking-tight text-slate-900 sm:text-5xl lg:text-6xl">
                Map your startup's challenges.
                <br className="hidden sm:inline" />
                <span className="bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
                  {" "}
                  Unlock structured growth.
                </span>
              </h1>

              <p className="mt-6 max-w-2xl mx-auto text-lg leading-8 text-slate-600">
                A focused, modern assessment portal where founders submit their business and the
                challenges they face. Operators review, score, and act — all from a single
                CRM-grade dashboard.
              </p>

              <div className="mt-10 flex flex-col sm:flex-row items-center justify-center gap-4">
                <Button
                  asChild
                  size="lg"
                  className="bg-blue-600 hover:bg-blue-700 text-white shadow-lg hover:shadow-xl transition-all"
                >
                  <Link to="/assessment">
                    Start Assessment <ArrowRight className="ml-2 size-4" />
                  </Link>
                </Button>
                <Button
                  asChild
                  size="lg"
                  variant="outline"
                  className="border-slate-300 hover:bg-slate-50"
                >
                  <Link to="/auth">Admin login</Link>
                </Button>
              </div>
            </div>
          </div>
        </section>

        {/* Features Section */}
        <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8 bg-white">
          <div className="mx-auto mb-16 max-w-2xl text-center">
            <h2 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
              Built for clarity at every step
            </h2>
            <p className="mt-4 text-lg text-slate-600">
              From the founder's first form field to the operator's last status change.
            </p>
          </div>

          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {features.map((feature) => (
              <div
                key={feature.title}
                className="group relative rounded-2xl border border-slate-200 bg-white p-8 shadow-sm transition-all duration-300 hover:shadow-lg hover:border-slate-300 hover:-translate-y-1"
              >
                <div className="absolute inset-0 rounded-2xl bg-gradient-to-br from-blue-50/0 to-purple-50/0 group-hover:from-blue-50 group-hover:to-purple-50/50 transition-all duration-300 -z-10" />

                <div className="mb-4 inline-flex size-12 items-center justify-center rounded-lg bg-blue-100 text-blue-600">
                  <feature.icon className="size-6" />
                </div>

                <h3 className="text-lg font-semibold text-slate-900">{feature.title}</h3>
                <p className="mt-3 text-slate-600 leading-relaxed">{feature.body}</p>
              </div>
            ))}
          </div>
        </section>

        {/* CTA Section */}
        <section className="mx-auto max-w-5xl px-4 pb-24 sm:px-6 lg:px-8">
          <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-blue-600 to-purple-700 p-12 shadow-2xl">
            <div className="absolute -right-40 -top-40 size-80 rounded-full bg-white/10 blur-3xl" />
            <div className="absolute -left-40 -bottom-40 size-80 rounded-full bg-white/10 blur-3xl" />

            <div className="relative z-10 text-center">
              <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-white">
                Ready to take stock of your startup?
              </h2>
              <p className="mx-auto mt-4 max-w-xl text-lg text-blue-100">
                Complete a short assessment. Get matched with growth recommendations.
              </p>
              <div className="mt-8">
                <Button
                  asChild
                  size="lg"
                  className="bg-white text-blue-600 hover:bg-blue-50 shadow-lg hover:shadow-xl transition-all"
                >
                  <Link to="/assessment">
                    Begin <ArrowRight className="ml-2 size-4" />
                  </Link>
                </Button>
              </div>
            </div>
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}