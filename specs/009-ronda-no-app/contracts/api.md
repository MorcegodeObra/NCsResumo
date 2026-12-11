# Contrato da API: Ronda (009)

Rotas do dono: 401 sem sessão e 403 para a equipe.

```ts
type CampoRonda = "obra" | "fvs" | "fiscalizacao";
interface CelulaRonda {
  bloco: number;            // 1 a 24
  pavimento: string;        // Radier, Térreo, 2º pav., 3º pav., 4º pav., Cobertura
  servico: string;          // nome do catálogo
  obra: 0 | 1 | 2;          // não iniciado, em andamento, pronto
  fvs: 0 | 1 | 2;           // pendente, OK, não conforme
  fiscalizacao: 0 | 1 | 2;
  naoConformes: number;     // 0 a 9
  mudouEm: string | null;
}
```

A situação e a liberação são calculadas no navegador por `compartilhado/obra/cadeia.ts`.

## GET /api/ronda

200 `{ celulas: CelulaRonda[] }`, sempre com as 1.008 do catálogo. Célula que falta no banco vem com tudo zerado.

## PUT /api/ronda/celula

Corpo `{ autor, bloco, pavimento, servico, campo: CampoRonda, valor: 0 | 1 | 2 }`.

200 `{ celula }` · 400 corpo inválido · 404 célula fora do catálogo.

- Muda só o campo pedido, numa transação com a linha travada.
- O mesmo valor não gera evento nem muda `mudouEm`.
- Entrar em 2 em `fvs` ou `fiscalizacao` soma 1 a `naoConformes`, até 9.
