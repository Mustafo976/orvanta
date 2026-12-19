"use client";

import Link from "next/link";
import Image from "next/image";
import { useState } from "react";
import { usePathname } from "next/navigation";
import { Menu, X } from "lucide-react";

const nav = [
  { href: "/explore", label: "Explore Earth" },
  { href: "/research", label: "Research Areas" },
  { href: "/library", label: "Research Library" },
  { href: "/about", label: "About" },
];

export function Header({ userEmail }: { userEmail?: string | null }) {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();

  return (
    <header className="sticky top-0 z-50 bg-[#081321]/82 backdrop-blur-xl border-b border-[rgba(127,212,230,0.12)]">
      <div className="container-shell flex items-center justify-between h-[78px]">
        <Link href="/" className="flex items-center gap-3 shrink-0" aria-label="ORVANTA home">
          <Image src="/logo-orvanta-light.svg" alt="ORVANTA" width={210} height={48} priority className="h-10 w-auto" />
        </Link>

        <nav className="hidden lg:flex items-center gap-8" aria-label="Primary">
          {nav.map((item) => {
            const active = pathname === item.href || pathname.startsWith(item.href + "/");
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`text-[13px] tracking-[0.06em] transition-colors ${active ? "text-[#9fd3e2]" : "text-[#d6e4f1]/78 hover:text-[#9fd3e2]"}`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="hidden lg:flex items-center gap-5">
          {userEmail ? (
            <Link href="/account" className="text-[13px] text-[#9fd3e2] hover:text-[#c8edf5] tracking-[0.04em]">
              My Account
            </Link>
          ) : (
            <Link href="/auth/sign-in" className="text-[13px] text-[#d6e4f1]/78 hover:text-[#9fd3e2] tracking-[0.04em]">
              Sign in
            </Link>
          )}
          <Link href="/explore" className="btn-primary !py-3 !px-5 !text-[12px]">
            Explore Earth
          </Link>
        </div>

        <button
          className="lg:hidden text-[#eef3f8] p-2 -mr-2"
          aria-label={open ? "Close menu" : "Open menu"}
          aria-expanded={open}
          onClick={() => setOpen((v) => !v)}
        >
          {open ? <X size={24} /> : <Menu size={24} />}
        </button>
      </div>

      {open && (
        <div className="lg:hidden border-t border-[rgba(127,212,230,0.12)] bg-[#081321]/96 backdrop-blur-xl">
          <nav className="container-shell py-6 flex flex-col gap-1" aria-label="Mobile">
            {nav.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setOpen(false)}
                className="py-3 text-[15px] text-[#E6EDF3]/90 hover:text-[#9fd3e2] border-b border-white/5"
              >
                {item.label}
              </Link>
            ))}
            <div className="pt-5 flex flex-col gap-3">
              {userEmail ? (
                <Link href="/account" onClick={() => setOpen(false)} className="btn-outline justify-center">My Account</Link>
              ) : (
                <Link href="/auth/sign-in" onClick={() => setOpen(false)} className="btn-outline justify-center">Sign in</Link>
              )}
              <Link href="/explore" onClick={() => setOpen(false)} className="btn-primary justify-center">Explore Earth</Link>
            </div>
          </nav>
        </div>
      )}
    </header>
  );
}
