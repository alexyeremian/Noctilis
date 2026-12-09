import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { ProposeForm } from "@/components/forms/ProposeForm";
import { getSession } from "@/lib/auth/session";

export async function generateMetadata(): Promise<Metadata> {
  const viewer = await getSession();
  if (viewer?.role === "consumer") {
    return {
      title: "Spectacles",
      description: "Votre place est du côté des spectacles.",
    };
  }
  return {
    title: "Proposer un spectacle",
    description:
      "Studios et artistes : proposez un spectacle de drones, lasers, mapping, immersif, robotique ou pyrotechnie sur NOCTILIS.",
  };
}

export default async function ProposerPage() {
  const viewer = await getSession();
  if (viewer?.role === "consumer") {
    return (
      <div className="ambient-mesh pb-20">
        <section className="mx-auto max-w-xl px-5 py-24 sm:px-8">
          <p className="text-sm font-medium text-violet-300">Spectateur</p>
          <h1 className="mt-3 font-display text-4xl font-semibold tracking-tight text-white">
            Cette scène est pour ceux qui créent.
          </h1>
          <p className="mt-3 text-base text-slate-300">
            Votre place est du côté des spectacles.
          </p>
          <Link
            href="/spectacles"
            className="btn-primary mt-8 inline-flex rounded-full px-5 py-3 text-sm font-semibold"
          >
            Voir les spectacles
          </Link>
        </section>
      </div>
    );
  }

  return (
    <div className="ambient-mesh pb-20">
      <section className="mx-auto max-w-3xl px-5 pt-10 pb-8 sm:px-8 sm:pt-14">
        <h1 className="font-display text-4xl font-semibold tracking-tight text-white sm:text-5xl">
          Proposer
        </h1>
        <p className="mt-3 max-w-xl text-base text-slate-300">
          Vous créez un spectacle. On le présente à ceux qui en cherchent un.
        </p>
      </section>
      <section className="mx-auto max-w-3xl px-5 sm:px-8">
        <ProposeForm />
      </section>
    </div>
  );
}
