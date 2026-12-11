"use client";
import { useState } from "react";
import { CalendarClock, ChevronDown, ClipboardCheck, FileUp, LayoutGrid, Search } from "lucide-react";
import CartaoKanban from "./CartaoKanban";
import { NOME_COLUNA } from "./CartaoPacote";
import { usePapel } from "./Moldura";
import { pacotesApi } from "@/front/lib/api";
import { buscar } from "@/front/lib/buscar";
import { movimento } from "@/front/lib/mover";
import { exigirNome } from "@/front/lib/nome";
import { useAcao } from "@/front/lib/useAcao";
import { usePacotes } from "@/front/lib/usePacotes";
import { useBusca } from "@/front/lib/useBusca";
import Trava from "./Trava";
import Botao from "./ui/Botao";
import MenuAcoes from "./ui/MenuAcoes";
import { estadoDaCarga } from "./ui/Estado";
import type { Categoria, Coluna, PacoteVisao, Papel } from "@/compartilhado/dominio/tipos";

/** Colunas do quadro: Aberto, Corrigido e as categorias (specs/006). Os concluídos saem do quadro; os recentes ficam em Concluídos, na página Cards. */
type ColunaQuadro = Exclude<Coluna, "concluido"> | Categoria;
const NOME_QUADRO: Record<ColunaQuadro, string> = { aberto: NOME_COLUNA.aberto, corrigido: NOME_COLUNA.corrigido, recorrente: "Recorrentes", projeto: "Projetos" };
const ehCategoria = (c: ColunaQuadro): c is Categoria => c === "recorrente" || c === "projeto";
const naColuna = (p: PacoteVisao, c: ColunaQuadro) => (ehCategoria(c) ? p.categoria === c : p.coluna === c && !p.categoria);

/** O que soltar o card na coluna faz, se fizer algo: dar ou tirar a categoria, ou o movimento da situação. */
function aoSoltar(p: PacoteVisao, c: ColunaQuadro, papel: Papel): (() => Promise<PacoteVisao>) | null {
  if (ehCategoria(c)) return p.categoria !== c && p.coluna !== "concluido" ? () => pacotesApi.definirCategoria(p.codigo, exigirNome(), c) : null;
  if (p.categoria) return c === p.coluna ? () => pacotesApi.definirCategoria(p.codigo, exigirNome(), null) : null;
  const mov = movimento(p, papel);
  return mov?.destino === c ? mov.executar : null;
}

const PASSO = 10;

/** Urgentes primeiro, depois os de NC mais nova; o resto mantém a ordem do servidor. */
const ordem = (a: PacoteVisao, b: PacoteVisao) => Number(b.urgente) - Number(a.urgente) || (b.recenteEm ?? "").localeCompare(a.recenteEm ?? "");

export default function Kanban() {
  const papel = usePapel();
  const { pacotes: todos, erro, trocar } = usePacotes();
  const soltar = useAcao();
  const [arrastado, setArrastado] = useState<PacoteVisao | null>(null);
  const [busca, setBusca] = useBusca("kanban");
  const [mostrar, setMostrar] = useState<Partial<Record<ColunaQuadro, number>>>({});
  const [aba, setAba] = useState<ColunaQuadro>("aberto"); // no celular, uma coluna por vez
  const estado = estadoDaCarga(erro, !!todos, "Carregando o kanban…");
  if (estado || !todos) return estado;
  const pacotes = buscar(todos.filter((p) => !p.arquivadoEm && p.coluna !== "concluido"), busca); // os arquivados ficam no Arquivo
  if (!todos.length)
    return (
      <p>
        Não há fichas no quadro.{" "}
        <Botao href="/importar" variante="destaque" icone={FileUp}>
          Importar a planilha
        </Botao>
      </p>
    );
  const colunas: ColunaQuadro[] = ["aberto", "corrigido", "recorrente", "projeto"];
  const listas = Object.fromEntries(colunas.map((c) => [c, pacotes.filter((p) => naColuna(p, c)).sort(ordem)])) as Record<ColunaQuadro, PacoteVisao[]>;
  return (
    <div className="pagina-kanban">
      {/* A busca fica dentro do quadro, junto das colunas; os atalhos para os sistemas (specs/008 R21) ficam em Ações (009 R14). */}
      <div className="quadro-ncs">
        <div className="barra-kanban">
          <div className="barra-topo">
            <div className="busca">
              <Search aria-hidden size={16} />
              <input type="search" aria-label="Buscar no kanban" placeholder="Buscar local, serviço, NC…" value={busca} onChange={(e) => setBusca(e.target.value)} />
            </div>
            <MenuAcoes acoes={[
              { rotulo: "Gerenciar NCs", icone: LayoutGrid, href: "/cards" },
              { rotulo: "Importar planilha", icone: FileUp, href: "/importar" },
              papel === "dono" && { rotulo: "Agenda", icone: CalendarClock, href: "/agenda" },
              papel === "dono" && { rotulo: "Ronda", icone: ClipboardCheck, href: "/ronda" },
            ]} />
          </div>
          <div className="abas" role="group" aria-label="Coluna">
            {colunas.map((c) => (
              <button key={c} type="button" className={`aba ${c}`} aria-pressed={aba === c} onClick={() => setAba(c)}>
                {NOME_QUADRO[c]} <span>{listas[c].length}</span>
              </button>
            ))}
          </div>
          <Trava ativa={soltar.ocupado} />
          {soltar.erro && <p role="alert" className="erro">{soltar.erro}</p>}
        </div>
        <div className="kanban">
          {colunas.map((c) => {
            const lista = listas[c];
            const limite = mostrar[c] ?? PASSO;
            const acao = arrastado && aoSoltar(arrastado, c, papel);
            return (
              <section
                key={c}
                className={`coluna ${c}${acao ? " alvo" : ""}${aba === c ? " ativa" : ""}`}
                aria-labelledby={`col-${c}`}
                onDragOver={(e) => acao && e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault();
                  setArrastado(null);
                  if (acao) void soltar.fazer(async () => trocar(await acao()));
                }}
              >
                <h2 id={`col-${c}`}>
                  {NOME_QUADRO[c]} <span>({lista.length})</span>
                </h2>
                <div className="cards">
                  {lista.slice(0, limite).map((p) => (
                    <CartaoKanban key={p.codigo} p={p} papel={papel} onMudou={trocar} onArrastar={setArrastado} />
                  ))}
                  {!lista.length && <p className="vazio">{busca ? "Nada encontrado." : "Nenhum card."}</p>}
                  {lista.length > limite && (
                    <Botao className="ver-mais" icone={ChevronDown} onClick={() => setMostrar({ ...mostrar, [c]: limite + PASSO })}>
                      Ver mais ({lista.length - limite})
                    </Botao>
                  )}
                </div>
              </section>
            );
          })}
        </div>
      </div>
    </div>
  );
}
