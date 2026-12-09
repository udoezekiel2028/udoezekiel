import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import type { Session } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { fieldLabel } from "@/lib/request-fields";
import { PRODUCT_LABELS } from "@/lib/payment-events";

export const Route = createFileRoute("/requests")({
  head: () => ({
    meta: [
      { title: "Project Requests & Payments | Udo Ezekiel" },
      { name: "description", content: "Private inbox for project requests and payments sent to Udo Ezekiel." },
      { name: "robots", content: "noindex" },
      { property: "og:title", content: "Project Requests & Payments | Udo Ezekiel" },
      { property: "og:description", content: "Private inbox for Udo Ezekiel's project requests and payments." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: RequestsPage,
});

type Row = Tables<"form_submissions">;
type PaymentRow = Tables<"payments">;
type Tab = "requests" | "payments";

function formatAmount(cents: number | null, currency: string | null) {
  if (cents == null) return "—";
  const amount = (cents / 100).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  return `${amount} ${currency ?? "USD"}`;
}

function statusBadgeClass(status: string) {
  switch (status) {
    case "paid":
    case "renewal_paid":
    case "active":
      return "bg-emerald-500/15 text-emerald-700 border-emerald-500/30";
    case "payment_failed":
    case "canceled":
      return "bg-destructive/15 text-destructive border-destructive/30";
    default:
      return "bg-muted text-muted-foreground border-border";
  }
}

function RequestsPage() {
  const [session, setSession] = useState<Session | null>(null);
  const [ready, setReady] = useState(false);
  const [isAdmin, setIsAdmin] = useState<boolean | null>(null);
  const [tab, setTab] = useState<Tab>("requests");
  const [rows, setRows] = useState<Row[]>([]);
  const [payments, setPayments] = useState<PaymentRow[]>([]);
  const [paymentsError, setPaymentsError] = useState<string | null>(null);

  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((_e, s) => setSession(s));
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setReady(true);
    });
    return () => data.subscription.unsubscribe();
  }, []);

  const load = async () => {
    const [reqRes, payRes] = await Promise.all([
      supabase.from("form_submissions").select("*").order("created_at", { ascending: false }),
      supabase.from("payments").select("*").order("created_at", { ascending: false }),
    ]);
    setRows(reqRes.data ?? []);
    if (payRes.error) {
      setPaymentsError(payRes.error.message);
      setPayments([]);
    } else {
      setPaymentsError(null);
      setPayments(payRes.data ?? []);
    }
  };

  useEffect(() => {
    if (!session) {
      setIsAdmin(null);
      return;
    }
    supabase
      .from("user_roles")
      .select("role")
      .eq("user_id", session.user.id)
      .eq("role", "admin")
      .maybeSingle()
      .then(({ data }) => {
        setIsAdmin(!!data);
        if (data) load();
      });
  }, [session]);

  if (!ready) return <main className="min-h-[60vh]" />;
  if (!session) return <AuthForm />;

  return (
    <main className="mx-auto max-w-5xl px-4 py-12">
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <h1 className="font-display text-3xl font-bold">Admin inbox</h1>
        <div className="flex items-center gap-2">
          {isAdmin && (
            <Button variant="outline" onClick={load}>
              Refresh
            </Button>
          )}
          <Button variant="outline" onClick={() => supabase.auth.signOut()}>
            Sign out
          </Button>
        </div>
      </div>

      {isAdmin === false && (
        <p className="text-muted-foreground">This account doesn't have access to requests or payments.</p>
      )}

      {isAdmin && (
        <>
          <div className="mb-6 flex flex-wrap gap-2 border-b border-border pb-4">
            <Button variant={tab === "requests" ? "default" : "outline"} onClick={() => setTab("requests")}>
              Project requests ({rows.length})
            </Button>
            <Button variant={tab === "payments" ? "default" : "outline"} onClick={() => setTab("payments")}>
              Payments &amp; plans ({payments.length})
            </Button>
          </div>

          {tab === "requests" && (
            <>
              {rows.length === 0 && <p className="text-muted-foreground">No requests yet.</p>}
              <div className="space-y-4">
                {rows.map((r) => (
                  <article key={r.id} className="rounded-lg border border-border bg-card p-5">
                    <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-sm text-muted-foreground">
                      <span className="font-semibold text-brand">/{r.page}</span>
                      <span>{new Date(r.created_at).toLocaleString()}</span>
                    </div>
                    <dl className="grid gap-2 text-sm">
                      {Object.entries((r.fields ?? {}) as Record<string, unknown>).map(([k, v]) => (
                        <div key={k} className="grid gap-1 sm:grid-cols-[180px_1fr]">
                          <dt className="font-semibold">{fieldLabel(k)}</dt>
                          <dd className="whitespace-pre-wrap break-words">
                            {Array.isArray(v) ? v.join(", ") : String(v)}
                          </dd>
                        </div>
                      ))}
                    </dl>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="mt-3"
                      onClick={async () => {
                        if (!confirm("Delete this request?")) return;
                        await supabase.from("form_submissions").delete().eq("id", r.id);
                        load();
                      }}
                    >
                      Delete
                    </Button>
                  </article>
                ))}
              </div>
            </>
          )}

          {tab === "payments" && (
            <>
              {paymentsError && (
                <p className="mb-4 rounded border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive">
                  Could not load payments: {paymentsError}
                </p>
              )}
              {!paymentsError && payments.length === 0 && (
                <p className="text-muted-foreground">No payments or subscriptions recorded yet.</p>
              )}
              <div className="space-y-4">
                {payments.map((p) => {
                  const productLabel = (p.product_id && PRODUCT_LABELS[p.product_id]) || p.product_id || "Payment";
                  return (
                    <article key={p.id} className="rounded-lg border border-border bg-card p-5">
                      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-display font-bold">{productLabel}</span>
                          <span
                            className={`rounded border px-2 py-0.5 text-xs font-semibold uppercase ${statusBadgeClass(p.status)}`}
                          >
                            {p.status}
                          </span>
                          <span className="rounded border border-border px-2 py-0.5 text-xs uppercase text-muted-foreground">
                            {p.environment}
                          </span>
                        </div>
                        <span className="text-sm text-muted-foreground">
                          {new Date(p.created_at).toLocaleString()}
                        </span>
                      </div>
                      <dl className="grid gap-2 text-sm">
                        <div className="grid gap-1 sm:grid-cols-[180px_1fr]">
                          <dt className="font-semibold">Amount</dt>
                          <dd>{formatAmount(p.amount_cents, p.currency)}</dd>
                        </div>
                        <div className="grid gap-1 sm:grid-cols-[180px_1fr]">
                          <dt className="font-semibold">Customer email</dt>
                          <dd>{p.customer_email || "—"}</dd>
                        </div>
                        <div className="grid gap-1 sm:grid-cols-[180px_1fr]">
                          <dt className="font-semibold">Type</dt>
                          <dd className="capitalize">{p.kind}</dd>
                        </div>
                        {p.transaction_id && (
                          <div className="grid gap-1 sm:grid-cols-[180px_1fr]">
                            <dt className="font-semibold">Transaction ID</dt>
                            <dd className="font-mono text-xs break-all">{p.transaction_id}</dd>
                          </div>
                        )}
                        {p.subscription_id && (
                          <div className="grid gap-1 sm:grid-cols-[180px_1fr]">
                            <dt className="font-semibold">Subscription ID</dt>
                            <dd className="font-mono text-xs break-all">{p.subscription_id}</dd>
                          </div>
                        )}
                        {p.period_end && (
                          <div className="grid gap-1 sm:grid-cols-[180px_1fr]">
                            <dt className="font-semibold">Period ends</dt>
                            <dd>{new Date(p.period_end).toLocaleDateString()}</dd>
                          </div>
                        )}
                      </dl>
                    </article>
                  );
                })}
              </div>
            </>
          )}
        </>
      )}
    </main>
  );
}

function AuthForm() {
  const [mode, setMode] = useState<"in" | "up">("in");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [msg, setMsg] = useState("");
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsg("");
    const { error } =
      mode === "in"
        ? await supabase.auth.signInWithPassword({ email, password })
        : await supabase.auth.signUp({
            email,
            password,
            options: { emailRedirectTo: `${window.location.origin}/requests` },
          });
    if (error) setMsg(error.message);
    else if (mode === "up") setMsg("Check your email to confirm your account, then sign in.");
  };
  return (
    <main className="mx-auto max-w-sm px-4 py-16">
      <h1 className="mb-6 font-display text-2xl font-bold">
        {mode === "in" ? "Sign in to view requests" : "Create your account"}
      </h1>
      <form onSubmit={submit} className="space-y-3">
        <Input type="email" required placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} />
        <Input
          type="password"
          required
          minLength={8}
          placeholder="Password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
        <Button type="submit" className="w-full">
          {mode === "in" ? "Sign in" : "Create account"}
        </Button>
      </form>
      {msg && <p className="mt-3 text-sm text-muted-foreground">{msg}</p>}
      <button type="button" className="mt-4 text-sm underline" onClick={() => setMode(mode === "in" ? "up" : "in")}>
        {mode === "in" ? "First time? Create your account" : "Already have an account? Sign in"}
      </button>
    </main>
  );
}
