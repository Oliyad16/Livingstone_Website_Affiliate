import Link from "next/link";
import Image from "next/image";

export function AffiliateLandingPage() {
  return (
    <div className="min-h-screen bg-[#f8f7f4] text-[#0f1f3d] font-sans">

      {/* ── NAV ─────────────────────────────────────────────────────── */}
      <header className="fixed top-0 left-0 right-0 z-50 bg-[#f8f7f4]/90 backdrop-blur-md border-b border-black/6">
        <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Image src="/logo-mark.png" alt="Living Stone Solutions" width={32} height={32} style={{ width: 32, height: 32 }} className="rounded-lg object-cover" />
            <div>
              <span className="font-bold text-sm tracking-tight text-[#0f1f3d]">Living Stone Solutions</span>
              <span className="block text-[10px] text-[#0f1f3d]/40 uppercase tracking-widest leading-none">Affiliate Program</span>
            </div>
          </div>
          <div className="flex items-center gap-4">
            <Link href="/login" className="text-sm text-[#0f1f3d]/60 hover:text-[#0f1f3d] transition-colors">Already a partner? Sign in</Link>
            <Link href="/register" className="text-sm bg-[#0f1f3d] text-white px-4 py-2 rounded-full hover:bg-[#1a3a6b] transition-colors">
              Become an affiliate
            </Link>
          </div>
        </div>
      </header>

      {/* ── HERO ────────────────────────────────────────────────────── */}
      <section className="relative min-h-screen bg-[#0d1e3a] overflow-hidden flex flex-col">

        {/* Background texture lines */}
        <div className="absolute inset-0 opacity-[0.04]"
          style={{ backgroundImage: "repeating-linear-gradient(0deg, transparent, transparent 60px, white 60px, white 61px)" }} />

        {/* Gold accent blob */}
        <div className="absolute top-0 right-0 w-[600px] h-[600px] rounded-full bg-[#c9a84c]/10 blur-[120px] translate-x-1/3 -translate-y-1/4" />
        <div className="absolute bottom-0 left-0 w-[400px] h-[400px] rounded-full bg-[#1a5276]/30 blur-[100px] -translate-x-1/3 translate-y-1/4" />

        {/* Nav spacer */}
        <div className="h-16" />

        <div className="flex-1 flex flex-col justify-center max-w-6xl mx-auto px-6 py-24">

          {/* Label */}
          <div className="inline-flex items-center gap-2 mb-10 w-fit">
            <span className="w-6 h-px bg-[#c9a84c]" />
            <span className="text-[#c9a84c] text-xs font-semibold uppercase tracking-[0.2em]">Affiliate Program</span>
          </div>

          {/* Headline */}
          <h1 className="text-[clamp(3rem,8vw,7rem)] font-black leading-[0.92] tracking-tight text-white mb-8 max-w-5xl">
            Refer clients.<br />
            <span className="text-[#c9a84c]">Earn every month</span><br />
            they stay.
          </h1>

          <p className="text-white/50 text-lg max-w-xl leading-relaxed mb-12">
            Partner with Living Stone Solutions and earn recurring commissions when the businesses
            you refer subscribe. No cap. No expiry. Paid monthly.
          </p>

          <div className="flex flex-wrap items-center gap-4">
            <Link
              href="/register"
              className="group inline-flex items-center gap-3 bg-[#c9a84c] text-[#0d1e3a] font-bold px-8 py-4 rounded-full text-base hover:bg-[#d4b563] transition-all hover:gap-4"
            >
              Become an affiliate
              <span className="transition-transform group-hover:translate-x-1">→</span>
            </Link>
            <Link href="/login" className="text-white/50 text-sm font-medium hover:text-white/80 transition-colors underline underline-offset-4">
              Already a partner? Sign in
            </Link>
          </div>
        </div>

        {/* Stats bar */}
        <div className="border-t border-white/8 bg-white/[0.02]">
          <div className="max-w-6xl mx-auto px-6 py-6 grid grid-cols-2 md:grid-cols-4 gap-6">
            {[
              { value: "15%", label: "recurring commission" },
              { value: "30 days", label: "attribution window" },
              { value: "Monthly", label: "payout schedule" },
              { value: "Real-time", label: "dashboard tracking" },
            ].map(({ value, label }) => (
              <div key={label}>
                <div className="text-2xl font-black text-white">{value}</div>
                <div className="text-white/40 text-xs mt-0.5 uppercase tracking-wide">{label}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── HOW IT WORKS ────────────────────────────────────────────── */}
      <section className="max-w-6xl mx-auto px-6 py-28">
        <div className="mb-16">
          <span className="text-[#c9a84c] text-xs font-semibold uppercase tracking-[0.2em]">How it works</span>
          <h2 className="text-5xl font-black mt-3 leading-tight">
            Three steps.<br />Then it runs itself.
          </h2>
        </div>

        <div className="grid md:grid-cols-3 gap-px bg-black/8 rounded-2xl overflow-hidden">
          {[
            {
              step: "01",
              title: "Get your link",
              body: "Sign up and receive your personal referral link instantly. Share it anywhere — social, email, your own site.",
            },
            {
              step: "02",
              title: "Your referral subscribes",
              body: "When a business you referred subscribes to a paid plan, you get credited. Our 30-day cookie handles the attribution.",
            },
            {
              step: "03",
              title: "Get paid every month",
              body: "Earn a percentage of every invoice your referrals pay — month after month, for as long as they stay subscribed.",
            },
          ].map(({ step, title, body }) => (
            <div key={step} className="bg-[#f8f7f4] p-10 hover:bg-white transition-colors">
              <div className="text-[5rem] font-black leading-none text-black/6 mb-6 select-none">{step}</div>
              <h3 className="text-xl font-bold mb-3">{title}</h3>
              <p className="text-[#0f1f3d]/55 leading-relaxed text-sm">{body}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ── COMMISSION TABLE ────────────────────────────────────────── */}
      <section className="bg-[#0d1e3a] py-28">
        <div className="max-w-6xl mx-auto px-6">
          <div className="mb-16">
            <span className="text-[#c9a84c] text-xs font-semibold uppercase tracking-[0.2em]">Commission structure</span>
            <h2 className="text-5xl font-black text-white mt-3 leading-tight">
              The more they grow,<br />the more you earn.
            </h2>
          </div>

          <div className="grid md:grid-cols-3 gap-4">
            {[
              {
                plan: "Starter",
                price: "$29/mo",
                commission: "15%",
                monthly: "$4.35",
                highlight: false,
              },
              {
                plan: "Growth",
                price: "$49/mo",
                commission: "15%",
                monthly: "$7.35",
                highlight: true,
              },
              {
                plan: "Pro",
                price: "$79/mo",
                commission: "15%",
                monthly: "$11.85",
                highlight: false,
              },
            ].map(({ plan, price, commission, monthly, highlight }) => (
              <div
                key={plan}
                className={`rounded-2xl p-8 border ${
                  highlight
                    ? "bg-[#c9a84c] border-[#c9a84c] text-[#0d1e3a]"
                    : "bg-white/5 border-white/10 text-white"
                }`}
              >
                {highlight && (
                  <span className="text-[10px] font-bold uppercase tracking-widest bg-[#0d1e3a]/15 text-[#0d1e3a] px-3 py-1 rounded-full mb-4 inline-block">
                    Most referred
                  </span>
                )}
                <div className="text-sm font-semibold opacity-60 mb-1">{plan}</div>
                <div className="text-4xl font-black mb-1">{price}</div>
                <div className="text-sm opacity-50 mb-8">client pays per month</div>
                <div className="border-t border-current/10 pt-6">
                  <div className="flex justify-between items-baseline mb-2">
                    <span className="text-sm opacity-60">Your cut</span>
                    <span className="text-2xl font-black">{commission}</span>
                  </div>
                  <div className="flex justify-between items-baseline">
                    <span className="text-sm opacity-60">Per client/mo</span>
                    <span className="text-lg font-bold">{monthly}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>

          <p className="text-white/30 text-sm mt-8 text-center">
            Commissions are paid monthly on all invoices from your referred clients — no time limit.
          </p>
        </div>
      </section>

      {/* ── WHY PARTNER ─────────────────────────────────────────────── */}
      <section className="max-w-6xl mx-auto px-6 py-28">
        <div className="grid md:grid-cols-2 gap-16 items-start">
          <div>
            <span className="text-[#c9a84c] text-xs font-semibold uppercase tracking-[0.2em]">Why Living Stone</span>
            <h2 className="text-5xl font-black mt-3 leading-tight mb-8">
              A product worth<br />recommending.
            </h2>
            <p className="text-[#0f1f3d]/55 leading-relaxed mb-10">
              We build professional websites for small businesses at no upfront cost.
              Clients only pay when they choose a monthly support plan. That removes
              every barrier — making your referral conversions higher and your earnings more consistent.
            </p>
            <Link
              href="/register"
              className="inline-flex items-center gap-3 bg-[#0d1e3a] text-white font-bold px-8 py-4 rounded-full text-base hover:bg-[#1a3a6b] transition-colors"
            >
              Start earning →
            </Link>
          </div>

          <div className="space-y-4">
            {[
              {
                title: "Free website removes the barrier",
                body: "Businesses get a website at no upfront cost. That's an easy yes — which means a higher close rate for your referrals.",
              },
              {
                title: "Recurring income, not one-time",
                body: "You earn every month a client pays, not just on the first sale. One good referral can pay for years.",
              },
              {
                title: "Real-time dashboard",
                body: "See your clicks, conversions, and pending commissions live. No guessing, no waiting for a monthly report.",
              },
              {
                title: "Stripe-powered payouts",
                body: "Connect your Stripe account and get paid directly. No manual invoicing, no awkward bank transfers.",
              },
            ].map(({ title, body }) => (
              <div key={title} className="flex gap-5 p-6 rounded-xl bg-white border border-black/6 hover:border-black/12 transition-colors">
                <div className="w-2 h-2 rounded-full bg-[#c9a84c] mt-2 shrink-0" />
                <div>
                  <div className="font-bold text-sm mb-1">{title}</div>
                  <div className="text-[#0f1f3d]/50 text-sm leading-relaxed">{body}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── FINAL CTA ───────────────────────────────────────────────── */}
      <section className="relative overflow-hidden bg-[#0d1e3a] py-32">
        <div className="absolute inset-0 opacity-[0.04]"
          style={{ backgroundImage: "repeating-linear-gradient(90deg, transparent, transparent 60px, white 60px, white 61px)" }} />
        <div className="absolute -top-32 -right-32 w-[500px] h-[500px] rounded-full bg-[#c9a84c]/10 blur-[100px]" />

        <div className="relative max-w-3xl mx-auto px-6 text-center">
          <span className="text-[#c9a84c] text-xs font-semibold uppercase tracking-[0.2em]">Ready to start?</span>
          <h2 className="text-[clamp(2.5rem,6vw,5rem)] font-black text-white leading-tight mt-4 mb-6">
            Your first referral<br />is one share away.
          </h2>
          <p className="text-white/40 text-lg mb-10 leading-relaxed">
            Sign up in under two minutes. Get your link. Start earning.
          </p>
          <Link
            href="/register"
            className="inline-flex items-center gap-3 bg-[#c9a84c] text-[#0d1e3a] font-black px-10 py-5 rounded-full text-lg hover:bg-[#d4b563] transition-colors"
          >
            Create your affiliate account →
          </Link>
        </div>
      </section>

      {/* ── FOOTER ──────────────────────────────────────────────────── */}
      <footer className="border-t border-black/8 bg-[#f8f7f4]">
        <div className="max-w-6xl mx-auto px-6 py-10 flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Image src="/logo-mark.png" alt="Living Stone Solutions" width={24} height={24} style={{ width: 24, height: 24 }} className="rounded object-cover opacity-70" />
            <span className="text-sm text-[#0f1f3d]/40">Living Stone Solutions Affiliate Program</span>
          </div>
          <div className="flex items-center gap-6 text-sm text-[#0f1f3d]/40">
            <Link href="/login" className="hover:text-[#0f1f3d]/70 transition-colors">Sign in</Link>
            <Link href="/register" className="hover:text-[#0f1f3d]/70 transition-colors">Join</Link>
          </div>
        </div>
      </footer>

    </div>
  );
}
