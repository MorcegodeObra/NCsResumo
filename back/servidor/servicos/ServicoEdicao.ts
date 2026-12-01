import "server-only";
import type { AjustesPacote, Categoria, PacoteVisao } from "@/compartilhado/dominio/tipos";
import type { Banco } from "../banco";
import { ErroHttp } from "../http";
import type { Evento } from "../pacotes/RegistroEventos";
import { AUTOR_DONO, Transacao } from "../pacotes/Transacao";

/** O que a equipe e o dono escrevem por cima da planilha (Princípio V, b). O mesmo valor não gera evento. */
export class ServicoEdicao {
  constructor(private readonly banco: Banco) {}

  /** Edição da equipe; os eventos são a diferença do que o card mostrava para o que passou a mostrar. */
  ajustar(codigo: string, autor: string, { pacote, ncs }: AjustesPacote): Promise<PacoteVisao> {
    // Vazio vira null, que sai do jsonb: volta a valer a planilha.
    const json = (campos: object) => JSON.stringify(campos, (_, v) => (v === "" ? null : v));
    return Transacao.em(this.banco, async (t) => {
      await t.travar(codigo);
      const antes = await t.pacotes.buscar(codigo);
      if (!ncs.every((n) => antes.ncs.some((a) => a.id === n.id))) throw new ErroHttp(404, "A NC não está mais neste card.");

      await t.db.consulta("UPDATE pacotes SET ajustes = jsonb_strip_nulls(ajustes || $2::text::jsonb) WHERE codigo = $1", [codigo, json(pacote)]);
      await t.db.consulta(
        `UPDATE ncs SET ajustes = jsonb_strip_nulls(ncs.ajustes || a.campos::jsonb)
         FROM unnest($1::text[], $2::text[]) AS a(id, campos) WHERE ncs.id = a.id`,
        [ncs.map((n) => n.id), ncs.map(({ id: _, ...campos }) => json(campos))],
      );

      const depois = await t.pacotes.buscar(codigo);
      const evs: Evento[] = [];
      for (const campo of ["equipes", "tarefa", "bloco", "pavimento", "prazo"] as const)
        if (antes[campo] !== depois[campo])
          evs.push({ codigo, idNc: null, tipo: "pacote_editado", detalhe: { campo, antes: antes[campo], depois: depois[campo] }, autor });
      for (const { id } of ncs) {
        const a = antes.ncs.find((n) => n.id === id)!;
        const d = depois.ncs.find((n) => n.id === id)!;
        for (const campo of ["descricao", "sublocal"] as const)
          if (a[campo] !== d[campo]) evs.push({ codigo, idNc: id, tipo: "nc_editada", detalhe: { campo, antes: a[campo], depois: d[campo] }, autor });
      }
      await t.eventos.gravar(evs);
      return depois;
    });
  }

  /** Possível resolução, escrita só pelo dono. */
  definirResolucao(codigo: string, depois: string): Promise<PacoteVisao> {
    return Transacao.em(this.banco, async (t) => {
      const [p] = await t.db.consulta<{ resolucao: string }>("SELECT resolucao FROM pacotes WHERE codigo = $1 FOR UPDATE", [codigo]);
      if (p && p.resolucao !== depois) {
        await t.db.consulta("UPDATE pacotes SET resolucao = $2 WHERE codigo = $1", [codigo, depois]);
        await t.registrar(codigo, "resolucao_alterada", AUTOR_DONO, null, { antes: p.resolucao, depois });
      }
      return t.pacotes.buscar(codigo);
    });
  }

  /** Urgência dada pelo dono (specs/005). */
  definirUrgencia(codigo: string, urgente: boolean): Promise<PacoteVisao> {
    return Transacao.em(this.banco, async (t) => {
      const [l] = await t.db.consulta<{ urgente: boolean }>("SELECT urgente FROM pacotes WHERE codigo = $1 FOR UPDATE", [codigo]);
      const p = await t.pacotes.buscar(codigo);
      if (urgente && (p.arquivadoEm || p.coluna === "concluido"))
        throw new ErroHttp(409, "Card arquivado ou concluído não pode ser urgente. Atualize a página.");
      if (l.urgente !== urgente) {
        await t.db.consulta("UPDATE pacotes SET urgente = $2 WHERE codigo = $1", [codigo, urgente]);
        await t.registrar(codigo, urgente ? "pacote_urgente" : "pacote_nao_urgente", AUTOR_DONO);
      }
      return t.pacotes.buscar(codigo);
    });
  }

  /** Categoria dada pela equipe ou pelo dono (specs/006). */
  definirCategoria(codigo: string, autor: string, depois: Categoria | null): Promise<PacoteVisao> {
    return Transacao.em(this.banco, async (t) => {
      const [l] = await t.db.consulta<{ categoria: Categoria | null }>("SELECT categoria FROM pacotes WHERE codigo = $1 FOR UPDATE", [codigo]);
      const p = await t.pacotes.buscar(codigo);
      if (depois && (p.arquivadoEm || p.coluna === "concluido"))
        throw new ErroHttp(409, "Card arquivado ou concluído não recebe categoria. Atualize a página.");
      if (l.categoria !== depois) {
        await t.db.consulta("UPDATE pacotes SET categoria = $2 WHERE codigo = $1", [codigo, depois]);
        await t.registrar(codigo, "categoria_mudou", autor, null, { antes: l.categoria, depois });
      }
      return t.pacotes.buscar(codigo);
    });
  }
}
