import type { Metadata } from "next";
import { AgencyDashboard } from "@/components/agency/AgencyDashboard";
import { PageShell } from "@/components/ui/PageShell";

export const metadata: Metadata = {
  title: "Espace agence",
  robots: { index: false },
};

export default function AgencyPage() {
  return (
    <PageShell>
      <p className="eyebrow">Espace agence</p>
      <h1 className="display mb-12 mt-6 text-5xl leading-[1] md:text-6xl">Vos visites</h1>
      <AgencyDashboard />
    </PageShell>
  );
}
