"use client";

import Link from "next/link";
import Image from "next/image";
import { useState } from "react";
import { usePathname } from "next/navigation";
import { Menu, X, UserRound } from "lucide-react";
import { useI18n } from "@/components/i18n/LocaleProvider";
import { LanguageSelector } from "@/components/i18n/LanguageSelector";
import { ACCOUNTS_ENABLED } from "@/lib/config";

export function Header({ userEmail }: { userEmail?: string | null }) {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const { t } = useI18n();
  const nav = [
    { href: "/", label: t("nav.workspace") },
    { href: "/research", label: t("nav.research") },
    { href: "/library", label: t("nav.library") },
    { href: "/about", label: t("nav.about") },
  ];
  const account = userEmail ? { href: "/account", label: t("nav.account") } : { href: "/auth/sign-in", label: t("nav.signIn") };
  const links = (onClick?: () => void) => nav.map((item) => {
    const active = item.href === "/" ? pathname === "/" : pathname === item.href || pathname.startsWith(item.href + "/");
    return <Link key={item.href} href={item.href} onClick={onClick} className={active ? "is-on" : ""}>{item.label}</Link>;
  });

  return (
    <header className="ov-header">
      <div className="ov-header-row">
        <Link href="/" className="ov-brand" aria-label="ORVANTA home">
          <Image src="/logo-mark.svg" alt="" width={32} height={32} priority unoptimized />
          <span dir="ltr">ORVANTA</span>
        </Link>
        <nav className="ov-nav" aria-label="Primary">{links()}</nav>
        <div className="ov-header-actions">
          <LanguageSelector />
          {ACCOUNTS_ENABLED && <Link href={account.href} className="ov-account" aria-label={account.label}><UserRound size={17} /><span>{account.label}</span></Link>}
          <button className="ov-burger" aria-label={open ? t("nav.closeMenu") : t("nav.openMenu")} aria-expanded={open} onClick={() => setOpen((v) => !v)}>
            {open ? <X size={22} /> : <Menu size={22} />}
          </button>
        </div>
      </div>
      {open && <nav className="ov-drawer" aria-label="Mobile">{links(() => setOpen(false))}{ACCOUNTS_ENABLED && <Link href={account.href} onClick={() => setOpen(false)}>{account.label}</Link>}</nav>}
    </header>
  );
}
