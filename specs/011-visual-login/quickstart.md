# Conferência 011

## Antes de publicar (dono, num terminal fora do Claude)
```bash
node --env-file=.env back/scripts/migrar.mjs          # cria pessoas e login_tentativas
node --env-file=.env back/scripts/criar-dono.mjs      # pede nome, e-mail e senha
```
Entre no preview, cadastre a equipe na tela **Pessoas** e só então publique. Depois tire `SENHA_EQUIPE` e `SENHA_DONO` do Vercel.

## Portões (um de cada vez)
`npm test` → `npx tsc --noEmit` → `npm run build`

## Na mão
- E1 a E8: computador e celular, com uma conta de equipe de teste.
- V1 a V5: os dois temas em todas as páginas, a impressão de /cards no escuro e a navegação só pelo teclado.
- I1 a I4: o Início como dono e como equipe, conferindo os números com o /cards e a Ronda.
