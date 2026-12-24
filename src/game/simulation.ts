import { clearPath, fits, LIMIT, Routes, type Point } from './arena'
import { slidePastBodies } from './movement'
import { fetchesCoins, PET_COIN_PICKUP_RADIUS, PET_PRICE, petIds, PetTrail, type Pet, type PetNotice } from './pets'
import { runScore } from './scoring'
import { accessories, MUZZLE, type Accessory } from './wardrobe'
import { progressKeys, type WaveCheckpoint } from './checkpoint'
export type { Point } from './arena'
export type EnemyType = 'walker' | 'runner' | 'tank' | 'boss'
export type Phase = 'idle' | 'playing' | 'looting' | 'paused' | 'upgrade' | 'shop' | 'ended'
export type Enemy = Point & { id: number; type: EnemyType; hp: number; max: number; speed: number; angle: number; flash: number; strike: number; stride: number; pace: number; via: Point | null }
export type Shot = Point & { dx: number; dz: number; left: number; power: number; pierce: number; hit: number[]; touch: boolean }
export type Spark = Point & { life: number; boss: boolean }
type Loot = Point & { id: number; life: number }
export type Coin = Loot & { value: number }
export const GIFT_LIMIT = 8
export const COIN_LIMIT = 32
export const UPGRADE_PRICE = 30
export const SUPPLY_PRICE = 5
export const ROLL_TIME = .34
export const TOSS_TIME = .55
export const BLAST_TIME = .36
export const BLAST_RADIUS = 3.5
export const ZOMBIE_HIT_TIME = .18
export const FIRST_WAVE_ENEMIES = 6
const LOOT_TIME = 5, LOOT_RADIUS = 2.65, PICKUP_RADIUS = .58, LOOT_SPEED = 11
const GRENADE_LIMIT = 8
const ACTIVE_ENEMY_LIMIT = 46
const SHOT_RANGE = 27, SHOT_SPEED = 29, MIN_SHOT_INTERVAL = .075
const TOUCH_AIM_RANGE = 15, TOUCH_AIM_CONE = 44*Math.PI/180, TOUCH_NEAR_RANGE = 3.8, TOUCH_HIT_BONUS = .26
const SPREAD_ANGLES = [-.22, .22]
export const SHOT_LIMIT = (1+SPREAD_ANGLES.length)*Math.ceil(SHOT_RANGE/SHOT_SPEED/MIN_SHOT_INTERVAL)
const reinforcementDelay = (wave: number) => wave === 1 ? 4.05 : Math.max(2.1,3.77-(wave-1)*.22)
const CROW_LURE_TIME = 2.4
type Toss = Point & { from: Point; to: Point; left: number }
export type UpgradeId = 'power' | 'tempo' | 'boots' | 'armor' | 'spread' | 'pierce'
export const upgrades: { id: UpgradeId; name: string; detail: string; value: string }[] = [
  { id: 'power', name: '화력 증폭', detail: '한 발에 더 큰 피해를 줘요.', value: '피해량 +30%' },
  { id: 'tempo', name: '연사 속도', detail: '다음 발을 더 빠르게 쏠 수 있어요.', value: '사격 간격 −20%' },
  { id: 'boots', name: '이동 속도 증가', detail: '좀비에게 포위되기 전에 빠져나와요.', value: '이동 속도 +16%' },
  { id: 'armor', name: '보강 장갑', detail: '최대 체력이 늘고 체력도 회복해요.', value: '최대 체력 +25 · 회복 +25' },
  { id: 'spread', name: '산탄', detail: '다시 고르면 좌우 탄의 피해가 늘어요.', value: '좌우로 탄 1발씩 추가' },
  { id: 'pierce', name: '관통 탄환', detail: '한 줄로 몰린 좀비를 함께 맞혀요.', value: '최대 명중 수 +1' },
]

export type Purchase = UpgradeId | 'grenades'
export type Stats = { phase: Phase; wave: number; hp: number; maxHp: number; kills: number; remaining: number; elapsed: number; boss: number | null; choices: UpgradeId[]; cleared: number; heal: number; coinGain: number; coins: number; earned: number; score: number; grenades: number; roll: number; lootSeconds: number; canThrow: boolean; canResupply: boolean; purchase: UpgradeId | null; resupplied: boolean; owned: Accessory[]; worn: Accessory[]; pet: Pet | null; ownedPets: Pet[]; petGuard: boolean; crowReady: boolean; petNotice: PetNotice | null }
export type Input = { move: Point; aim: Point | null; fire: boolean; auto: boolean; forward?: boolean; roll?: boolean; throw?: boolean; isVisibleForAssist?: (enemy: Enemy) => boolean }
export type Cue = 'shot' | 'contact' | 'hit' | 'wave' | 'end' | 'heal' | 'coin' | 'blast' | 'roll' | 'guard' | 'charm' | 'lure'

export const sizeOf = (type: EnemyType) => type === 'boss' ? 1.02 : type === 'tank' ? .69 : type === 'runner' ? .42 : .52
const paceOf: Record<EnemyType,number> = { boss: 1.58, tank: 1.25, runner: 2.74, walker: 1.64 }
const biteDamage: Record<EnemyType,number> = { boss: 24, tank: 15, runner: 8, walker: 10 }
const PLAYER_RADIUS=.5

export class Survival {
  phase: Phase = 'idle'
  wave = 1
  cleared = 0
  hp = 100
  maxHp = 100
  kills = 0
  elapsed = 0
  damage = 32
  speed = 6.2
  interval = .26
  pierce = 1
  spread = 0
  cooldown = 0
  hurt = 0
  knock = 0
  muzzle = 0
  healed = 0
  healLeft = 0
  coins = 0
  earned = 0
  coinGain = 0
  coinLeft = 0
  grenades = 2
  toss: Toss | null = null
  blast: (Point & { left: number }) | null = null
  rollLeft = 0
  rollCooldown = 0
  private lootLeft = 0
  rollDir: Point = { x: 0,z: 1 }
  queue: EnemyType[] = []
  spawnIn = 0
  serial = 0
  player = { x: .4, z: 2.2, angle: 2.64, step: 0 }
  enemies: Enemy[] = []
  shots: Shot[] = []
  sparks: Spark[] = []
  gifts: Loot[] = []
  coinDrops: Coin[] = []
  choices: UpgradeId[] = []
  purchase: UpgradeId | null = null
  resupplied = false
  owned: Accessory[] = []
  worn: Accessory[] = []
  pet: Pet | null = null
  ownedPets: Pet[] = []
  petTrail: PetTrail | null = null
  petGuard = false
  crowReady = false
  private crowLure: { point: Point; targets: number[]; left: number } | null = null
  private petNotice: PetNotice | null = null
  private petNoticeLeft = 0
  private hiddenCharm: { point: Point; revealDelay: number | null } | null = null
  private touching = false
  private contactCooldown = 0
  private giftDrought = 0
  private reinforcementSize = 2
  private readonly routes = [new Routes(.59),new Routes(.76),new Routes(1.08)]

  constructor(private cue: (kind: Cue) => void = () => {}) {
    const staging: [number, number, EnemyType][] = [[-6.5,-4,'walker'],[3,-6.9,'walker'],[8,-3.5,'walker'],[8.6,4.4,'runner'],[-2.5,8,'walker'],[-10,1.8,'walker'],[-1,-7.4,'runner']]
    for (const [x,z,type] of staging) {
      const enemy = this.createEnemy(type, { x, z })
      enemy.angle = Math.atan2(this.player.x - x, this.player.z - z)
    }
  }

  stats(): Stats {
    const boss = this.enemies.find(enemy => enemy.type === 'boss')
    return { phase: this.phase, wave: this.wave, cleared: this.cleared, hp: Math.ceil(this.hp), maxHp: this.maxHp, kills: this.kills, elapsed: Math.floor(this.elapsed), remaining: this.phase === 'idle' ? FIRST_WAVE_ENEMIES : this.queue.length + this.enemies.length, boss: boss ? boss.hp / boss.max : null, choices: this.choices, heal: this.healLeft > 0 ? this.healed : 0,
      coins: this.coins, earned: this.earned, coinGain: this.coinLeft > 0 ? this.coinGain : 0, score: runScore(this.kills,this.cleared), grenades: this.grenades, roll: Math.max(0,Math.ceil(this.rollCooldown)), lootSeconds: Math.ceil(this.lootLeft), canThrow: this.grenades > 0 && !this.toss, canResupply: this.grenades < GRENADE_LIMIT, purchase: this.purchase, owned: this.owned, worn: this.worn,
      resupplied: this.resupplied, pet: this.pet, ownedPets: this.ownedPets, petGuard: this.petGuard, crowReady: this.crowReady, petNotice: this.petNoticeLeft>0 ? this.petNotice : null }
  }

  start() { this.startWave(1) }

  checkpoint(look: WaveCheckpoint['look']): WaveCheckpoint {
    const progress=Object.fromEntries(progressKeys.map(key=>[key,this[key]])) as WaveCheckpoint['progress']
    return { wave:this.wave, look, progress, owned:[...this.owned], worn:[...this.worn], ownedPets:[...this.ownedPets], pet:this.pet,
      ...(this.phase==='shop' ? { shop:{ choices:[...this.choices], purchase:this.purchase, resupplied:this.resupplied } } : {}) }
  }

  restore(save: WaveCheckpoint) {
    for (const key of progressKeys) this[key]=save.progress[key]
    this.cleared=save.wave-1
    const lastWornBySlot = new Map(save.worn.map(id => [accessories[id].slot,id]))
    this.owned=[...save.owned]; this.worn=[...lastWornBySlot.values()]; this.ownedPets=[...save.ownedPets]; this.pet=save.pet
    if (this.pet) { this.petTrail=new PetTrail(); this.petTrail.place(this.player) }
    const shop=save.shop
    if (shop) {
      const choices=upgrades.map(({id})=>id).filter(id=>shop.choices.includes(id))
      if (choices.length===5) {
        this.wave=save.wave; this.cleared=save.wave; this.phase='shop'; this.enemies=[]; this.choices=choices
        this.purchase=choices.find(id=>id===shop.purchase) ?? null
        this.resupplied=shop.resupplied ?? (shop.purchase==='grenades')
        return
      }
    }
    this.startWave(save.wave)
  }

  get giftReward() { return this.hp >= this.maxHp ? 'gold' : 'heart' }
  get canMove() { return this.phase === 'playing' || this.phase === 'looting' }
  get lurePoint() { return this.phase!=='ended' ? this.crowLure?.point : undefined }
  get revealedCharm() {
    const charm=this.hiddenCharm
    return this.phase!=='ended' && charm && charm.revealDelay!==null ? charm.point : null
  }

  private openUpgrades() {
    const pool = upgrades.map(({ id }) => id)
    this.choices = Array.from({ length: 3 }, () => pool.splice(Math.floor(Math.random() * pool.length), 1)[0])
    this.phase = 'upgrade'
  }

  select(id: UpgradeId) {
    if (this.phase !== 'upgrade' || !this.choices.includes(id)) return
    this.applyUpgrade(id)
    this.choices = upgrades.filter(item => item.id !== id).map(item => item.id)
    this.phase = 'shop'
  }

  buy(item: Purchase) {
    if (this.phase !== 'shop') return
    if (item === 'grenades') {
      if (this.resupplied || this.coins < SUPPLY_PRICE || this.grenades >= GRENADE_LIMIT) return
      this.coins -= SUPPLY_PRICE; this.grenades = Math.min(GRENADE_LIMIT,this.grenades+2)
      this.resupplied = true
    } else {
      if (this.purchase || this.coins < UPGRADE_PRICE || !this.choices.includes(item)) return
      this.coins -= UPGRADE_PRICE; this.applyUpgrade(item)
      this.purchase = item
    }
    this.cue('coin')
  }

  toggleAccessory(id: Accessory) {
    const item = accessories[id]
    if (this.phase!=='shop' || !item || this.cleared<item.wave) return
    if (!this.owned.includes(id)) {
      if (this.coins<item.price) return
      this.coins-=item.price; this.owned=[...this.owned,id]; this.cue('coin')
    }
    this.worn=this.worn.includes(id) ? this.worn.filter(other=>other!==id) : [...this.worn.filter(other=>accessories[other].slot!==item.slot),id]
  }

  togglePet(id: Pet) {
    if (this.phase!=='shop' || !petIds.includes(id)) return false
    if (!this.ownedPets.includes(id)) {
      if (this.coins<PET_PRICE) return false
      this.coins-=PET_PRICE; this.ownedPets=[...this.ownedPets,id]; this.cue('coin')
    }
    this.pet=this.pet===id ? null : id
    this.petGuard=false; this.crowReady=false; this.petNoticeLeft=0
    if (this.pet) {
      this.petTrail ??= new PetTrail()
      this.petTrail.place(this.player)
    }
    return true
  }

  next() { if (this.phase === 'shop') this.startWave(this.wave+1) }

  private applyUpgrade(id: UpgradeId) {
    if (id === 'power') this.damage *= 1.3
    if (id === 'tempo') this.interval = Math.max(MIN_SHOT_INTERVAL, this.interval * .8)
    if (id === 'boots') this.speed = Math.min(12.5, this.speed * 1.16)
    if (id === 'armor') { this.maxHp += 25; this.hp += 25 }
    if (id === 'spread') this.spread++
    if (id === 'pierce') this.pierce++
  }

  togglePause() {
    if (this.canMove) this.phase = 'paused'
    else if (this.phase === 'paused') this.phase = this.lootLeft > 0 ? 'looting' : 'playing'
  }

  private startWave(wave: number) {
    this.wave = wave; this.phase = 'playing'; this.choices = []; this.purchase = null; this.resupplied = false
    this.lootLeft = 0
    this.gifts = []; this.coinDrops = []
    this.enemies = []; this.shots = []; this.sparks = []; this.toss = null; this.blast = null; this.rollLeft = 0; this.rollCooldown = 0
    if (wave === 1) {
      this.player = { x: .4, z: 2.2, angle: 2.64, step: 0 }
      this.giftDrought = 0
    }
    this.queue = Array.from({ length: FIRST_WAVE_ENEMIES + (wave - 1) * 3 }, (_, i) => wave >= 4 && i % 7 === 5 ? 'tank' : wave >= 2 && i % (wave >= 4 ? 3 : 4) === 2 ? 'runner' : 'walker')
    if (wave % 5 === 0) this.queue.unshift('boss')
    this.cooldown = 0; this.hurt = 0; this.knock = 0; this.muzzle = 0; this.spawnIn = reinforcementDelay(wave)
    this.touching = false; this.contactCooldown = 0
    this.reinforcementSize = 2
    this.petGuard = this.pet==='bat'
    this.crowReady = this.pet==='crow'; this.crowLure = null
    this.petNoticeLeft = 0
    this.hiddenCharm = this.pet==='raccoon' ? this.hideCharm() : null
    this.spawn()
    this.cue('wave')
  }

  private callCrow(dt: number) {
    if (this.crowLure && (this.crowLure.left-=dt)<=0) {
      for (const enemy of this.enemies) if (this.crowLure.targets.includes(enemy.id)) enemy.via=null
      this.crowLure=null
    }
    if (!this.crowReady || !this.petTrail) return
    const p=this.player, bird=this.petTrail.point
    const close=this.enemies.filter(enemy=>enemy.type!=='boss' && (enemy.x-p.x)**2+(enemy.z-p.z)**2<4.2**2 && clearPath(enemy,bird,.25))
    if (!close.length) return
    close.sort((a,b)=>(a.x-p.x)**2+(a.z-p.z)**2-(b.x-p.x)**2-(b.z-p.z)**2)
    if (close.length===1 && Math.hypot(close[0].x-p.x,close[0].z-p.z)>2.45) return
    const targets=close.slice(0,3)
    for (const enemy of targets) enemy.via=null
    this.crowLure={ point:{...bird}, targets:targets.map(enemy=>enemy.id), left:CROW_LURE_TIME }
    this.crowReady=false; this.petNotice='lure'; this.petNoticeLeft=CROW_LURE_TIME; this.cue('lure')
  }

  private hideCharm() {
    const {x,z}=this.player, offset=Math.random()*Math.PI*2
    for (const radius of [6.4,4.9,3]) for (let i=0;i<16;i++) {
      const angle=offset+i*Math.PI/8, point={ x:x+Math.sin(angle)*radius, z:z+Math.cos(angle)*radius }
      if (fits(point,.55) && clearPath(this.player,point,.43)) return { point, revealDelay:null }
    }
    return null
  }

  private movePet(dt: number, dx: number, dz: number) {
    if (!this.pet || !this.petTrail) return
    const charm=this.pet==='raccoon' ? this.hiddenCharm : null
    const fetchingCoins = fetchesCoins(this.pet)
    const tracking=this.petTrail.advance(dt,this.player,dx,dz,charm ? [charm.point] : fetchingCoins ? this.coinDrops : [],fetchingCoins)
    if (!charm || !tracking) return
    charm.revealDelay=(charm.revealDelay ?? .28)-dt
    if (charm.revealDelay>0) return
    const pet=this.petTrail.point
    if ((charm.point.x-pet.x)**2+(charm.point.z-pet.z)**2>.65**2 || !clearPath(pet,charm.point,.03)) return
    this.hiddenCharm=null; this.maxHp++; this.petNotice='charm'; this.petNoticeLeft=3.2; this.cue('charm')
  }

  private createEnemy(type: EnemyType, point: Point) {
    const scale = 1 + (this.wave - 1) * .105
    const hp = Math.round((type === 'boss' ? 365 : type === 'tank' ? 120 : type === 'runner' ? 39 : 49) * scale)
    const speed = (paceOf[type] + Math.min(1.15, (this.wave - 1) * .095)) * (type === 'boss' ? 1 : this.wave === 1 ? .95 : 1.01)
    const enemy: Enemy = { ...point, id: ++this.serial, type, hp, max: hp, speed, angle: Math.atan2(this.player.x-point.x,this.player.z-point.z), flash: 0, strike: .45, stride: 0, pace: 0, via: null }
    this.enemies.push(enemy)
    return enemy
  }

  private spawn() {
    const type = this.queue[0]
    if (!type) return false
    const ring = (this.serial*.61803398875+Math.random()*.19)*Math.PI*2, pad=sizeOf(type)+.18
    for(let i=0;i<26;i++) {
      const a=ring+i*2.39996,r=9.6+Math.random()*4.85, p=this.player
      const point={ x:Math.max(-LIMIT.x+pad,Math.min(LIMIT.x-pad,p.x+Math.sin(a)*r)),z:Math.max(-LIMIT.z+pad,Math.min(LIMIT.z-pad,p.z+Math.cos(a)*r)) }
      if (!fits(point,pad) || Math.hypot(point.x-p.x,point.z-p.z)<8.85 || this.enemies.some(other=>(point.x-other.x)**2+(point.z-other.z)**2<2.25)) continue
      this.queue.shift(); this.createEnemy(type,point); return true
    }
    return false
  }

  tick(dt: number, input: Input) {
    if (!this.canMove) return
    const fighting = this.phase === 'playing'
    if (fighting) this.elapsed += dt
    else dt = Math.min(dt,this.lootLeft)
    this.cooldown -= dt; this.hurt -= dt; this.knock -= dt; this.muzzle -= dt; this.healLeft -= dt; this.coinLeft -= dt; this.rollCooldown -= dt
    this.contactCooldown -= dt; this.petNoticeLeft -= dt
    const p = this.player
    const moveLength = Math.hypot(input.move.x,input.move.z)
    if (fighting && input.roll && this.rollCooldown <= 0) {
      this.rollDir = moveLength > .15 ? { x: input.move.x/moveLength,z:input.move.z/moveLength } : { x:Math.sin(p.angle),z:Math.cos(p.angle) }
      this.rollLeft = ROLL_TIME; this.rollCooldown = 2.2; this.cue('roll')
    }
    const rolling = this.rollLeft > 0
    const movement = rolling ? this.rollDir : input.move, distance = rolling ? Math.min(dt,this.rollLeft)*11.5 : dt*this.speed*(this.pet==='rabbit' ? 1.12 : 1)
    const bodies = moveLength>0 || rolling ? this.enemies.map(enemy=>({ x:enemy.x,z:enemy.z,radius:sizeOf(enemy.type) })) : []
    const next = slidePastBodies(p,movement.x*distance,movement.z*distance,PLAYER_RADIUS,bodies)
    const dx=next.x-p.x, dz=next.z-p.z
    p.step += Math.hypot(dx,dz) * 3.3
    p.x = next.x; p.z = next.z
    this.movePet(dt,dx,dz)

    if (!fighting) {
      if (rolling || moveLength > .1) p.angle = Math.atan2(movement.x,movement.z)
      this.rollLeft -= dt
      this.advanceToss(dt)
      this.decaySparks(dt)
      this.collectLoot(dt,false)
      this.lootLeft -= dt
      if (this.lootLeft <= 0) {
        this.coinDrops = []; this.gifts = []; this.hiddenCharm = null; this.crowLure = null
        this.openUpgrades()
      }
      return
    }

    if (this.queue.length) {
      this.spawnIn -= dt
      if (this.spawnIn <= 0 && this.enemies.length < ACTIVE_ENEMY_LIMIT) {
        const count = Math.min(this.queue[0] === 'boss' ? 1 : this.reinforcementSize,ACTIVE_ENEMY_LIMIT-this.enemies.length)
        for (let i = 0; i < count; i++) if (!this.spawn()) break
        if (this.wave < 3) this.reinforcementSize = this.reinforcementSize === 2 ? 1 : 2
        else if (this.wave >= 4) this.reinforcementSize = this.reinforcementSize === 2 ? 3 : 2
        this.spawnIn = reinforcementDelay(this.wave)
      }
    }

    this.advanceShots(dt)
    this.advanceToss(dt)
    const aim = input.forward ? null : input.aim
    let tossAim = aim
    if (input.auto) {
      let nearest = Infinity
      tossAim = null
      for (const enemy of this.enemies) {
        const d = (enemy.x - p.x) ** 2 + (enemy.z - p.z) ** 2
        if (d < nearest) { nearest = d; tossAim = enemy }
      }
    }
    if (rolling) p.angle = Math.atan2(movement.x,movement.z)
    else if (aim && Math.hypot(aim.x - p.x, aim.z - p.z) > .06) {
      const x=aim.x-p.x,z=aim.z-p.z
      p.angle = Math.atan2(x,z) - Math.asin(Math.min(.85,MUZZLE.side/Math.hypot(x,z)))
    }
    else if (moveLength > .1) p.angle = Math.atan2(input.move.x, input.move.z)
    if (input.forward && input.fire && !rolling) p.angle = this.touchShotAngle(p.angle,input.isVisibleForAssist)
    if ((aim || input.forward) && input.fire && !rolling && this.cooldown <= 0) this.shoot(input.forward === true)
    if (input.throw && this.grenades && !this.toss) this.throwAt(tossAim)

    let touching = false
    const playerBody = [{x:p.x,z:p.z,radius:PLAYER_RADIUS}]
    this.callCrow(dt)
    for (const enemy of this.enemies) {
      enemy.flash -= dt; enemy.strike -= dt
      const r=sizeOf(enemy.type),reach=r+PLAYER_RADIUS
      if (this.crowLure?.targets.includes(enemy.id)) {
        const target=this.crowLure.point
        if (Math.hypot(target.x-enemy.x,target.z-enemy.z)>.8) this.pursue(enemy,r,dt,playerBody,target)
        else enemy.pace *= Math.exp(-dt*12)
        continue
      }
      if (Math.hypot(p.x-enemy.x,p.z-enemy.z)>reach+.008) this.pursue(enemy,r,dt,playerBody)
      else enemy.pace *= Math.exp(-dt*12)
      const dist = Math.hypot(p.x-enemy.x,p.z-enemy.z)
      if (dist<reach+(this.touching ? .09 : .025) && clearPath(enemy,p,.05)) touching=true
      if (!rolling && dist < reach + .11 && enemy.strike <= 0 && this.knock <= 0 && clearPath(enemy,p,.1)) {
        this.knock = .55; enemy.strike = enemy.type === 'boss' ? .8 : .73
        if (this.petGuard) {
          this.petGuard=false; this.petNotice='guard'; this.petNoticeLeft=2.6; this.cue('guard')
        } else {
          this.hp = Math.max(0, this.hp - biteDamage[enemy.type])
          this.hurt = .27; this.cue('hit')
        }
      }
    }
    if (touching && !this.touching && this.contactCooldown<=0) { this.contactCooldown=.28; this.cue('contact') }
    this.touching=touching
    this.rollLeft -= dt
    if (this.hp > 0) this.collectLoot(dt)
    this.decaySparks(dt)
    if (this.hp <= 0) { this.phase = 'ended'; this.cue('end') }
    else if (!this.enemies.length && !this.queue.length && !this.toss && (!this.blast || this.blast.left < .11)) {
      this.cleared = this.wave
      this.shots = []; this.lootLeft = LOOT_TIME
      this.phase = 'looting'; this.cue('wave')
    }
  }

  private pursue(enemy: Enemy,r: number,dt: number,playerBody: readonly {x: number; z: number; radius: number}[],target: Point=this.player) {
    if (clearPath(enemy,target,r+.025)) enemy.via=null
    else {
      const routes=this.routes[enemy.type==='boss' ? 2 : enemy.type==='tank' ? 1 : 0]
      routes.target(target)
      if (!enemy.via || Math.hypot(enemy.x-enemy.via.x,enemy.z-enemy.via.z)<.24 || !clearPath(enemy,enemy.via,r)) enemy.via=routes.waypoint(enemy,r)
      if (enemy.via) target=enemy.via
    }
    const x=target.x-enemy.x,z=target.z-enemy.z,l=Math.hypot(x,z)||1
    let sx=0,sz=0
    for (const other of this.enemies) {
      if (other===enemy) continue
      const x=enemy.x-other.x,z=enemy.z-other.z,reach=(r+sizeOf(other.type))*1.19,d=x*x+z*z
      if (d>=reach*reach) continue
      const l=Math.sqrt(d),scale=(reach-l)/reach
      sx+=(l>.001 ? x/l : enemy.id>other.id ? 1 : -1)*scale; sz+=(l>.001 ? z/l : 0)*scale
    }
    const separation=Math.max(1,Math.hypot(sx,sz)),ux=x/l+sx/separation*.46,uz=z/l+sz/separation*.46,n=Math.hypot(ux,uz)||1
    const step=enemy.speed*dt
    let next=slidePastBodies(enemy,ux/n*step,uz/n*step,r,playerBody)
    if (Math.hypot(next.x-enemy.x,next.z-enemy.z)<step*.35 && enemy.via) next=slidePastBodies(enemy,x/l*step,z/l*step,r,playerBody)
    const dx=next.x-enemy.x,dz=next.z-enemy.z,travel=Math.hypot(dx,dz)
    enemy.x=next.x; enemy.z=next.z; enemy.stride+=travel*6.3
    enemy.pace+=(Math.min(1,travel/Math.max(.001,step))-enemy.pace)*Math.min(1,dt*9)
    if (travel>.0005) {
      const angle=Math.atan2(dx,dz)-enemy.angle
      enemy.angle+=Math.atan2(Math.sin(angle),Math.cos(angle))*(1-Math.exp(-dt*9))
    }
  }

  private gainCoins(value: number) {
    this.coins += value; this.earned += value
    this.coinGain = (this.coinLeft > .77 ? this.coinGain : 0) + value; this.coinLeft = 1.15
    this.cue('coin')
  }

  private decaySparks(dt: number) {
    this.sparks = this.sparks.filter(spark => (spark.life -= dt) > 0)
  }

  private collectLoot(dt: number, expire = true) {
    const pull = (loot: Loot) => {
      const dx=this.player.x-loot.x, dz=this.player.z-loot.z, squared=dx*dx+dz*dz
      if (squared > LOOT_RADIUS**2 || !clearPath(loot,this.player,.02)) return false
      const distance=Math.sqrt(squared), travel=LOOT_SPEED*dt
      if (distance <= PICKUP_RADIUS+travel) return true
      loot.x += dx*travel/distance; loot.z += dz*travel/distance
      return false
    }
    for (let i=this.gifts.length-1;i>=0;i--) {
      const gift=this.gifts[i]
      if (expire && (gift.life-=dt)<=0) { this.gifts.splice(i,1); continue }
      if (!pull(gift)) continue
      this.gifts.splice(i,1)
      if (this.giftReward==='gold') this.gainCoins(2)
      else {
        this.healed=Math.min(5,this.maxHp-this.hp)
        this.hp+=this.healed; this.healLeft=1.15; this.cue('heal')
      }
    }
    const collector = fetchesCoins(this.pet) ? this.petTrail?.point : null
    for (let i=this.coinDrops.length-1;i>=0;i--) {
      const coin = this.coinDrops[i]
      if (expire && (coin.life-=dt)<=0) { this.coinDrops.splice(i,1); continue }
      const petPickup = collector && (collector.x-coin.x)**2+(collector.z-coin.z)**2<PET_COIN_PICKUP_RADIUS**2 && clearPath(coin,collector,.03)
      if (!petPickup && !pull(coin)) continue
      this.coinDrops.splice(i,1); this.gainCoins(coin.value)
    }
  }

  private throwAt(aim: Point | null) {
    const p=this.player, dx=aim ? aim.x-p.x : Math.sin(p.angle)*5, dz=aim ? aim.z-p.z : Math.cos(p.angle)*5
    const distance=Math.hypot(dx,dz), factor=Math.min(1,7.5/Math.max(.001,distance))
    let to: Point={x:p.x,z:p.z}
    for (let t=1;t>0;t-=.1) {
      const candidate={ x:p.x+dx*factor*t,z:p.z+dz*factor*t }
      if (fits(candidate,.22)) { to=candidate; break }
    }
    this.grenades--; this.toss={ x:p.x,z:p.z,from:{x:p.x,z:p.z},to,left:TOSS_TIME }
  }

  private advanceToss(dt: number) {
    if (this.blast && (this.blast.left-=dt)<=0) this.blast=null
    const toss=this.toss; if (!toss) return
    toss.left-=dt
    const t=1-Math.max(0,toss.left)/TOSS_TIME
    toss.x=toss.from.x+(toss.to.x-toss.from.x)*t; toss.z=toss.from.z+(toss.to.z-toss.from.z)*t
    if (toss.left>0) return
    this.toss=null; this.blast={ ...toss.to,left:BLAST_TIME }; this.cue('blast')
    for (const enemy of this.enemies) {
      const distance=Math.hypot(enemy.x-toss.x,enemy.z-toss.z)
      if (distance<=BLAST_RADIUS) this.hit(enemy,100+60*(1-distance/BLAST_RADIUS))
    }
    this.enemies=this.enemies.filter(enemy=>enemy.hp>0)
  }

  private hit(enemy: Enemy,power: number) {
    enemy.hp -= power; enemy.flash = ZOMBIE_HIT_TIME
    if (enemy.hp <= 0) {
      this.kills++; this.giftDrought++
      if (this.coinDrops.length>=COIN_LIMIT) this.coinDrops.shift()
      const offset = {x:enemy.x+.66,z:enemy.z-.27}, point = fits(offset,.23) ? offset : enemy
      this.coinDrops.push({ x:point.x,z:point.z,id:enemy.id,life:48,value:enemy.type==='boss' ? 8 : enemy.type==='tank' ? 3 : enemy.type==='runner' ? 2 : 1 })
      if (enemy.type==='boss' || this.giftDrought>=6 || Math.random()<.16) {
        if (this.gifts.length>=GIFT_LIMIT) this.gifts.shift()
        this.gifts.push({ x:enemy.x,z:enemy.z,id:enemy.id,life:42 }); this.giftDrought=0
      }
    }
    this.sparks.push({ x: enemy.x,z: enemy.z,life: enemy.hp <= 0 ? .31 : .15,boss: enemy.type === 'boss' })
  }

  private touchShotAngle(facing: number, isVisible?: Input['isVisibleForAssist']) {
    const p = this.player, dx = Math.sin(facing), dz = Math.cos(facing)
    let angle = facing, best = Infinity
    for (const enemy of this.enemies) {
      if (enemy.hp <= 0) continue
      const x=enemy.x-p.x, z=enemy.z-p.z, distance=Math.hypot(x,z)
      if (distance<.06 || distance>TOUCH_AIM_RANGE) continue
      const error=Math.abs(Math.atan2(x*dz-z*dx,x*dx+z*dz))
      const ahead=error<=TOUCH_AIM_CONE
      if (!ahead && distance>TOUCH_NEAR_RANGE) continue
      const score=ahead ? error/TOUCH_AIM_CONE*.35+distance/TOUCH_AIM_RANGE : 2+distance/TOUCH_NEAR_RANGE
      if (score>=best || (isVisible && !isVisible(enemy)) || !clearPath(p,enemy,.04)) continue
      const next=Math.atan2(x,z)-Math.asin(Math.min(.85,MUZZLE.side/distance))
      const nx=Math.sin(next), nz=Math.cos(next)
      const muzzle={x:p.x+nx*MUZZLE.forward+nz*MUZZLE.side,z:p.z+nz*MUZZLE.forward-nx*MUZZLE.side}
      if (!clearPath(p,muzzle,0) || !clearPath(muzzle,enemy,.04)) continue
      best=score; angle=next
    }
    return angle
  }

  private shoot(touch = false) {
    const p = this.player, dx = Math.sin(p.angle), dz = Math.cos(p.angle)
    const x = p.x + dx*MUZZLE.forward + dz*MUZZLE.side, z = p.z + dz*MUZZLE.forward - dx*MUZZLE.side
    this.shots.push({ x,z,dx,dz,left: SHOT_RANGE,power: this.damage,pierce: this.pierce,hit: [],touch })
    if (this.spread) {
      const power = this.damage*(.35+.15*(this.spread-1))
      for (const offset of SPREAD_ANGLES) {
        const spreadAngle = p.angle+offset
        this.shots.push({ x,z,dx: Math.sin(spreadAngle),dz: Math.cos(spreadAngle),left: SHOT_RANGE,power,pierce: this.pierce,hit: [],touch })
      }
    }
    this.cooldown = this.interval
    this.muzzle = .064
    this.cue('shot')
  }

  private advanceShots(dt: number) {
    for (let idx=this.shots.length-1;idx>=0;idx--) {
      const shot = this.shots[idx], step = Math.min(shot.left,SHOT_SPEED*dt)
      const padding = .14+(shot.touch ? TOUCH_HIT_BONUS : 0)
      const collisions: { enemy: Enemy; at: number }[] = []
      for (const enemy of this.enemies) {
        if (enemy.hp <= 0 || shot.hit.includes(enemy.id)) continue
        const x=enemy.x-shot.x,z=enemy.z-shot.z,r=sizeOf(enemy.type)+padding
        const along=x*shot.dx+z*shot.dz, across=x*shot.dz-z*shot.dx, ray=r*r-across*across
        if (ray < 0) continue
        const half=Math.sqrt(ray)
        if (along+half >= 0 && along-half <= step) collisions.push({ enemy,at: Math.max(0,along-half) })
      }
      collisions.sort((a,b)=>a.at-b.at)
      for (const { enemy } of collisions) {
        this.hit(enemy,shot.power)
        shot.hit.push(enemy.id); shot.pierce--
        if (!shot.pierce) break
      }
      shot.x += step*shot.dx; shot.z += step*shot.dz; shot.left -= step
      if (shot.pierce <= 0 || shot.left <= 0) this.shots.splice(idx,1)
    }
    if (this.enemies.some(enemy=>enemy.hp<=0)) this.enemies = this.enemies.filter(enemy=>enemy.hp>0)
  }
}
