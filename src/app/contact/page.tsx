import React from "react";
import type { Metadata } from "next";
import { ContactForm } from "@/components/forms/ContactForm";

export const metadata: Metadata = {
  title: "Contact",
  description:
    "Écrivez à NOCTILIS : question, lieu, date. Paris, réponse sous 24 h.",
};

export default function ContactPage() {
  return (
    <div className="ambient-mesh relative pb-20">
      <section className="mx-auto max-w-3xl px-5 pt-10 pb-6 sm:px-8 sm:pt-14">
        <h1 className="font-display text-4xl font-semibold tracking-tight text-white sm:text-5xl">
          Contact
        </h1>
        <p className="mt-3 text-base text-slate-300">
          <a href="tel:+33186954210" className="text-white hover:text-sky-200">
            +33 1 86 95 42 10
          </a>
          <span className="mx-2 text-slate-500">·</span>
          <a
            href="mailto:contact@noctilis.fr"
            className="text-white hover:text-sky-200"
          >
            contact@noctilis.fr
          </a>
          <span className="mx-2 text-slate-500">·</span>
          14 Rue de Turenne, Paris
        </p>
      </section>
      <section className="mx-auto max-w-3xl px-5 sm:px-8">
        <ContactForm />
      </section>
    </div>
  );
}
