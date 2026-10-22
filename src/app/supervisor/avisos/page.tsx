import type { Metadata } from "next";
import { PaginaAvisos } from "@/components/avisos/PaginaAvisos";

export const metadata: Metadata = { title: "Avisos" };

export default function AvisosSupervisor() {
  return <PaginaAvisos />;
}
