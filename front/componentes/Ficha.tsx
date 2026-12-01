"use client";
import { useId, useState } from "react";
import { Flame } from "lucide-react";
import { NOME_CATEGORIA, NOME_COLUNA } from "./CartaoPacote";
import Editar from "./Editar";
import Historico from "./Historico";
import Trava from "./Trava";
import AcoesFicha from "./ficha/AcoesFicha";
import ListaNcs from "./ficha/ListaNcs";
import NcsArquivadas from "./ficha/NcsArquivadas";
import Resolucao from "./ficha/Resolucao";
import { pacotesApi } from "@/front/lib/api";
import { exigirNome } from "@/front/lib/nome";
import { useAcao } from "@/front/lib/useAcao";
import { NOME_ORIGEM } from "@/compartilhado/dominio/agrupar";
import { dataBR } from "@/compartilhado/dominio/datas";
import { idsAbertas, type AjustesPacote, type PacoteVisao, type Papel } from "@/compartilhado/dominio/tipos";

interface Props {
  p: PacoteVisao;
  papel?: Papel;
  onMudou?: (p: PacoteVisao) => void;
  onExcluido?: (codigo: string) => void;
}

/** Página de um pacote: compõe os dados, as ações, as NCs, a resolução e o histórico. */
export default function Ficha({ p, papel = "equipe", onMudou, onExcluido }: Props) {
  const { ocupado, erro, setErro, fazer } = useAcao();
  const [editando, setEditando] = useState(false);
  const id = useId();
  const dono = papel === "dono";
  const abertas = idsAbertas(p).length;

  const trocarPor = (acao: () => Promise<PacoteVisao>) =>
    fazer(async () => {
      // Fora do onMudou?.(): sem o callback, o argumento nem seria avaliado e nada seria gravado.
      const novo = await acao();
      onMudou?.(novo);
    });

  const salvarEdicao = (a: AjustesPacote) =>
    trocarPor(async () => {
      const novo = await pacotesApi.ajustar(p.codigo, exigirNome(), a);
      setEditando(false);
      return novo;
    });

  const gerarResumo = () =>
    fazer(async () => {
      const { pacote, aviso } = await pacotesApi.resumir(p.codigo);
      onMudou?.(pacote);
      if (aviso) setErro(aviso);
    });

  function apagar() {
    if (!window.confirm(`Excluir de vez o pacote ${p.codigo} (${p.bloco} · ${p.pavimento}), com as marcações e a possível resolução?`)) return;
    void fazer(async () => {
      await pacotesApi.excluir(p.codigo);
      onExcluido?.(p.codigo);
    });
  }

  const dados = [
    ["Código", p.codigo],
    ["Origem", NOME_ORIGEM[p.origem]],
    ["Empresa", p.equipes || "—"],
    ["Prazo", p.prazo ? dataBR(p.prazo) : "—"],
    ["NCs abertas", String(abertas)],
    ["NCs corrigidas", String(p.ncs.length - abertas)],
    ...(p.concluidoEm ? [["Concluído pelo dono em", dataBR(p.concluidoEm)]] : []),
    ...(p.arquivadoEm ? [["Arquivado em", dataBR(p.arquivadoEm)]] : []),
    ...(p.saiuEm ? [["Saiu da planilha em", dataBR(p.saiuEm)]] : []),
  ];

  return (
    <article className={`ficha ${p.origem}`} aria-label={`Pacote ${p.codigo}`} aria-busy={ocupado}>
      <header>
        <h2>
          {p.bloco} · {p.pavimento}
        </h2>
        <p className="servico">
          {p.tarefa} <span className={`situacao ${p.coluna}`}>{NOME_COLUNA[p.coluna]}</span>
          {p.resumoIA && <span className="situacao no-print" title="Resumo gerado pela IA">IA</span>}
          {p.categoria && <span className={`situacao ${p.categoria}`}>{NOME_CATEGORIA[p.categoria]}</span>}
          {p.urgente && (
            <span className="situacao urgente">
              <Flame aria-hidden size={12} /> Urgente
            </span>
          )}
        </p>
      </header>
      <AcoesFicha p={p} papel={papel} trocarPor={trocarPor} editando={editando} onEditar={() => setEditando(!editando)} onResumir={gerarResumo} onExcluir={apagar} />
      <Trava ativa={ocupado} />
      {erro && <p role="alert" className="erro no-print">{erro}</p>}
      {editando && (
        <div className="no-print">
          <Editar p={p} onSalvar={salvarEdicao} onCancelar={() => setEditando(false)} />
        </div>
      )}
      <dl className="dados">
        {dados.map(([nome, valor]) => (
          <div key={nome}>
            <dt>{nome}</dt>
            <dd>{valor}</dd>
          </div>
        ))}
      </dl>
      <ListaNcs p={p} dono={dono} trocarPor={trocarPor} idTitulo={`${id}-ncs`} />
      {dono && <NcsArquivadas p={p} trocarPor={trocarPor} idTitulo={`${id}-arq`} />}
      <Resolucao p={p} dono={dono} trocarPor={trocarPor} idTitulo={`${id}-res`} />
      <section className="no-print" aria-labelledby={`${id}-hist`}>
        <h3 id={`${id}-hist`}>Histórico</h3>
        <Historico codigo={p.codigo} versao={p} />
      </section>
    </article>
  );
}
