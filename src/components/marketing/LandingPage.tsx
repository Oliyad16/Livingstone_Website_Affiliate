import Image from "next/image";
import Link from "next/link";
import { Cormorant_Garamond, Manrope } from "next/font/google";
import {
  ArrowRight,
  BadgeCheck,
  Check,
  ChevronRight,
  Layers3,
  ShieldCheck,
  Sparkles,
  Star,
} from "lucide-react";
import { LeadFormDialog } from "@/components/marketing/LeadFormDialog";
import { LandingExperienceTracker } from "@/components/marketing/LandingExperienceTracker";

const headingFont = Cormorant_Garamond({
  subsets: ["latin"],
  weight: ["500", "600", "700"],
});

const bodyFont = Manrope({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

const heroSignals = [
  "Human-supervised builds",
  "Small business focused",
  "Fast turnaround",
  "No upfront build cost",
];

const credibilityCards = [
  {
    eyebrow: "Built for trust",
    title: "Designed for service businesses, local brands, and founders.",
    body:
      "The experience is shaped around credibility first: clean structure, strong typography, and a clearer path from visit to inquiry.",
  },
  {
    eyebrow: "Built for conversion",
    title: "Made to feel professional without becoming complicated.",
    body:
      "The goal is a site that earns confidence quickly, makes the business look established, and gives visitors a simple next step.",
  },
  {
    eyebrow: "Built with people involved",
    title: "Not a one-click AI output dropped on your business.",
    body:
      "Every build is guided by human oversight so the result feels tailored, coherent, and actually usable for real business growth.",
  },
];

const trustStats = [
  { value: "Free", label: "upfront build" },
  { value: "Up to 5", label: "pages included" },
  { value: "Fast", label: "typical turnaround" },
  { value: "Human", label: "supervision built in" },
];

const processSteps = [
  {
    title: "Tell us about your business",
    body:
      "Share what you do, what you want the website to accomplish, and the kind of look that feels right for your brand.",
  },
  {
    title: "We build your website",
    body:
      "We shape the structure, the look, and the customer flow so the site feels polished and ready to represent the business well.",
  },
  {
    title: "Upgrade when you are ready",
    body:
      "Start with the free build. Add hosting, SEO, growth tools, and ongoing support only when you want the next layer.",
  },
];

const freeIncludes = [
  "Up to 5 pages",
  "Mobile-friendly design",
  "Clean business-focused layout",
  "Contact form",
  "Basic on-page setup",
  "Human-supervised build",
];

const comparisonRows = [
  {
    generic: "Generic output with minimal business context",
    livingstone: "Tailored structure shaped around your business and audience",
  },
  {
    generic: "DIY guesswork after generation",
    livingstone: "Human-guided process with clearer direction from the start",
  },
  {
    generic: "Template-like feel",
    livingstone: "A more composed, premium presentation",
  },
  {
    generic: "Unclear growth path",
    livingstone: "Free start with an obvious path into hosting and growth support",
  },
];

const plans = [
  {
    name: "Starter",
    price: "$29",
    body: "Keep your website live, secure, and maintained with the essentials in place.",
    features: [
      "Hosting and maintenance",
      "Security monitoring",
      "Basic SEO support",
      "Minor updates",
    ],
  },
  {
    name: "Growth",
    price: "$49",
    body: "The best fit for businesses that want the site to generate more leads and momentum.",
    features: [
      "Everything in Starter",
      "Bookings and lead capture support",
      "Payments and form workflows",
      "Expanded SEO and growth tools",
    ],
    featured: true,
  },
  {
    name: "Pro",
    price: "$79",
    body: "A stronger operating layer for businesses that want more customization and support.",
    features: [
      "Everything in Growth",
      "Dashboard and analytics support",
      "Priority support",
      "Conversion-focused improvements",
    ],
  },
];

const faqs = [
  {
    question: "Why is the website free?",
    answer:
      "The build is free so businesses can get online without high upfront risk. Ongoing plans cover hosting, maintenance, support, and growth tools when you decide you want them.",
  },
  {
    question: "Is this really built by people?",
    answer:
      "Yes. The process uses human supervision throughout so the structure, presentation, and business fit are reviewed rather than left to a one-click template output.",
  },
  {
    question: "What is included in the free scope?",
    answer:
      "A professional small-business website with up to 5 pages, responsive design, a contact form, and clean foundational setup.",
  },
  {
    question: "How long does it usually take?",
    answer:
      "Timing depends on the project fit and how quickly materials are shared, but the experience is designed to move much faster than a traditional custom build.",
  },
  {
    question: "Who is this best for?",
    answer:
      "Service businesses, local brands, consultants, studios, and founders who need a credible website without starting with a large custom project budget.",
  },
  {
    question: "What if I need more than the free scope?",
    answer:
      "If the project is more complex than a standard small-business website, you can still apply and request a custom quote through the same intake flow.",
  },
  {
    question: "Do I have to subscribe?",
    answer:
      "No. The offer is designed to get the site built first. The support plans are there when you want hosting, maintenance, SEO, and additional growth infrastructure.",
  },
  {
    question: "Can I request custom work?",
    answer:
      "Yes. If the project needs something larger, more custom, or more technical, the intake flow can route it toward a custom quote instead of the standard free-scope path.",
  },
];

const pageVariant = "livingstone_landing_v2";

export function LandingPage() {
  return (
    <div id="top" className={`${bodyFont.className} overflow-x-hidden bg-[#f5efe4] text-[#15385f]`}>
      <LandingExperienceTracker variant={pageVariant} />

      <div className="relative isolate">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[42rem] bg-[radial-gradient(circle_at_top_left,_rgba(21,56,95,0.22),_transparent_42%),radial-gradient(circle_at_top_right,_rgba(216,176,79,0.18),_transparent_32%),linear-gradient(180deg,_#fbf7ef_0%,_#f5efe4_58%,_#f1e9db_100%)]"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute left-[-7rem] top-24 -z-10 h-72 w-72 rounded-full bg-[#8aa17f]/16 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute right-[-4rem] top-20 -z-10 h-72 w-72 rounded-full bg-[#d8b04f]/14 blur-3xl"
        />

        <nav className="sticky top-0 z-40 border-b border-[#173d6d]/10 bg-[#fbf7ef]/80 backdrop-blur-xl">
          <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4">
            <Link href="/" className="flex items-center gap-3">
              <Image
                src="/logo-mark.png"
                alt="Living Stone Solutions"
                width={44}
                height={44}
                style={{ width: 44, height: 44 }}
                className="rounded-full border border-[#173d6d]/15 bg-white/80 p-0.5 shadow-[0_10px_30px_rgba(21,56,95,0.12)]"
                priority
              />
              <div>
                <p className={`${headingFont.className} text-2xl leading-none text-[#15385f]`}>
                  Living Stone Solutions
                </p>
                <p className="mt-0.5 text-[0.68rem] uppercase tracking-[0.24em] text-[#5f7693]">
                  Free website offer
                </p>
              </div>
            </Link>

            <div className="hidden items-center gap-8 text-sm font-medium text-[#4d6786] md:flex">
              <a href="#how-it-works" className="transition-colors hover:text-[#15385f]">
                How It Works
              </a>
              <a href="#pricing" className="transition-colors hover:text-[#15385f]">
                Pricing
              </a>
              <a href="#faq" className="transition-colors hover:text-[#15385f]">
                FAQ
              </a>
            </div>
          </div>
        </nav>

        <main>
          <section className="mx-auto grid max-w-7xl gap-14 px-6 pb-24 pt-16 lg:grid-cols-[minmax(0,1.04fr)_minmax(380px,0.96fr)] lg:items-center lg:pt-24">
            <div className="animate-rise-fade">
              <div className="inline-flex items-center gap-2 rounded-full border border-[#173d6d]/10 bg-white/75 px-4 py-2 text-xs font-semibold uppercase tracking-[0.22em] text-[#5a7392] shadow-[0_18px_40px_rgba(21,56,95,0.08)]">
                <Sparkles size={14} className="text-[#d2a744]" />
                Professionally built. Human supervised.
              </div>

              <h1
                className={`${headingFont.className} mt-8 max-w-4xl text-6xl leading-[0.94] text-[#13355a] sm:text-7xl lg:text-[5.8rem]`}
              >
                Get your website built for free.
              </h1>
              <p className="mt-5 max-w-2xl text-xl leading-9 text-[#4f6785]">
                Professionally crafted for your business, with real human oversight. Upgrade only
                when you are ready for hosting, SEO, and growth tools.
              </p>

              <div className="mt-10 flex flex-col gap-4 sm:flex-row">
                <LeadFormDialog>
                  <button
                    data-track-event="hero_cta_click"
                    data-track-label="hero_primary"
                    className="group inline-flex items-center justify-center gap-2 rounded-full bg-[#15385f] px-7 py-4 text-sm font-semibold text-[#f8f4ea] shadow-[0_18px_40px_rgba(21,56,95,0.22)] transition-transform duration-300 hover:-translate-y-0.5 hover:bg-[#0f2e4f]"
                  >
                    Apply for Your Free Website
                    <ArrowRight size={16} className="transition-transform duration-300 group-hover:translate-x-0.5" />
                  </button>
                </LeadFormDialog>

                <a
                  href="#how-it-works"
                  data-track-event="secondary_cta_click"
                  data-track-label="hero_secondary"
                  className="inline-flex items-center justify-center rounded-full border border-[#173d6d]/14 bg-white/70 px-7 py-4 text-sm font-semibold text-[#15385f] shadow-[0_12px_30px_rgba(21,56,95,0.08)] transition-transform duration-300 hover:-translate-y-0.5 hover:bg-white"
                >
                  See How It Works
                </a>
              </div>

              <div className="mt-8 flex flex-wrap gap-3">
                {heroSignals.map((item) => (
                  <div
                    key={item}
                    className="inline-flex items-center gap-2 rounded-full bg-[#15385f]/6 px-4 py-2 text-sm text-[#516b88]"
                  >
                    <BadgeCheck size={15} className="text-[#7c9670]" />
                    {item}
                  </div>
                ))}
              </div>
            </div>

            <div className="animate-float-slow relative">
              <div className="absolute inset-x-8 top-10 h-full rounded-[2rem] bg-[#15385f]/8 blur-3xl" />
              <div className="relative rounded-[2rem] border border-[#173d6d]/12 bg-white/75 p-6 shadow-[0_30px_90px_rgba(21,56,95,0.14)] backdrop-blur-sm sm:p-8">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[#6b84a1]">
                      Livingstone website preview
                    </p>
                    <p className={`${headingFont.className} mt-2 text-4xl text-[#13355a]`}>
                      Calm. Clear. Credible.
                    </p>
                  </div>
                  <div className="rounded-2xl bg-[#f4ebdc] px-3 py-2 text-xs font-semibold uppercase tracking-[0.18em] text-[#15385f]">
                    Premium feel
                  </div>
                </div>

                <div className="mt-8 rounded-[1.7rem] border border-[#173d6d]/10 bg-[#f8f2e8] p-4">
                  <div className="rounded-[1.35rem] border border-[#173d6d]/10 bg-white shadow-[0_15px_40px_rgba(21,56,95,0.06)]">
                    <div className="flex items-center gap-2 border-b border-[#173d6d]/8 px-4 py-3">
                      <span className="h-2.5 w-2.5 rounded-full bg-[#d8b04f]" />
                      <span className="h-2.5 w-2.5 rounded-full bg-[#7c9670]" />
                      <span className="h-2.5 w-2.5 rounded-full bg-[#15385f]" />
                    </div>
                    <div className="grid gap-6 px-5 py-6 lg:grid-cols-[1.12fr_0.88fr]">
                      <div>
                        <div className="h-3 w-24 rounded-full bg-[#d8b04f]/35" />
                        <div className="mt-5 h-8 max-w-[18rem] rounded-full bg-[#15385f]/10" />
                        <div className="mt-3 h-8 max-w-[15rem] rounded-full bg-[#15385f]/10" />
                        <div className="mt-5 space-y-3">
                          <div className="h-3 rounded-full bg-[#15385f]/8" />
                          <div className="h-3 rounded-full bg-[#15385f]/8" />
                          <div className="h-3 w-4/5 rounded-full bg-[#15385f]/8" />
                        </div>
                        <div className="mt-6 flex gap-3">
                          <div className="h-10 w-34 rounded-full bg-[#15385f]" />
                          <div className="h-10 w-30 rounded-full bg-[#f4ebdc]" />
                        </div>
                      </div>
                      <div className="rounded-[1.3rem] bg-[linear-gradient(160deg,#173d6d_0%,#204b7d_45%,#8aa17f_100%)] p-5 text-white">
                        <div className="flex items-center gap-3">
                          <Image
                            src="/logo-mark.png"
                            alt="Living Stone Solutions crest"
                            width={44}
                            height={44}
                            style={{ width: 44, height: 44 }}
                            className="rounded-full border border-white/20"
                          />
                          <div>
                            <div className="text-sm font-semibold">Your business, elevated</div>
                            <div className="text-xs text-white/70">Human-guided presentation</div>
                          </div>
                        </div>
                        <div className="mt-8 space-y-3">
                          <div className="rounded-2xl bg-white/10 p-4">
                            <div className="text-xs uppercase tracking-[0.2em] text-white/65">
                              Better first impression
                            </div>
                            <div className="mt-2 text-lg font-semibold">
                              Look established before the first conversation.
                            </div>
                          </div>
                          <div className="rounded-2xl bg-white/10 p-4">
                            <div className="text-xs uppercase tracking-[0.2em] text-white/65">
                              Clear next step
                            </div>
                            <div className="mt-2 text-lg font-semibold">
                              Help visitors move toward inquiry without friction.
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="mt-6 grid gap-4 sm:grid-cols-4">
                  {trustStats.map((stat) => (
                    <div
                      key={stat.label}
                      className="rounded-[1.2rem] border border-[#173d6d]/10 bg-[#fbf7ef] px-4 py-4 text-center"
                    >
                      <p className={`${headingFont.className} text-3xl text-[#15385f]`}>
                        {stat.value}
                      </p>
                      <p className="mt-1 text-[0.72rem] uppercase tracking-[0.18em] text-[#6d84a0]">
                        {stat.label}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </section>

          <section id="social-proof" className="mx-auto max-w-7xl px-6 pb-20">
            <div className="rounded-[2.2rem] border border-[#173d6d]/10 bg-white/58 p-8 shadow-[0_24px_70px_rgba(21,56,95,0.07)] sm:p-10">
              <div className="max-w-3xl">
                <p className="text-xs font-semibold uppercase tracking-[0.24em] text-[#7b7090]">
                  Credibility
                </p>
                <h2 className={`${headingFont.className} mt-4 text-5xl leading-none text-[#13355a]`}>
                  Built to make the offer feel real, not risky.
                </h2>
                <p className="mt-5 text-base leading-8 text-[#4f6785]">
                  This is for businesses that need a website that feels trustworthy and
                  well-considered, without stepping into a bloated custom build process on day one.
                </p>
              </div>

              <div className="mt-10 grid gap-5 lg:grid-cols-3">
                {credibilityCards.map((card) => (
                  <article
                    key={card.title}
                    className="rounded-[1.7rem] border border-[#173d6d]/10 bg-[#fbf7ef] p-6"
                  >
                    <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[#7b7090]">
                      {card.eyebrow}
                    </p>
                    <h3 className={`${headingFont.className} mt-4 text-3xl leading-tight text-[#14375d]`}>
                      {card.title}
                    </h3>
                    <p className="mt-4 text-sm leading-7 text-[#4f6785]">{card.body}</p>
                  </article>
                ))}
              </div>
            </div>
          </section>

          <section id="how-it-works" className="border-y border-[#173d6d]/8 bg-white/40">
            <div className="mx-auto max-w-7xl px-6 py-20">
              <div className="max-w-3xl">
                <p className="text-xs font-semibold uppercase tracking-[0.24em] text-[#7b7090]">
                  How it works
                </p>
                <h2 className={`${headingFont.className} mt-4 text-5xl leading-none text-[#13355a]`}>
                  A simple path that keeps the effort low.
                </h2>
              </div>

              <div className="mt-12 grid gap-5 lg:grid-cols-3">
                {processSteps.map((step, index) => (
                  <article
                    key={step.title}
                    className="rounded-[1.8rem] border border-[#173d6d]/10 bg-[#fbf7ef] p-6 shadow-[0_18px_45px_rgba(21,56,95,0.06)]"
                  >
                    <div className="inline-flex h-12 w-12 items-center justify-center rounded-full bg-[#15385f] text-sm font-semibold text-[#f4ebdc]">
                      {index + 1}
                    </div>
                    <h3 className={`${headingFont.className} mt-5 text-3xl text-[#14375d]`}>
                      {step.title}
                    </h3>
                    <p className="mt-4 text-sm leading-7 text-[#4f6785]">{step.body}</p>
                  </article>
                ))}
              </div>
            </div>
          </section>

          <section id="free-scope" className="mx-auto max-w-7xl px-6 py-20">
            <div className="grid gap-6 lg:grid-cols-[1.02fr_0.98fr]">
              <div className="rounded-[2rem] border border-[#173d6d]/10 bg-[#fbf7ef] p-8 shadow-[0_22px_70px_rgba(21,56,95,0.06)]">
                <p className="text-xs font-semibold uppercase tracking-[0.24em] text-[#7b7090]">
                  What is included for free
                </p>
                <h2 className={`${headingFont.className} mt-4 text-5xl leading-none text-[#13355a]`}>
                  Concrete value, clearly framed.
                </h2>
                <p className="mt-5 max-w-xl text-base leading-8 text-[#4f6785]">
                  The offer stays believable because the scope is clear. It is meant for
                  high-quality small-business websites, not vague promises.
                </p>
                <div className="mt-8 grid gap-4 sm:grid-cols-2">
                  {freeIncludes.map((item) => (
                    <div
                      key={item}
                      className="flex items-start gap-3 rounded-[1.35rem] border border-[#173d6d]/10 bg-white/70 px-4 py-4"
                    >
                      <Check size={18} className="mt-0.5 shrink-0 text-[#7c9670]" />
                      <span className="text-sm leading-6 text-[#34516f]">{item}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="space-y-6">
                <div className="rounded-[2rem] border border-[#173d6d]/10 bg-white/72 p-8 shadow-[0_22px_70px_rgba(21,56,95,0.06)]">
                  <p className="text-xs font-semibold uppercase tracking-[0.24em] text-[#7b7090]">
                    Best suited for
                  </p>
                  <div className="mt-6 space-y-4">
                    {[
                      "Local service businesses",
                      "Consultants and founders",
                      "Studios, portfolios, and personal brands",
                      "Nonprofits and community organizations",
                    ].map((item) => (
                      <div key={item} className="flex items-center gap-3 text-sm text-[#34516f]">
                        <Star size={15} className="text-[#d2a744]" />
                        {item}
                      </div>
                    ))}
                  </div>
                </div>

                <div className="rounded-[2rem] border border-[#173d6d]/10 bg-[#15385f] p-8 text-[#eef3f7] shadow-[0_28px_80px_rgba(21,56,95,0.18)]">
                  <p className="text-xs font-semibold uppercase tracking-[0.24em] text-[#bfd1e4]">
                    Scope boundaries
                  </p>
                  <h3 className={`${headingFont.className} mt-4 text-4xl leading-none`}>
                    Not intended for complex platforms.
                  </h3>
                  <div className="mt-6 space-y-3 text-sm leading-7 text-[#dde7ef]">
                    <p>Not intended for advanced custom apps, marketplaces, or large ecommerce systems.</p>
                    <p>
                      If the project is bigger, the same flow can still route you toward a custom
                      quote.
                    </p>
                  </div>
                  <LeadFormDialog>
                    <button
                      data-track-event="custom_quote_clicked"
                      data-track-label="scope_section"
                      className="mt-7 inline-flex items-center gap-2 rounded-full bg-[#f5efe4] px-6 py-3 text-sm font-semibold text-[#15385f]"
                    >
                      Need something bigger? Request a custom quote
                      <ChevronRight size={15} />
                    </button>
                  </LeadFormDialog>
                </div>
              </div>
            </div>
          </section>

          <section id="comparison" className="border-y border-[#173d6d]/8 bg-white/42">
            <div className="mx-auto max-w-7xl px-6 py-20">
              <div className="max-w-3xl">
                <p className="text-xs font-semibold uppercase tracking-[0.24em] text-[#7b7090]">
                  Why this is different
                </p>
                <h2 className={`${headingFont.className} mt-4 text-5xl leading-none text-[#13355a]`}>
                  Not just generated. Guided.
                </h2>
                <p className="mt-5 text-base leading-8 text-[#4f6785]">
                  The difference is not speed alone. It is the combination of lower risk, more
                  human judgment, and a better business-facing result.
                </p>
              </div>

              <div className="mt-12 grid gap-6 lg:grid-cols-2">
                <div className="rounded-[2rem] border border-[#173d6d]/10 bg-[#efe8d8] p-8">
                  <div className="inline-flex items-center gap-2 rounded-full bg-white/70 px-4 py-2 text-xs font-semibold uppercase tracking-[0.18em] text-[#8a7d68]">
                    <Layers3 size={14} />
                    Generic AI site tools
                  </div>
                  <div className="mt-8 space-y-4">
                    {comparisonRows.map((row) => (
                      <div key={row.generic} className="rounded-[1.35rem] bg-white/55 p-4 text-sm leading-7 text-[#6a624e]">
                        {row.generic}
                      </div>
                    ))}
                  </div>
                </div>

                <div className="rounded-[2rem] border border-[#173d6d]/10 bg-[#15385f] p-8 text-[#eef3f7] shadow-[0_28px_80px_rgba(21,56,95,0.18)]">
                  <div className="inline-flex items-center gap-2 rounded-full bg-white/10 px-4 py-2 text-xs font-semibold uppercase tracking-[0.18em] text-[#dbe7f2]">
                    <ShieldCheck size={14} />
                    The Livingstone build experience
                  </div>
                  <div className="mt-8 space-y-4">
                    {comparisonRows.map((row) => (
                      <div key={row.livingstone} className="rounded-[1.35rem] bg-white/8 p-4 text-sm leading-7 text-[#dde7ef]">
                        {row.livingstone}
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </section>

          <section id="pricing" className="mx-auto max-w-7xl px-6 py-20">
            <div className="max-w-3xl">
              <p className="text-xs font-semibold uppercase tracking-[0.24em] text-[#7b7090]">
                Growth path
              </p>
              <h2 className={`${headingFont.className} mt-4 text-5xl leading-none text-[#13355a]`}>
                Start with a free website. Upgrade only when you need more.
              </h2>
              <p className="mt-5 text-base leading-8 text-[#4f6785]">
                Pricing belongs after trust is established. The plans are here to show the
                long-term path, not to make the first step feel heavier.
              </p>
            </div>

            <div className="mt-12 grid gap-6 lg:grid-cols-3">
              {plans.map((plan) => (
                <article
                  key={plan.name}
                  className={`rounded-[2rem] border p-7 shadow-[0_22px_70px_rgba(21,56,95,0.08)] ${
                    plan.featured
                      ? "relative border-[#15385f] bg-[#15385f] text-[#eef3f7]"
                      : "border-[#173d6d]/10 bg-white/80 text-[#15385f]"
                  }`}
                >
                  {plan.featured && (
                    <div className="absolute right-5 top-5 rounded-full bg-[#d8b04f] px-3 py-1 text-[0.7rem] font-bold uppercase tracking-[0.18em] text-[#16385f]">
                      Best value
                    </div>
                  )}
                  <p
                    className={`text-xs font-semibold uppercase tracking-[0.24em] ${
                      plan.featured ? "text-[#bfd1e4]" : "text-[#6c85a3]"
                    }`}
                  >
                    {plan.name}
                  </p>
                  <div className="mt-4 flex items-end gap-2">
                    <p className={`${headingFont.className} text-6xl leading-none`}>{plan.price}</p>
                    <p className={`pb-2 text-sm font-medium ${plan.featured ? "text-[#dbe5ee]" : "text-[#6c85a3]"}`}>
                      per month
                    </p>
                  </div>
                  <p className={`mt-5 text-sm leading-7 ${plan.featured ? "text-[#dbe5ee]" : "text-[#4f6785]"}`}>
                    {plan.body}
                  </p>
                  <ul className="mt-6 space-y-3 text-sm">
                    {plan.features.map((feature) => (
                      <li key={feature} className="flex gap-3 leading-6">
                        <Check size={16} className={`mt-1 shrink-0 ${plan.featured ? "text-[#d8b04f]" : "text-[#7c9670]"}`} />
                        <span>{feature}</span>
                      </li>
                    ))}
                  </ul>
                  <LeadFormDialog defaultPlan={plan.name.toLowerCase()}>
                    <button
                      data-track-event="hero_cta_click"
                      data-track-label={`pricing_${plan.name.toLowerCase()}`}
                      className={`mt-8 inline-flex w-full items-center justify-center rounded-full px-5 py-3 text-sm font-semibold transition-transform duration-300 hover:-translate-y-0.5 ${
                        plan.featured ? "bg-[#f5efe4] text-[#15385f]" : "bg-[#15385f] text-[#f8f4ea]"
                      }`}
                    >
                      Apply with {plan.name}
                    </button>
                  </LeadFormDialog>
                </article>
              ))}
            </div>
          </section>

          <section id="faq" className="mx-auto max-w-7xl px-6 pb-20">
            <div className="grid gap-8 lg:grid-cols-[0.85fr_1.15fr]">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.24em] text-[#7b7090]">
                  FAQ
                </p>
                <h2 className={`${headingFont.className} mt-4 text-5xl leading-none text-[#13355a]`}>
                  The questions people ask before they apply.
                </h2>
                <p className="mt-5 text-base leading-8 text-[#4f6785]">
                  This section is here to remove the last layer of hesitation before the application
                  flow begins.
                </p>
              </div>

              <div className="space-y-4">
                {faqs.map((faq, index) => (
                  <details
                    key={faq.question}
                    data-track-event="faq_view"
                    data-track-label={`faq_${index + 1}`}
                    className="group rounded-[1.5rem] border border-[#173d6d]/10 bg-white/72 px-6 py-5 shadow-[0_14px_35px_rgba(21,56,95,0.05)]"
                  >
                    <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-left">
                      <span className="text-base font-semibold text-[#14375d]">{faq.question}</span>
                      <span className="rounded-full bg-[#15385f]/8 p-2 text-[#15385f] transition-transform group-open:rotate-90">
                        <ChevronRight size={16} />
                      </span>
                    </summary>
                    <p className="mt-4 pr-8 text-sm leading-7 text-[#4f6785]">{faq.answer}</p>
                  </details>
                ))}
              </div>
            </div>
          </section>

          <section id="final-cta" className="mx-auto max-w-7xl px-6 pb-28">
            <div className="rounded-[2.3rem] border border-[#173d6d]/10 bg-[linear-gradient(135deg,#173d6d_0%,#15385f_46%,#0f2846_100%)] p-8 text-[#eef3f7] shadow-[0_32px_90px_rgba(21,56,95,0.2)] sm:p-12">
              <div className="max-w-3xl">
                <p className="text-xs font-semibold uppercase tracking-[0.24em] text-[#bfd1e4]">
                  Final step
                </p>
                <h2 className={`${headingFont.className} mt-4 text-5xl leading-none`}>
                  Your business deserves a website that actually looks credible.
                </h2>
                <p className="mt-5 text-base leading-8 text-[#dbe5ee]">
                  Apply for your free website and we will guide you through a short, polished intake
                  flow built to keep the process simple.
                </p>
              </div>

              <div className="mt-8 flex flex-col gap-4 sm:flex-row">
                <LeadFormDialog>
                  <button
                    data-track-event="hero_cta_click"
                    data-track-label="final_cta"
                    className="inline-flex items-center justify-center gap-2 rounded-full bg-[#f5efe4] px-7 py-4 text-sm font-semibold text-[#15385f]"
                  >
                    Apply for Your Free Website
                    <ArrowRight size={16} />
                  </button>
                </LeadFormDialog>
                <div className="flex flex-wrap items-center gap-3 text-sm text-[#dbe5ee]">
                  <span className="inline-flex items-center gap-2 rounded-full bg-white/8 px-4 py-2">
                    <Check size={14} className="text-[#d8b04f]" />
                    No upfront build cost
                  </span>
                  <span className="inline-flex items-center gap-2 rounded-full bg-white/8 px-4 py-2">
                    <Check size={14} className="text-[#d8b04f]" />
                    Human supervised
                  </span>
                  <span className="inline-flex items-center gap-2 rounded-full bg-white/8 px-4 py-2">
                    <Check size={14} className="text-[#d8b04f]" />
                    Easy application
                  </span>
                </div>
              </div>
            </div>
          </section>
        </main>

        <div className="fixed inset-x-0 bottom-0 z-50 border-t border-[#173d6d]/10 bg-[#fbf7ef]/92 px-4 py-3 shadow-[0_-10px_25px_rgba(21,56,95,0.08)] backdrop-blur md:hidden">
          <LeadFormDialog>
            <button
              data-track-event="hero_cta_click"
              data-track-label="mobile_sticky"
              className="inline-flex w-full items-center justify-center rounded-full bg-[#15385f] px-6 py-3.5 text-sm font-semibold text-[#f8f4ea]"
            >
              Apply for Your Free Website
            </button>
          </LeadFormDialog>
        </div>
      </div>
    </div>
  );
}
