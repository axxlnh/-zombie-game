import { Hono } from 'hono'
import { bodyLimit } from 'hono/body-limit'
import { runScore } from '../src/game/scoring'

const app = new Hono<{ Bindings: Env }>().basePath('/api')
const nicknamePattern = /^[\p{L}\p{N}][\p{L}\p{M}\p{N} _-]{0,12}[\p{L}\p{M}\p{N}]$/u
const runPattern = /^[a-f0-9]{32}$/
const safeInt = (value: unknown,from: number,to: number): value is number => typeof value==='number' && Number.isInteger(value) && value>=from && value<=to

app.use('/leaderboard', async (c,next) => { c.header('Cache-Control','no-store'); await next() })
app.get('/leaderboard', async c => {
  const { results } = await c.env.DB.prepare('SELECT id, nickname, wave, kills, score FROM leaderboard ORDER BY score DESC, id ASC LIMIT 50').all()
  return c.json({ entries: results })
})

app.post('/leaderboard',bodyLimit({ maxSize: 1024, onError: c => c.json({ error: '기록이 너무 커요.' },413) }),async c => {
  if (c.req.header('content-type')?.split(';')[0].trim().toLowerCase()!=='application/json') return c.json({ error: '기록을 다시 등록해 주세요.' },415)
  const data = await c.req.json<Record<string,unknown> | null>().catch(() => null)
  const nickname = typeof data?.nickname==='string' ? data.nickname.normalize('NFKC').trim().replace(/ +/g,' ') : ''
  if (!nicknamePattern.test(nickname)) return c.json({ error: '닉네임은 글자나 숫자로 시작하고 끝나는 2~14자로 적어 주세요. 공백, 밑줄, 붙임표를 쓸 수 있어요.' },400)
  const runId=data?.runId, wave=data?.wave, kills=data?.kills, elapsed=data?.elapsed
  if (typeof runId!=='string' || !runPattern.test(runId) || !safeInt(wave,1,10_000) || !safeInt(elapsed,0,604800)) return c.json({ error: '올바른 플레이 기록이 아니에요.' },400)
  const total = (n: number) => 7*n+3*n*(n-1)/2+Math.floor(n/5)
  if (!safeInt(kills,total(wave-1),total(wave)-1)) return c.json({ error: '처치 수가 웨이브 기록과 맞지 않아요.' },400)
  const score = runScore(kills,wave-1)
  const now = new Date().toISOString()
  const ip = c.req.header('cf-connecting-ip')
  const hourKey = ip ? Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(`${now.slice(0,13)}:${ip}`))),value=>value.toString(16).padStart(2,'0')).join('') : null
  const db = c.env.DB
  await db.prepare(`INSERT INTO leaderboard(run_id,nickname,wave,kills,score,elapsed,created_at,hour_key)
    SELECT ?1,?2,?3,?4,?5,?6,?7,?8 WHERE ?8 IS NULL OR (SELECT COUNT(*) FROM leaderboard WHERE hour_key=?8)<30
    ON CONFLICT(run_id) DO NOTHING`).bind(runId,nickname,wave,kills,score,elapsed,now,hourKey).run()
  const entry = await db.prepare('SELECT id, nickname, score FROM leaderboard WHERE run_id=?').bind(runId).first<{ id: number; nickname: string; score: number }>()
  if (!entry) return c.json({ error: '등록이 너무 많아요. 잠시 후 다시 시도해 주세요.' },429)
  const row = await db.prepare('SELECT COUNT(*)+1 AS rank FROM leaderboard WHERE score>?1 OR (score=?1 AND id<?2)').bind(entry.score,entry.id).first<{ rank: number }>()
  return c.json({ id: entry.id, rank: row?.rank ?? 1, nickname: entry.nickname })
})

app.all('/*', c => c.json({ error: '열 수 없는 메뉴예요.' },404))
app.onError((error,c) => {
  console.error(JSON.stringify({ message: 'leaderboard request failed', path: c.req.path, name: error.name }))
  return c.json({ error: '순위표에 연결하지 못했어요. 잠시 후 다시 시도해 주세요.' },500)
})
export default app
