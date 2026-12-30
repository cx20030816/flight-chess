const { createClient } = require('@supabase/supabase-js');

let client = null;

/** 惰性创建 Supabase 客户端：没配环境变量时返回 null，游戏照常能玩，只是不存战绩 */
function getSupabase() {
  if (client) {
    return client;
  }
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_ANON_KEY;
  if (!url || !key) {
    return null;
  }
  client = createClient(url, key);
  return client;
}

const TABLE = 'flight_records';

module.exports = { getSupabase, TABLE };
