// Guarda o estado da ronda no Redis (Upstash) ligado ao projeto na Vercel.
const U = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
const T = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;
const H = 'ronda-palm-coast';

async function cmd(c) {
  const r = await fetch(U, { method: 'POST', headers: { Authorization: 'Bearer ' + T }, body: JSON.stringify(c) });
  const j = await r.json();
  if (j.error) throw new Error(j.error);
  return j.result;
}

module.exports = async (req, res) => {
  try {
    const senha = process.env.APP_SENHA;
    if (senha && req.headers['x-senha'] !== senha) return res.status(401).json({ erro: 'senha' });
    if (!U || !T) return res.status(500).json({ erro: 'Banco (Redis) não configurado no projeto' });
    if (req.method === 'GET') {
      const a = (await cmd(['HGETALL', H])) || [];
      const o = {};
      for (let i = 0; i < a.length; i += 2) o[a[i]] = a[i + 1];
      return res.status(200).json(o);
    }
    if (req.method === 'POST') {
      const b = req.body || {};
      const m = b.batch || { [b.k]: b.v };
      const set = [], del = [];
      for (const [k, v] of Object.entries(m)) {
        if (!k || k === 'undefined') continue;
        if (v === null) del.push(k); else set.push(k, String(v));
      }
      if (set.length) await cmd(['HSET', H, ...set]);
      if (del.length) await cmd(['HDEL', H, ...del]);
      return res.status(200).json({ ok: true });
    }
    res.status(405).end();
  } catch (e) {
    res.status(500).json({ erro: String(e.message || e) });
  }
};
