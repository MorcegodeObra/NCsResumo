"use client";
import { useEffect, useState } from "react";
import { ArrowDownUp, DraftingCompass, Flame, PrinterCheck, Repeat, Search, Sparkles, X } from "lucide-react";
import CartaoPacote from "./CartaoPacote";
import EscolherImpressao from "./EscolherImpressao";
import Exportar from "./Exportar";
import GerenciarNcs from "./GerenciarNcs";
import { usePapel } from "./Moldura";
import Botao from "./ui/Botao";
import { estadoDaCarga } from "./ui/Estado";
import { buscar } from "@/front/lib/buscar";
import { jaImpresso, lerImpressos, marcarImpressos, noPeriodo } from "@/front/lib/impressos";
import { NOME_ORDEM, ehOrdem, ordenar, type Ordem } from "@/front/lib/ordenar";
import { grupoDoServico } from "@/front/lib/servicos";
import { resumirFila } from "@/front/lib/resumirFila";
import { usePacotes } from "@/front/lib/usePacotes";
import type { Categoria } from "@/compartilhado/dominio/tipos";
import { useBusca } from "@/front/lib/useBusca";

function alternar(s: Set<string>, codigo: string) {
  const novo = new Set(s);
  if (!novo.delete(codigo)) novo.add(codigo);
  return novo;
}

export default function Cards() {
  const papel = usePapel();
  const { pacotes, erro, trocar } = usePacotes();
  const [busca, setBusca] = useBusca("cards");
  const [progresso, setProgresso] = useState("");
  const [aviso, setAviso] = useState("");
  const [soUrgentes, setSoUrgentes] = useState(false);
  const [soNaoImpressos, setSoNaoImpressos] = useState(false);
  const [soCategoria, setSoCategoria] = useState<Categoria | null>(null);
  const [soServico, setSoServico] = useState("");
  const [de, setDe] = useState("");
  const [ate, setAte] = useState("");
  const [impressos, setImpressos] = useState(lerImpressos);
  const [ordemSalva, setOrdem] = useBusca("cards-ordem"); // lembrada no aparelho, como a busca
  const ordem: Ordem = ehOrdem(ordemSalva) ? ordemSalva : "recente";
  const [marcados, setMarcados] = useState<Set<string> | null>(null); // não nulo: escolhendo o que imprimir
  const [imprimindo, setImprimindo] = useState<string[] | null>(null);

  // Só depois de a tela mostrar apenas os escolhidos é que abre a impressão.
  useEffect(() => {
    if (!imprimindo) return;
    window.print();
    if (confirm(`Marcar ${imprimindo.length === 1 ? "o card" : `os ${imprimindo.length} cards`} como impressos?`)) setImpressos(marcarImpressos(imprimindo));
    setImprimindo(null);
  }, [imprimindo]);

  const estado = estadoDaCarga(erro, !!pacotes, "Carregando os cards…");
  if (estado || !pacotes) return estado;

  // Os concluídos aparecem em Concluídos; as arquivadas, no Arquivo.
  const base = buscar(pacotes.filter((p) => p.coluna !== "concluido" && !p.arquivadoEm && noPeriodo(p, de, ate)), busca);
  const naoImpressos = base.filter((p) => !jaImpresso(p, impressos));
  const achados = ordenar((soNaoImpressos ? naoImpressos : base).filter((p) => (!soUrgentes || p.urgente) && (!soCategoria || p.categoria === soCategoria) && (!soServico || grupoDoServico(p.tarefa) === soServico)), ordem);
  const naoImpressosNaTela = achados.filter((p) => naoImpressos.includes(p));
  const naTela = imprimindo ? achados.filter((p) => imprimindo.includes(p.codigo)) : achados;
  const impressoEm = (p: (typeof achados)[number]) => (jaImpresso(p, impressos) ? impressos[p.codigo] : undefined);
  const filtrando = soUrgentes || soNaoImpressos || soCategoria || soServico || de || ate;
  const servicos = [...new Set(base.map((p) => grupoDoServico(p.tarefa)))].sort((a, b) => a.localeCompare(b, "pt-BR"));
  // Título da mensagem do WhatsApp conforme os filtros: "NCs urgentes", "NCs recorrentes", "NCs urgentes de projeto"…
  const titulo =
    soUrgentes || soCategoria || soServico
      ? `NCs${soUrgentes ? " urgentes" : ""}${soCategoria ? (soCategoria === "recorrente" ? " recorrentes" : " de projeto") : ""}${soServico ? ` — ${soServico}` : ""}`
      : "NCs do dia";

  async function resumirTodos() {
    setAviso("");
    setAviso(await resumirFila(pacotes!.filter((p) => !p.arquivadoEm), setProgresso, trocar));
    setProgresso("");
  }

  function limpar() {
    setSoUrgentes(false);
    setSoNaoImpressos(false);
    setSoCategoria(null);
    setSoServico("");
    setDe("");
    setAte("");
  }

  return (
    <>
      <GerenciarNcs aoMudar={trocar} />
      <div className="barra-kanban no-print">
        <div className="busca">
          <Search aria-hidden size={16} />
          <input type="search" aria-label="Buscar nos cards" placeholder="Buscar código, local, serviço, NC…" value={busca} onChange={(e) => setBusca(e.target.value)} />
        </div>
        <div className="filtros" role="group" aria-label="Filtros">
          <Botao icone={PrinterCheck} aria-pressed={soNaoImpressos} onClick={() => setSoNaoImpressos(!soNaoImpressos)}>
            Não impressos <span className="conta">{naoImpressos.length}</span>
          </Botao>
          <Botao icone={Flame} aria-pressed={soUrgentes} onClick={() => setSoUrgentes(!soUrgentes)}>
            Urgentes <span className="conta">{base.filter((p) => p.urgente).length}</span>
          </Botao>
          {(["recorrente", "projeto"] as const).map((c) => (
            <Botao key={c} icone={c === "recorrente" ? Repeat : DraftingCompass} aria-pressed={soCategoria === c} onClick={() => setSoCategoria(soCategoria === c ? null : c)}>
              {c === "recorrente" ? "Recorrentes" : "Projetos"} <span className="conta">{base.filter((p) => p.categoria === c).length}</span>
            </Botao>
          ))}
          <span className="periodo">
            <label htmlFor="servico">Serviço</label>
            <select id="servico" value={soServico} onChange={(e) => setSoServico(e.target.value)}>
              <option value="">Todos</option>
              {servicos.map((s) => (
                <option key={s} value={s}>{s} ({base.filter((p) => grupoDoServico(p.tarefa) === s).length})</option>
              ))}
            </select>
          </span>
          <span className="periodo">
            <label htmlFor="de">NC de</label>
            <input id="de" type="date" value={de} max={ate || undefined} onChange={(e) => setDe(e.target.value)} />
            <label htmlFor="ate">até</label>
            <input id="ate" type="date" value={ate} min={de || undefined} onChange={(e) => setAte(e.target.value)} />
          </span>
          <span className="periodo">
            <ArrowDownUp aria-hidden size={16} />
            <label htmlFor="ordem">Ordenar por</label>
            <select id="ordem" value={ordem} onChange={(e) => setOrdem(e.target.value)}>
              {Object.entries(NOME_ORDEM).map(([o, nome]) => (
                <option key={o} value={o}>{nome}</option>
              ))}
            </select>
          </span>
          {filtrando && (
            <Botao variante="peq" icone={X} onClick={limpar}>
              Limpar filtros
            </Botao>
          )}
        </div>
      </div>
      <div className="barra-acoes no-print">
        <p>
          <strong>{achados.length}</strong> {achados.length === 1 ? "card na tela" : "cards na tela"} — é o que sai ao imprimir, copiar ou baixar.
        </p>
        <Exportar pacotes={achados} titulo={titulo} onImprimir={() => setMarcados(new Set((naoImpressosNaTela.length ? naoImpressosNaTela : achados).map((p) => p.codigo)))} />
        {papel === "dono" && (
          <Botao icone={Sparkles} onClick={resumirTodos} disabled={!!progresso}>
            Resumir todos
          </Botao>
        )}
        {progresso && <p className="cinza" aria-live="polite">{progresso}</p>}
        {aviso && <p className="aviso" aria-live="polite">{aviso}</p>}
      </div>
      {marcados && (
        <EscolherImpressao
          pacotes={achados}
          naoImpressos={naoImpressosNaTela}
          marcados={marcados}
          onMarcar={setMarcados}
          onFechar={() => setMarcados(null)}
          onImprimir={(codigos) => {
            setMarcados(null);
            setImprimindo(codigos);
          }}
        />
      )}
      {naTela.length ? (
        <div className="grade">
          {naTela.map((p) => (
            <CartaoPacote
              key={p.codigo}
              p={p}
              impressoEm={impressoEm(p)}
              marcado={marcados?.has(p.codigo)}
              onMarcar={marcados ? () => setMarcados(alternar(marcados, p.codigo)) : undefined}
            />
          ))}
        </div>
      ) : (
        <p className="vazio">{filtrando || busca ? "Nenhum card com esses filtros." : "Nenhum card em Aberto ou Corrigido."}</p>
      )}
    </>
  );
}
