import * as T from 'three'
import { HERO_SCALE, MUZZLE, outfitFor, type Accessory, type Look } from './wardrobe'
import { block, softBlock, surface } from './world'

export function makeAvatar() {
  const actor = new T.Group(), body = new T.Group(), head = new T.Group()
  actor.add(body); body.scale.setScalar(HERO_SCALE)
  const jacket = surface('#e2a54f'), lower = surface('#53688d'), trim = surface('#cfebec')
  const skin = surface('#e7ad82'), dark = surface('#25213b'), hair = surface('#503041'), hairLight = surface('#81505d')
  softBlock(body,jacket,0,.98,0,.62,.53,.43)
  block(body,trim,0,1.168,.222,.22,.105,.022)
  block(body,lower,0,1.008,-.255,.40,.37,.16)
  block(body,trim,0,1.065,-.342,.16,.045,.016)
  const hood = softBlock(body,jacket,0,1.162,-.18,.49,.21,.24)
  const uniform = new T.Group(), bomber = new T.Group(), hoodie = new T.Group()
  body.add(uniform,bomber,hoodie)
  for (const x of [-.243,.243]) block(uniform,lower,x,1.239,.037,.131,.047,.204)
  block(uniform,dark,-.161,1.085,.22,.096,.071,.026)
  block(bomber,trim,-.182,1.13,.221,.147,.04,.022).rotation.z=.29
  block(bomber,trim,.182,1.13,.221,.147,.04,.022).rotation.z=-.29
  for (const x of [-.071,.071]) block(hoodie,trim,x,1.117,.23,.018,.12,.024)
  block(hoodie,lower,0,.896,.223,.276,.088,.04)
  const skirt = new T.Group(); body.add(skirt); skirt.position.y=.63; skirt.scale.set(.86,.87,.83)
  const hem = new T.Mesh(new T.CylinderGeometry(.405,.55,.35,4,1),lower)
  hem.rotation.y=Math.PI/4; skirt.add(hem)
  for (const x of [-.23,0,.23]) block(skirt,jacket,x,-.107,.346,.054,.12,.028).rotation.x=-.2
  block(skirt,trim,0,.123,.3,.53,.045,.035)
  const left = new T.Group(), right = new T.Group(), trousers: T.Mesh[] = [], socks: T.Mesh[] = []
  for (const [i,leg] of [left,right].entries()) {
    leg.position.set((i ? 1 : -1)*.157,.65,0); body.add(leg)
    trousers.push(softBlock(leg,lower,0,-.232,0,.232,.51,.245))
    socks.push(softBlock(leg,skin,0,-.29,0,.18,.40,.185))
    softBlock(leg,dark,0,-.54,.043,.218,.166,.314)
    softBlock(leg,trim,0,-.627,.045,.225,.045,.325)
  }

  head.position.set(0,1.48,.035); body.add(head)
  const capFace = new T.Group(), hairFace = new T.Group(); head.add(capFace,hairFace)
  const warmSkin = surface('#f3ba91','#321c1b'), blush = surface('#d78373'), smile = surface('#8a554f')
  softBlock(capFace,hair,0,.011,-.118,.434,.302,.242)
  softBlock(capFace,warmSkin,0,-.053,.027,.426,.366,.369)
  for (const s of [-1,1]) {
    softBlock(capFace,warmSkin,s*.222,-.073,.01,.09,.113,.13)
    softBlock(capFace,dark,s*.09,-.040,.212,.043,.055,.027)
  }
  softBlock(capFace,smile,0,-.133,.213,.062,.019,.017)
  softBlock(hairFace,hair,0,.003,-.106,.455,.469,.34)
  softBlock(hairFace,skin,0,-.034,.045,.355,.325,.318)
  softBlock(hairFace,hairLight,-.073,.145,.13,.302,.126,.22)
  softBlock(hairFace,hair,-.189,.025,.107,.095,.252,.25)
  softBlock(hairFace,hair,.19,.065,.081,.091,.18,.21)
  softBlock(hairFace,hair,0,-.142,-.246,.293,.33,.243)
  for (const s of [-1,1]) {
    softBlock(hairFace,dark,s*.091,-.018,.207,.037,.042,.012)
    softBlock(hairFace,blush,s*.116,-.088,.204,.057,.028,.022)
  }
  const capMat = surface('#df5655'), capBrim = surface('#b33848')
  const hat = new T.Group(); head.add(hat)
  softBlock(hat,capMat,0,.169,-.027,.49,.233,.45)
  softBlock(hat,capBrim,0,.073,.185,.49,.065,.242)
  softBlock(hat,capMat,0,.086,.201,.465,.044,.222)
  const ribbon = new T.Group(), pink = surface('#ff81bf','#5b1842')
  ribbon.position.set(.208,.223,.028); head.add(ribbon)
  for (const s of [-1,1]) block(ribbon,pink,s*.103,0,0,.163,.099,.108).rotation.z=s*.42
  block(ribbon,surface('#ffe0ec'),0,0,.027,.087,.087,.1)
  const glasses = new T.Group(), frames = surface('#c9aeff'), lens = surface('#25203c')
  glasses.position.set(0,-.022,.225); head.add(glasses)
  block(glasses,frames,0,.021,0,.375,.035,.035)
  for (const x of [-.106,.106]) {
    block(glasses,lens,x,-.018,.024,.17,.091,.04)
    block(glasses,frames,x-.045,.009,.047,.035,.018,.014)
  }
  const necklace = new T.Group(), gold = surface('#ffd16f','#a96824'); body.add(necklace)
  for (const s of [-1,1]) block(necklace,gold,s*.086,1.112,.249,.036,.158,.03).rotation.z=-s*.6
  block(necklace,gold,0,1.034,.255,.093,.091,.049).rotation.z=Math.PI/4
  const mask = new T.Group(), maskPink = surface('#f8a1c4'), maskInk = surface('#703952')
  mask.name='accessory-mask'; mask.position.set(0,-.116,.222); head.add(mask)
  softBlock(mask,maskPink,0,-.009,0,.326,.133,.085)
  block(mask,maskInk,0,.004,.047,.036,.026,.014).rotation.z=Math.PI/4
  for (const s of [-1,1]) {
    softBlock(mask,maskPink,s*.159,.008,-.074,.062,.025,.187)
    block(mask,maskInk,s*.084,.002,.044,.049,.012,.012).rotation.z=s*.17
    block(mask,maskInk,s*.081,-.024,.044,.042,.011,.012).rotation.z=-s*.2
  }
  const clip = new T.Group(), lilac = surface('#c6a3ff','#50368a'), pearl = surface('#ffead6')
  clip.name='accessory-clip'; clip.position.set(-.185,.114,.226); clip.rotation.z=-.24; head.add(clip)
  block(clip,lilac,0,0,0,.158,.042,.065)
  block(clip,pearl,-.044,.01,.038,.061,.062,.027).rotation.z=Math.PI/4
  block(clip,pearl,.045,-.003,.038,.034,.035,.022).rotation.z=Math.PI/4
  const crown = new T.Group(), bright = surface('#ffdd83','#916321'), jewel = surface('#dd6cf3','#71328f'), band = surface('#b5752f')
  crown.name='accessory-crown'; crown.position.set(0,.224,-.008); head.add(crown)
  for (const s of [-1,1]) {
    softBlock(crown,band,0,.024,s*.188,.487,.095,.088)
    softBlock(crown,band,s*.207,.024,0,.085,.095,.396)
    softBlock(crown,bright,0,.073,s*.192,.477,.065,.078)
    softBlock(crown,bright,s*.207,.073,0,.085,.065,.394)
    block(crown,bright,s*.182,.129,.193,.111,.115,.075).rotation.z=Math.PI/4
    block(crown,bright,s*.19,.131,-.191,.095,.095,.074).rotation.z=Math.PI/4
    softBlock(crown,jewel,s*.175,.074,.235,.048,.045,.023)
  }
  block(crown,bright,0,.158,.203,.176,.176,.092).rotation.z=Math.PI/4
  block(crown,jewel,0,.14,.245,.09,.09,.048).rotation.z=Math.PI/4

  // The grip and right palm share an anchor; the support hand touches the fore-end.
  const grip = new T.Group(), metal = surface('#343550'), accent = surface('#96b7dd')
  grip.position.set(MUZZLE.side/HERO_SCALE,1.04,.535); body.add(grip)
  block(grip,dark,0,-.026,0,.111,.183,.116)
  block(grip,skin,.014,-.047,-.004,.16,.126,.145)
  block(grip,metal,0,.05,.112,.148,.13,.37)
  block(grip,accent,0,.111,.105,.114,.036,.274)
  block(grip,dark,0,.05,.378,.09,.086,.214)
  const barrel = new T.Object3D(); barrel.position.set(0,.05,MUZZLE.forward/HERO_SCALE-.535); grip.add(barrel)
  const arm = (x: number,y: number,z: number,tx: number,ty: number,tz: number) => {
    const from = new T.Vector3(x,y,z), end = new T.Vector3(tx,ty,tz), v = end.clone().sub(from)
    const m = softBlock(body,jacket,(x+tx)/2,(y+ty)/2,(z+tz)/2,.187,v.length()+.04,.197)
    m.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),v.normalize())
  }
  arm(.36,1.13,.006,.266,.997,.49)
  arm(-.33,1.13,.024,.197,.986,.7)
  block(body,skin,.219,.987,.707,.139,.134,.16)

  const colors = new Map<T.MeshStandardMaterial,{ color: T.Color; emissive: T.Color }>()
  body.traverse(item => {
    if (item instanceof T.Mesh && item.material instanceof T.MeshStandardMaterial && !colors.has(item.material)) {
      colors.set(item.material,{ color: item.material.color.clone(), emissive: item.material.emissive.clone() })
    }
  })
  const red = new T.Color('#ef203b'), glow = new T.Color('#48060f')
  let hurt = false
  function setHit(on: boolean) {
    if (hurt===on) return
    hurt=on
    for (const [material,original] of colors) {
      if (on) {
        original.color.copy(material.color); material.color.lerp(red,.94)
        original.emissive.copy(material.emissive); material.emissive.copy(glow)
      } else {
        material.color.copy(original.color); material.emissive.copy(original.emissive)
      }
    }
  }

  function setLook(look: Look,worn: readonly Accessory[] = []) {
    setHit(false)
    const palette = outfitFor(look), female = look.character==='female'
    jacket.color.set(palette.color); lower.color.set(palette.lower); trim.color.set(palette.trim)
    skin.color.set(female ? '#f9d7bf' : '#e7ad82')
    for (const leg of trousers) leg.visible=!female
    for (const leg of socks) leg.visible=female
    skirt.visible=female; hood.visible=look.outfit==='street'; hairFace.visible=female; capFace.visible=!female
    uniform.visible=look.outfit==='patrol'; bomber.visible=look.outfit==='neon'; hoodie.visible=look.outfit==='street'
    ribbon.visible=worn.includes('ribbon'); glasses.visible=worn.includes('glasses'); necklace.visible=worn.includes('necklace')
    mask.visible=worn.includes('mask'); clip.visible=worn.includes('clip'); crown.visible=worn.includes('crown')
    const neon = worn.includes('cap')
    hat.visible=neon || (!female && !ribbon.visible && !crown.visible)
    capMat.color.set(neon ? '#64ddbd' : '#df5655'); capBrim.color.set(neon ? '#2e8b83' : '#b33848')
  }
  return { actor,body,left,right,barrel,setLook,setHit }
}

export function createPortrait(canvas: HTMLCanvasElement) {
  const renderer = new T.WebGLRenderer({canvas,alpha:true,antialias:true})
  renderer.setDrawingBufferSize(300,280,Math.min(Math.max(1.8,window.devicePixelRatio),2.25))
  const scene = new T.Scene(), avatar = makeAvatar()
  const camera = new T.OrthographicCamera(-1.45,1.45,1.35,-1.35,.1,40)
  camera.position.set(3.1,3.0,5.7); camera.lookAt(0,1.12,.11)
  scene.add(avatar.actor,new T.HemisphereLight('#e5d5ff','#655086',2.35))
  const light = new T.DirectionalLight('#fff1c4',2.1); light.position.set(-3,6,6); scene.add(light)
  const edge = new T.DirectionalLight('#b67aff',1.8); edge.position.set(4,3,-4); scene.add(edge)
  return {
    draw(look: Look,worn?: readonly Accessory[]) { avatar.setLook(look,worn); renderer.render(scene,camera) },
    dispose() {
      const materials = new Set<T.Material>()
      scene.traverse(item => { if (item instanceof T.Mesh && item.material instanceof T.Material) materials.add(item.material) })
      materials.forEach(material=>material.dispose()); avatar.actor.traverse(item=>{ if (item instanceof T.Mesh && item.geometry.type==='CylinderGeometry') item.geometry.dispose() })
      renderer.dispose(); renderer.forceContextLoss()
    },
  }
}
