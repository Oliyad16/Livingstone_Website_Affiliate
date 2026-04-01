"use client";

import { useEffect } from "react";
import posthog from "posthog-js";

const sectionEvents = [
  { id: "social-proof", event: "social_proof_view" },
  { id: "how-it-works", event: "how_it_works_view" },
  { id: "free-scope", event: "free_scope_view" },
  { id: "comparison", event: "comparison_view" },
  { id: "pricing", event: "pricing_view" },
  { id: "faq", event: "faq_view" },
  { id: "final-cta", event: "final_cta_view" },
];

function readCookie(name: string) {
  const match = document.cookie.match(new RegExp(`(?:^|; )${name}=([^;]*)`));
  return match ? decodeURIComponent(match[1]) : undefined;
}

function getDeviceType() {
  if (/Tablet|iPad/i.test(navigator.userAgent)) return "tablet";
  if (/Mobile|Android|iPhone/i.test(navigator.userAgent)) return "mobile";
  return "desktop";
}

export function LandingExperienceTracker({ variant }: { variant: string }) {
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const context = {
      page_variant: variant,
      affiliate_code: params.get("ref") ?? readCookie("la_ref"),
      utm_source: params.get("utm_source") ?? undefined,
      utm_medium: params.get("utm_medium") ?? undefined,
      utm_campaign: params.get("utm_campaign") ?? undefined,
      referrer: document.referrer || undefined,
      device: getDeviceType(),
      path: window.location.pathname,
    };

    posthog.capture("landing_page_view", context);

    const emittedScrollDepths = new Set<number>();
    const seenSections = new Set<string>();

    const handleScroll = () => {
      const scrollableHeight = document.documentElement.scrollHeight - window.innerHeight;
      const progress =
        scrollableHeight <= 0 ? 100 : Math.round((window.scrollY / scrollableHeight) * 100);

      [25, 50, 75, 100].forEach((mark) => {
        if (progress >= mark && !emittedScrollDepths.has(mark)) {
          emittedScrollDepths.add(mark);
          posthog.capture(`scroll_${mark}`, context);
        }
      });
    };

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          const id = (entry.target as HTMLElement).id;
          const match = sectionEvents.find((section) => section.id === id);
          if (!match || seenSections.has(match.event)) return;
          seenSections.add(match.event);
          posthog.capture(match.event, context);
        });
      },
      {
        threshold: 0.45,
        rootMargin: "0px 0px -12% 0px",
      }
    );

    sectionEvents.forEach((section) => {
      const node = document.getElementById(section.id);
      if (node) observer.observe(node);
    });

    const handleClick = (event: MouseEvent) => {
      const target = (event.target as HTMLElement | null)?.closest<HTMLElement>("[data-track-event]");
      if (!target) return;

      const trackEvent = target.dataset.trackEvent;
      if (!trackEvent) return;

      posthog.capture(trackEvent, {
        ...context,
        label: target.dataset.trackLabel,
        text: target.textContent?.trim(),
      });
    };

    const faqDetails = Array.from(
      document.querySelectorAll<HTMLDetailsElement>("details[data-track-event]")
    );
    const cleanupFaqListeners = faqDetails.map((item) => {
      const onToggle = () => {
        if (!item.open) return;
        const eventName = item.dataset.trackEvent;
        if (!eventName) return;
        posthog.capture(eventName, {
          ...context,
          label: item.dataset.trackLabel,
        });
      };

      item.addEventListener("toggle", onToggle);
      return () => item.removeEventListener("toggle", onToggle);
    });

    handleScroll();
    window.addEventListener("scroll", handleScroll, { passive: true });
    document.addEventListener("click", handleClick);

    return () => {
      observer.disconnect();
      cleanupFaqListeners.forEach((cleanup) => cleanup());
      window.removeEventListener("scroll", handleScroll);
      document.removeEventListener("click", handleClick);
    };
  }, [variant]);

  return null;
}
