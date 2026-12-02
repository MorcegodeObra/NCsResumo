import { describe, expect, it } from "vitest";
import { pacoteVisao } from "@/front/testes/visao";
import { ordenar } from "./ordenar";

const a = pacoteVisao({ codigo: "a", bloco: "Bloco 10", pavimento: "1º", recenteEm: "2026-11-01T00:00:00Z", prazo: null, tarefa: "Reboco" });
const b = pacoteVisao({ codigo: "b", bloco: "Bloco 2", pavimento: "2º", recenteEm: "2026-11-03T00:00:00Z", prazo: "2026-12-10", tarefa: "alvenaria" });
const c = pacoteVisao({ codigo: "c", bloco: "Bloco 2", pavimento: "1º", recenteEm: null, prazo: "2026-12-05", tarefa: "Pintura" });
const codigos = (o: Parameters<typeof ordenar>[1]) => ordenar([a, b, c], o).map((p) => p.codigo);

describe("ordenar", () => {
  it("por data, prazo, local e serviço; vazios no fim", () => {
    expect(codigos("recente")).toEqual(["b", "a", "c"]);
    expect(codigos("antiga")).toEqual(["a", "b", "c"]);
    expect(codigos("prazo")).toEqual(["c", "b", "a"]);
    expect(codigos("local")).toEqual(["c", "b", "a"]);
    expect(codigos("servico")).toEqual(["b", "c", "a"]);
  });
});
