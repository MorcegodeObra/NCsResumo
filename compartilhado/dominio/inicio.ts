// Resposta de GET /api/inicio (specs/011 contracts/api.md).
export interface RespostaInicio {
  cartoes: { abertas: number; urgentes: number; concluidasSemana: number; tarefasHoje?: { total: number; pendentes: number } };
  semanas: { inicio: string; abertas: number; concluidas: number }[];
  pavimentos?: { pavimento: string; concluidas: number; total: number }[];
  antigas: { codigo: string; local: string; dias: number }[];
}
