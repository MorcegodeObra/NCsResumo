"use client";
import { useEffect, useState } from "react";
import { CalendarPlus, Lightbulb } from "lucide-react";
import type { Sugestao, Sugestoes as TSugestoes } from "@/compartilhado/agenda/tipos";
import { dataBR } from "@/compartilhado/dominio/datas";
import { agendaApi } from "@/front/lib/api";
import { duracaoTexto, hojeSP } from "@/front/lib/agenda";
import Botao from "../ui/Botao";
import Janela from "../ui/Janela";

// "Agora não": texto da sugestão → dia em que foi escondida; vale só nesse dia e neste aparelho (R8).
const CHAVE = "agenda-agora-nao";
const lerEscondidas = (): Record<string, string> => {
  try {
    return JSON.parse(localStorage.getItem(CHAVE) ?? "{}");
  } catch {
    return {};
  }
};
const previsao = ({ duracao, vezes }: NonNullable<Sugestao["previsao"]>) =>
  `≈ ${duracaoTexto(duracao)}, ${vezes ? `média de ${vezes}` : "tempo base"}`;

/**
 * Sugestões da agenda do dono (specs/010 R6 a R8). No computador, uma coluna ao lado das tarefas, da mesma altura e
 * com rolagem; no celular, um botão que abre a lista numa janela (como o menu Ações).
 */
export default function Sugestoes({ versao, aoAgendar }: { versao: number; aoAgendar: (s: Sugestao) => void }) {
  const [lista, setLista] = useState<TSugestoes | null>(null);
  const [erro, setErro] = useState("");
  const [escondidas, setEscondidas] = useState(lerEscondidas);
  const [aberta, setAberta] = useState(false);
  useEffect(() => {
    agendaApi.sugestoes().then(setLista, (e) => setErro(e instanceof Error ? e.message : "Não foi possível ler as sugestões."));
  }, [versao]);

  const hoje = hojeSP();
  const visivel = (s: Sugestao) => escondidas[s.texto] !== hoje;
  function agoraNao(s: Sugestao) {
    // Guarda só as de hoje: as de outros dias já não escondem nada.
    const novas = { ...Object.fromEntries(Object.entries(escondidas).filter(([, d]) => d === hoje)), [s.texto]: hoje };
    localStorage.setItem(CHAVE, JSON.stringify(novas));
    setEscondidas(novas);
  }
  const agendar = (s: Sugestao) => {
    setAberta(false);
    aoAgendar(s);
  };

  const grupos: [string, Sugestao[]][] = lista ? [["NCs", lista.ncs.filter(visivel)], ["Fazer FVS", lista.fvs.filter(visivel)]] : [];
  const total = grupos.reduce((n, [, g]) => n + g.length, 0);
  const conteudo = (
    <>
      {erro && <p role="alert" className="erro">{erro}</p>}
      {!lista && !erro && <p className="cinza">Carregando…</p>}
      {lista && !total && <p className="cinza">Nada a sugerir agora.</p>}
      {grupos.map(([nome, g]) => g.length > 0 && (
        <section key={nome} aria-label={nome}>
          <h3>{nome}</h3>
          <ul>
            {g.map((s) => (
              <li key={s.texto} className="sugestao">
                <span>{s.texto}</span>
                {s.prazo && <small className="cinza">Prazo {dataBR(s.prazo)}</small>}
                {s.previsao && <small className="cinza">{previsao(s.previsao)}</small>}
                <div className="acoes">
                  <Botao variante="peq" icone={CalendarPlus} aria-label={`Agendar: ${s.texto}`} onClick={() => agendar(s)}>Agendar</Botao>
                  <Botao variante="peq" aria-label={`Agora não: ${s.texto}`} onClick={() => agoraNao(s)}>Agora não</Botao>
                </div>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </>
  );
  return (
    <>
      <div className="so-celular">
        <Botao icone={Lightbulb} onClick={() => setAberta(true)}>{lista ? `Sugestões (${total})` : "Sugestões"}</Botao>
      </div>
      {aberta && <Janela titulo="Sugestões" classe="painel" aoFechar={() => setAberta(false)}><div className="sugestoes-lista">{conteudo}</div></Janela>}
      <aside className="sugestoes so-computador" aria-label="Sugestões">
        <h2>Sugestões</h2>
        <div className="sugestoes-lista">{conteudo}</div>
      </aside>
    </>
  );
}
