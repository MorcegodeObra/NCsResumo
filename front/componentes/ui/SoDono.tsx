"use client";
import { usePapel } from "../Moldura";

/** Páginas só do dono; para a equipe, só o aviso (o servidor também recusa). */
export default function SoDono({ children }: { children: React.ReactNode }) {
  return usePapel() === "dono" ? children : <p>Só o dono vê esta página.</p>;
}
