import Link from "next/link";
import { BrandLogo } from "@/components/BrandLogo";
import { RegisterForm } from "@/components/auth/RegisterForm";

export const metadata = { title: "Register — Livingstone Affiliate" };

export default function RegisterPage() {
  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
      <div className="w-full max-w-sm">
        <div className="text-center mb-8">
          <div className="flex justify-center mb-4">
            <BrandLogo size="lg" showText={false} />
          </div>
          <h1 className="text-xl font-bold text-[#1a3a6b]">Living Stone Solutions</h1>
          <p className="text-xs text-gray-400 mt-0.5 uppercase tracking-wide">Affiliate Channel</p>
        </div>
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-8">
          <h2 className="text-lg font-bold mb-2">Become an affiliate</h2>
          <p className="text-sm text-gray-500 mb-6">
            Earn commissions by referring clients to Living Stone Solutions.
          </p>
          <RegisterForm />
          <p className="text-sm text-center text-gray-500 mt-6">
            Already have an account?{" "}
            <Link href="/login" className="text-[#1a3a6b] font-medium hover:underline">
              Sign in
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
