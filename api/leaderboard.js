const { getSupabase, TABLE } = require('../lib/supabase');

/** GET /api/leaderboard：最近战绩 */
module.exports = async (req, res) => {
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');

  const sb = getSupabase();
  if (!sb) {
    res.statusCode = 200;
    res.end(JSON.stringify({ items: [], stats: {}, note: '未配置 Supabase，战绩不可用' }));
    return;
  }

  const limit = Math.min(Number(req.query && req.query.limit) || 10, 30);
  const { data, error } = await sb
    .from(TABLE)
    .select('id,winner_color,winner_name,rounds,duration_seconds,created_at')
    .order('created_at', { ascending: false })
    .limit(limit);

  if (error) {
    res.statusCode = 500;
    res.end(JSON.stringify({ items: [], stats: {}, error: error.message }));
    return;
  }

  // 统计各阵营胜场，用于"胜率"展示
  const { data: all } = await sb.from(TABLE).select('winner_color').limit(1000);
  const stats = {};
  (all || []).forEach((r) => {
    stats[r.winner_color] = (stats[r.winner_color] || 0) + 1;
  });

  res.statusCode = 200;
  res.end(JSON.stringify({ items: data || [], stats, total: (all || []).length }));
};
