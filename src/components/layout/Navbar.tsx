"use client";

import React, { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, MessageCircle, X } from "lucide-react";
import { NoctilisLogo } from "@/components/brand/NoctilisLogo";
import { canSeeProposer } from "@/lib/auth/doors";
import type { AccountRole } from "@/lib/auth/types";

export type NavViewer = {
  email: string;
  role: AccountRole;
} | null;

const BASE_LINKS = [
  { href: "/spectacles", label: "Spectacles" },
  { href: "/entreprises", label: "Entreprises" },
];

function MiaMenuLink({ href, active }: { href: string; active?: boolean }) {
  return (
    <Link
      href={href}
      data-testid="nav-mia"
      aria-label="Conversation avec Mia"
      aria-current={active ? "page" : undefined}
      className="btn-primary inline-flex shrink-0 items-center gap-2 rounded-full px-3.5 py-2 text-sm font-semibold"
    >
      <MessageCircle className="h-4 w-4" aria-hidden />
      Chat Mia
    </Link>
  );
}

export function Navbar({ viewer }: { viewer: NavViewer }) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const showProposer = canSeeProposer(viewer?.role ?? null);
  const links = showProposer
    ? [BASE_LINKS[0], { href: "/proposer", label: "Proposer" }, BASE_LINKS[1]]
    : BASE_LINKS;
  const miaHref = viewer ? "/mia" : "/connexion?ensuite=%2Fmia";
  const primary =
    viewer?.role === "provider"
      ? { href: "/proposer", label: "Proposer", testId: "nav-proposer" }
      : { href: "/reserver", label: "Réserver", testId: "nav-reserver" };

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

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    window.location.assign("/connexion");
  }

  if (!viewer) {
    return (
      <header className="fixed inset-x-0 top-0 z-50 border-b border-white/10 bg-[#05060a]/90 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-5 sm:px-8">
          <Link href="/connexion" aria-label="NOCTILIS" className="rounded-xl">
            <NoctilisLogo />
          </Link>
          <div className="flex items-center gap-2">
            <MiaMenuLink href={miaHref} active={pathname.startsWith("/mia")} />
            <Link
              href="/mentions"
              className="hidden rounded-full px-3 py-2 text-sm font-medium text-slate-300 hover:text-white sm:inline"
            >
              Mentions
            </Link>
          </div>
        </div>
      </header>
    );
  }

  const account = viewer ? (
    <button
      type="button"
      onClick={logout}
      className="rounded-full px-3 py-2 text-sm font-medium text-slate-300 hover:text-white"
    >
      Sortir
    </button>
  ) : (
    <Link
      href="/connexion"
      className="rounded-full px-3 py-2 text-sm font-medium text-slate-300 hover:text-white"
    >
      Entrer
    </Link>
  );

  return (
    <header
      className={`fixed inset-x-0 top-0 z-50 transition-all duration-300 ${
        scrolled || mobileOpen
          ? "border-b border-white/10 bg-[#05060a]/90 backdrop-blur-xl"
          : "border-b border-transparent bg-[#05060a]/40 backdrop-blur-md"
      }`}
    >
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-5 sm:px-8">
        <div className="flex min-w-0 items-center gap-3">
          <Link
            href="/"
            aria-label="NOCTILIS — Accueil"
            className="rounded-xl focus:outline-none focus-visible:ring-2 focus-visible:ring-violet-400/70"
          >
            <NoctilisLogo />
          </Link>
          <MiaMenuLink href={miaHref} active={pathname.startsWith("/mia")} />
        </div>

        <div className="flex items-center gap-2">
        <nav
          aria-label="Navigation principale"
          className="hidden items-center gap-1 lg:flex"
        >
          {links.map((link) => {
            const active = isActive(link.href);
            return (
              <Link
                key={link.href}
                href={link.href}
                data-testid={
                  link.href === "/mia"
                    ? "nav-mia"
                    : link.href === "/spectacles"
                      ? "nav-spectacles"
                      : link.href === "/proposer"
                        ? "nav-proposer-link"
                        : undefined
                }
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
            href={primary.href}
            data-testid={primary.testId}
            className="btn-primary ml-2 inline-flex items-center rounded-full px-4 py-2 text-sm font-semibold"
            aria-current={isActive(primary.href) ? "page" : undefined}
          >
            {primary.label}
          </Link>
          {account}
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
      </div>

      {mobileOpen &&
        createPortal(
          <div
            id="mobile-nav-drawer"
            className="fixed inset-x-0 top-16 bottom-0 z-40 overflow-y-auto border-t border-white/10 bg-[#05060a] px-5 py-6 lg:hidden"
          >
            <nav aria-label="Navigation mobile" className="flex flex-col gap-2">
              {links.map((link) => {
                const active = isActive(link.href);
                return (
                  <Link
                    key={link.href}
                    href={link.href}
                    data-testid={
                      link.href === "/mia"
                        ? "nav-mia-mobile"
                        : link.href === "/spectacles"
                          ? "nav-spectacles-mobile"
                          : link.href === "/proposer"
                            ? "nav-proposer-mobile"
                            : undefined
                    }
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
                href={primary.href}
                data-testid={
                  primary.testId === "nav-proposer"
                    ? "nav-proposer-mobile-cta"
                    : "nav-reserver-mobile"
                }
                className="btn-primary mt-3 flex items-center justify-center rounded-full px-6 py-4 text-base font-semibold"
              >
                {primary.label}
              </Link>
              <div className="mt-2 flex justify-center">{account}</div>
            </nav>
          </div>,
          document.body
        )}
    </header>
  );
}
