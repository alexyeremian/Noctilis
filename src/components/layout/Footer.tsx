import Link from "next/link";
import { NoctilisLogo } from "@/components/brand/NoctilisLogo";
import { canSeeProposer } from "@/lib/auth/doors";
import { getSession } from "@/lib/auth/session";

const LINKS = [
  { href: "/mia", label: "Mia" },
  { href: "/spectacles", label: "Spectacles" },
  { href: "/annuaire", label: "Annuaire" },
  { href: "/proposer", label: "Proposer" },
  { href: "/reserver", label: "Réserver" },
  { href: "/entreprises", label: "Entreprises" },
  { href: "/contact", label: "Contact" },
  { href: "/comment-ca-marche", label: "Comment ça marche" },
];

export async function Footer() {
  const viewer = await getSession();
  const role = viewer?.role ?? null;
  const links = viewer
    ? LINKS.filter((link) => {
        if (link.href === "/proposer") return canSeeProposer(role);
        return true;
      })
    : [{ href: "/mentions", label: "Mentions" }];

  return (
    <footer className="border-t border-white/10 bg-[#040509] text-slate-400">
      <div className="mx-auto flex max-w-7xl flex-col gap-8 px-5 py-10 sm:px-8">
        <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-end">
          <div className="space-y-3">
            <Link href={viewer ? "/" : "/connexion"} className="inline-block">
              <NoctilisLogo />
            </Link>
            <p className="max-w-sm text-sm text-slate-400">
              {role === "provider"
                ? "Votre spectacle, présenté à ceux qui le cherchent."
                : role === "consumer"
                  ? "Spectacles lumineux, à réserver."
                  : "L'entrée se fait avec un compte."}
            </p>
          </div>
          <nav aria-label="Pied de page" className="flex flex-wrap gap-x-5 gap-y-2 text-sm">
            {links.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                data-testid={link.href === "/proposer" ? "footer-proposer" : undefined}
                className="text-slate-300 transition hover:text-white"
              >
                {link.label}
              </Link>
            ))}
          </nav>
        </div>
        <div className="flex flex-col justify-between gap-2 border-t border-white/10 pt-5 text-xs text-slate-500 sm:flex-row">
          <p>© {new Date().getFullYear()} NOCTILIS</p>
          <p>
            <a href="tel:+33186954210" className="hover:text-slate-300">
              +33 1 86 95 42 10
            </a>
            <span className="mx-2">·</span>
            <a href="mailto:contact@noctilis.fr" className="hover:text-slate-300">
              contact@noctilis.fr
            </a>
            <span className="mx-2">·</span>
            Paris
          </p>
        </div>
      </div>
    </footer>
  );
}
