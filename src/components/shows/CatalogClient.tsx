"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { RotateCcw, Search, SlidersHorizontal } from "lucide-react";
import { SHOW_CATEGORIES } from "@/data/categories";
import { SHOWS } from "@/data/shows";
import { ShowCard } from "@/components/shows/ShowCard";
import { EVENT_TYPE_OPTIONS } from "@/lib/validation";
import type { EventTypeSlug, Show } from "@/lib/types";

type BudgetFilter = "" | "under-15k" | "15k-25k" | "over-25k" | "custom";
type SortOption = "featured" | "price-asc" | "price-desc" | "lead-time";

function matchesBudget(show: Show, budget: BudgetFilter): boolean {
  if (!budget) return true;
  if (budget === "custom") return show.pricingMode === "custom_quote";
  if (budget === "under-15k") {
    return show.priceFromEur !== null && show.priceFromEur < 15000;
  }
  if (budget === "15k-25k") {
    return (
      show.priceFromEur !== null &&
      show.priceFromEur >= 15000 &&
      show.priceFromEur <= 25000
    );
  }
  if (budget === "over-25k") {
    return show.priceFromEur === null || show.priceFromEur > 25000;
  }
  return true;
}

export function CatalogClient() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const [category, setCategory] = useState(searchParams.get("categorie") ?? "");
  const [budget, setBudget] = useState<BudgetFilter>(
    (searchParams.get("budget") as BudgetFilter) ?? ""
  );
  const [eventType, setEventType] = useState(
    searchParams.get("evenement") ?? ""
  );
  const [query, setQuery] = useState(searchParams.get("q") ?? "");
  const [sort, setSort] = useState<SortOption>(
    (searchParams.get("tri") as SortOption) || "featured"
  );

  // Resynchronise si navigation externe (ex. clic depuis le footer ou un lien catégorie)
  useEffect(() => {
    setCategory(searchParams.get("categorie") ?? "");
    setBudget((searchParams.get("budget") as BudgetFilter) ?? "");
    setEventType(searchParams.get("evenement") ?? "");
    setQuery(searchParams.get("q") ?? "");
    setSort((searchParams.get("tri") as SortOption) || "featured");
  }, [searchParams]);

  const syncUrl = useCallback(
    (next: {
      categorie?: string;
      budget?: string;
      evenement?: string;
      q?: string;
      tri?: string;
    }) => {
      const params = new URLSearchParams();
      if (next.categorie) params.set("categorie", next.categorie);
      if (next.budget) params.set("budget", next.budget);
      if (next.evenement) params.set("evenement", next.evenement);
      if (next.q && next.q.trim()) params.set("q", next.q.trim());
      if (next.tri && next.tri !== "featured") params.set("tri", next.tri);

      const qs = params.toString();
      router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
    },
    [pathname, router]
  );

  const handleCategoryChange = (nextCategory: string) => {
    setCategory(nextCategory);
    syncUrl({
      categorie: nextCategory,
      budget,
      evenement: eventType,
      q: query,
      tri: sort,
    });
  };

  const handleBudgetChange = (nextBudget: BudgetFilter) => {
    setBudget(nextBudget);
    syncUrl({
      categorie: category,
      budget: nextBudget,
      evenement: eventType,
      q: query,
      tri: sort,
    });
  };

  const handleEventTypeChange = (nextEvent: string) => {
    setEventType(nextEvent);
    syncUrl({
      categorie: category,
      budget,
      evenement: nextEvent,
      q: query,
      tri: sort,
    });
  };

  const handleQueryChange = (nextQuery: string) => {
    setQuery(nextQuery);
    syncUrl({
      categorie: category,
      budget,
      evenement: eventType,
      q: nextQuery,
      tri: sort,
    });
  };

  const handleSortChange = (nextSort: SortOption) => {
    setSort(nextSort);
    syncUrl({
      categorie: category,
      budget,
      evenement: eventType,
      q: query,
      tri: nextSort,
    });
  };

  const handleReset = () => {
    setCategory("");
    setBudget("");
    setEventType("");
    setQuery("");
    setSort("featured");
    router.replace(pathname, { scroll: false });
  };

  const filteredShows = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();

    const matched = SHOWS.filter((show) => {
      if (category && show.category !== category) return false;
      if (!matchesBudget(show, budget)) return false;
      if (
        eventType &&
        !show.eventTypes.includes(eventType as EventTypeSlug)
      ) {
        return false;
      }

      if (normalizedQuery) {
        const haystack = [
          show.title,
          show.subtitle,
          show.categoryLabel,
          show.shortDescription,
          show.experienceDescription,
          show.coverageZone,
          show.provider.name,
          ...show.highlights,
          ...show.eventTypeLabels,
        ]
          .join(" ")
          .toLowerCase();

        if (!haystack.includes(normalizedQuery)) return false;
      }

      return true;
    });

    const sorted = [...matched];
    if (sort === "price-asc") {
      sorted.sort((a, b) => {
        const pa = a.priceFromEur ?? Number.MAX_SAFE_INTEGER;
        const pb = b.priceFromEur ?? Number.MAX_SAFE_INTEGER;
        return pa - pb;
      });
    } else if (sort === "price-desc") {
      sorted.sort((a, b) => {
        const pa = a.priceFromEur ?? 999999;
        const pb = b.priceFromEur ?? 999999;
        return pb - pa;
      });
    } else if (sort === "lead-time") {
      sorted.sort((a, b) => a.leadTimeDays - b.leadTimeDays);
    } else {
      sorted.sort((a, b) => Number(b.featured) - Number(a.featured));
    }

    return sorted;
  }, [category, budget, eventType, query, sort]);

  const activeFilterCount =
    Number(Boolean(category)) +
    Number(Boolean(budget)) +
    Number(Boolean(eventType)) +
    Number(Boolean(query.trim())) +
    Number(sort !== "featured");

  return (
    <div className="space-y-8">
      {/* Pills catégories */}
      <div
        role="tablist"
        aria-label="Filtrer par catégorie de spectacle"
        className="flex flex-wrap gap-2.5"
      >
        <button
          type="button"
          onClick={() => handleCategoryChange("")}
          className={`rounded-full px-4 py-2 text-xs font-semibold transition ${
            category === ""
              ? "bg-gradient-to-r from-violet-500 to-sky-500 text-white shadow-[0_6px_24px_-6px_rgba(139,92,246,0.7)]"
              : "border border-white/12 bg-white/[0.03] text-slate-300 hover:border-white/25 hover:text-white"
          }`}
        >
          Tous les univers ({SHOWS.length})
        </button>

        {SHOW_CATEGORIES.map((cat) => {
          const count = SHOWS.filter((s) => s.category === cat.slug).length;
          const active = category === cat.slug;
          return (
            <button
              key={cat.slug}
              type="button"
              onClick={() => handleCategoryChange(cat.slug)}
              className={`rounded-full px-4 py-2 text-xs font-semibold transition ${
                active
                  ? "bg-gradient-to-r from-violet-500 to-sky-500 text-white shadow-[0_6px_24px_-6px_rgba(139,92,246,0.7)]"
                  : "border border-white/12 bg-white/[0.03] text-slate-300 hover:border-violet-400/40 hover:text-white"
              }`}
            >
              {cat.name} ({count})
            </button>
          );
        })}
      </div>

      {/* Panneau filtres combinables */}
      <div className="glass-panel rounded-2xl p-4 sm:p-5">
        <div className="grid gap-3.5 md:grid-cols-2 lg:grid-cols-12">
          {/* Recherche */}
          <div className="relative lg:col-span-4">
            <label htmlFor="catalog-search" className="sr-only">
              Rechercher un spectacle
            </label>
            <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              id="catalog-search"
              type="search"
              value={query}
              onChange={(e) => handleQueryChange(e.target.value)}
              placeholder="Rechercher : drones, hologramme, gala..."
              className="input-dark h-11 w-full rounded-xl pr-4 pl-10 text-sm"
            />
          </div>

          {/* Budget */}
          <div className="lg:col-span-3">
            <label htmlFor="catalog-budget" className="sr-only">
              Filtrer par budget
            </label>
            <select
              id="catalog-budget"
              value={budget}
              onChange={(e) =>
                handleBudgetChange(e.target.value as BudgetFilter)
              }
              className="input-dark h-11 w-full rounded-xl px-3.5 text-sm"
            >
              <option value="">Tous les budgets</option>
              <option value="under-15k">Moins de 15 000 €</option>
              <option value="15k-25k">15 000 € – 25 000 €</option>
              <option value="over-25k">25 000 € et plus</option>
              <option value="custom">Sur devis uniquement</option>
            </select>
          </div>

          {/* Type d'événement */}
          <div className="lg:col-span-3">
            <label htmlFor="catalog-event" className="sr-only">
              Filtrer par type d&apos;événement
            </label>
            <select
              id="catalog-event"
              value={eventType}
              onChange={(e) => handleEventTypeChange(e.target.value)}
              className="input-dark h-11 w-full rounded-xl px-3.5 text-sm"
            >
              <option value="">Tous les types d&apos;événements</option>
              {EVENT_TYPE_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          {/* Tri */}
          <div className="lg:col-span-2">
            <label htmlFor="catalog-sort" className="sr-only">
              Trier les spectacles
            </label>
            <select
              id="catalog-sort"
              value={sort}
              onChange={(e) => handleSortChange(e.target.value as SortOption)}
              className="input-dark h-11 w-full rounded-xl px-3.5 text-sm"
            >
              <option value="featured">Sélection Noctilis</option>
              <option value="price-asc">Tarif croissant</option>
              <option value="price-desc">Tarif décroissant</option>
              <option value="lead-time">Délai le plus court</option>
            </select>
          </div>
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-white/[0.07] pt-3.5 text-xs text-slate-400">
          <div className="flex items-center gap-2">
            <SlidersHorizontal className="h-3.5 w-3.5 text-violet-400" />
            <span>
              <strong className="font-mono text-white">
                {filteredShows.length}
              </strong>{" "}
              {filteredShows.length > 1
                ? "spectacles correspondent à vos critères"
                : "spectacle correspond à vos critères"}
            </span>
          </div>

          {activeFilterCount > 0 && (
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex items-center gap-1.5 rounded-full border border-white/12 bg-white/[0.04] px-3 py-1 text-xs font-medium text-slate-200 transition hover:border-violet-400/50 hover:text-white"
            >
              <RotateCcw className="h-3 w-3" />
              <span>Réinitialiser ({activeFilterCount})</span>
            </button>
          )}
        </div>
      </div>

      {/* Résultats */}
      {filteredShows.length > 0 ? (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {filteredShows.map((show, index) => (
            <ShowCard key={show.slug} show={show} priority={index < 3} />
          ))}
        </div>
      ) : (
        <div className="glass-panel rounded-2xl px-6 py-16 text-center">
          <p className="font-display text-xl font-semibold text-white">
            Aucun spectacle ne correspond exactement à cette combinaison.
          </p>
          <p className="mx-auto mt-2 max-w-md text-sm text-slate-400">
            Essayez d&apos;élargir l&apos;enveloppe budgétaire ou réinitialisez
            les filtres. Notre équipe crée également des productions 100 % sur
            mesure.
          </p>
          <button
            type="button"
            onClick={handleReset}
            className="btn-primary mt-6 inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold"
          >
            <RotateCcw className="h-4 w-4" />
            <span>Afficher les {SHOWS.length} spectacles</span>
          </button>
        </div>
      )}
    </div>
  );
}
