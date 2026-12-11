import { useCallback, useEffect, useState } from "react";
import { chave } from "@/compartilhado/obra/catalogo";
import type { CampoRonda, CelulaRonda, LocalRonda } from "@/compartilhado/obra/tipos";
import { rondaApi } from "../api";
import { exigirNome } from "../nome";
import { otimista, proximo } from "./ronda";

const mensagem = (e: unknown, padrao: string) => (e instanceof Error ? e.message : padrao);

/** Células da Ronda: lê ao abrir, ao voltar para a página e no Atualizar (R10); muda com volta em caso de erro (R9). */
export function useRonda() {
  const [celulas, setCelulas] = useState<CelulaRonda[] | null>(null);
  const [erro, setErro] = useState("");
  const [aviso, setAviso] = useState("");
  const [lendo, setLendo] = useState(false);

  const carregar = useCallback(() => {
    setErro("");
    setLendo(true);
    rondaApi
      .listar()
      .then(setCelulas, (e) => setErro(mensagem(e, "Não foi possível ler a Ronda.")))
      .finally(() => setLendo(false));
  }, []);

  useEffect(() => {
    carregar();
    const voltou = () => document.visibilityState !== "hidden" && carregar();
    document.addEventListener("visibilitychange", voltou);
    return () => document.removeEventListener("visibilitychange", voltou);
  }, [carregar]);

  const trocar = (l: LocalRonda, f: (c: CelulaRonda) => CelulaRonda) =>
    setCelulas((cs) => cs && cs.map((c) => (chave(c) === chave(l) ? f(c) : c)));

  async function mudar(c: CelulaRonda, campo: CampoRonda) {
    setAviso("");
    let autor: string;
    try {
      autor = exigirNome();
    } catch (e) {
      return setAviso(mensagem(e, "Informe o seu nome."));
    }
    const antes = c[campo];
    const valor = proximo(antes);
    const somou = otimista(c, campo, valor).naoConformes - c.naoConformes;
    trocar(c, (x) => otimista(x, campo, valor));
    try {
      const n = await rondaApi.mudar(autor, c, campo, valor);
      // Só o campo tocado: outro campo da mesma célula pode estar a caminho (R9).
      trocar(c, (x) => ({ ...x, [campo]: n[campo], naoConformes: n.naoConformes, mudouEm: n.mudouEm }));
    } catch (e) {
      trocar(c, (x) => ({ ...x, [campo]: antes, naoConformes: x.naoConformes - somou }));
      setAviso(`Não gravou: ${mensagem(e, "erro ao falar com o servidor")}. A célula voltou ao valor anterior.`);
    }
  }

  return { celulas, erro, aviso, lendo, carregar, mudar };
}
