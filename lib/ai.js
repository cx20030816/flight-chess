/**
 * 豆包流式调用封装（火山方舟 OpenAI 兼容网关）
 * 前端通过 SSE 逐字接收，用于游戏结束后的 AI 解说。
 */
const ARK_URL = 'https://ark.cn-beijing.volces.com/api/v3/chat/completions';

async function streamDoubao({ system, user, onDelta, temperature = 0.9 }) {
  const apiKey = process.env.DOUBAO_API_KEY;
  if (!apiKey) {
    throw new Error('缺少 DOUBAO_API_KEY，AI 解说不可用');
  }
  const model = process.env.DOUBAO_MODEL || 'doubao-seed-2-1-lite-260915';

  const upstream = await fetch(ARK_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`
    },
    body: JSON.stringify({
      model,
      stream: true,
      temperature,
      // 豆包新模型默认带思考模式，解说这种短文本场景关掉，否则先吐一堆思维链
      thinking: { type: 'disabled' },
      messages: [
        { role: 'system', content: system },
        { role: 'user', content: user }
      ]
    })
  });

  if (!upstream.ok || !upstream.body) {
    const detail = await upstream.text().catch(() => '');
    throw new Error(`豆包返回 ${upstream.status}：${detail.slice(0, 200)}`);
  }

  const reader = upstream.body.getReader();
  const decoder = new TextDecoder('utf-8');
  let buffer = '';
  let full = '';

  while (true) {
    const { done, value } = await reader.read();
    if (done) {
      break;
    }
    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split('\n');
    buffer = lines.pop() || '';
    for (const line of lines) {
      const text = line.trim();
      if (!text.startsWith('data:')) {
        continue;
      }
      const data = text.slice(5).trim();
      if (!data || data === '[DONE]') {
        continue;
      }
      let json;
      try {
        json = JSON.parse(data);
      } catch (e) {
        continue;
      }
      const delta = json.choices && json.choices[0] && json.choices[0].delta
        ? json.choices[0].delta.content || ''
        : '';
      if (delta) {
        full += delta;
        if (onDelta) {
          onDelta(delta);
        }
      }
    }
  }

  return full;
}

module.exports = { streamDoubao };
