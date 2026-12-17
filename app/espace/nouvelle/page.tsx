import type { Metadata } from "next";
import Link from "next/link";
import { NewTour } from "@/components/agency/NewTour";
import { PageShell } from "@/components/ui/PageShell";

export const metadata: Metadata = {
  title: "Nouvelle visite",
  robots: { index: false },
};

export default function NewTourPage() {
  return (
    <PageShell>
      <Link href="/espace" className="text-xs uppercase tracking-[0.25em] text-bone/50 hover:text-bone">
        ← Mes visites
      </Link>
      <h1 className="display mb-14 mt-6 text-5xl leading-[1] md:text-6xl">Nouvelle visite</h1>
      <NewTour />
    </PageShell>
  );
}
