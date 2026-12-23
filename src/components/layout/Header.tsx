"use client";

import Link from "next/link";
import Image from "next/image";
import { useState } from "react";
import { usePathname } from "next/navigation";
import { Menu, X } from "lucide-react";
import { useI18n } from "@/components/i18n/LocaleProvider";
import { LanguageSelector } from "@/components/i18n/LanguageSelector";

export function Header({ userEmail }: { userEmail?: string | null }) {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const { t } = useI18n();
  const isWorkspace = pathname === "/";
  const isLight = isWorkspace || pathname === "/auth/sign-in";

  const nav = [
    { href: "/", label: t("nav.workspace") },
    { href: "/research", label: t("nav.research") },
    { href: "/library", label: t("nav.library") },
    { href: "/about", label: t("nav.about") },
  ];

  return (
    <header style={{position:'sticky', top:0, zIndex:50, background: isLight ? '#ffffff' : 'rgba(7,17,31,0.96)', backdropFilter:'blur(16px)', borderBottom: isLight ? '1px solid #dbe5ef' : '1px solid rgba(127,212,230,0.12)'}}>
      <div style={{maxWidth: isWorkspace ? 'none' : 1280, margin: isWorkspace ? undefined : '0 auto', padding: isWorkspace ? '0 10px' : '0 24px', minHeight:64, display:'flex', alignItems:'center', justifyContent:'space-between', gap:8, paddingTop:8, paddingBottom:8}}>
        <div style={{display:'flex', alignItems:'center', gap:10, minWidth:0, flex:'1 1 auto'}}>
          <Link href="/" style={{display:'inline-flex', alignItems:'center', gap:8, flexShrink:1, minWidth:0}} aria-label="ORVANTA home">
            <Image src={isLight ? "/logo-orvanta.svg" : "/logo-orvanta-light.svg"} alt="ORVANTA" width={190} height={44} priority style={{height:30, width:'auto', maxWidth:'min(140px, 38vw)', objectFit:'contain'}} />
          </Link>
          {isWorkspace && <div className="workspace-header-subtitle" style={{paddingLeft:10, borderLeft:'1px solid #d7e3ee', minWidth:0}}><p style={{fontSize:11, letterSpacing:'0.08em', textTransform:'uppercase', color:'#4b6b57', whiteSpace:'nowrap', overflow:'hidden', textOverflow:'ellipsis', fontWeight:700}}>{t("workspace.headerTitle")}</p></div>}
        </div>

        <nav className="hidden lg:flex" style={{alignItems:'center', gap:24}} aria-label="Primary">
          {nav.map((item) => {
            const active = item.href === "/" ? pathname === "/" : (pathname === item.href || pathname.startsWith(item.href + "/"));
            return (
              <Link key={item.href} href={item.href} style={{fontSize:13, letterSpacing:'0.02em', color: active ? (isLight?'#1f6a45':'#9fd3e2') : (isLight?'#5b6b7c':'rgba(214,228,241,0.78)'), textDecoration:'none', fontWeight: active?600:500}}>
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div style={{display:'flex', alignItems:'center', gap:8, flexShrink:0}}>
          <LanguageSelector />
          <div className="hidden lg:flex" style={{alignItems:'center', gap:12}}>
            {userEmail ? (
              <Link href="/account" style={{fontSize:13, color: isLight?'#1f6a45':'#9fd3e2', padding:'0 8px', textDecoration:'none', fontWeight:600}}>{t("nav.account")}</Link>
            ) : (
              <Link href="/auth/sign-in" style={{fontSize:13, color: isLight?'#425466':'rgba(214,228,241,0.78)', padding:'0 8px', textDecoration:'none', fontWeight:600}}>{t("nav.signIn")}</Link>
            )}
          </div>
          <button className="lg:hidden" style={{color: isLight?'#243b53':'#eef3f8', padding:8, background:'transparent', border:'none'}} aria-label={open ? t("nav.closeMenu") : t("nav.openMenu")} aria-expanded={open} onClick={() => setOpen((v) => !v)}>
            {open ? <X size={24} /> : <Menu size={24} />}
          </button>
        </div>
      </div>

      {open && (
        <div className="lg:hidden" style={{borderTop: isLight?'1px solid #dbe5ef':'1px solid rgba(127,212,230,0.12)', background: isLight?'#ffffff':'rgba(8,19,33,0.98)', backdropFilter:'blur(16px)'}}>
          <nav style={{padding:'20px 24px', display:'flex', flexDirection:'column', gap:4}} aria-label="Mobile">
            {nav.map((item) => (
              <Link key={item.href} href={item.href} onClick={() => setOpen(false)} style={{padding:'12px 0', fontSize:15, color: isLight?'#243b53':'rgba(230,237,243,0.9)', borderBottom: isLight?'1px solid #e6edf3':'1px solid rgba(255,255,255,0.06)', textDecoration:'none'}}>
                {item.label}
              </Link>
            ))}
            <div style={{paddingTop:16, display:'flex', flexDirection:'column', gap:12}}>
              {userEmail ? (
                <Link href="/account" onClick={() => setOpen(false)} style={{padding:'10px 14px', border:isLight?'1px solid #cfdbe7':'1px solid rgba(255,255,255,0.2)', color:isLight?'#243b53':'#eef3f8', textDecoration:'none', textAlign:'center', borderRadius:8}}>{t("nav.account")}</Link>
              ) : (
                <Link href="/auth/sign-in" onClick={() => setOpen(false)} style={{padding:'10px 14px', border:isLight?'1px solid #cfdbe7':'1px solid rgba(255,255,255,0.2)', color:isLight?'#243b53':'#eef3f8', textDecoration:'none', textAlign:'center', borderRadius:8}}>{t("nav.signIn")}</Link>
              )}
            </div>
          </nav>
        </div>
      )}
    </header>
  );
}
