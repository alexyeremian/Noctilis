"use client";

import React, { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, X } from "lucide-react";
import { NoctilisLogo } from "@/components/brand/NoctilisLogo";

const NAV_LINKS = [
  { href: "/spectacles", label: "Spectacles" },
  { href: "/proposer", label: "Proposer" },
  { href: "/entreprises", label: "Entreprises" },
];

export function Navbar() {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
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

  const isActive = (href: string) =>
    pathname === href || pathname.startsWith(`${href}/`);

  const reserveActive = isActive("/reserver");

  return (
    <header
      className={`fixed inset-x-0 top-0 z-50 transition-all duration-300 ${
        scrolled || mobileOpen
          ? "border-b border-white/10 bg-[#05060a]/90 backdrop-blur-xl"
          : "border-b border-transparent bg-[#05060a]/40 backdrop-blur-md"
      }`}
    >
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-5 sm:px-8">
        <Link
          href="/"
          aria-label="NOCTILIS — Accueil"
          className="rounded-xl focus:outline-none focus-visible:ring-2 focus-visible:ring-violet-400/70"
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
                className={`rounded-full px-3.5 py-2 text-sm font-medium transition-colors ${
                  active ? "text-white" : "text-slate-300 hover:text-white"
                }`}
                aria-current={active ? "page" : undefined}
              >
                {link.label}
              </Link>
            );
          })}
          <Link
            href="/reserver"
            className="btn-primary ml-2 inline-flex items-center rounded-full px-4 py-2 text-sm font-semibold"
            aria-current={reserveActive ? "page" : undefined}
          >
            Réserver
          </Link>
        </nav>

        <button
          type="button"
          onClick={() => setMobileOpen((open) => !open)}
          aria-expanded={mobileOpen}
          aria-controls="mobile-nav-drawer"
          aria-label={mobileOpen ? "Fermer le menu" : "Ouvrir le menu"}
          className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-white/12 bg-white/[0.04] text-white lg:hidden"
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {mobileOpen &&
        createPortal(
          <div
            id="mobile-nav-drawer"
            className="fixed inset-x-0 top-16 bottom-0 z-40 overflow-y-auto border-t border-white/10 bg-[#05060a] px-5 py-6 lg:hidden"
          >
            <nav aria-label="Navigation mobile" className="flex flex-col gap-2">
              {NAV_LINKS.map((link) => {
                const active = isActive(link.href);
                return (
                  <Link
                    key={link.href}
                    href={link.href}
                    className={`rounded-2xl px-4 py-4 text-lg font-medium ${
                      active ? "bg-white/[0.06] text-white" : "text-slate-200"
                    }`}
                    aria-current={active ? "page" : undefined}
                  >
                    {link.label}
                  </Link>
                );
              })}
              <Link
                href="/reserver"
                className="btn-primary mt-3 flex items-center justify-center rounded-full px-6 py-4 text-base font-semibold"
                aria-current={reserveActive ? "page" : undefined}
              >
                Réserver
              </Link>
            </nav>
          </div>,
          document.body
        )}
    </header>
  );
}
