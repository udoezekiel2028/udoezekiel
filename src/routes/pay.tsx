import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import type React from "react";
import { ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PageHeading, pageHead } from "@/components/site/content-pages";
import { PROJECT_STARTING_AT_USD, WEBSITE_CARE_MONTHLY_USD } from "@/data/public-pricing";
import { getPaddleEnvironment, getPaddlePriceId, initializePaddle } from "@/lib/paddle";
import { PAYMENT_MIN_USD, PAYMENT_STEP_USD, PAYMENT_MAX_USD, normalizeAmount, unitsFor } from "@/lib/payment-amount";

export const Route = createFileRoute("/pay")({
  head: () =>
    pageHead(
      "Pay For Your Project",
      `Securely pay Udo Ezekiel for website design starting from $${PROJECT_STARTING_AT_USD} or subscribe to the $${WEBSITE_CARE_MONTHLY_USD}/month Website Care Plan.`,
    ),
  component: PayPage,
});

type PaymentMode = "project" | "care_plan";

const QUICK = [200, 500, 1000, 2000];
const field = "mt-2 w-full rounded border border-ink/20 bg-background px-4 py-3 text-ink outline-none focus:border-brand";

function PayPage() {
  const [mode, setMode] = useState<PaymentMode>("project");
  const [amount, setAmount] = useState(PAYMENT_MIN_USD);
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const pay = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      await initializePaddle();
      if (mode === "care_plan") {
        const priceId = await getPaddlePriceId("website_care_monthly");
        window.Paddle.Checkout.open({
          items: [{ priceId, quantity: 1 }],
          customer: email.trim() ? { email: email.trim() } : undefined,
          settings: {
            displayMode: "overlay",
            variant: "one-page",
            allowLogout: false,
            successUrl: `${window.location.origin}/payment-success`,
          },
        });
      } else {
        const final = normalizeAmount(amount);
        setAmount(final);
        const priceId = await getPaddlePriceId("website_project_100");
        window.Paddle.Checkout.open({
          items: [{ priceId, quantity: unitsFor(final) }],
          customer: email.trim() ? { email: email.trim() } : undefined,
          settings: {
            displayMode: "overlay",
            variant: "one-page",
            allowLogout: false,
            successUrl: `${window.location.origin}/payment-success`,
          },
        });
      }
    } catch {
      setError("Checkout could not open right now. Please try again or contact me.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      {getPaddleEnvironment() === "sandbox" && (
        <div className="w-full border-b border-brand/40 bg-brand/10 px-4 py-2 text-center text-sm text-ink">
          Test mode: payments made in the preview are not real.
        </div>
      )}
      <PageHeading
        title="Pay For Your Project"
        subtitle={`Pay for a website project from $${PROJECT_STARTING_AT_USD} or start your $${WEBSITE_CARE_MONTHLY_USD}/month Website Care Plan.`}
      />
      <section className="bg-paper py-16 text-ink">
        <form onSubmit={pay} className="mx-auto max-w-xl px-5">
          <p className="font-bold">What are you paying for?</p>
          <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Button
              type="button"
              variant={mode === "project" ? "default" : "outline"}
              className="h-auto flex-col items-start gap-1 py-3 text-left"
              onClick={() => {
                setMode("project");
                setError("");
              }}
            >
              <span className="font-bold">Project Payment</span>
              <span className="text-xs font-normal opacity-80">One-time, from ${PROJECT_STARTING_AT_USD}</span>
            </Button>
            <Button
              type="button"
              variant={mode === "care_plan" ? "default" : "outline"}
              className="h-auto flex-col items-start gap-1 py-3 text-left"
              onClick={() => {
                setMode("care_plan");
                setError("");
              }}
            >
              <span className="font-bold">Website Care Plan</span>
              <span className="text-xs font-normal opacity-80">${WEBSITE_CARE_MONTHLY_USD}/month recurring</span>
            </Button>
          </div>

          {mode === "project" ? (
            <div className="mt-8">
              <p className="font-bold">Choose an amount (USD)</p>
              <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
                {QUICK.map((q) => (
                  <Button
                    key={q}
                    type="button"
                    variant={amount === q ? "default" : "outline"}
                    onClick={() => setAmount(q)}
                  >
                    ${q.toLocaleString()}
                  </Button>
                ))}
              </div>
              <label className="mt-6 block">
                Or enter your quoted amount
                <input
                  className={field}
                  type="number"
                  min={PAYMENT_MIN_USD}
                  max={PAYMENT_MAX_USD}
                  step={PAYMENT_STEP_USD}
                  value={amount}
                  onChange={(e) => setAmount(Number(e.target.value))}
                  onBlur={() => setAmount(normalizeAmount(amount))}
                  required
                />
              </label>
              <p className="mt-2 text-sm text-ink/60">
                Amounts go up in ${PAYMENT_STEP_USD} steps, from ${PAYMENT_MIN_USD} to ${PAYMENT_MAX_USD.toLocaleString()}.
              </p>
            </div>
          ) : (
            <div className="mt-8 rounded border border-ink/15 bg-background p-5">
              <div className="flex items-baseline justify-between gap-4">
                <h2 className="font-display text-xl font-bold">Website Care Plan</h2>
                <span className="font-display text-2xl font-black text-brand">
                  ${WEBSITE_CARE_MONTHLY_USD}
                  <span className="text-sm font-normal text-ink/60">/month</span>
                </span>
              </div>
              <p className="mt-3 text-sm leading-relaxed text-ink/75">
                Covers the ongoing website care services agreed in your written proposal. Billed monthly in USD via Paddle; you can cancel future renewals anytime through Paddle.
              </p>
            </div>
          )}

          <label className="mt-6 block">
            Email for your receipt (optional)
            <input
              className={field}
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </label>
          {error && <p role="alert" className="mt-4 text-sm text-destructive">{error}</p>}
          <Button type="submit" size="lg" className="mt-8 w-full" disabled={loading}>
            {loading ? (
              "Opening checkout..."
            ) : mode === "care_plan" ? (
              <>
                Subscribe — ${WEBSITE_CARE_MONTHLY_USD}/month <ArrowRight />
              </>
            ) : (
              <>
                Pay ${normalizeAmount(amount).toLocaleString()} <ArrowRight />
              </>
            )}
          </Button>
          <p className="mt-4 text-xs text-ink/55">
            Payments are processed securely by Paddle.com, our online reseller and Merchant of Record.
          </p>
        </form>
      </section>
    </>
  );
}
