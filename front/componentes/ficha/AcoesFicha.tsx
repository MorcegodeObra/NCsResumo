import { Archive, ArchiveRestore, ArrowRight, CalendarPlus, DraftingCompass, Flame, Pencil, Printer, Repeat, Sparkles, Trash2 } from "lucide-react";
import { NOME_CATEGORIA } from "../CartaoPacote";
import Botao from "../ui/Botao";
import { pacotesApi } from "@/front/lib/api";
import { linkAgendar } from "@/front/lib/agenda";
import { sugestaoNcs } from "@/compartilhado/agenda/sugestao";
import { movimento } from "@/front/lib/mover";
import { exigirNome } from "@/front/lib/nome";
import type { Categoria, PacoteVisao, Papel } from "@/compartilhado/dominio/tipos";
import type { TrocarPor } from "./tipos";

interface Props {
  p: PacoteVisao;
  papel: Papel;
  trocarPor: TrocarPor;
  editando: boolean;
  onEditar: () => void;
  onResumir: () => void;
  onExcluir: () => void;
}

/** Os botões do topo da ficha; cada um só aparece para quem pode e quando faz sentido. */
export default function AcoesFicha({ p, papel, trocarPor, editando, onEditar, onResumir, onExcluir }: Props) {
  const dono = papel === "dono";
  const mov = movimento(p, papel);
  const ativo = p.coluna !== "concluido" && !p.arquivadoEm;
  return (
    <div className="botoes no-print">
      {mov && (
        <Botao variante="destaque" icone={ArrowRight} onClick={() => trocarPor(mov.executar)}>
          {mov.nome}
        </Botao>
      )}
      {(p.categoria || ativo) &&
        (["recorrente", "projeto"] as Categoria[]).map((c) => (
          <Botao key={c} icone={c === "recorrente" ? Repeat : DraftingCompass} aria-pressed={p.categoria === c}
            onClick={() => trocarPor(() => pacotesApi.definirCategoria(p.codigo, exigirNome(), p.categoria === c ? null : c))}>
            {NOME_CATEGORIA[c]}
          </Botao>
        ))}
      <Botao icone={Pencil} aria-expanded={editando} onClick={onEditar}>
        Editar
      </Botao>
      {dono && p.linhas.length > 0 && (
        <Botao icone={Sparkles} onClick={onResumir}>
          Resumir com IA
        </Botao>
      )}
      {/* specs/010 R9: a visita às NCs vai para a agenda já preenchida */}
      {dono && ativo && p.ncs.length > 0 && (
        <Botao href={linkAgendar(sugestaoNcs([p]))} icone={CalendarPlus}>
          Agendar visita
        </Botao>
      )}
      <Botao icone={Printer} onClick={() => window.print()}>
        Imprimir
      </Botao>
      {dono && (p.urgente || ativo) && (
        <Botao icone={Flame} aria-pressed={p.urgente} onClick={() => trocarPor(() => pacotesApi.definirUrgencia(p.codigo, !p.urgente))}>
          {p.urgente ? "Tirar urgência" : "Marcar urgente"}
        </Botao>
      )}
      {dono && (p.arquivadoEm || p.ncs.length > 0) && (
        <Botao icone={p.arquivadoEm ? ArchiveRestore : Archive}
          onClick={() => trocarPor(() => (p.arquivadoEm ? pacotesApi.desarquivar(p.codigo) : pacotesApi.arquivar(p.codigo)))}>
          {p.arquivadoEm ? "Desarquivar card" : "Arquivar card"}
        </Botao>
      )}
      {dono && (
        <Botao variante="perigo" icone={Trash2} onClick={onExcluir}>
          Excluir
        </Botao>
      )}
    </div>
  );
}
