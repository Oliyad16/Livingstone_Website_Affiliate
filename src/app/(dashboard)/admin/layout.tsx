import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { headers } from "next/headers";
import Link from "next/link";
import {
  LayoutDashboard,
  Users,
  FileText,
  CreditCard,
  BarChart2,
  Settings,
  LogOut,
} from "lucide-react";
import { BrandLogo } from "@/components/BrandLogo";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) redirect("/login");
  if (session.user.role !== "admin") redirect("/affiliate");

  const nav = [
    { href: "/admin", label: "Overview", icon: LayoutDashboard },
    { href: "/admin/affiliates", label: "Affiliates", icon: Users },
    { href: "/admin/leads", label: "Leads", icon: FileText },
    { href: "/admin/payouts", label: "Payouts", icon: CreditCard },
    { href: "/admin/analytics", label: "Analytics", icon: BarChart2 },
    { href: "/admin/settings", label: "Settings", icon: Settings },
  ];

  return (
    <div className="flex min-h-screen bg-gray-50">
      <aside className="w-60 bg-white border-r border-gray-200 flex flex-col">
        <div className="p-4 border-b border-gray-100">
          <BrandLogo size="sm" />
          <div className="text-[10px] text-gray-400 font-medium mt-2 pl-0.5 uppercase tracking-wide">
            Admin Dashboard
          </div>
        </div>
        <nav className="flex-1 p-4 space-y-1">
          {nav.map(({ href, label, icon: Icon }) => (
            <Link
              key={href}
              href={href}
              className="flex items-center gap-3 px-3 py-2 rounded-lg text-sm text-gray-700 hover:bg-gray-100 transition-colors"
            >
              <Icon size={16} />
              {label}
            </Link>
          ))}
        </nav>
        <div className="p-4 border-t border-gray-100">
          <div className="text-xs text-gray-500 mb-2 truncate">{session.user.email}</div>
          <form action="/api/auth/sign-out" method="POST">
            <button type="submit" className="flex items-center gap-2 text-sm text-gray-500 hover:text-gray-700">
              <LogOut size={14} />
              Sign out
            </button>
          </form>
        </div>
      </aside>
      <main className="flex-1 p-8 overflow-auto">{children}</main>
    </div>
  );
}
