import Link from "next/link";
import Image from "next/image";
import { RegisterForm } from "@/components/auth/RegisterForm";

export const metadata = { title: "Register — Livingstone Affiliate" };

export default function RegisterPage() {
  return (
    <div className="min-h-screen bg-[linear-gradient(180deg,#fbf7ef_0%,#f4ecde_100%)] flex items-center justify-center p-4">
      <div className="w-full max-w-sm">
        <div className="text-center mb-8">
          <div className="flex justify-center mb-5">
            <div className="rounded-[2rem] border border-[#1a3a6b]/10 bg-white/85 p-4 shadow-[0_20px_60px_rgba(26,58,107,0.08)]">
              <Image
                src="/logo-mark.png"
                alt="Living Stone Solutions"
                width={120}
                height={120}
                className="rounded-full object-contain"
                priority
              />
            </div>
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
