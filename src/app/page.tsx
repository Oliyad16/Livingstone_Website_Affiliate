import type { Metadata } from "next";
import { AffiliateLandingPage } from "@/components/marketing/AffiliateLandingPage";

export const metadata: Metadata = {
  title: "Affiliate Program — Living Stone Solutions",
  description:
    "Earn recurring commissions by referring clients to Living Stone Solutions. Up to 20% on every monthly payment, forever.",
};

export default function Home() {
  return <AffiliateLandingPage />;
}
