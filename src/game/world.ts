import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { BARRIERS, CARS, CRATES, FOUNTAIN, LAMPS, LIMIT } from './arena'

export const cube = new T.BoxGeometry(1, 1, 1)
export const roundedCube = new RoundedBoxGeometry(1,1,1,1,.14)
export const surface = (color: T.ColorRepresentation, emissive?: T.ColorRepresentation) => new T.MeshStandardMaterial({ color, roughness: .83, ...(emissive ? { emissive, emissiveIntensity: .88 } : {}) })

export function block(group: T.Object3D, mat: T.Material, x: number, y: number, z: number, w: number, h: number, d: number, geometry: T.BufferGeometry = cube) {
  const mesh = new T.Mesh(geometry,mat)
  mesh.position.set(x,y,z); mesh.scale.set(w,h,d); group.add(mesh)
  return mesh
}

export function softBlock(group: T.Object3D, mat: T.Material, x: number, y: number, z: number, w: number, h: number, d: number) {
  return block(group,mat,x,y,z,w,h,d,roundedCube)
}

function texture(draw: (ctx: CanvasRenderingContext2D) => void, size = 256) {
  const canvas = document.createElement('canvas'); canvas.width = canvas.height = size
  draw(canvas.getContext('2d')!)
  const tex = new T.CanvasTexture(canvas); tex.colorSpace = T.SRGBColorSpace; tex.anisotropy = 4
  return tex
}

export function haloTexture() {
  return texture(ctx => {
    const gradient = ctx.createRadialGradient(128,128,2,128,128,128)
    gradient.addColorStop(0,'#fff'); gradient.addColorStop(.29,'#ffffffc4'); gradient.addColorStop(.63,'#ffffff4d'); gradient.addColorStop(1,'#ffffff00')
    ctx.fillStyle = gradient; ctx.fillRect(0,0,256,256)
  })
}

export function flat(parent: T.Object3D, mat: T.Material, x: number, z: number, w: number, h: number, y = .024) {
  const mesh = new T.Mesh(new T.PlaneGeometry(1,1),mat)
  mesh.position.set(x,y,z); mesh.scale.set(w,h,1); mesh.rotation.x = -Math.PI/2; parent.add(mesh)
  return mesh
}

export function dress(scene: T.Scene, halo: T.Texture) {
  const night = surface('#1d2245'), black = surface('#131525'), trim = surface('#555873'), warm = surface('#d1aa7a'), lit = surface('#fff1bf','#d59b43')
  const red = surface('#c64752'), blue = surface('#3b73c5'), gold = surface('#d19347'), green = surface('#4e787c')
  const stone = surface('#737187'), darkStone = surface('#45465e'), turquoise = surface('#387c9e','#11334c'), waterMat = new T.MeshStandardMaterial({ color: '#115580', roughness: .32, metalness: .24, emissive: '#173163', emissiveIntensity: .34, flatShading: true })
  const wood = surface('#946147'), board = surface('#bf8252'), roadWhite = surface('#b7b1c1'), orange = surface('#d97634')
  const windowWarm = surface('#dca268','#b57539'), windowCold = surface('#575888','#4c3b70')
  const staticWorld = new T.Group()
  let seed = 6289
  const rand = () => { seed = (Math.imul(1664525,seed)+1013904223)>>>0; return seed/4294967296 }
  const geom = (meshGeometry: T.BufferGeometry, mat: T.Material, group: T.Object3D, x: number, y: number, z: number) => {
    const mesh = new T.Mesh(meshGeometry,mat); mesh.position.set(x,y,z); group.add(mesh); return mesh
  }
  const pavement = texture(ctx => {
    ctx.fillStyle = '#16182d'; ctx.fillRect(0,0,768,768)
    for (let j=0;j<12;j++) for (let i=0;i<12;i++) {
      const a = Math.floor(rand()*16), x=i*64, y=j*64
      ctx.fillStyle = `rgb(${40+a},${42+a},${61+a})`; ctx.fillRect(x+2,y+2,61,61)
      ctx.fillStyle = '#77708824'; ctx.fillRect(x+2,y+2,60,2); ctx.fillRect(x+2,y+2,2,60)
      ctx.fillStyle = '#15182e50'; ctx.fillRect(x+61,y+3,2,60); ctx.fillRect(x+3,y+61,60,2)
      if (rand()>.68) {
        const p=x+rand()*55,q=y+rand()*43
        ctx.beginPath(); ctx.moveTo(p,q); ctx.lineTo(p+7,q+7); ctx.lineTo(p+3,q+12); ctx.lineTo(p+13,q+19); ctx.strokeStyle='#16182c99'; ctx.stroke()
      }
    }
    for (let i=0;i<49000;i++) { ctx.fillStyle = rand()>.5 ? '#c5b1ed17' : '#110e281c'; ctx.fillRect(rand()*768,rand()*768,1+rand()*3,1+rand()*2) }
  },768)
  pavement.wrapS = pavement.wrapT = T.RepeatWrapping; pavement.repeat.set(7,7)
  flat(scene,new T.MeshStandardMaterial({ map:pavement, roughness:.85, color:'#a7a5d0' }),0,0,100,100,0)

  const shadow = new T.MeshBasicMaterial({ map:halo,color:'#0a071a',transparent:true,opacity:.68,depthWrite:false })
  const shade = (x:number,z:number,w:number,d:number,yaw=0) => { flat(scene,shadow,x+.33,z+.34,w,d,.025).rotation.z = yaw }
  const lights: { x:number; z:number; color:string; r:number; strength:number }[] = []
  const glow = (x:number,z:number,color:string,r:number,strength=.7) => lights.push({x,z,color,r,strength})
  const puddleDark = new T.MeshStandardMaterial({ color:'#141b3d',roughness:.41,metalness:.13 })
  const puddle = (x:number,z:number,w:number,d:number,reflect?:string) => {
    const outline = new T.Shape()
    for(let i=0;i<18;i++) { const a=i/18*Math.PI*2,r=.79+rand()*.21; const u=Math.cos(a)*r*w,v=Math.sin(a)*r*d; if(i) outline.lineTo(u,v); else outline.moveTo(u,v) }
    outline.closePath()
    const mesh = geom(new T.ShapeGeometry(outline),puddleDark,scene,x,.03,z); mesh.rotation.x=-Math.PI/2
    if (reflect) {
      const reflection = new T.MeshBasicMaterial({ map:halo,color:reflect,transparent:true,opacity:.48,depthWrite:false,blending:T.AdditiveBlending })
      flat(scene,reflection,x-.22,z+.1,w*.81,d*1.1,.044).rotation.z = -.3
    }
  }
  puddle(-4.8,-2.8,1.65,1.2,'#ffc39b'); puddle(3.4,1,1.8,.91,'#4a65d1'); puddle(9.1,4.1,2.22,1.48,'#b075e1')
  puddle(3.9,-10.7,2.15,1.19,'#926ce9'); puddle(-8.6,7.3,2.07,1.43,'#6e8ddf'); puddle(-15,-7.3,1.92,.84); puddle(13.7,-4.1,1.85,1.27)
  for (const [x,z,clr] of [[-13,-2,'#373399'],[12,-1,'#59359c'],[-3,10,'#533ba7'],[4,-11,'#582f9f']] as const) glow(x,z,clr,18,.37)

  const lamp = (x:number,z:number,yaw=0) => {
    const g = new T.Group(); g.position.set(x,0,z); g.rotation.y=yaw; staticWorld.add(g)
    block(g,darkStone,0,.08,0,.38,.16,.38)
    block(g,black,0,1.78,0,.12,3.56,.14)
    block(g,trim,.07,1.86,.006,.035,3.38,.056)
    block(g,black,.5,3.51,0,1.04,.11,.14)
    block(g,trim,1.01,3.5,0,.43,.142,.26)
    block(g,lit,1.01,3.406,0,.37,.065,.21)
    const lx=x+Math.cos(yaw),lz=z-Math.sin(yaw)
    glow(lx,lz,'#ffb878',10.4,.56); glow(lx,lz,'#ffd5a4',4.6,.52)
    shade(x,z,.63,.6)
    const lampGlow = new T.Sprite(new T.SpriteMaterial({ map:halo,color:'#ffd396',opacity:.43,transparent:true,depthWrite:false,blending:T.AdditiveBlending })); lampGlow.position.set(lx,3.47,lz); lampGlow.scale.set(1.28,1.28,1); scene.add(lampGlow)
  }
  for (const [x,z,a] of LAMPS) lamp(x,z,a)

  const cylinder = (r1:number,r2:number,h:number,s=8) => new T.CylinderGeometry(r1,r2,h,s)
  const fx=FOUNTAIN.x,fz=FOUNTAIN.z
  shade(fx,fz,5.7,4.8)
  geom(cylinder(2.14,2.32,.42),darkStone,staticWorld,fx,.23,fz)
  geom(cylinder(2.27,2.2,.14),stone,staticWorld,fx,.47,fz)
  geom(cylinder(1.97,2.06,.045),waterMat,staticWorld,fx,.56,fz)
  geom(cylinder(.61,.72,.19),stone,staticWorld,fx,.64,fz)
  geom(cylinder(.22,.34,1.01),darkStone,staticWorld,fx,1.22,fz)
  geom(cylinder(.72,.32,.23),stone,staticWorld,fx,1.78,fz)
  geom(cylinder(.59,.58,.05),turquoise,staticWorld,fx,1.91,fz)
  geom(cylinder(.1,.14,.55),lit,staticWorld,fx,2.14,fz)
  const ripple = new T.MeshBasicMaterial({ color:'#79b4e1',transparent:true,opacity:.36,depthWrite:false,side:T.DoubleSide })
  for (const r of [.56,.83,1.1,1.66]) { const wave=geom(new T.RingGeometry(r,r+.024,28,1,0,Math.PI*1.6),ripple,scene,fx,.59,fz); wave.rotation.x=-Math.PI/2; wave.rotation.z=r*2 }
  const stream = new T.LineBasicMaterial({ color:'#9fc9f2',transparent:true,opacity:.58 })
  for (let i=0;i<8;i++) {
    const a=i/8*Math.PI*2, pts: T.Vector3[] = []
    for(let k=0;k<9;k++){ const t=k/8,r=t*1.27; pts.push(new T.Vector3(fx+Math.cos(a)*r,2.39+.54*t-2.35*t*t,fz+Math.sin(a)*r)) }
    scene.add(new T.Line(new T.BufferGeometry().setFromPoints(pts),stream))
  }

  const tire = cylinder(.33,.33,.22,20), wheel = cylinder(.16,.16,.23,16)
  const car = (x:number,z:number,yaw:number,color:T.Material,flipped=false) => {
    const g = new T.Group(); g.position.set(x,flipped ? 1.32 : 0,z); g.rotation.y=yaw; if (flipped) g.rotateZ(Math.PI); staticWorld.add(g)
    softBlock(g,color,0,.56,0,1.55,.57,3.28); softBlock(g,color,0,.67,-1.26,1.55,.22,.88)
    softBlock(g,black,0,.96,.10,1.27,.46,1.62); softBlock(g,color,0,1.25,.13,1.34,.15,1.34)
    block(g,trim,0,.99,1.01,1.18,.37,.11).rotation.x=-.47
    block(g,trim,0,.98,-.75,1.18,.39,.12).rotation.x=.47
    for(const s of [-1,1]) {
      block(g,color,s*.65,1.02,.16,.075,.41,.09); block(g,lit,s*.55,.59,-1.655,.29,.16,.045)
      block(g,red,s*.56,.63,1.655,.27,.16,.045)
      for(const z2 of [-1,1.04]) {
        geom(tire,black,g,s*.79,.33,z2).rotation.z=Math.PI/2
        geom(wheel,darkStone,g,s*.83,.33,z2).rotation.z=Math.PI/2
      }
    }
    block(g,trim,0,.43,-1.67,1.57,.11,.1); block(g,black,0,.45,1.66,1.55,.12,.1)
    shade(x,z,3.9,4.5,yaw)
  }
  const cars={night,blue,red,gold,green}
  for (const [x,z,a,color,flipped] of CARS) car(x,z,a,cars[color],flipped)

  const barrier = (x:number,z:number,a:number) => {
    const g=new T.Group(); g.position.set(x,0,z); g.rotation.y=a; staticWorld.add(g)
    softBlock(g,roadWhite,0,.57,0,2.6,.58,.28)
    block(g,orange,0,.689,.153,2.56,.27,.037); block(g,orange,0,.69,-.153,2.56,.27,.037)
    for (const d of [-1.14,1.14]) { block(g,black,d,.415,0,.17,.83,.31); block(g,darkStone,d,.085,0,.28,.16,.77) }
    block(g,lit,.13,.9,0,.18,.12,.17)
    shade(x,z,3.2,1.4,a)
  }
  for (const [x,z,a] of BARRIERS) barrier(x,z,a)
  const crate=(x:number,z:number,s:number,a:number)=>{
    const g=new T.Group(); g.position.set(x,0,z); g.rotation.y=a; staticWorld.add(g)
    softBlock(g,wood,0,s*.47,0,s,s*.94,s); softBlock(g,board,0,s*.941,0,s*1.03,.075,s*1.03)
    for(const v of [-.39,.39]) { block(g,board,v*s,s*.52,s*.503,s*.1,s*.78,.04); block(g,darkStone,0,.08,s*.51,s,.11,.04) }
    shade(x,z,s*2.35,s*1.75,a)
  }
  for(const [x,z,s,a] of CRATES) crate(x,z,s,a)
  const looseTire = new T.TorusGeometry(.275,.089,8,20)
  for(const [x,z] of [[-4.4,-7.75],[1.9,-3.24],[2.1,-9.6],[8.1,4.9],[-3,7.05],[10.4,-8.1],[-10,-2.1],[13,3.4]]) geom(looseTire,black,staticWorld,x,.1,z).rotation.x=-Math.PI/2
  for (const [x,z] of [[-4,-7.3],[2.5,-3.8],[2.7,-9.5],[8.68,4.95],[-11.38,-4.5],[-3.55,7.2],[-8.81,-5.9],[11.4,7.6]]) {
    block(staticWorld,darkStone,x,.041,z,.44,.075,.44); geom(cylinder(.015,.18,.43,8),orange,staticWorld,x,.22,z); geom(cylinder(.105,.135,.092,8),roadWhite,staticWorld,x,.246,z)
  }

  const facades = [surface('#242343'),surface('#252744'),surface('#332747'),surface('#1e233f')]
  for (let i=0;i<24;i++) {
    const side = i < 8 || i >= 16, sign=i<8 ? -1 : 1
    const x=side ? sign*(LIMIT.x+2.95+rand()*1.2) : (i-11.5)*6.15, z=side ? ((i<8?i:i-16)-3.45)*5.55 : -LIMIT.z-3.15-rand()*1.2
    const w=side?3.9+rand()*2.2:4.2+rand(), d=side ? 4.4+rand()*.8 : 4.3, h=3.8+rand()*4.1, face=facades[i%facades.length]
    block(staticWorld,face,x,h/2,z,w,h,d); block(staticWorld,night,x,h+.075,z,w+.15,.15,d+.18)
    block(staticWorld,black,x+h*.075,h+.42,z+.4,1.8,.72,1.25)
    for(let j=0;j<3;j++) for(let k=1;k<=3;k++) {
      const mat=rand()<.39?windowWarm:windowCold,y=.4+k*h/4.35
      if(side) { block(staticWorld,black,x-sign*w/2,y,z+(j-1)*1.22,.11,.63,.62); block(staticWorld,mat,x-sign*(w/2+.07),y,z+(j-1)*1.22,.04,.45,.45) }
      else { block(staticWorld,black,x+(j-1)*1.23,y,z+d/2,.65,.65,.12); block(staticWorld,mat,x+(j-1)*1.23,y,z+d/2+.072,.44,.46,.038) }
    }
  }

  const curb=surface('#77738e'), curbFace=surface('#383650')
  for (const sign of [-1,1]) {
    block(staticWorld,curbFace,sign*(LIMIT.x+.32),.14,0,.62,.28,LIMIT.z*2+1.2)
    block(staticWorld,curbFace,0,.14,sign*(LIMIT.z+.32),LIMIT.x*2+.12,.28,.62)
    for(let x=-LIMIT.x+1;x<LIMIT.x;x+=2.25) block(staticWorld,curb,x,.283,sign*(LIMIT.z+.32),1.09,.024,.56)
    for(let z=-LIMIT.z+.75;z<LIMIT.z;z+=2.25) block(staticWorld,curb,sign*(LIMIT.x+.32),.283,z,.56,.024,1.09)
  }

  const ambient = texture(ctx => {
    const scale = 768/64
    ctx.globalCompositeOperation = 'lighter'
    for (const { x,z,color,r,strength } of lights) {
      const u=(x+32)*scale,v=(z+32)*scale,radius=r*scale/2
      const gradient=ctx.createRadialGradient(u,v,0,u,v,radius)
      const tint=(opacity:number)=>color+Math.round(255*opacity*strength).toString(16).padStart(2,'0')
      gradient.addColorStop(0,tint(1)); gradient.addColorStop(.29,tint(.77)); gradient.addColorStop(.63,tint(.30)); gradient.addColorStop(1,tint(0))
      ctx.fillStyle=gradient; ctx.fillRect(u-radius,v-radius,radius*2,radius*2)
    }
  },768)
  flat(scene,new T.MeshBasicMaterial({ map:ambient,transparent:true,depthWrite:false,blending:T.AdditiveBlending }),0,0,64,64,.037)

  staticWorld.updateMatrixWorld(true)
  const byMaterial = new Map<T.Material,T.BufferGeometry[]>()
  const originals = new Set<T.BufferGeometry>()
  staticWorld.traverse(object => {
    if (!(object instanceof T.Mesh) || Array.isArray(object.material)) return
    const geometries = byMaterial.get(object.material) ?? []
    const g = object.geometry.index ? object.geometry.toNonIndexed() : object.geometry.clone()
    geometries.push(g.applyMatrix4(object.matrixWorld)); byMaterial.set(object.material,geometries)
    if (object.geometry !== cube && object.geometry !== roundedCube) originals.add(object.geometry)
  })
  for (const [material,geometries] of byMaterial) {
    const geometry = mergeGeometries(geometries)
    geometries.forEach(g=>g.dispose())
    if (geometry) scene.add(new T.Mesh(geometry,material))
  }
  originals.forEach(g=>g.dispose())
}
