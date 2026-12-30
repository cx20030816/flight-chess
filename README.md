# ✈ 飞行棋（单机对战 AI + 战绩入库 + AI 解说）

一个用 HTML5 Canvas 写的飞行棋小游戏：玩家（红方）对战 3 个 AI，绕场一周先到终点者胜；
每局结果写入 Supabase，赛后由豆包大模型流式生成一段解说。

## 线上地址

- 生产环境：https://flight-chess-two.vercel.app
- 自定义域名：https://chengxu12.cc.cd （绑定中，需在 DNS 加 A 记录）
- Vercel 项目：`cx20030816/flight-chess`

## 目录结构

```
flight-chess/
├── index.html          # 单页：Canvas 棋盘 + 游戏逻辑 + 战绩展示
├── api/
│   ├── record.js       # POST 写战绩
│   ├── leaderboard.js  # GET 战绩榜 + 各阵营胜场统计
│   └── commentary.js   # POST 赛后 AI 解说（SSE 流式）
├── lib/
│   ├── supabase.js     # Supabase 客户端（惰性创建，未配置时降级）
│   └── ai.js           # 豆包流式调用封装（火山方舟 OpenAI 兼容网关）
├── sql/schema.sql      # 建表 SQL
├── dev-server.js       # 本地预览服务器
└── .env.example        # 环境变量模板
```

## 本地运行

```bash
npm install
cp .env.example .env      # 填入密钥
npm run dev               # http://localhost:3100
```

## 数据模型

表 `flight_records`：

| 字段 | 类型 | 说明 |
|---|---|---|
| id | bigint identity | 主键 |
| winner_color | text | 获胜阵营 red/blue/yellow/green |
| winner_name | text | 阵营中文名 |
| rounds | integer | 本局轮数 |
| duration_seconds | integer | 本局耗时（秒） |
| created_at | timestamptz | 默认 now() |

## 游戏规则

- 52 格环形跑道，每方 1 架飞机，进度 0～52，先到 52 获胜
- 落在对手所在格 → 对手退回起点（撞机）
- 每边正中那格是加速格，踩中额外前进 3 格（加速后同样可撞机）
- 红 → 蓝 → 黄 → 绿 依次行动，AI 自动掷骰
- 超出 52 按 52 计算

## 关键实现

- **棋盘渲染**：52 个格子按边索引换算坐标（每条边 13 格），Canvas 每帧重绘，
  飞机位置由 `(阵营起点 + 进度) % 52` 计算，到达终点后画在中央扇形区。
- **动画**：掷骰后用 `setInterval` 逐格推进进度并重绘，形成“一格一格跳”的效果。
- **战绩落库**：一局结束 `POST /api/record`，失败只提示不阻断游戏。
- **AI 解说**：`/api/commentary` 调豆包流式接口，后端把分片重新包装成
  `data: {"type":"delta","content":"..."}`，前端边读边渲染。
- **思考模式关闭**：豆包新模型默认带思维链，解说场景传 `thinking:{type:"disabled"}`，
  否则会先输出一大段推理再给正文。

## 已知坑

1. 火山方舟 OpenAI 兼容地址是 `/api/v3`，写成 `/api/v1` 会 404。
2. 国内直连 `*.vercel.app` 会被 TLS SNI 阻断，需要绑自己的域名。
3. Supabase 建表后要 `disable row level security`（或写 policy），否则 anon key 写不进去。
