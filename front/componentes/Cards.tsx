"use client";
import { useEffect, useState } from "react";
import { MessageCircle, Search, Sparkles } from "lucide-react";
import CartaoPacote from "./CartaoPacote";
import EscolherImpressao from "./EscolherImpressao";
import { useExportar } from "./Exportar";
import FiltrosCards, { useFiltrosCards } from "./FiltrosCards";
import { useGerenciarNcs } from "./GerenciarNcs";
import { usePapel } from "./Moldura";
import Botao from "./ui/Botao";
import Etiquetas from "./ui/Etiquetas";
import MenuAcoes from "./ui/MenuAcoes";
import PainelFiltros from "./ui/PainelFiltros";
import { estadoDaCarga } from "./ui/Estado";
import { buscar } from "@/front/lib/buscar";
import { jaImpresso, lerImpressos, marcarImpressos, noPeriodo } from "@/front/lib/impressos";
import { ordenar } from "@/front/lib/ordenar";
import { grupoDoServico } from "@/front/lib/servicos";
import { resumirFila } from "@/front/lib/resumirFila";
import { usePacotes } from "@/front/lib/usePacotes";
import { useBusca } from "@/front/lib/useBusca";

function alternar(s: Set<string>, codigo: string) {
  const novo = new Set(s);
  if (!novo.delete(codigo)) novo.add(codigo);
  return novo;
}

const COPIAR_MENSAGEM = "Copiar seleção para enviar em mensagem ou WhatsApp";

export default function Cards() {
  const papel = usePapel();
  const { pacotes, erro, trocar } = usePacotes();
  const [busca, setBusca] = useBusca("cards");
  const [progresso, setProgresso] = useState("");
  const [aviso, setAviso] = useState("");
  const f = useFiltrosCards();
  const [impressos, setImpressos] = useState(lerImpressos);
  const [marcados, setMarcados] = useState<Set<string> | null>(null); // não nulo: escolhendo o que imprimir
  const [imprimindo, setImprimindo] = useState<string[] | null>(null);
  const gerenciar = useGerenciarNcs(trocar);
  const exportar = useExportar();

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
  const base = buscar(pacotes.filter((p) => p.coluna !== "concluido" && !p.arquivadoEm && noPeriodo(p, f.de, f.ate)), busca);
  const naoImpressos = base.filter((p) => !jaImpresso(p, impressos));
  const achados = ordenar((f.soNaoImpressos ? naoImpressos : base).filter((p) => (!f.soUrgentes || p.urgente) && (!f.soCategoria || p.categoria === f.soCategoria) && (!f.soServico || grupoDoServico(p.tarefa) === f.soServico)), f.ordem);
  const naoImpressosNaTela = achados.filter((p) => naoImpressos.includes(p));
  const naTela = imprimindo ? achados.filter((p) => imprimindo.includes(p.codigo)) : achados;
  const impressoEm = (p: (typeof achados)[number]) => (jaImpresso(p, impressos) ? impressos[p.codigo] : undefined);
  const filtrando = f.ativos > 0;
  const servicos = [...new Set(base.map((p) => grupoDoServico(p.tarefa)))].sort((a, b) => a.localeCompare(b, "pt-BR"));
  // Título da mensagem do WhatsApp conforme os filtros: "NCs urgentes", "NCs recorrentes", "NCs urgentes de projeto"…
  const titulo =
    f.soUrgentes || f.soCategoria || f.soServico
      ? `NCs${f.soUrgentes ? " urgentes" : ""}${f.soCategoria ? (f.soCategoria === "recorrente" ? " recorrentes" : " de projeto") : ""}${f.soServico ? ` — ${f.soServico}` : ""}`
      : "NCs do dia";
  const escolherImpressao = () => setMarcados(new Set((naoImpressosNaTela.length ? naoImpressosNaTela : achados).map((p) => p.codigo)));

  async function resumirTodos() {
    if (progresso) return;
    setAviso("");
    setAviso(await resumirFila(pacotes!.filter((p) => !p.arquivadoEm), setProgresso, trocar));
    setProgresso("");
  }

  return (
    <>
      <div className="barra-topo no-print">
        <div className="busca">
          <Search aria-hidden size={16} />
          <input type="search" aria-label="Buscar nos cards" placeholder="Buscar código, local, serviço, NC…" value={busca} onChange={(e) => setBusca(e.target.value)} />
        </div>
        <PainelFiltros ativos={f.ativos} ver={`Ver ${achados.length} ${achados.length === 1 ? "card" : "cards"}`} aoLimpar={f.limpar}>
          <FiltrosCards f={f} base={base} naoImpressos={naoImpressos.length} servicos={servicos} grupo={(p) => grupoDoServico(p.tarefa)} />
        </PainelFiltros>
        <MenuAcoes acoes={[{ rotulo: COPIAR_MENSAGEM, icone: MessageCircle, fazer: () => exportar.whatsapp(achados, titulo) }, ...exportar.acoes(achados, escolherImpressao), papel === "dono" && { rotulo: "Resumir todos", icone: Sparkles, fazer: resumirTodos }, ...gerenciar.acoes]} />
      </div>
      <Etiquetas itens={f.etiquetas} />
      <div className="barra-acoes no-print">
        <p>
          <strong>{achados.length}</strong> {achados.length === 1 ? "card na tela" : "cards na tela"} — é o que sai ao imprimir, copiar ou baixar.
        </p>
        <Botao variante="destaque" icone={MessageCircle} onClick={() => exportar.whatsapp(achados, titulo)}>{COPIAR_MENSAGEM}</Botao>
        {progresso && <p className="cinza" aria-live="polite">{progresso}</p>}
        {aviso && <p className="aviso" aria-live="polite">{aviso}</p>}
      </div>
      {exportar.aviso}
      {gerenciar.janela}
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
