"use client";
import { useEffect, useRef, useState } from "react";
import { Send } from "lucide-react";
import { NOME_BASE, type PedidoLancar, type RespostaLancar, type Sugestao, type Tarefa } from "@/compartilhado/agenda/tipos";
import { dataBR } from "@/compartilhado/dominio/datas";
import { agendaApi } from "@/front/lib/api";
import { duracaoTexto, quando } from "@/front/lib/agenda";
import { useAcao } from "@/front/lib/useAcao";
import Botao from "../ui/Botao";
import Trava from "../Trava";
import FormHorario, { type Horario } from "./FormHorario";

const AVISO: Partial<Record<RespostaLancar["situacao"], string>> = {
  conflito: "Esse horário tem conflito com:",
  fora_da_jornada: "Esse horário fica fora da jornada (segunda a sexta, 8h às 17h, almoço das 12h às 13h).",
  sem_espaco: "Não há espaço livre nos próximos 30 dias. Diga o dia e a hora.",
};

/** Ditar e lançar (R1, R5, R6, R11). Um id por lançamento: tentar de novo não duplica.
 * `sugestao` (specs/010 R7) preenche o texto; o lançamento leva a ligação dela e avisa se passa do prazo. */
export default function Lancar({ aoMudar, sugestao }: { aoMudar: () => void; sugestao?: Sugestao | null }) {
  const [texto, setTexto] = useState("");
  const [r, setR] = useState<RespostaLancar | null>(null);
  const [criada, setCriada] = useState<Tarefa | null>(null);
  const [parecidas, setParecidas] = useState(0);
  const [alterando, setAlterando] = useState(false);
  const [desfeita, setDesfeita] = useState(false);
  const pedido = useRef<PedidoLancar | null>(null);
  const campo = useRef<HTMLInputElement>(null);
  const acao = useAcao();
  const usada = useRef<Sugestao | null>(null);
  const [passou, setPassou] = useState("");
  useEffect(() => {
    if (!sugestao) return;
    usada.current = sugestao;
    setTexto(sugestao.texto);
    campo.current?.focus();
  }, [sugestao]);

  const enviar = (p: PedidoLancar) =>
    acao.fazer(async () => {
      pedido.current = p;
      setR(null);
      setAlterando(false);
      const resp = await agendaApi.lancar(p);
      setR(resp);
      if (resp.situacao === "criada") {
        const prazo = p.ligacao ? usada.current?.prazo : null;
        setPassou(prazo && resp.tarefa.inicio && resp.tarefa.inicio.slice(0, 10) > prazo ? `Passa do prazo (${dataBR(prazo)}).` : "");
        if (p.ligacao) usada.current = null;
        setCriada(resp.tarefa);
        setParecidas(resp.parecidas ?? 0);
        setDesfeita(false);
        setTexto("");
        pedido.current = null;
        aoMudar();
        campo.current?.focus();
      }
    });

  function novo(e: React.FormEvent) {
    e.preventDefault();
    if (!texto.trim()) return;
    setCriada(null);
    const s = usada.current;
    enviar({ id: crypto.randomUUID(), texto: texto.trim(), ...(s ? { base: "fiscalizacoes", ligacao: s.ligacao } : {}) });
  }

  const salvarAlteracao = (h: Horario) => {
    if (criada && !pedido.current)
      return acao.fazer(async () => {
        const resp = await agendaApi.mudar(criada.pagina, { acao: "mover", inicio: h.inicio, duracao: h.duracao });
        if ("tarefa" in resp) {
          setCriada(resp.tarefa);
          setParecidas(0);
        }
        setR("situacao" in resp && resp.situacao !== "movida" ? (resp as RespostaLancar) : null);
        setAlterando(false);
        aoMudar();
      });
    enviar({ ...pedido.current!, ...h });
  };

  const desfazer = () =>
    acao.fazer(async () => {
      await agendaApi.mudar(criada!.pagina, { acao: "cancelar" });
      setDesfeita(true);
      aoMudar();
    });

  const proposta = r && "proposta" in r ? r.proposta : null;
  return (
    <section className="lancar" aria-busy={acao.ocupado}>
      <Trava ativa={acao.ocupado} texto="Falando com o Notion…" />
      <form onSubmit={novo}>
        <label htmlFor="lancar-texto">O que precisa fazer?</label>
        <div className="linha">
          <input id="lancar-texto" ref={campo} autoFocus autoComplete="off" maxLength={300} enterKeyHint="send" value={texto} onChange={(e) => setTexto(e.target.value)} />
          <Botao type="submit" variante="destaque" icone={Send}>Lançar</Botao>
        </div>
      </form>

      {acao.erro && (
        <p role="alert" className="erro">
          {acao.erro} {pedido.current && <Botao variante="peq" onClick={() => enviar(pedido.current!)}>Tentar de novo</Botao>}
        </p>
      )}

      {r && r.situacao !== "criada" && (
        <div role="alert" className="aviso-agenda">
          <p>{r.situacao === "dividir" ? `Tarefa de ${Math.round(r.duracao / 60)} h: divida em partes de até 9 h.` : AVISO[r.situacao]}</p>
          {r.situacao === "conflito" && <ul>{r.com.map((t) => <li key={t.pagina}>{t.titulo} ({quando(t)})</li>)}</ul>}
          {proposta && <p className="cinza">Proposta: {proposta.titulo}, {quando(proposta)}</p>}
          {proposta && !alterando && (
            <div className="acoes">
              <Botao onClick={() => enviar({ ...pedido.current!, confirmarConflito: true })}>Gravar mesmo assim</Botao>
              <Botao onClick={() => setAlterando(true)}>Alterar</Botao>
            </div>
          )}
        </div>
      )}

      {criada && !proposta && (
        <div className={`entendi${desfeita ? " desfeita" : ""}`}>
          <strong>{criada.titulo}</strong>
          {passou && <span role="alert" className="aviso">{passou}</span>}
          <span>{quando(criada)} · {NOME_BASE[criada.base]}</span>
          {criada.duracao !== null && (
            <span>Tempo previsto: {duracaoTexto(criada.duracao)}{parecidas > 0 && `, pelo que levaram ${parecidas} tarefa${parecidas > 1 ? "s parecidas" : " parecida"}`}</span>
          )}
          {desfeita ? <span>Desfeito: a tarefa foi cancelada no Notion.</span> : !alterando && (
            <div className="acoes">
              <Botao variante="peq" onClick={() => setAlterando(true)}>Alterar</Botao>
              <Botao variante="peq" onClick={desfazer}>Desfazer</Botao>
            </div>
          )}
        </div>
      )}

      {alterando && (
        <FormHorario
          inicial={proposta ?? criada!}
          comBase={!!proposta}
          aoSalvar={salvarAlteracao}
          aoCancelar={() => setAlterando(false)}
        />
      )}
    </section>
  );
}
