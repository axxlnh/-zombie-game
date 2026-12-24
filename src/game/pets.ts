import { clearPath, fits, Routes, slide, type Point } from './arena'

export const PET_PRICE = 30
export const pets = {
  dog: { name: '강아지', color: '#ffcc95', ability: '조금 멀리 떨어진 코인도 찾아서 주워요.' },
  cat: { name: '고양이', color: '#c0b4ff', ability: '조금 멀리 떨어진 코인도 찾아서 주워요.' },
  rabbit: { name: '토끼', color: '#9cebd6', ability: '이동 속도가 12% 빨라져요.' },
  bat: { name: '박쥐', color: '#eaafff', ability: '웨이브마다 첫 물림을 막아요.' },
  raccoon: { name: '너구리', color: '#ffd48f', ability: '웨이브마다 근처에서 숨은 체력 조각을 찾아요. 발견하면 최대 체력 +1!' },
  crow: { name: '까마귀', color: '#9edaff', ability: '웨이브마다 한 번, 가까운 좀비를 최대 3마리 유인해요. 보스는 유인할 수 없어요.' },
} as const
export type Pet = keyof typeof pets
export const petIds = Object.keys(pets) as Pet[]
export type PetNotice = 'guard' | 'charm' | 'lure'
export const fetchesCoins = (pet: Pet | null) => pet === 'dog' || pet === 'cat'
export const PET_COIN_PICKUP_RADIUS = 1.15

const coinFetch = { search: 5.1, roam: 5.75, leash: 6 }
const charmFetch = { search: 3.9, roam: 4.55, leash: 4.8 }

const radius = .43
const positions = [1.66,-1.66,0] as const
const distance = (a: Point,b: Point) => Math.hypot(a.x-b.x,a.z-b.z)
type Leader = Point & { angle: number }

export class PetTrail {
  readonly point: Point = { x: 0, z: 0 }
  angle = 0
  stride = 0
  pace = 0
  private heading = 0
  private readonly route = new Routes(radius)
  private waypoint: Point | null = null
  private recheck = 0

  private positionBeside(leader: Point) {
    const dx=Math.sin(this.heading), dz=Math.cos(this.heading)
    for (const side of positions) {
      const p={ x:leader.x-dz*side-dx*(side ? .9 : 1.58), z:leader.z+dx*side-dz*(side ? .9 : 1.58) }
      if (fits(p,radius) && clearPath(leader,p,radius)) return p
    }
    return leader
  }

  place(leader: Leader) {
    this.heading=leader.angle; this.angle=leader.angle; this.pace=0; this.stride=0
    this.waypoint=null; this.recheck=0
    const p=this.positionBeside(leader)
    this.point.x=p.x; this.point.z=p.z
  }

  advance(dt: number, leader: Leader, dx: number, dz: number, pickups: readonly Point[], fetchingCoins: boolean) {
    if (Math.hypot(dx,dz)>.006) this.heading=Math.atan2(dx,dz)
    const p=this.point, gap=distance(p,leader)
    const limits = fetchingCoins ? coinFetch : charmFetch
    let target=this.positionBeside(leader), fetching=false, nearest=limits.search
    if (gap<limits.roam) for (const pickup of pickups) {
      const d=distance(p,pickup)
      if (d<nearest && distance(pickup,leader)<limits.leash && clearPath(p,pickup,radius)) {
        target=pickup; nearest=d; fetching=true
      }
    }
    const margin=fetching ? .53 : .28
    const span=distance(p,target)
    this.recheck-=dt
    if (clearPath(p,target,radius)) this.waypoint=null
    else {
      if (this.recheck<=0 || (this.waypoint && distance(p,this.waypoint)<.19)) {
        this.route.target(target); this.waypoint=this.route.waypoint(p,radius); this.recheck=.23
      }
      if (this.waypoint) target=this.waypoint
    }
    const d=distance(p,target), speed=Math.min(16.8,(fetching ? 6.8 : 4.4)+Math.max(0,span-.45)*2.4)
    const step=Math.min(Math.max(0,d-(this.waypoint ? 0 : margin)),speed*dt)
    const next=step>0 ? slide(p,(target.x-p.x)*step/d,(target.z-p.z)*step/d,radius) : p
    const mx=next.x-p.x,mz=next.z-p.z, travel=Math.hypot(mx,mz)
    p.x=next.x; p.z=next.z; this.stride+=travel*7.5
    this.pace+=(Math.min(1,travel/Math.max(.001,dt*4)) - this.pace)*Math.min(1,dt*12)
    if (travel>.001) {
      const turn=Math.atan2(mx,mz)-this.angle
      this.angle+=Math.atan2(Math.sin(turn),Math.cos(turn))*Math.min(1,dt*14)
    }
    return fetching
  }
}
