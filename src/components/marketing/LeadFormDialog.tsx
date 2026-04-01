"use client";

import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { LeadForm } from "./LeadForm";
import { ArrowRight, BadgeCheck } from "lucide-react";

interface LeadFormDialogProps {
  children: React.ReactNode;
  defaultPlan?: string;
}

export function LeadFormDialog({ children, defaultPlan }: LeadFormDialogProps) {
  const [open, setOpen] = useState(false);
  const [started, setStarted] = useState(false);

  const handleOpenChange = (next: boolean) => {
    setOpen(next);
    if (!next) setStarted(false);
  };

  return (
    <>
      <span onClick={() => setOpen(true)} className="cursor-pointer">
        {children}
      </span>
      <Dialog open={open} onOpenChange={handleOpenChange}>
        <DialogContent className="max-w-2xl border-[#173d6d]/10 bg-[#fbf7ef] p-0 shadow-[0_30px_90px_rgba(21,56,95,0.18)]">
          <DialogHeader>
            <DialogTitle className="sr-only">Apply for your free website</DialogTitle>
          </DialogHeader>
          {!started ? (
            <div className="grid gap-6 p-8 sm:p-10">
              <div className="inline-flex w-fit items-center gap-2 rounded-full bg-[#15385f]/8 px-4 py-2 text-xs font-semibold uppercase tracking-[0.22em] text-[#5b7390]">
                <BadgeCheck size={14} className="text-[#7c9670]" />
                Short guided application
              </div>
              <div>
                <h2 className="text-3xl font-semibold tracking-tight text-[#15385f]">
                  Let&apos;s build your site.
                </h2>
                <p className="mt-3 max-w-xl text-sm leading-7 text-[#4f6785]">
                  The application takes just a few short steps. We&apos;ll ask about your business,
                  what the website needs to accomplish, and the kind of look you want.
                </p>
              </div>
              <div className="grid gap-4 sm:grid-cols-3">
                {[
                  "Share business basics",
                  "Show us your goals and references",
                  "Finish with contact details",
                ].map((item) => (
                  <div
                    key={item}
                    className="rounded-[1.25rem] border border-[#173d6d]/10 bg-white/72 px-4 py-4 text-sm text-[#35516f]"
                  >
                    {item}
                  </div>
                ))}
              </div>
              <button
                onClick={() => setStarted(true)}
                className="inline-flex items-center justify-center gap-2 rounded-full bg-[#15385f] px-6 py-3.5 text-sm font-semibold text-[#f8f4ea] transition-transform duration-300 hover:-translate-y-0.5"
              >
                Start application
                <ArrowRight size={16} />
              </button>
            </div>
          ) : (
            <LeadForm onClose={() => handleOpenChange(false)} defaultPlan={defaultPlan} />
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
