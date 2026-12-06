"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowUpRight, Menu, X } from "lucide-react";
import { NoctilisLogo } from "@/components/brand/NoctilisLogo";

const NAV_LINKS = [
  { href: "/", label: "Accueil" },
  { href: "/spectacles", label: "Nos spectacles" },
  { href: "/entreprises", label: "Pour les entreprises" },
  { href: "/comment-ca-marche", label: "Comment ça marche ?" },
  { href: "/contact", label: "Contact" },
];

export function Navbar() {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 18);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!mobileOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [mobileOpen]);

  const isActive = (href: string) => {
    if (href === "/") return pathname === "/";
    return pathname === href || pathname.startsWith(`${href}/`);
  };

  return (
    <header
      className={`fixed inset-x-0 top-0 z-50 transition-all duration-300 ${
        scrolled
          ? "border-b border-white/10 bg-[#05060a]/85 backdrop-blur-xl shadow-[0_12px_40px_-20px_rgba(0,0,0,0.9)]"
          : "border-b border-white/[0.04] bg-[#05060a]/50 backdrop-blur-md"
      }`}
    >
      <div className="mx-auto flex h-20 max-w-7xl items-center justify-between px-5 sm:px-8">
        <Link
          href="/"
          aria-label="NOCTILIS — Retour à l'accueil"
          className="focus:outline-none focus-visible:ring-2 focus-visible:ring-violet-400/70 rounded-xl"
        >
          <NoctilisLogo />
        </Link>

        <nav
          aria-label="Navigation principale"
          className="hidden items-center gap-1 lg:flex"
        >
          {NAV_LINKS.map((link) => {
            const active = isActive(link.href);
            return (
              <Link
                key={link.href}
                href={link.href}
                className={`relative rounded-full px-3.5 py-2 text-sm font-medium transition-colors ${
                  active
                    ? "text-white"
                    : "text-slate-300 hover:text-white"
                }`}
              >
                {link.label}
                {active && (
                  <span className="absolute inset-x-3.5 -bottom-[1.35rem] h-[2px] rounded-full bg-gradient-to-r from-violet-400 via-indigo-400 to-sky-400" />
                )}
              </Link>
            );
          })}
        </nav>

        <div className="hidden items-center gap-3 lg:flex">
          <Link
            href="/reserver"
            className="btn-primary inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold"
          >
            <span>Réserver un spectacle</span>
            <ArrowUpRight className="h-4 w-4" />
          </Link>
        </div>

        <button
          type="button"
          onClick={() => setMobileOpen((open) => !open)}
          aria-expanded={mobileOpen}
          aria-controls="mobile-nav-drawer"
          aria-label={mobileOpen ? "Fermer le menu" : "Ouvrir le menu"}
          className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-white/12 bg-white/[0.04] text-white transition hover:border-violet-400/50 hover:bg-white/[0.08] lg:hidden"
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {/* Menu mobile */}
      {mobileOpen && (
        <div
          id="mobile-nav-drawer"
          className="fixed inset-x-0 top-20 bottom-0 z-40 flex flex-col justify-between border-t border-white/10 bg-[#05060a]/96 px-6 py-8 backdrop-blur-2xl lg:hidden"
        >
          <nav
            aria-label="Navigation mobile"
            className="flex flex-col gap-2"
          >
            {NAV_LINKS.map((link) => {
              const active = isActive(link.href);
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  className={`flex items-center justify-between rounded-2xl px-4 py-3.5 text-base font-medium transition ${
                    active
                      ? "border border-violet-500/35 bg-violet-500/12 text-white"
                      : "border border-transparent text-slate-300 hover:bg-white/[0.05] hover:text-white"
                  }`}
                >
                  <span>{link.label}</span>
                  <ArrowUpRight className="h-4 w-4 text-slate-400" />
                </Link>
              );
            })}
          </nav>

          <div className="space-y-4 border-t border-white/10 pt-6">
            <Link
              href="/reserver"
              className="btn-primary flex w-full items-center justify-center gap-2 rounded-full px-6 py-3.5 text-sm font-semibold"
            >
              <span>Réserver un spectacle</span>
              <ArrowUpRight className="h-4 w-4" />
            </Link>
            <p className="text-center text-xs text-slate-400">
              Production & conciergerie événementielle · Paris, France & Europe
            </p>
          </div>
        </div>
      )}
    </header>
  );
}
