import React, { Suspense } from "react";
import type { Metadata } from "next";
import { cookies } from "next/headers";
import { BookingForm } from "@/components/forms/BookingForm";
import { MiaWorkspace } from "@/components/mia/MiaWorkspace";
import { getSession } from "@/lib/auth/session";
import { MIA_GUEST_COOKIE } from "@/lib/mia/guest";
import { listProjects } from "@/lib/mia/store";

export const metadata: Metadata = {
  title: "Réserver",
  description:
    "Réservez un spectacle lumineux : date, lieu et budget. Réponse sous 24 h.",
};

export const dynamic = "force-dynamic";

export default async function ReserverPage() {
  const session = await getSession();
  const guest = (await cookies()).get(MIA_GUEST_COOKIE)?.value;
  const userId = session?.userId ?? guest;
  const projects = userId
    ? (await listProjects(userId)).map((item) => ({
        id: item.id,
        title: item.title,
        updatedAt: item.updatedAt,
      }))
    : [];

  return (
    <div className="ambient-mesh relative pb-20">
      <section className="mx-auto max-w-7xl px-5 pt-10 pb-6 sm:px-8 sm:pt-14">
        <h1 className="font-display text-4xl font-semibold tracking-tight text-white sm:text-5xl">
          Mia
        </h1>
        <p className="mt-3 max-w-xl text-base text-slate-300">
          Décrivez l'événement. Mia répond à partir du catalogue, sans clé.
        </p>
        <div className="mt-6 h-[70vh] overflow-hidden rounded-3xl border border-white/10 bg-[#070910]">
          <MiaWorkspace initialProjects={projects} />
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-5 pt-10 sm:px-8">
        <h2 className="font-display text-3xl font-semibold tracking-tight text-white">
          Réserver
        </h2>
        <p className="mt-3 max-w-xl text-base text-slate-300">
          Mariage, anniversaire, fête ou événement. Dites la date et le lieu.
        </p>
      </section>

      <section className="mx-auto mt-6 max-w-7xl px-5 sm:px-8">
        <Suspense
          fallback={
            <div className="h-[520px] animate-pulse rounded-3xl border border-white/10 bg-white/[0.03]" />
          }
        >
          <BookingForm />
        </Suspense>
      </section>
    </div>
  );
}
