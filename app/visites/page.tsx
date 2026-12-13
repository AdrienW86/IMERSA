import type { Metadata } from "next";
import { ScanTester } from "@/components/visits/ScanTester";
import { VisitBlock } from "@/components/visits/VisitBlock";
import { PageShell } from "@/components/ui/PageShell";
import { visits } from "@/content/visits";

export const metadata: Metadata = {
  title: "Exemples de visites",
  description: "Deux exemples de visites virtuelles IMERSA de lieux réels, à explorer à 360°.",
};

export default function VisitsPage() {
  return (
    <PageShell>
      <p className="eyebrow">Exemples</p>
      <h1 className="display mt-6 max-w-[20ch] text-5xl leading-[1] md:text-6xl">Deux lieux, deux visites</h1>
      <p className="mt-8 max-w-2xl leading-relaxed text-bone/65">
        Faites glisser pour regarder autour de vous, puis cliquez sur un point de passage pour avancer d’une pièce à
        l’autre. C’est l’expérience que vivent vos visiteurs.
      </p>

      <div className="mt-20 flex flex-col gap-28">
        {visits.map((visit, i) => (
          <section key={visit.id} aria-labelledby={`visite-${visit.id}`}>
            <div className="mb-8 flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
              <div>
                <p className="text-xs uppercase tracking-[0.3em] text-sand">
                  {String(i + 1).padStart(2, "0")} — {visit.place}
                </p>
                <h2 id={`visite-${visit.id}`} className="display mt-3 text-4xl md:text-5xl">
                  {visit.name}
                </h2>
              </div>
              <p className="max-w-md leading-relaxed text-bone/60">{visit.description}</p>
            </div>
            <VisitBlock visit={visit} />
            {visit.placeholder && (
              <p className="mt-4 text-xs uppercase tracking-[0.25em] text-bone/40">
                Aperçu : panoramas de démonstration, en attendant les photos du lieu.
              </p>
            )}
          </section>
        ))}

        <section aria-labelledby="tester-scan">
          <p className="text-xs uppercase tracking-[0.3em] text-sand">Essai</p>
          <h2 id="tester-scan" className="display mt-3 text-4xl md:text-5xl">
            Promenez-vous dans votre scan
          </h2>
          <p className="mb-8 mt-4 max-w-2xl leading-relaxed text-bone/60">
            Filmez une pièce avec une application de scan 3D (Gaussian splatting), exportez le fichier, puis déposez-le
            ci-dessous pour vous y déplacer librement : ZQSD ou flèches pour marcher, glisser pour regarder, Maj pour
            accélérer.
          </p>
          <ScanTester />
        </section>
      </div>
    </PageShell>
  );
}
