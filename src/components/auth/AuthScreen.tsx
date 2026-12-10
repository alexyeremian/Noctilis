"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import type { AccountRole } from "@/lib/auth/types";

const ERRORS: Record<string, string> = {
  oauth: "La connexion n'a pas abouti. L'e-mail, lui, fonctionne.",
  role: "Choisissez votre place, puis recommencez.",
  config: "Ce bouton s'active dès que les clés sont ajoutées.",
  verif: "Ce lien n'est plus valable.",
};

type Mode = "signup" | "login";

export function AuthScreen({
  initialRole,
  ensuite,
  errorCode,
}: {
  initialRole: AccountRole | null;
  ensuite: string | null;
  errorCode: string | null;
}) {
  const [role, setRole] = useState<AccountRole | null>(initialRole);
  const [mode, setMode] = useState<Mode>(initialRole ? "signup" : "signup");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState<string | null>(
    errorCode ? (ERRORS[errorCode] ?? null) : null
  );
  const [pending, setPending] = useState(false);
  const [oauth, setOauth] = useState<{ google: boolean; apple: boolean } | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/auth/providers")
      .then((response) => response.json())
      .then((data: { google?: boolean; apple?: boolean }) => {
        if (!cancelled) {
          setOauth({ google: data.google === true, apple: data.apple === true });
        }
      })
      .catch(() => {
        if (!cancelled) setOauth({ google: false, apple: false });
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const googleReady = oauth?.google === true;
  const appleReady = oauth?.apple === true;

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (!role) {
      setMessage("Choisissez d'abord votre place.");
      return;
    }
    setPending(true);
    setMessage(null);
    try {
      const response = await fetch(mode === "signup" ? "/api/auth/signup" : "/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email,
          password,
          role,
          ensuite: ensuite ?? undefined,
        }),
      });
      const data = (await response.json()) as {
        error?: string;
        redirect?: string;
        checkEmail?: boolean;
        sent?: boolean;
      };
      if (data.checkEmail) {
        setMessage(
          data.sent
            ? "Si cette adresse peut recevoir un message, le lien est parti. Ouvrez-le pour entrer."
            : "Le lien de confirmation n'est pas envoyé pour le moment. Entrez avec Google."
        );
        setPending(false);
        return;
      }
      if (!response.ok || !data.redirect) {
        setMessage(data.error ?? "Impossible d'entrer pour le moment.");
        setPending(false);
        return;
      }
      window.location.assign(data.redirect);
    } catch {
      setMessage("Impossible d'entrer pour le moment.");
      setPending(false);
    }
  }

  function startOAuth(provider: "google" | "apple") {
    if (!role) {
      setMessage("Choisissez d'abord votre place.");
      return;
    }
    const ready = provider === "google" ? googleReady : appleReady;
    if (!ready) {
      setMessage(
        provider === "google"
          ? "Google s'active dès que les clés sont ajoutées."
          : "Apple s'active dès que les clés sont ajoutées."
      );
      return;
    }
    const params = new URLSearchParams({ role });
    if (ensuite) params.set("ensuite", ensuite);
    window.location.assign(`/api/auth/oauth/${provider}?${params.toString()}`);
  }

  return (
    <section className="relative isolate overflow-hidden">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 left-1/2 h-80 w-80 -translate-x-1/2 rounded-full bg-violet-600/25 blur-[110px]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute bottom-0 right-0 h-72 w-72 rounded-full bg-sky-500/15 blur-[100px]"
      />

      <div className="mx-auto grid min-h-[calc(100vh-4rem)] max-w-6xl items-center gap-10 px-5 py-12 sm:px-8 lg:grid-cols-[1.05fr_0.95fr] lg:py-16">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.28em] text-violet-300">
            Noctilis
          </p>
          <h1 className="mt-4 font-display text-4xl font-semibold leading-[1.05] tracking-tight text-white sm:text-6xl">
            Entrez dans la nuit.
          </h1>
          <p className="mt-5 max-w-md text-base leading-relaxed text-slate-300 sm:text-lg">
            Réservez un spectacle, ou proposez le vôtre. Une place, puis la scène.
          </p>

          <div className="mt-8 grid gap-3 sm:grid-cols-2" role="radiogroup" aria-label="Votre place">
            <RoleDoor
              selected={role === "consumer"}
              title="Je réserve"
              hint="Pour un lieu, une date, une émotion."
              onSelect={() => setRole("consumer")}
            />
            <RoleDoor
              selected={role === "provider"}
              title="Je propose"
              hint="Une discipline, une maison, une scène."
              onSelect={() => setRole("provider")}
            />
          </div>
        </div>

        <form
          onSubmit={onSubmit}
          className="glass-panel relative rounded-[2rem] p-6 sm:p-8"
        >
          <div className="grid grid-cols-2 gap-1 rounded-full bg-white/[0.04] p-1">
            <button
              type="button"
              onClick={() => setMode("signup")}
              aria-pressed={mode === "signup"}
              className={`rounded-full px-3 py-2 text-sm font-semibold transition ${
                mode === "signup" ? "bg-white text-[#0b0d16]" : "text-slate-300"
              }`}
            >
              Nouvel accès
            </button>
            <button
              type="button"
              onClick={() => setMode("login")}
              aria-pressed={mode === "login"}
              className={`rounded-full px-3 py-2 text-sm font-semibold transition ${
                mode === "login" ? "bg-white text-[#0b0d16]" : "text-slate-300"
              }`}
            >
              Déjà invité
            </button>
          </div>

          <div className="mt-6 space-y-4">
            <label className="block">
              <span className="text-xs font-medium uppercase tracking-[0.16em] text-slate-400">
                E-mail
              </span>
              <input
                type="email"
                required
                autoComplete="email"
                inputMode="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                className="input-dark mt-2 w-full rounded-2xl px-4 py-3.5 text-base"
                placeholder="vous@studio.fr"
              />
            </label>
            <label className="block">
              <span className="text-xs font-medium uppercase tracking-[0.16em] text-slate-400">
                Mot de passe
              </span>
              <input
                type="password"
                required
                minLength={mode === "signup" ? 8 : 1}
                autoComplete={mode === "signup" ? "new-password" : "current-password"}
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                className="input-dark mt-2 w-full rounded-2xl px-4 py-3.5 text-base"
                placeholder={mode === "signup" ? "8 caractères minimum" : "Votre mot de passe"}
              />
            </label>
          </div>

          {message && (
            <p role="alert" className="mt-4 text-sm leading-relaxed text-sky-200">
              {message}
            </p>
          )}

          <button
            type="submit"
            disabled={pending}
            className="btn-primary mt-6 flex w-full items-center justify-center rounded-full px-6 py-3.5 text-sm font-semibold disabled:opacity-60"
          >
            {pending ? "Ouverture…" : mode === "signup" ? "Créer mon accès" : "Entrer"}
          </button>

          <div className="my-6 flex items-center gap-3 text-[0.7rem] uppercase tracking-[0.18em] text-slate-500">
            <span className="h-px flex-1 bg-white/10" />
            ou
            <span className="h-px flex-1 bg-white/10" />
          </div>

          <div className="grid gap-3">
            <button
              type="button"
              onClick={() => startOAuth("google")}
              className="btn-secondary flex w-full items-center justify-center gap-3 rounded-full px-5 py-3.5 text-sm font-semibold"
            >
              <GoogleMark />
              Continuer avec Google
            </button>
            <button
              type="button"
              onClick={() => startOAuth("apple")}
              className="btn-secondary flex w-full items-center justify-center gap-3 rounded-full px-5 py-3.5 text-sm font-semibold"
            >
              <AppleMark />
              Continuer avec Apple
            </button>
          </div>

          {(!googleReady || !appleReady) && (
            <p className="mt-4 text-center text-xs leading-relaxed text-slate-400">
              {!googleReady && !appleReady
                ? "Google et Apple s'activent dès que les clés sont ajoutées. L'e-mail fonctionne déjà."
                : !googleReady
                  ? "Google s'active dès que les clés sont ajoutées. L'e-mail fonctionne déjà."
                  : "Apple s'active dès que les clés sont ajoutées. L'e-mail fonctionne déjà."}
            </p>
          )}
          <p className="mt-6 text-center text-xs text-slate-500">
            <Link href="/mentions" className="hover:text-slate-300">
              Mentions
            </Link>
          </p>
        </form>
      </div>
    </section>
  );
}

function RoleDoor({
  selected,
  title,
  hint,
  onSelect,
}: {
  selected: boolean;
  title: string;
  hint: string;
  onSelect: () => void;
}) {
  return (
    <label
      className={`cursor-pointer rounded-3xl border p-5 transition ${
        selected
          ? "border-violet-400/70 bg-violet-500/15 shadow-[0_0_40px_-18px_rgba(139,92,246,0.95)]"
          : "border-white/10 bg-white/[0.03] hover:border-white/25"
      }`}
    >
      <input
        type="radio"
        name="role"
        checked={selected}
        onChange={onSelect}
        className="sr-only"
      />
      <span className="block font-display text-xl font-semibold text-white">{title}</span>
      <span className="mt-1 block text-sm text-slate-400">{hint}</span>
    </label>
  );
}

function GoogleMark() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4" aria-hidden="true">
      <path
        fill="#EA4335"
        d="M12 10.2v3.9h5.5c-.2 1.3-1.6 3.8-5.5 3.8A6.4 6.4 0 1 1 12 5.6a6 6 0 0 1 4.2 1.6l2.8-2.8A10 10 0 0 0 12 2a10 10 0 1 0 0 20c5.8 0 9.6-4 9.6-9.7 0-.6-.1-1.1-.2-1.6H12z"
      />
    </svg>
  );
}

function AppleMark() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4 fill-current" aria-hidden="true">
      <path d="M16.4 12.6c0-2.3 1.9-3.4 2-3.5-1.1-1.6-2.8-1.8-3.4-1.8-1.4-.2-2.8.9-3.5.9s-1.8-.8-3-.8c-1.5 0-3 .9-3.8 2.3-1.6 2.8-.4 7 1.2 9.3.8 1.1 1.7 2.3 2.9 2.3 1.2 0 1.6-.7 3-.7s1.8.7 3 .7 2-1.1 2.8-2.2c.9-1.3 1.2-2.5 1.3-2.6-.1 0-2.4-.9-2.5-3.9Zm-2.3-7.1c.6-.8 1.1-1.9.9-3-1 .1-2.1.6-2.8 1.4-.6.7-1.2 1.8-.9 2.9 1 .1 2-.5 2.8-1.3Z" />
    </svg>
  );
}
