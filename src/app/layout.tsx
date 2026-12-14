import type { Metadata } from "next";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { Plus_Jakarta_Sans, Space_Grotesk } from "next/font/google";
import "./globals.css";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { isPublicPath, sanitizeNext } from "@/lib/auth/doors";
import { getSession } from "@/lib/auth/session";
import {
  SITE_DESCRIPTION,
  SITE_NAME,
  SITE_URL,
  buildOrganizationJsonLd,
} from "@/lib/seo";

const spaceGrotesk = Space_Grotesk({
  subsets: ["latin"],
  variable: "--font-space-grotesk",
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-plus-jakarta",
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: `${SITE_NAME} — Spectacles lumineux à réserver ou à proposer`,
    template: `%s | ${SITE_NAME}`,
  },
  description: SITE_DESCRIPTION,
  keywords: [
    "spectacle de drones",
    "drone show France",
    "laser show événementiel",
    "mapping vidéo architectural",
    "spectacle technologique entreprise",
    "expérience immersive luxe",
    "drones pyrotechniques",
  ],
  openGraph: {
    type: "website",
    locale: "fr_FR",
    url: SITE_URL,
    siteName: SITE_NAME,
    title: `${SITE_NAME} — Le spectacle, simplement`,
    description: SITE_DESCRIPTION,
    images: [
      {
        url: "/images/hero-drones.jpg",
        width: 1408,
        height: 768,
        alt: "Spectacle de drones lumineux Noctilis au-dessus d'un domaine illuminé",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: `${SITE_NAME} — Le spectacle, simplement`,
    description: SITE_DESCRIPTION,
    images: ["/images/hero-drones.jpg"],
  },
};

export const dynamic = "force-dynamic";

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const orgJsonLd = buildOrganizationJsonLd();
  const requestHeaders = await headers();
  const nonce = requestHeaders.get("x-nonce") ?? undefined;
  const viewer = await getSession();
  const pathname = requestHeaders.get("x-noctilis-path") ?? "";
  if (pathname !== "" && !viewer && !isPublicPath(pathname)) {
    const next = sanitizeNext(pathname);
    redirect(next ? `/connexion?ensuite=${encodeURIComponent(next)}` : "/connexion");
  }
  const onboardingExempt =
    pathname.startsWith("/bienvenue") || isPublicPath(pathname);
  if (viewer && !viewer.onboarded && pathname !== "" && !onboardingExempt) {
    redirect("/bienvenue");
  }

  return (
    <html
      lang="fr"
      className={`${spaceGrotesk.variable} ${plusJakarta.variable}`}
    >
      <body className="min-h-screen bg-[#05060a] text-slate-100 antialiased selection:bg-violet-500/35 selection:text-white">
        <script
          type="application/ld+json"
          nonce={nonce}
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(orgJsonLd).replace(/</g, "\\u003c"),
          }}
        />
        <Navbar viewer={viewer ? { email: viewer.email, role: viewer.role } : null} />
        <main className={pathname.startsWith("/mia") ? "h-screen overflow-hidden pt-16" : "pt-16"}>
          {children}
        </main>
        {pathname.startsWith("/mia") ? null : <Footer />}
      </body>
    </html>
  );
}
