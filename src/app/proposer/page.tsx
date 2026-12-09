import React from "react";
import type { Metadata } from "next";
import { ProposeForm } from "@/components/forms/ProposeForm";

export const metadata: Metadata = {
  title: "Proposer un spectacle",
  description:
    "Studios et artistes : proposez un spectacle de drones, lasers, mapping, immersif, robotique ou pyrotechnie sur NOCTILIS.",
};

export default function ProposerPage() {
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
