import Link from "next/link";
import { NOME_ORIGEM } from "@/compartilhado/dominio/agrupar";
import { aberta, dataBR } from "@/compartilhado/dominio/datas";
import { hojeSP } from "@/front/lib/agenda";
import type { Categoria, Coluna, PacoteVisao } from "@/compartilhado/dominio/tipos";

export const NOME_COLUNA: Record<Coluna, string> = { aberto: "Aberto", corrigido: "Corrigido", concluido: "Concluído" };
export const NOME_CATEGORIA: Record<Categoria, string> = { recorrente: "Recorrente", projeto: "Projeto" };

/** Card de /cards: tamanho fixo na tela e na íntegra na impressão. As ações ficam na ficha. */
export default function CartaoPacote({ p, impressoEm, marcado, onMarcar }: { p: PacoteVisao; impressoEm?: string; marcado?: boolean; onMarcar?: () => void }) {
  return (
    <article
      className={`cartao fechado ${p.origem} ${p.coluna}${onMarcar ? " escolhendo" : ""}${marcado ? " marcado" : ""}`}
      aria-label={`Pacote ${p.codigo}`}
      // Escolhendo o que imprimir: clicar em qualquer ponto do card marca (menos no link e na própria caixa).
      onClick={onMarcar && ((e) => !(e.target as Element).closest("a, label") && onMarcar())}
    >
      <header className="faixa">
        <span>{NOME_ORIGEM[p.origem]}</span>
        <span title={p.equipes || undefined}>EMPRESA: {p.equipes || "________"}</span>
      </header>
      <div className="corpo">
        <h3>
          {p.bloco} · {p.pavimento}
        </h3>
        <p className="servico">
          {p.tarefa}
        </p>
        {/* Selos numa linha própria: lado a lado com o serviço, espremiam o nome (uma letra por linha). */}
        <p className="selos">
          <span className={`situacao ${p.coluna}`}>{NOME_COLUNA[p.coluna]}</span>
          {p.resumoIA && <span className="situacao no-print" title="Resumo gerado pela IA">IA</span>}
          {p.urgente && <span className="situacao urgente">Urgente</span>}
          {p.categoria && <span className={`situacao ${p.categoria}`}>{NOME_CATEGORIA[p.categoria]}</span>}
          {impressoEm && <span className="situacao no-print" title="Já impresso neste aparelho">Impresso {dataBR(impressoEm).slice(0, 5)}</span>}
        </p>
        <ul className="resumo">
          {p.linhas.map((l, i) => (
            <li key={i}>{l.texto}</li>
          ))}
        </ul>
      </div>
      {/* No rodapé, fora do corpo cortado na tela: a resolução sempre aparece (até 3 linhas; inteira na impressão).
          Sem texto, o espaço fica em branco para escrever à mão no card impresso. */}
      <footer className="rodape">
        <div>
          <small>PRAZO</small>
          <strong>{p.prazo ? dataBR(p.prazo) : "__/__"}</strong>
          {p.abertoEm && <small className="aberta">{aberta(p.abertoEm, hojeSP())}</small>}
        </div>
        <div className="resolucao">
          <small>POSSÍVEL RESOLUÇÃO</small>
          <p>{p.resolucao}</p>
        </div>
      </footer>
      <div className="acoes no-print">
        {onMarcar && (
          <label className="marcar">
            <input type="checkbox" checked={!!marcado} onChange={onMarcar} aria-label={`Imprimir o pacote ${p.codigo}`} />
            Imprimir
          </label>
        )}
        <Link className="botao" href={`/cards/${p.codigo}`} aria-label={`Abrir a ficha do pacote ${p.codigo}`}>
          Abrir
        </Link>
      </div>
    </article>
  );
}
