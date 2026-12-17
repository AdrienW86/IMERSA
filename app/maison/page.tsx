import type { Metadata } from "next";
import { MaisonRoot } from "@/components/maison/MaisonRoot";

export const metadata: Metadata = {
  title: "Maison 3D",
  description: "Maison modélisée à partir de son plan et de photos, à parcourir librement.",
};

export default function MaisonPage() {
  return <MaisonRoot />;
}
