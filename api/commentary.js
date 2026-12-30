const { streamDoubao } = require('../lib/ai');

/** POST /api/commentary：游戏结束后，让豆包流式给一段解说 */
module.exports = async (req, res) => {
  if (req.method !== 'POST') {
    res.statusCode = 405;
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.end(JSON.stringify({ error: '只支持 POST 请求' }));
    return;
  }

  const body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : (req.body || {});
  const winnerName = String(body.winner_name || '').trim();
  const rounds = Number(body.rounds) || 0;
  const captures = Number(body.captures) || 0;

  res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
  res.setHeader('Cache-Control', 'no-cache, no-transform');
  res.setHeader('Connection', 'keep-alive');
  res.setHeader('X-Accel-Buffering', 'no');

  const send = (payload) => res.write(`data: ${JSON.stringify(payload)}\n\n`);

  try {
    await streamDoubao({
      system:
        '你是一名棋类解说员。用两三句话（不超过80字）点评这局飞行棋，' +
        '语气轻快、有画面感，不要用markdown，不要分点，直接说人话。',
      user: `本局胜者是${winnerName}，一共进行了${rounds}轮，全场共发生${captures}次撞机。`,
      onDelta: (delta) => send({ type: 'delta', content: delta })
    });
    send({ type: 'done' });
  } catch (err) {
    send({ type: 'error', message: err.message });
  }

  res.end();
};
