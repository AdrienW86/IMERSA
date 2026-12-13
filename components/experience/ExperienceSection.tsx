import { journeyWeight } from "@/lib/tour/layout";
import { ExperienceRoot } from "./ExperienceRoot";

/**
 * Section de la visite. Sa hauteur définit la longueur de scroll :
 * elle est proportionnelle au poids de chaque étape.
 */
export function ExperienceSection() {
  return (
    <section
      id="experience"
      aria-label="Visite immersive IMERSA"
      className="journey relative bg-ink"
      style={{ "--journey-weight": journeyWeight } as React.CSSProperties}
    >
      <ExperienceRoot sectionId="experience" />
    </section>
  );
}
