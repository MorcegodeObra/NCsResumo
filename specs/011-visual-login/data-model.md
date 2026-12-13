# Modelo de dados 011

## pessoas (h)
| Campo | Regra |
|---|---|
| nome | 1 a 60 caracteres, sem espaços nas pontas. É o que vai para o histórico. |
| email | Até 120 caracteres, com `@`, guardado em minúsculas e sem espaços. Único. |
| papel | `equipe` ou `dono`. |
| ativa | Desativada não entra e perde a sessão. Nunca é apagada, por causa do histórico. |
| senha_hash | Só o hash ([research.md](research.md)). A senha tem 8 a 200 caracteres. |
| versao_sessao | Sobe ao desativar, ao trocar o papel e ao redefinir a senha. Quando a própria pessoa troca a senha, a sessão dela é renovada. |

Transições: ativa ⇄ desativada, feitas só pelo dono, nunca sobre si mesmo (R5). A troca de papel também não vale para si mesmo.

## login_tentativas (h)
Uma linha por senha errada (`email`, `em`). Some com o login certo do e-mail e depois de 1 dia.

## Não muda
`eventos.autor` continua sendo texto. Agora ele recebe `pessoas.nome` no momento da ação, então renomear a pessoa não reescreve o passado.
