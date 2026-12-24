import type { Stats } from './simulation'
import { formatScore } from './scoring'

export const clock = (seconds: number) => `${String(Math.floor(seconds/60)).padStart(2,'0')}:${String(seconds%60).padStart(2,'0')}`

export async function saveCard(stats: Stats) {
  const font = '"Pretendard Variable", "Noto Sans KR", sans-serif'
  const sky = new Image(); sky.src=`${import.meta.env.BASE_URL}result-night.svg`
  const [illustration] = await Promise.all([sky.decode().then(()=>true,()=>false),document.fonts.load(`800 64px ${font}`, '좀비 아케이드 밤의 폐허 광장 생존 기록 도달 웨이브 처치 수 점수 생존 모은 코인').catch(() => {})])
  const card = document.createElement('canvas'); card.width = 640; card.height = 680
  const ctx = card.getContext('2d')
  if (!ctx) throw new Error('Canvas unavailable')
  const text = (value: string,x: number,y: number,size: number,color: string,weight = 800,max?: number) => {
    ctx.fillStyle = color; ctx.font = `${weight} ${size}px ${font}`
    if (max) ctx.fillText(value,x,y,max); else ctx.fillText(value,x,y)
  }
  ctx.fillStyle = '#140e2c'; ctx.fillRect(0,0,640,680)
  if (illustration) ctx.drawImage(sky,0,0,640,680)
  ctx.beginPath(); ctx.roundRect(12,12,616,656,19); ctx.lineWidth=3; ctx.strokeStyle='#ac78f7'; ctx.stroke()
  text('좀비 아케이드',39,96,60,'#ffce77',900,548)
  text('밤의 폐허 광장 생존 기록',43,133,23,'#f3e3ff',720)
  ctx.beginPath(); ctx.roundRect(36,432,568,162,17); ctx.fillStyle='#150c2cef'; ctx.fill(); ctx.strokeStyle='#9461c7'; ctx.lineWidth=2; ctx.stroke()
  const results = [['도달 웨이브',String(stats.wave),'#ffc976'],['처치 수',String(stats.kills),'#a5e7ac'],['점수',formatScore(stats.score),'#ffa395']]
  ctx.textAlign='center'
  results.forEach(([label,value,color],i) => {
    const x=131+i*189
    if (i>0) { ctx.beginPath(); ctx.moveTo(x-95,462); ctx.lineTo(x-95,564); ctx.strokeStyle='#664781'; ctx.lineWidth=1; ctx.stroke() }
    text(label,x,482,21,'#eadbf4',720); text(value,x,552,56,color,900,162)
  })
  text(`생존 ${clock(stats.elapsed)}   ·   모은 코인 ${stats.earned}`,320,634,22,'#edd6f8',720,540)
  const png = await new Promise<Blob>((resolve,reject) => card.toBlob(blob => blob ? resolve(blob) : reject(new Error('PNG unavailable')),'image/png'))
  const url = URL.createObjectURL(png), link = document.createElement('a')
  link.href = url; link.download = `zombie-arcade-wave-${stats.wave}.png`; document.body.append(link); link.click(); link.remove()
  window.setTimeout(() => URL.revokeObjectURL(url),30000)
}
