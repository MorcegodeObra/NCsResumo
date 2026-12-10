// Lógica da Ronda com cadeia de liberação (versão de novembro/2026), extraída do index.html.
// Serve de referência de comportamento para compartilhado/obra/cadeia.ts. Não entra no build.
// Uso: const R = criarRonda(catalogo); R.S[chave] = "211"; R.st(R.idx(bloco, pavimento, servico))
module.exports = function criarRonda(D, hoje = () => Math.floor(Date.now() / 864e5)) {
  const S = {};
  const K = D.i.map((it) => D.b[it[0]] + "|" + it[1] + "|" + D.s[it[2]]);
  const PV = ["Radier", "Térreo", "2º pav.", "3º pav.", "4º pav.", "Cobertura"];
  // Índice do serviço no catálogo → papel na cadeia.
  const ROLE = { 1: "C", 0: "C", 7: "A", 6: "A", 16: "E", 9: "G", 8: "G", 19: "P" };
  const RN = { C: "Concretagem", A: "Alvenaria", E: "Elétrica de paredes", G: "Graute", P: "Pré-laje c/ armadura negativa" };
  const M = {};
  D.i.forEach((it, n) => { const r = ROLE[it[2]]; if (r) M[it[0] + "|" + PV.indexOf(it[1]) + "|" + r] = n; });
  const ROL = D.i.map((it) => ROLE[it[2]] || "");
  const PRED = D.i.map(() => -1);
  D.i.forEach((it, n) => {
    const r = ROL[n]; if (!r) return;
    const b = it[0], p = PV.indexOf(it[1]); let q;
    if (r === "A") q = M[b + "|" + (p === 1 ? 0 : p) + "|C"];
    else if (r === "E") q = M[b + "|" + p + "|A"];
    else if (r === "G") q = M[b + "|" + p + "|E"];
    else if (r === "P") q = M[b + "|" + (p - 1) + "|G"];
    else if (r === "C" && p >= 2) q = M[b + "|" + p + "|P"];
    PRED[n] = q === undefined ? -1 : q;
  });
  // [obra, fvs, fiscalização, nº de não conformes, dia da última mudança (dias desde 1970, 0 = sem data)]
  // ATENÇÃO: item com D.i[n][3] === 0 nasce com FVS OK, e o valor padrão NÃO é gravado no Redis.
  const def = (n) => [0, D.i[n][3] ? 0 : 1, 0, 0, 0];
  const get = (n) => {
    const v = S[K[n]]; if (!v) return def(n);
    const x = String(v).split("|"), p = x[0];
    return [+p[0], +p[1], +p[2], +(p[3] || 0), x[1] ? +x[1] : 0];
  };
  const done = (a) => a[0] === 2 && a[1] === 1 && a[2] === 1;
  function st(n) {
    const a = get(n), d = a[4] ? Math.max(0, hoje() - a[4]) : null, dd = d === null ? "" : " · " + d + " d";
    const rep = a[3] > 1 ? " (" + a[3] + "ª vez)" : "";
    if (done(a)) return { k: "ok", t: "Concluído" };
    if (a[1] === 2) return { k: "nc", t: "NC qualidade" + rep };
    if (a[2] === 2) return { k: "nc", t: "NC fiscalização" + rep };
    if (a[0] === 2) return a[1] !== 1 ? { k: "aq", t: "Aguardando qualidade" + dd, d } : { k: "af", t: "Aguardando fiscalização" + dd, d };
    if (a[0] === 1) return { k: "and", t: "Em execução" };
    if (!ROL[n]) return { k: "", t: "" };
    const q = PRED[n];
    if (q < 0 || done(get(q))) return { k: "lib", t: "Liberado" };
    return { k: "bq", t: "Bloqueado: aguarda " + RN[ROL[q]] + " (" + D.i[q][1] + ")" };
  }
  const idx = (b, p, s) => K.indexOf(D.b[b] + "|" + p + "|" + D.s[s]);
  return { S, K, PRED, ROL, def, get, st, idx };
};
