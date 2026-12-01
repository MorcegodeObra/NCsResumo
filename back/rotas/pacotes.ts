import { rota } from "@/back/servidor/rota";

export const GET = rota("equipe", async ({ servicos, papel }) => {
  const pacotes = await servicos.leitura.listar();
  // A equipe só trabalha com Aberto e Corrigido (specs/004) e não vê o arquivo (specs/005).
  return { pacotes: papel === "dono" ? pacotes : pacotes.filter((p) => p.coluna !== "concluido" && !p.arquivadoEm) };
});
