import type { Metadata } from "next";
import { AffiliateLandingPage } from "@/components/marketing/AffiliateLandingPage";

export const metadata: Metadata = {
  title: "Affiliate Program — Living Stone Solutions",
  description:
    "Earn recurring commissions by referring clients to Living Stone Solutions. 15% on every monthly payment.",
};

export default function Home() {
  return <AffiliateLandingPage />;
}
