"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Receipt, LogOut, Plus, UploadCloud } from "lucide-react";
import { Button } from "@/components/ui/button";
import { createSupabaseBrowserClient } from "@/lib/supabase/browser";
import { cn } from "@/lib/utils";

const links = [
  { href: "/dashboard", label: "Dashboard" },
  { href: "/expenses/new", label: "New expense", icon: Plus },
  { href: "/receipts/upload", label: "Upload receipt", icon: UploadCloud }
];

export function AppNav() {
  const pathname = usePathname();
  const router = useRouter();
  const isLogin = pathname === "/login";

  async function signOut() {
    const supabase = createSupabaseBrowserClient();
    await supabase.auth.signOut();
    router.push("/login");
    router.refresh();
  }

  if (isLogin) {
    return null;
  }

  return (
    <header className="border-b border-border bg-white/85 backdrop-blur">
      <div className="mx-auto flex max-w-6xl flex-col gap-3 px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
        <Link href="/dashboard" className="flex items-center gap-2 font-semibold">
          <span className="flex h-9 w-9 items-center justify-center rounded-md bg-teal-700 text-white">
            <Receipt size={20} aria-hidden="true" />
          </span>
          ReceiptBuddy
        </Link>
        <nav className="flex flex-wrap items-center gap-2">
          {links.map((link) => {
            const Icon = link.icon;
            const active = pathname === link.href;
            return (
              <Link
                key={link.href}
                href={link.href}
                className={cn(
                  "inline-flex h-9 items-center gap-2 rounded-md px-3 text-sm font-medium text-muted-foreground hover:bg-slate-100 hover:text-foreground",
                  active && "bg-slate-100 text-foreground"
                )}
              >
                {Icon ? <Icon size={16} aria-hidden="true" /> : null}
                {link.label}
              </Link>
            );
          })}
          <Button variant="ghost" onClick={signOut} className="h-9 px-3" title="Log out">
            <LogOut size={16} aria-hidden="true" />
            Log out
          </Button>
        </nav>
      </div>
    </header>
  );
}
