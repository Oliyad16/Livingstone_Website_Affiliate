"use client";

import { useEffect, useRef, useState } from "react";
import posthog from "posthog-js";
import { ArrowLeft, ArrowRight, Check, ImagePlus, Mail, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

const TOTAL_STEPS = 5;

const OUT_OF_SCOPE = [
  "custom_marketplace",
  "large_ecommerce",
  "advanced_backend",
  "mobile_app",
];

type FormData = {
  businessName: string;
  businessType: string;
  websiteGoal: string;
  planInterest: string;
  contactEmail: string;
  contactPhone: string;
  referenceLinks: string;
  notes: string;
  inspirationFiles: string[];
  scopeChoice: "standard" | "custom" | "";
};

const defaultForm: FormData = {
  businessName: "",
  businessType: "",
  websiteGoal: "",
  planInterest: "",
  contactEmail: "",
  contactPhone: "",
  referenceLinks: "",
  notes: "",
  inspirationFiles: [],
  scopeChoice: "",
};

const stepEvents: Record<number, string> = {
  1: "application_step_1_completed",
  2: "application_step_2_completed",
  3: "application_step_3_completed",
  4: "application_step_4_completed",
};

export function LeadForm({ onClose, defaultPlan }: { onClose?: () => void; defaultPlan?: string }) {
  const [step, setStep] = useState(1);
  const [leadId, setLeadId] = useState<string | null>(null);
  const [form, setForm] = useState<FormData>({
    ...defaultForm,
    planInterest: defaultPlan ?? "",
  });
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [customProject, setCustomProject] = useState(false);
  const latestStepRef = useRef(step);

  useEffect(() => {
    latestStepRef.current = step;
  }, [step]);

  useEffect(() => {
    let active = true;

    fetch("/api/leads", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "start", data: { planInterest: defaultPlan } }),
    })
      .then((response) => response.json())
      .then((data) => {
        if (!active) return;
        setLeadId(data.leadId);
        posthog.capture("application_started", { default_plan: defaultPlan });
      });

    return () => {
      active = false;
    };
  }, [defaultPlan]);

  useEffect(() => {
    return () => {
      if (leadId && !submitted) {
        navigator.sendBeacon(
          "/api/leads",
          JSON.stringify({ action: "abandon", leadId, step: latestStepRef.current })
        );
        posthog.capture("application_abandoned", { step: latestStepRef.current });
      }
    };
  }, [leadId, submitted]);

  const update =
    (field: keyof FormData) =>
    (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
      setForm((previous) => ({ ...previous, [field]: event.target.value }));

  const projectLooksCustom =
    form.scopeChoice === "custom" || OUT_OF_SCOPE.includes(form.businessType);

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files ?? []).map((file) => file.name);
    setForm((previous) => ({ ...previous, inspirationFiles: files }));
    if (files.length > 0) {
      posthog.capture("inspiration_image_uploaded", { file_count: files.length });
    }
  };

  const getStepData = (currentStep: number) => {
    if (currentStep === 1) {
      return {
        businessName: form.businessName,
        metadata: {
          businessType: form.businessType,
        },
      };
    }

    if (currentStep === 2) {
      return {
        websiteGoal: form.websiteGoal,
      };
    }

    if (currentStep === 3) {
      return {
        metadata: {
          referenceLinks: form.referenceLinks,
          notes: form.notes,
          inspirationFiles: form.inspirationFiles,
        },
      };
    }

    if (currentStep === 4) {
      return {
        planInterest: form.planInterest || undefined,
        metadata: {
          scopeChoice: form.scopeChoice,
        },
      };
    }

    return {};
  };

  const handleNext = async () => {
    if (!leadId) return;
    setLoading(true);

    const payload = getStepData(step);
    await fetch("/api/leads", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "step", leadId, step, data: payload }),
    });

    const stepEvent = stepEvents[step];
    if (stepEvent) posthog.capture(stepEvent);
    if (step === 3 && form.referenceLinks.trim()) {
      posthog.capture("reference_link_added");
    }

    if (step === 4) {
      setCustomProject(projectLooksCustom);
      if (projectLooksCustom) {
        posthog.capture("custom_quote_clicked", { source: "application_flow" });
      }
    }

    setStep((current) => current + 1);
    setLoading(false);
  };

  const handleSubmit = async () => {
    if (!leadId) return;
    setLoading(true);

    await fetch("/api/leads", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "submit",
        leadId,
        data: {
          businessName: form.businessName,
          websiteGoal: form.websiteGoal,
          planInterest: form.planInterest || undefined,
          contactEmail: form.contactEmail,
          contactPhone: form.contactPhone,
          metadata: {
            businessType: form.businessType,
            referenceLinks: form.referenceLinks,
            notes: form.notes,
            inspirationFiles: form.inspirationFiles,
            scopeChoice: form.scopeChoice,
            customProject: projectLooksCustom,
          },
        },
      }),
    });

    posthog.capture("application_contact_completed");
    posthog.capture("application_submitted", {
      custom_project: projectLooksCustom,
    });

    setSubmitted(true);
    setLoading(false);
  };

  if (submitted) {
    return (
      <div className="px-8 py-12 text-center sm:px-12">
        <div className="mx-auto inline-flex rounded-full bg-[#15385f]/8 p-4 text-[#15385f]">
          <Check size={24} />
        </div>
        <h3 className="mt-6 text-3xl font-semibold tracking-tight text-[#15385f]">
          {customProject ? "Your request is in." : "Your application is in."}
        </h3>
        <p className="mx-auto mt-4 max-w-xl text-sm leading-7 text-[#4f6785]">
          {customProject
            ? "We’ll review the scope and follow up with the right next step for a custom quote."
            : "We’ll review your details and follow up with a website plan and next steps."}
        </p>
        {onClose && (
          <Button
            onClick={onClose}
            variant="outline"
            className="mt-8 rounded-full border-[#173d6d]/12 bg-white/70 px-6"
          >
            Close
          </Button>
        )}
      </div>
    );
  }

  return (
    <div className="w-full max-w-2xl px-8 pb-8 pt-2 sm:px-10">
      <div className="mb-8">
        <div className="mb-3 flex items-center justify-between text-xs font-semibold uppercase tracking-[0.2em] text-[#6d84a0]">
          <span>Application step {step} of {TOTAL_STEPS}</span>
          <span>{Math.round((step / TOTAL_STEPS) * 100)}%</span>
        </div>
        <div className="h-2 overflow-hidden rounded-full bg-[#15385f]/8">
          <div
            className="h-full rounded-full bg-[linear-gradient(90deg,#15385f_0%,#7c9670_58%,#d8b04f_100%)] transition-all duration-300"
            style={{ width: `${(step / TOTAL_STEPS) * 100}%` }}
          />
        </div>
      </div>

      {step === 1 && (
        <div className="space-y-6">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full bg-[#15385f]/8 px-3 py-1.5 text-[0.72rem] font-semibold uppercase tracking-[0.18em] text-[#5b7390]">
              <Sparkles size={13} className="text-[#7c9670]" />
              Business basics
            </div>
            <h3 className="mt-4 text-3xl font-semibold tracking-tight text-[#15385f]">
              Tell us about your business
            </h3>
            <p className="mt-3 text-sm leading-7 text-[#4f6785]">
              A few quick basics help us shape the website around the business instead of dropping
              you into a generic template.
            </p>
          </div>

          <div>
            <Label htmlFor="businessName">Business name</Label>
            <Input
              id="businessName"
              value={form.businessName}
              onChange={update("businessName")}
              placeholder="Oak & Pine Studio"
              className="mt-2 h-12 rounded-2xl border-[#173d6d]/10 bg-white/80"
            />
          </div>

          <div>
            <Label htmlFor="businessType">What kind of website is this?</Label>
            <Select
              value={form.businessType}
              onValueChange={(value) => setForm((previous) => ({ ...previous, businessType: value ?? "" }))}
            >
              <SelectTrigger className="mt-2 h-12 rounded-2xl border-[#173d6d]/10 bg-white/80">
                <SelectValue placeholder="Choose the closest fit" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="local_service">Local service business</SelectItem>
                <SelectItem value="professional">Professional / consultant</SelectItem>
                <SelectItem value="restaurant">Restaurant / food</SelectItem>
                <SelectItem value="creative">Creative / portfolio</SelectItem>
                <SelectItem value="nonprofit">Non-profit</SelectItem>
                <SelectItem value="small_ecommerce">Small online store</SelectItem>
                <SelectItem value="custom_marketplace">Marketplace / multi-vendor</SelectItem>
                <SelectItem value="large_ecommerce">Large ecommerce</SelectItem>
                <SelectItem value="advanced_backend">Custom app / advanced backend</SelectItem>
                <SelectItem value="mobile_app">Mobile app</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
      )}

      {step === 2 && (
        <div className="space-y-6">
          <div>
            <h3 className="text-3xl font-semibold tracking-tight text-[#15385f]">
              What should the website help you achieve?
            </h3>
            <p className="mt-3 text-sm leading-7 text-[#4f6785]">
              Tell us what success looks like. More leads, more bookings, a better first
              impression, or a clearer explanation of what you do.
            </p>
          </div>

          <div>
            <Label htmlFor="websiteGoal">Website goal</Label>
            <Textarea
              id="websiteGoal"
              value={form.websiteGoal}
              onChange={update("websiteGoal")}
              placeholder="We want the website to make us look more established and turn more visitors into inquiries."
              className="mt-2 min-h-36 rounded-[1.4rem] border-[#173d6d]/10 bg-white/80"
              rows={5}
            />
          </div>
        </div>
      )}

      {step === 3 && (
        <div className="space-y-6">
          <div>
            <h3 className="text-3xl font-semibold tracking-tight text-[#15385f]">
              Share examples you like
            </h3>
            <p className="mt-3 text-sm leading-7 text-[#4f6785]">
              Reference links, screenshots, or visual notes help us understand the tone you want.
              This part is optional, but it usually makes the result stronger.
            </p>
          </div>

          <div>
            <Label htmlFor="referenceLinks">Reference links</Label>
            <Textarea
              id="referenceLinks"
              value={form.referenceLinks}
              onChange={update("referenceLinks")}
              placeholder="https://example.com&#10;https://another-example.com"
              className="mt-2 min-h-28 rounded-[1.4rem] border-[#173d6d]/10 bg-white/80"
              rows={4}
            />
          </div>

          <div>
            <Label htmlFor="notes">Style notes</Label>
            <Textarea
              id="notes"
              value={form.notes}
              onChange={update("notes")}
              placeholder="We want it to feel calm, premium, and easy to trust. Warm neutrals, strong typography, and no clutter."
              className="mt-2 min-h-28 rounded-[1.4rem] border-[#173d6d]/10 bg-white/80"
              rows={4}
            />
          </div>

          <div className="rounded-[1.4rem] border border-dashed border-[#173d6d]/18 bg-white/55 p-5">
            <div className="flex items-center gap-3">
              <div className="rounded-full bg-[#15385f]/8 p-3 text-[#15385f]">
                <ImagePlus size={18} />
              </div>
              <div>
                <p className="text-sm font-semibold text-[#15385f]">Upload inspiration screenshots</p>
                <p className="text-xs leading-6 text-[#5b7390]">
                  Optional for now. We use the filenames for intake tracking in this flow.
                </p>
              </div>
            </div>
            <input
              id="inspirationFiles"
              type="file"
              multiple
              accept="image/*"
              onChange={handleFileChange}
              className="mt-4 block w-full text-sm text-[#4f6785] file:mr-4 file:rounded-full file:border-0 file:bg-[#15385f] file:px-4 file:py-2 file:text-sm file:font-semibold file:text-[#f8f4ea]"
            />
            {form.inspirationFiles.length > 0 && (
              <div className="mt-4 flex flex-wrap gap-2">
                {form.inspirationFiles.map((file) => (
                  <span
                    key={file}
                    className="rounded-full bg-[#15385f]/8 px-3 py-1.5 text-xs text-[#4f6785]"
                  >
                    {file}
                  </span>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {step === 4 && (
        <div className="space-y-6">
          <div>
            <h3 className="text-3xl font-semibold tracking-tight text-[#15385f]">
              Let’s make sure your project is a fit
            </h3>
            <p className="mt-3 text-sm leading-7 text-[#4f6785]">
              The free offer is best for standard small-business websites. If the project is larger
              or more custom, we can still route you toward the right quote.
            </p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            {[
              {
                value: "standard",
                title: "Standard website project",
                body: "A business website focused on trust, information, leads, bookings, or a clean online presence.",
              },
              {
                value: "custom",
                title: "Likely needs custom scope",
                body: "A larger or more technical project, such as a marketplace, advanced platform, or broader custom build.",
              },
            ].map((option) => (
              <button
                key={option.value}
                onClick={() =>
                  setForm((previous) => ({
                    ...previous,
                    scopeChoice: option.value as FormData["scopeChoice"],
                  }))
                }
                className={`rounded-[1.5rem] border-2 p-5 text-left transition-all ${
                  form.scopeChoice === option.value
                    ? "border-[#15385f] bg-[#15385f]/5"
                    : "border-[#173d6d]/10 bg-white/70 hover:border-[#173d6d]/20"
                }`}
              >
                <div className="text-base font-semibold text-[#15385f]">{option.title}</div>
                <p className="mt-3 text-sm leading-7 text-[#4f6785]">{option.body}</p>
              </button>
            ))}
          </div>

          <div className="rounded-[1.5rem] border border-[#173d6d]/10 bg-white/60 p-5">
            <Label className="text-sm font-semibold text-[#15385f]">If you already know, pick a support path</Label>
            <div className="mt-4 grid gap-3">
              {[
                { value: "starter", label: "Starter", desc: "Hosting, maintenance, and essentials" },
                { value: "growth", label: "Growth", desc: "Lead tools, SEO, and growth support" },
                { value: "pro", label: "Pro", desc: "More customization and ongoing support" },
              ].map((plan) => (
                <button
                  key={plan.value}
                  onClick={() => setForm((previous) => ({ ...previous, planInterest: plan.value }))}
                  className={`rounded-[1.25rem] border px-4 py-4 text-left transition-all ${
                    form.planInterest === plan.value
                      ? "border-[#15385f] bg-[#15385f]/5"
                      : "border-[#173d6d]/10 bg-white/75"
                  }`}
                >
                  <div className="flex items-center justify-between gap-4">
                    <span className="font-semibold text-[#15385f]">{plan.label}</span>
                    {plan.value === "growth" && (
                      <span className="rounded-full bg-[#d8b04f] px-2 py-0.5 text-[0.65rem] font-bold uppercase tracking-[0.16em] text-[#15385f]">
                        Best value
                      </span>
                    )}
                  </div>
                  <p className="mt-2 text-sm text-[#5a7290]">{plan.desc}</p>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {step === 5 && (
        <div className="space-y-6">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full bg-[#15385f]/8 px-3 py-1.5 text-[0.72rem] font-semibold uppercase tracking-[0.18em] text-[#5b7390]">
              <Mail size={13} className="text-[#7c9670]" />
              Final step
            </div>
            <h3 className="mt-4 text-3xl font-semibold tracking-tight text-[#15385f]">
              Where can we send your website plan?
            </h3>
            <p className="mt-3 text-sm leading-7 text-[#4f6785]">
              {projectLooksCustom
                ? "We’ll use this to follow up about the right scope and custom quote."
                : "We’ll use this to follow up with your website plan and next steps."}
            </p>
          </div>

          <div>
            <Label htmlFor="contactEmail">Email address</Label>
            <Input
              id="contactEmail"
              type="email"
              value={form.contactEmail}
              onChange={update("contactEmail")}
              placeholder="you@yourbusiness.com"
              className="mt-2 h-12 rounded-2xl border-[#173d6d]/10 bg-white/80"
            />
          </div>

          <div>
            <Label htmlFor="contactPhone">Phone number (optional)</Label>
            <Input
              id="contactPhone"
              type="tel"
              value={form.contactPhone}
              onChange={update("contactPhone")}
              placeholder="+1 (555) 000-0000"
              className="mt-2 h-12 rounded-2xl border-[#173d6d]/10 bg-white/80"
            />
          </div>
        </div>
      )}

      <div className="mt-8 flex gap-3">
        {step > 1 && (
          <Button
            variant="outline"
            onClick={() => setStep((current) => current - 1)}
            disabled={loading}
            className="h-12 flex-1 rounded-full border-[#173d6d]/12 bg-white/70 text-[#15385f]"
          >
            <ArrowLeft size={16} />
            Back
          </Button>
        )}
        {step < TOTAL_STEPS ? (
          <Button
            onClick={handleNext}
            disabled={loading || !isStepValid(step, form)}
            className="h-12 flex-1 rounded-full bg-[#15385f] text-[#f8f4ea] hover:bg-[#0f2e4f]"
          >
            {loading ? "Saving..." : "Continue"}
            <ArrowRight size={16} />
          </Button>
        ) : (
          <Button
            onClick={handleSubmit}
            disabled={loading || !form.contactEmail}
            className="h-12 flex-1 rounded-full bg-[#15385f] text-[#f8f4ea] hover:bg-[#0f2e4f]"
          >
            {loading
              ? "Submitting..."
              : projectLooksCustom
              ? "Request custom quote"
              : "Apply for my free website"}
          </Button>
        )}
      </div>
    </div>
  );
}

function isStepValid(step: number, form: FormData) {
  if (step === 1) return Boolean(form.businessName && form.businessType);
  if (step === 2) return Boolean(form.websiteGoal);
  if (step === 4) return Boolean(form.scopeChoice);
  return true;
}
