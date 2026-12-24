import * as T from 'three'
import { makeAvatar } from './avatar'
import { makePetModel } from './pet-model'
import type { Pet } from './pets'
import type { WaveCheckpoint } from './checkpoint'
import { BLAST_RADIUS, BLAST_TIME, COIN_LIMIT, GIFT_LIMIT, ROLL_TIME, SHOT_LIMIT, TOSS_TIME, ZOMBIE_HIT_TIME, Survival, type Cue, type Enemy, type EnemyType, type Point, type Purchase, type Stats, type UpgradeId } from './simulation'
import { defaultLook, MUZZLE, type Accessory, type Look } from './wardrobe'
import { block, cube, dress, flat, haloTexture, roundedCube, softBlock, surface } from './world'

type Actors = ReturnType<typeof makeActors>
const enemyScale: Record<EnemyType, number> = { walker: 1.12, runner: 1.01, tank: 1.36, boss: 1.94 }

function rewardTexture(reward: Survival['giftReward']) {
  const canvas=document.createElement('canvas'); canvas.width=canvas.height=64
  const ctx=canvas.getContext('2d')!
  const color=ctx.createLinearGradient(0,8,0,56)
  ctx.lineJoin='round'; ctx.lineWidth=4; ctx.strokeStyle='#361c37'; ctx.beginPath()
  if (reward==='heart') {
    color.addColorStop(0,'#ffcfde'); color.addColorStop(1,'#fa77a6')
    ctx.moveTo(32,55)
    ctx.bezierCurveTo(24,48,6,37,6,24); ctx.bezierCurveTo(6,10,22,5,32,18)
    ctx.bezierCurveTo(42,5,58,10,58,24); ctx.bezierCurveTo(58,37,40,48,32,55)
  } else {
    color.addColorStop(0,'#fff5a9'); color.addColorStop(1,'#f7a12f')
    ctx.arc(32,32,25,0,Math.PI*2)
  }
  ctx.closePath(); ctx.fillStyle=color; ctx.fill(); ctx.stroke()
  if (reward==='gold') {
    ctx.strokeStyle='#a96316'; ctx.lineWidth=2.5; ctx.beginPath(); ctx.arc(32,32,18,0,Math.PI*2); ctx.stroke()
    ctx.fillStyle='#84480e'; ctx.beginPath()
    ctx.moveTo(32,20); ctx.lineTo(40,32); ctx.lineTo(32,44); ctx.lineTo(24,32); ctx.closePath(); ctx.fill()
  }
  const map=new T.CanvasTexture(canvas); map.colorSpace=T.SRGBColorSpace; map.name=reward
  return map
}

function makeActors(scene: T.Scene, halo: T.Texture) {
  const black = surface('#232442')
  const fabrics = { walker: surface('#5467ad'), runner: surface('#cf7037'), tank: surface('#c18942'), boss: surface('#a04f8c') }
  const faces = { walker: surface('#83bf73'), runner: surface('#adc473'), tank: surface('#75ac86'), boss: surface('#a68dbb') }
  const moss = surface('#416d55'), lime = surface('#a5cc78'), white = surface('#f4edd4','#393630'), pupil = surface('#17192b')
  const eye = surface('#ffc98a','#d57940')
  const hitRed = new T.Color('#e02c42'), hitGlow = new T.Color('#3d0710')
  const shadow = new T.MeshBasicMaterial({ map: halo,color:'#060315',transparent:true,opacity:.84,depthWrite:false })
  const redRing = new T.MeshBasicMaterial({ color:'#ff83b4', transparent:true,opacity:.78, side:T.DoubleSide })
  const ringGeometry = new T.RingGeometry(.68,.72,36)
  const unit = (type: EnemyType) => {
    const actor = new T.Group(), body = new T.Group()
    const scale = enemyScale[type]
    const cloth = fabrics[type], skin = faces[type]
    actor.add(body); body.scale.setScalar(scale)
    flat(actor,shadow,0,0,2.8*scale,2*scale,.052)
    if (type === 'boss') {
      const ring = new T.Mesh(ringGeometry,redRing)
      ring.rotation.x = -Math.PI/2; ring.position.y = .078; ring.scale.setScalar(2.12); actor.add(ring)
    }
    const left = new T.Group(), right = new T.Group()
    const hip=.55
    left.position.set(-.166,hip,0); right.position.set(.166,hip,0); body.add(left,right)
    for (const limb of [left,right]) {
      block(limb,cloth,0,-.195,0,.235,.42,.25)
      softBlock(limb,black,0,-.455,.05,.247,.18,.345)
    }
    softBlock(body,cloth,0,.82,0,.65,.52,.53)
    block(body,black,0,.82,-.23,.43,.35,.105)
    block(body,black,0,.61,0,.64,.10,.44)
    const head = new T.Group(); head.position.set(.022,1.36,.035); body.add(head)
    head.rotation.z = -.065
    softBlock(head,skin,0,0,0,.75,.64,.67)
    softBlock(head,skin,-.36,-.10,.053,.16,.23,.23)
    softBlock(head,lime,.36,-.10,.053,.16,.23,.23)
    softBlock(head,moss,-.13,.328,-.17,.45,.09,.33)
    softBlock(head,moss,-.241,.21,.315,.23,.13,.05)
    softBlock(head,lime,.251,-.195,.326,.16,.12,.036)
    for (const s of [-1,1]) {
      const y = s < 0 ? .056 : .035
      softBlock(head,white,s*.17,y,.35,.153,.149,.078)
      softBlock(head,pupil,s*.17+.017,y-.005,.395,.061,.076,.023)
    }
    softBlock(head,moss,.015,-.151,.339,.175,.049,.025)
    softBlock(head,white,-.032,-.176,.35,.044,.048,.02)
    for (const s of [-1,1]) {
      const arm = new T.Group(); arm.position.set(s*.388,.98,.026); body.add(arm)
      const extent = .58
      arm.rotation.x = -1.22 + s*.30; arm.rotation.z = s*.28
      softBlock(arm,cloth,0,-extent*.31,0,.215,extent*.68,.239)
      softBlock(arm,skin,s*.032,-extent*.77,.05,.22,extent*.53,.208).rotation.x=-s*.44
      if (type === 'boss' || type === 'tank') block(arm,skin,0,-.06,0,.29,.23,.31)
    }
    if (type === 'boss') {
      block(body,eye,0,1.03,.224,.26,.115,.045)
      block(body,black,0,1.019,-.30,.63,.45,.24)
      for (const s of [-1,1]) block(head,eye,s*.265,.414,-.07,.143,.20,.22).rotation.z=-s*.25
    }
    // Share a tintable copy per original color within this zombie, never with another zombie.
    const palette = new Map<T.MeshStandardMaterial,T.MeshStandardMaterial>()
    body.traverse(part => {
      if (!(part instanceof T.Mesh) || !(part.material instanceof T.MeshStandardMaterial)) return
      const original = part.material
      const local = palette.get(original) ?? original.clone()
      palette.set(original,local); part.material = local
    })
    let lastHit = 0
    const setHit = (strength: number) => {
      if (strength === lastHit) return
      lastHit = strength
      for (const [original,local] of palette) {
        local.color.copy(original.color).lerp(hitRed,strength*.92)
        local.emissive.copy(original.emissive).lerp(hitGlow,strength)
      }
    }
    scene.add(actor)
    return { actor, body, head, left, right, setHit }
  }
  return { unit }
}

function supplies(scene: T.Scene,halo: T.Texture) {
  const box=surface('#e3e0d8','#34304b'), lid=surface('#fff8ec','#4c4155'), ribbon=surface('#d52c25','#691609')
  const shade=new T.MeshBasicMaterial({ map:halo,color:'#633251',transparent:true,opacity:.75,depthWrite:false })
  const materials = {
    heart: new T.SpriteMaterial({map:rewardTexture('heart'),transparent:true,depthWrite:false,toneMapped:false}),
    gold: new T.SpriteMaterial({map:rewardTexture('gold'),transparent:true,depthWrite:false,toneMapped:false}),
  }
  return Array.from({length:GIFT_LIMIT},()=>{
    const actor=new T.Group(),parcel=new T.Group()
    flat(actor,shade,0,0,1.7,1.48,.035)
    softBlock(parcel,box,0,.32,0,.65,.55,.65); softBlock(parcel,lid,0,.621,0,.73,.14,.73)
    block(parcel,ribbon,0,.35,.34,.12,.62,.023); block(parcel,ribbon,.34,.35,0,.023,.62,.12)
    block(parcel,ribbon,0,.697,0,.12,.04,.74); block(parcel,ribbon,0,.697,0,.74,.04,.12)
    for (const s of [-1,1]) block(parcel,ribbon,s*.102,.777,0,.23,.10,.16).rotation.z=s*.39
    const heart=new T.Sprite(materials.heart), gold=new T.Sprite(materials.gold)
    heart.scale.set(.79,.79,1); gold.scale.copy(heart.scale)
    const marker=new T.Group(); marker.add(heart,gold)
    actor.add(parcel,marker); scene.add(actor); actor.visible=false
    return {actor,parcel,marker,heart,gold}
  })
}

function tokens(scene: T.Scene, halo: T.Texture) {
  const side=new T.CylinderGeometry(.262,.262,.106,10), inlay=new T.CylinderGeometry(.191,.191,.115,10)
  const gold=surface('#e8a82b','#694216'), core=surface('#ffe371','#9a6820')
  const shade=new T.MeshBasicMaterial({map:halo,color:'#35263b',transparent:true,opacity:.8,depthWrite:false})
  return Array.from({ length: COIN_LIMIT },() => {
    const actor=new T.Group(), disc=new T.Group()
    flat(actor,shade,0,0,.87,.7,.04)
    for (const [geometry,material] of [[side,gold],[inlay,core]] as const) {
      const mesh=new T.Mesh(geometry,material); mesh.rotation.x=Math.PI/2; disc.add(mesh)
    }
    block(disc,gold,0,0,.064,.09,.19,.016).rotation.z=-.25
    actor.add(disc); actor.visible=false; scene.add(actor)
    return {actor,disc}
  })
}

class Sound {
  private context: AudioContext | null = null
  private master: GainNode | null = null
  muted = true
  enable(enabled: boolean) {
    this.muted = !enabled
    if (enabled && typeof AudioContext !== 'undefined') {
      if (!this.context) {
        this.context = new AudioContext()
        this.master = this.context.createGain(); this.master.connect(this.context.destination)
      }
      void this.context.resume().catch(() => {})
    }
    if (this.master) this.master.gain.value=enabled ? 1 : 0
  }
  private tone(type: OscillatorType,start: number,end: number,len: number,gain: number,delay=0) {
    const context=this.context, master=this.master
    if (!context || !master) return
    const osc=context.createOscillator(), volume=context.createGain(), t=context.currentTime+delay
    osc.type=type; osc.frequency.setValueAtTime(start,t); osc.frequency.exponentialRampToValueAtTime(end,t+len)
    volume.gain.setValueAtTime(.001,t); volume.gain.linearRampToValueAtTime(gain,t+.008); volume.gain.exponentialRampToValueAtTime(.001,t+len)
    osc.connect(volume); volume.connect(master); osc.onended=()=>{osc.disconnect();volume.disconnect()}; osc.start(t); osc.stop(t+len)
  }
  play = (cue: Cue) => {
    if (this.muted || this.context?.state !== 'running') return
    switch (cue) {
      case 'end':
        for (const [i,note] of [392,311,233,146.8].entries()) this.tone('square',note,note*.98,i===3 ? .39 : .135,.039,.12*i)
        this.tone('triangle',146.8,73.4,.38,.056,.36); break
      case 'contact': this.tone('triangle',265,152,.083,.058); break
      case 'hit': this.tone('sawtooth',140,53,.19,.052); this.tone('triangle',121,45,.22,.075); break
      case 'shot': this.tone('triangle',198,49,.078,.054); break
      case 'guard': this.tone('sine',392,785,.21,.066); this.tone('triangle',588,880,.18,.036,.06); break
      case 'lure': this.tone('sawtooth',340,197,.14,.042); this.tone('triangle',295,155,.2,.056,.17); break
      case 'charm': this.tone('sine',523,698,.22,.052); this.tone('triangle',784,1047,.24,.037,.1); break
      case 'wave': this.tone('sine',220,500,.21,.075); break
      case 'heal': this.tone('sine',454,810,.18,.073); break
      case 'coin': this.tone('sine',720,1110,.125,.055); break
      case 'blast': this.tone('sine',101,32,.32,.13); break
      case 'roll': this.tone('sine',370,142,.13,.035); break
    }
  }
  dispose() { if (this.context) void this.context.close().catch(() => {}) }
}

export function createField(host: HTMLElement, report: (stats: Stats) => void, damageTint: HTMLElement, save: (checkpoint: WaveCheckpoint) => void) {
  const scene = new T.Scene(); scene.background = new T.Color('#15152d'); scene.fog = new T.Fog('#161630',44,112)
  const renderer = new T.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' })
  renderer.setClearColor('#15152d'); renderer.outputColorSpace = T.SRGBColorSpace
  renderer.domElement.setAttribute('aria-hidden','true'); host.append(renderer.domElement)
  scene.add(new T.HemisphereLight('#adb6ff','#4e416f',1.66))
  const key = new T.DirectionalLight('#c1baff',1.67); key.position.set(-10,18,-7); scene.add(key)
  const fill = new T.DirectionalLight('#ffd9b7',1.15); fill.position.set(12,9,10); scene.add(fill)
  const halo = haloTexture(); dress(scene,halo)
  const actors = makeActors(scene,halo), player = makeAvatar(); scene.add(player.actor)
  const petModels = new Map<Pet,ReturnType<typeof makePetModel>>()
  let shownPet: Pet | null = null
  flat(player.actor,new T.MeshBasicMaterial({ map:halo,color:'#060315',transparent:true,opacity:.84,depthWrite:false }),0,0,3.5,2.5,.012)
  const playerRing = new T.Mesh(new T.RingGeometry(.86,.91,36),new T.MeshBasicMaterial({ color:'#9accff',transparent:true,opacity:.68,side:T.DoubleSide }))
  playerRing.position.y=.078; playerRing.rotation.x=-Math.PI/2; player.actor.add(playerRing)
  const gifts = supplies(scene,halo)
  const coins = tokens(scene,halo)
  const charm = new T.Group(), crystal = new T.Mesh(new T.OctahedronGeometry(.39),surface('#b5fff1','#397e80'))
  charm.name='hidden-charm'; charm.visible=false
  flat(charm,new T.MeshBasicMaterial({ map:halo,color:'#64f7d5',transparent:true,opacity:.9,depthWrite:false }),0,0,2.15,2.15,.068)
  charm.add(crystal); scene.add(charm)
  const lureRing = new T.Mesh(new T.RingGeometry(1.22,1.29,36),new T.MeshBasicMaterial({color:'#9edaff',transparent:true,opacity:.65,side:T.DoubleSide,depthWrite:false}))
  lureRing.rotation.x=-Math.PI/2; lureRing.visible=false; scene.add(lureRing)
  const toss=new T.Group(), tossBody=new T.Mesh(new T.DodecahedronGeometry(.24,0),surface('#97a970','#26341e'))
  toss.add(tossBody); block(toss,surface('#dbe1b3'),0,.215,0,.19,.088,.19)
  toss.visible=false; scene.add(toss)
  const blastMat=new T.MeshBasicMaterial({color:'#ffd38b',transparent:true,depthWrite:false,side:T.DoubleSide})
  const blastRing=new T.Mesh(new T.RingGeometry(.87,1,32),blastMat)
  blastRing.rotation.x=-Math.PI/2; blastRing.visible=false; scene.add(blastRing)
  const burst = new T.Sprite(new T.SpriteMaterial({ map:halo,color:'#ffad6b',transparent:true,depthWrite:false,blending:T.AdditiveBlending })); burst.visible=false; scene.add(burst)
  const enemies = new Map<number, ReturnType<Actors['unit']>>()
  const inactive: Record<EnemyType, ReturnType<Actors['unit']>[]> = { walker: [],runner: [],tank: [],boss: [] }
  const enemyTypes = new Map<number,EnemyType>()
  const bulletMat = new T.MeshBasicMaterial({ color:'#ffe4a4' })
  const bulletGeo = new T.CapsuleGeometry(.082,.33,3,7)
  const bulletMeshes = Array.from({ length: SHOT_LIMIT }, () => { const mesh = new T.Mesh(bulletGeo,bulletMat); mesh.visible = false; scene.add(mesh); return mesh })
  const muzzle = new T.Sprite(new T.SpriteMaterial({ map:halo,color:'#ffc374',transparent:true,depthWrite:false,blending:T.AdditiveBlending })); muzzle.visible = false; scene.add(muzzle)
  const sparkMat = new T.MeshBasicMaterial({ color:'#ffc08c' })
  const bossSpark = new T.MeshBasicMaterial({ color:'#ff89bb' })
  const aimGeo = new T.RingGeometry(.12,.20,24)
  const aimMarker = new T.Mesh(aimGeo,new T.MeshBasicMaterial({ color:'#fff2de',transparent:true,opacity:.55,depthWrite:false,side:T.DoubleSide }))
  aimMarker.rotation.x = -Math.PI/2; aimMarker.visible = false; scene.add(aimMarker)
  const sparks = Array.from({ length: 42 }, () => { const m = new T.Mesh(cube,sparkMat); m.visible = false; scene.add(m); return m })
  const sound = new Sound()
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)')
  let tint: Animation | undefined, shake: Animation | undefined
  const resetHit = () => { tint?.cancel(); shake?.cancel() }
  const cue = (kind: Cue) => {
    sound.play(kind)
    if (kind!=='hit') return
    resetHit()
    tint=damageTint.animate([{opacity:reduced.matches ? .36 : .78},{opacity:0}],{duration:320,easing:'ease-out'})
    if (!reduced.matches) shake=renderer.domElement.animate([
      {transform:'scale(1.012) translate(-4px, 2px)'},{transform:'scale(1.012) translate(4px, -2px)'},
      {transform:'scale(1.008) translate(-2px, 1px)'},{transform:'scale(1.004) translate(1px, 0)'},{transform:'none'},
    ],{duration:240,easing:'ease-out'})
  }
  let game = new Survival(cue), look = defaultLook
  let checkpoint: WaveCheckpoint | null = null
  const persist = (value: WaveCheckpoint) => { checkpoint=value; save(value) }
  const saveCurrent = () => persist(game.checkpoint(look))
  const saveShop = () => { if (game.phase==='shop') saveCurrent() }
  player.setLook(look)
  const camera = new T.OrthographicCamera(-20,20,12,-12,.2,140)
  const offset = new T.Vector3(3.4,30,31), center = new T.Vector3(), desired = new T.Vector3()
  const projectedEnemy = new T.Vector3()
  const isVisibleForAssist = (enemy: Enemy) => {
    // Test the center of the zombie's body against the last drawn camera.
    const {x,y,z} = projectedEnemy.set(enemy.x,.82*enemyScale[enemy.type],enemy.z).project(camera)
    return Math.abs(x) <= 1 && Math.abs(y) <= 1 && Math.abs(z) <= 1
  }
  const ray = new T.Raycaster(), ndc = new T.Vector2(), point = new T.Vector3(), plane = new T.Plane(new T.Vector3(0,1,0),-MUZZLE.height)
  const keys = new Set<string>()
  let compact = false, aim: { x: number; y: number } | null = null, shooting = false, fireTap = false, touchFire = false, touchTap = false, rollTap = false, throwTap = false, touchThrow = false, joystick: Point = { x: 0,z: 0 }
  let alive = true, frame = 0, lastTime = 0, lastDraw = 0, snapshot = '', lastReport = 0, drawnPhase = game.phase

  const sync = (force = false) => {
    const state = game.stats()
    const token = `${state.phase}/${state.wave}/${state.hp}/${state.kills}/${state.remaining}/${Math.round((state.boss ?? -1)*100)}/${state.elapsed}/${state.heal}/${state.coins}/${state.coinGain}/${state.grenades}/${state.roll}/${state.canThrow}/${state.purchase}/${state.lootSeconds}`
    const signature = `${token}/${state.resupplied}/${state.maxHp}/${state.pet}/${state.petGuard}/${state.crowReady}/${state.petNotice}`
    if (signature === snapshot && !force) return
    snapshot = signature; report(state)
  }

  const resize = () => {
    const w = host.clientWidth, h = host.clientHeight
    if (!w || !h) return
    const aspect = w/h; compact = aspect < .9
    const height = compact ? 27 : Math.max(22,31/aspect)
    camera.left = -height*aspect/2; camera.right = height*aspect/2; camera.top = height/2; camera.bottom = -height/2
    const pixelRatio = Math.min(Math.max(1.25,window.devicePixelRatio),1.85,Math.max(1,Math.sqrt(2_600_000/(w*h))))
    camera.updateProjectionMatrix(); renderer.setDrawingBufferSize(w,h,pixelRatio); draw(performance.now()/1000,1)
  }

  const draw = (time: number, dt: number) => {
    const p = game.player, clock = reduced.matches ? 0 : time
    desired.set(p.x*(compact ? .98 : .89),0,p.z*.91-1.2)
    center.lerp(desired,1-Math.exp(-dt*6)); camera.position.copy(center).add(offset); camera.lookAt(center); camera.updateMatrixWorld()
    player.actor.position.set(p.x,0,p.z); player.actor.rotation.y = p.angle
    const roll = game.rollLeft>0 ? 1-game.rollLeft/ROLL_TIME : 0
    player.body.rotation.x = game.phase==='ended' ? -Math.PI/2 : reduced.matches ? 0 : roll*Math.PI*2
    player.body.position.y = game.phase==='ended' ? .36 : reduced.matches ? 0 : Math.sin(roll*Math.PI)*1.5
    const wobble = game.phase === 'idle' ? Math.sin(clock*2)*.026 : game.phase==='ended' ? 0 : Math.sin(p.step)*.48
    player.left.rotation.x = wobble; player.right.rotation.x = -wobble
    player.setHit(game.hurt > 0)
    const pet=game.phase==='ended' ? null : game.pet
    if (shownPet!==pet) {
      const last=shownPet && petModels.get(shownPet)
      if (last) last.actor.visible=false
      if (pet) {
        let companion=petModels.get(pet)
        if (!companion) { companion=makePetModel(pet,halo); petModels.set(pet,companion); scene.add(companion.actor) }
        companion.actor.visible=true
      }
      shownPet=pet
    }
    if (pet && game.petTrail) petModels.get(pet)?.draw(game.petTrail,clock,reduced.matches)
    const ids = new Set(game.enemies.map(enemy => enemy.id))
    for (const [id, e] of enemies) if (!ids.has(id)) {
      e.actor.visible = false; inactive[enemyTypes.get(id)!].push(e); enemies.delete(id); enemyTypes.delete(id)
    }
    for (const enemy of game.enemies) {
      let e = enemies.get(enemy.id)
      if (!e) { e = inactive[enemy.type].pop() ?? actors.unit(enemy.type); e.actor.visible = true; enemies.set(enemy.id,e); enemyTypes.set(enemy.id,enemy.type) }
      e.actor.position.set(enemy.x,0,enemy.z); e.actor.rotation.y = enemy.angle
      const sway = reduced.matches ? 0 : Math.sin(enemy.stride)*enemy.pace
      e.body.position.y = Math.abs(sway)*.085; e.body.rotation.z = sway*.095; e.head.rotation.z = -.065+sway*.085
      e.left.rotation.x = sway*.37; e.right.rotation.x = -sway*.37
      const hit = T.MathUtils.clamp(enemy.flash/ZOMBIE_HIT_TIME*1.4,0,1)
      e.setHit(hit*(reduced.matches ? .62 : 1))
    }
    const reward=game.giftReward
    gifts.forEach(({actor,parcel,marker,heart,gold},i)=>{
      const gift=game.gifts[i]; actor.visible=!!gift
      if (!gift) return
      actor.position.set(gift.x,0,gift.z); parcel.rotation.y=gift.id*1.9
      const bob=reduced.matches ? 0 : Math.sin(clock*4+gift.id)*.105
      parcel.position.y=.14+bob; marker.position.y=1.39+bob
      heart.visible=reward==='heart'; gold.visible=reward==='gold'
    })
    coins.forEach(({actor,disc},i)=>{
      const coin=game.coinDrops[i]; actor.visible=!!coin
      if (!coin) return
      actor.position.set(coin.x,0,coin.z)
      disc.rotation.set(-.18,reduced.matches ? .26 : clock*2.8+coin.id,0)
      disc.position.y=.39+(reduced.matches ? 0 : Math.sin(clock*3+coin.id)*.085)
      disc.scale.setScalar(coin.value>2 ? 1.37 : 1.12)
    })
    const found = game.revealedCharm
    const lure = game.lurePoint
    lureRing.visible=!!lure
    if (lure) lureRing.position.set(lure.x,.095,lure.z)
    charm.visible=!!found
    if (found) {
      charm.position.set(found.x,0,found.z)
      crystal.position.y=.68+Math.sin(clock*4)*.13
      crystal.rotation.set(.12,.5+clock*2,.25)
    }
    const projectile=game.toss; toss.visible=!!projectile
    if (projectile) {
      const t=1-projectile.left/TOSS_TIME
      toss.position.set(projectile.x,1.16*(1-t)+.17+2.2*Math.sin(Math.PI*t),projectile.z)
      toss.rotation.set(reduced.matches ? 0 : t*7,t*.7,.4)
    }
    const blast=game.blast; blastRing.visible=!!blast; burst.visible=!!blast && !reduced.matches
    if (blast) {
      const t=1-blast.left/BLAST_TIME, radius=BLAST_RADIUS*(reduced.matches ? 1 : .25+.75*t)
      blastRing.position.set(blast.x,.06,blast.z); blastRing.scale.setScalar(radius); blastMat.opacity=(1-t)*.85
      burst.position.set(blast.x,.6,blast.z); burst.scale.setScalar(2+3*t); burst.material.opacity=(1-t)*.72
    }
    aimMarker.visible = !!aim && !touchFire && game.phase === 'playing' && pointerPoint()
    if (aimMarker.visible) aimMarker.position.set(point.x,MUZZLE.height,point.z)
    bulletMeshes.forEach((mesh,i) => {
      const shot = game.shots[i]; mesh.visible = !!shot
      if (!shot) return
      mesh.position.set(shot.x,MUZZLE.height,shot.z); mesh.rotation.set(Math.PI/2,Math.atan2(shot.dx,shot.dz),0,'YXZ')
    })
    muzzle.visible = game.phase==='playing' && game.muzzle > 0 && !reduced.matches
    if (muzzle.visible) { player.barrel.getWorldPosition(muzzle.position); muzzle.scale.setScalar(.4+game.muzzle*11) }
    for (let i=0;i<sparks.length;i++) {
      const mesh = sparks[i], impact = game.sparks[Math.floor(i/6)], bit = i%6
      mesh.visible = !!impact && !reduced.matches
      if (!impact) continue
      const t = 1-impact.life/.31, theta = bit*Math.PI/3+i*.7
      mesh.material = impact.boss ? bossSpark : sparkMat
      mesh.position.set(impact.x+Math.cos(theta)*t*1.4,.65+Math.sin(t*Math.PI)*.82,impact.z+Math.sin(theta)*t*1.4)
      mesh.rotation.set(t*3+bit,t*2,bit); mesh.scale.setScalar(Math.max(.03,.18*(1-t)))
    }
    renderer.render(scene,camera); drawnPhase = game.phase
  }

  const pointerPoint = () => {
    if (!aim) return false
    ray.setFromCamera(ndc.set(aim.x,aim.y),camera)
    return !!ray.ray.intersectPlane(plane,point)
  }
  function loop(ms: number) {
    if (!alive) return
    frame = requestAnimationFrame(loop)
    const time = ms/1000, dt = Math.min(.24,time-(lastTime||time)); lastTime = time
    const side = Number(keys.has('KeyD') || keys.has('ArrowRight')) - Number(keys.has('KeyA') || keys.has('ArrowLeft')) + joystick.x
    const down = Number(keys.has('KeyS') || keys.has('ArrowDown')) - Number(keys.has('KeyW') || keys.has('ArrowUp')) + joystick.z
    const factor = Math.max(1,Math.hypot(side,down)), length = Math.hypot(offset.x,offset.z)
    const move = { x: (offset.z*side + offset.x*down)/length/factor, z: (-offset.x*side + offset.z*down)/length/factor }
    if (game.canMove && dt > 0) {
      const steps = Math.ceil(dt/.033)
      const target = game.phase === 'playing' && pointerPoint() ? { x: point.x,z: point.z } : null
      const input = { move,aim:target,fire:shooting || fireTap || touchFire || touchTap,forward:touchFire || touchTap,auto:touchThrow,roll:rollTap,throw:throwTap,isVisibleForAssist }
      for (let i=0;i<steps;i++) {
        game.tick(dt/steps,input)
        input.fire=shooting || touchFire; input.forward=touchFire; input.auto=false; input.roll=false; input.throw=false
      }
      if (checkpoint && game.coins!==checkpoint.progress.coins) {
        persist({ ...checkpoint, progress:{ ...checkpoint.progress, coins:game.coins, earned:game.earned } })
      }
      fireTap = false; touchTap=false; rollTap=false; throwTap=false; touchThrow=false
      if (!game.canMove) resetInput()
    }
    const phaseChanged = drawnPhase !== game.phase
    if (phaseChanged || (game.canMove && time-lastDraw >= .01)) { draw(time,dt); lastDraw = time }
    if (phaseChanged || time-lastReport >= .09) { sync(); lastReport = time }
  }

  const resetInput = () => { keys.clear(); shooting = false; fireTap = false; touchFire=false; touchTap=false; rollTap=false; throwTap=false; touchThrow=false; joystick = { x: 0,z: 0 } }
  const pause = () => { game.togglePause(); resetInput(); sync(true) }
  const hidden = () => { if (document.hidden && game.canMove) pause() }
  const keydown = (event: KeyboardEvent) => {
    if (event.code === 'Escape' && !event.repeat && game.canMove) { event.preventDefault(); pause(); return }
    if (!game.canMove || event.ctrlKey || event.metaKey || event.altKey) return
    if (event.target instanceof HTMLElement && event.target.closest('button,input,select,textarea,[contenteditable]')) return
    if (event.code === 'Space' || event.code === 'KeyG') {
      event.preventDefault()
      if (!event.repeat && game.phase === 'playing') { if (event.code==='Space') rollTap=true; else throwTap=true }
      return
    }
    if (!['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowLeft','ArrowDown','ArrowRight'].includes(event.code)) return
    event.preventDefault(); keys.add(event.code)
  }
  const keyup = (event: KeyboardEvent) => { keys.delete(event.code) }
  const movePointer = (event: PointerEvent) => {
    if (event.pointerType === 'touch') return
    const rect = host.getBoundingClientRect()
    aim = { x: (event.clientX-rect.left)/rect.width*2-1, y: 1-(event.clientY-rect.top)/rect.height*2 }
  }
  const pointerDown = (event: PointerEvent) => {
    if (game.phase !== 'playing') return
    if (event.pointerType === 'touch') return
    if (event.button !== 0) return
    movePointer(event); shooting = true; fireTap = true
  }
  const release = () => { shooting = false }
  const leave = () => { shooting = false }
  host.addEventListener('pointermove',movePointer); host.addEventListener('pointerdown',pointerDown); host.addEventListener('pointerleave',leave)
  window.addEventListener('pointerup',release); window.addEventListener('pointercancel',release); window.addEventListener('blur',resetInput)
  window.addEventListener('keydown',keydown); window.addEventListener('keyup',keyup); document.addEventListener('visibilitychange',hidden)
  const observer = new ResizeObserver(resize); observer.observe(host); resize(); sync(true); frame = requestAnimationFrame(loop)

  return {
    start: (chosen: Look, saved?: WaveCheckpoint) => {
      game = new Survival(cue); look=chosen; resetHit()
      game.serial = Math.max(0,...enemies.keys()); resetInput(); aim = null
      if (saved) game.restore(saved); else game.start()
      player.setLook(look,game.worn); saveCurrent(); sync(true)
    },
    home: () => {
      const serial = game.serial
      game = new Survival(cue); checkpoint=null; player.setLook(look); resetHit(); game.enemies.forEach(enemy => { enemy.id += serial }); game.serial += serial
      resetInput(); aim = null; sync(true)
    },
    pause,
    select: (id: UpgradeId) => { game.select(id); saveShop(); resetInput(); sync(true) },
    buy: (item: Purchase) => { game.buy(item); saveShop(); sync(true) },
    accessory: (id: Accessory) => { game.toggleAccessory(id); saveShop(); player.setLook(look,game.worn); draw(performance.now()/1000,0); sync(true) },
    pet: (id: Pet) => {
      if (!game.togglePet(id)) return false
      saveShop(); draw(performance.now()/1000,0); sync(true)
      return true
    },
    next: () => {
      if (game.phase!=='shop') return
      game.next(); saveCurrent(); resetInput(); sync(true)
    },
    stick: (x: number,z: number) => { joystick = { x,z }; aim = null },
    fire: (down: boolean,hold = true) => { touchFire=down && hold; if (down) { touchTap=true; aim=null } },
    roll: () => { rollTap=true },
    toss: () => { throwTap=true; touchThrow=true; aim=null },
    sound: (enabled: boolean) => sound.enable(enabled),
    dispose: () => {
      alive = false; cancelAnimationFrame(frame); observer.disconnect(); sound.dispose(); resetHit()
      host.removeEventListener('pointermove',movePointer); host.removeEventListener('pointerdown',pointerDown); host.removeEventListener('pointerleave',leave)
      window.removeEventListener('pointerup',release); window.removeEventListener('pointercancel',release); window.removeEventListener('blur',resetInput)
      window.removeEventListener('keydown',keydown); window.removeEventListener('keyup',keyup); document.removeEventListener('visibilitychange',hidden)
      const geometries = new Set<T.BufferGeometry>(), materials = new Set<T.Material>(), textures = new Set<T.Texture>()
      scene.traverse(object => {
        if (object instanceof T.Mesh || object instanceof T.Line) {
          if (object.geometry !== cube && object.geometry !== roundedCube) geometries.add(object.geometry)
          const mats=Array.isArray(object.material) ? object.material : [object.material]; mats.forEach(mat=>materials.add(mat))
        }
        if (object instanceof T.Sprite) materials.add(object.material)
      })
      materials.forEach(material => { const map = (material as T.MeshStandardMaterial).map; if (map) textures.add(map); material.dispose() })
      geometries.forEach(geometry => geometry.dispose()); textures.forEach(texture => texture.dispose())
      renderer.dispose(); renderer.domElement.remove()
    },
  }
}

export type Field = ReturnType<typeof createField>
