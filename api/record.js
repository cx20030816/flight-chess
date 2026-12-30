const { getSupabase, TABLE } = require('../lib/supabase');

const COLORS = { red: '红方', blue: '蓝方', yellow: '黄方', green: '绿方' };

/** POST /api/record：一局结束后写一条战绩 */
module.exports = async (req, res) => {
  res.setHeader('Content-Type', 'application/json; charset=utf-8');

  if (req.method !== 'POST') {
    res.statusCode = 405;
    res.end(JSON.stringify({ error: '只支持 POST 请求' }));
    return;
  }

  const body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : (req.body || {});
  const winnerColor = String(body.winner_color || '').trim();
  const rounds = Number(body.rounds) || 0;
  const duration = Number(body.duration_seconds) || 0;

  if (!COLORS[winnerColor]) {
    res.statusCode = 400;
    res.end(JSON.stringify({ error: '缺少或非法的 winner_color' }));
    return;
  }

  const sb = getSupabase();
  if (!sb) {
    res.statusCode = 200;
    res.end(JSON.stringify({ saved: false, reason: '未配置 Supabase' }));
    return;
  }

  const row = {
    winner_color: winnerColor,
    winner_name: COLORS[winnerColor],
    rounds,
    duration_seconds: duration
  };

  const { data, error } = await sb.from(TABLE).insert(row).select('id').single();
  if (error) {
    res.statusCode = 500;
    res.end(JSON.stringify({ saved: false, reason: error.message }));
    return;
  }

  res.statusCode = 200;
  res.end(JSON.stringify({ saved: true, id: data.id }));
};
