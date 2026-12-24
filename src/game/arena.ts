export type Point = { x: number; z: number }
export const LIMIT = { x: 23, z: 17.15 }
export const FOUNTAIN = { x: .85, z: -7.45, radius: 2.26 }

export const CARS = [
  [-10.9, .6, .66, 'night', false], [10.8, 1.3, -.77, 'blue', true],
  [-10.5, -11.55, .97, 'red', false], [8.6, -12.9, -1.24, 'gold', false], [17.6, 7.3, .31, 'green', false],
  [-18.9, -2.25, -.66, 'blue', false], [18.15, -8.3, 1.1, 'red', false],
] as const
export const BARRIERS = [[-7.65,7.5,-.3],[6.5,9.4,.37],[7.8,-6.6,-.55],[-14,-7.15,1.1],[-4.75,-12.85,.59],[13.8,-4.6,1.05],[17.1,2.2,1.13],[-4.95,13.7,.07],[-17.8,9.75,.3],[12.1,13.5,-.4]] as const
export const CRATES = [[-6.8,-3.5,1.08,.28],[3.88,4.77,.95,-.42],[9.3,5.5,.93,.34],[-14.3,6.45,1.18,-.8],[8.9,10.9,1.09,-.42],[13,-10.9,1.17,.5],[-16.2,-9.1,1.11,.9],[-19.95,2.9,.96,.21],[3.5,14.15,.72,.3],[-11.1,12.1,1.05,.25]] as const
export const LAMPS = [[-6.7,-8.4,.35],[7.55,-8.8,2.65],[-4.75,4.95,.3],[11.3,7.7,2.5],[-15.5,3.8,0],[-15.9,-12.2,0],[15.9,-12.1,3.1],[1.6,12.7,3.04],[-19,10.9,.33],[20.1,.75,2.54]] as const

type Circle = { x: number; z: number; radius: number }
type Box = { x: number; z: number; hw: number; hd: number; cos: number; sin: number }
const box = (x: number,z: number,w: number,d: number,a: number): Box => ({ x,z,hw:w/2,hd:d/2,cos:Math.cos(a),sin:Math.sin(a) })
const circles: Circle[] = [FOUNTAIN,...LAMPS.map(([x,z])=>({ x,z,radius:.17 }))]
const boxes: Box[] = [
  ...CARS.map(([x,z,a])=>box(x,z,1.78,3.42,a)),
  ...BARRIERS.map(([x,z,a])=>box(x,z,2.68,.47,a)),
  ...CRATES.map(([x,z,s,a])=>box(x,z,s,s,a)),
]

function hitsBox(a: Point,b: Point,ob: Box,pad: number) {
  const ax=a.x-ob.x,az=a.z-ob.z,bx=b.x-ob.x,bz=b.z-ob.z
  const x=ob.cos*ax-ob.sin*az,z=ob.sin*ax+ob.cos*az
  const u=ob.cos*bx-ob.sin*bz,v=ob.sin*bx+ob.cos*bz
  const w=ob.hw+pad,d=ob.hd+pad
  if (Math.min(x,u)>w || Math.max(x,u)<-w || Math.min(z,v)>d || Math.max(z,v)<-d) return false
  const dx=u-x,dz=v-z
  let enter=0,exit=1
  if (dx !== 0) { const i=(-w-x)/dx,j=(w-x)/dx; enter=Math.max(enter,Math.min(i,j)); exit=Math.min(exit,Math.max(i,j)) }
  if (dz !== 0) { const i=(-d-z)/dz,j=(d-z)/dz; enter=Math.max(enter,Math.min(i,j)); exit=Math.min(exit,Math.max(i,j)) }
  return enter<=exit
}

export function clearPath(a: Point,b: Point,pad: number) {
  const dx=b.x-a.x,dz=b.z-a.z,length=dx*dx+dz*dz
  for (const ob of circles) {
    const x=ob.x-a.x,z=ob.z-a.z,r=ob.radius+pad
    const t=length ? Math.max(0,Math.min(1,(x*dx+z*dz)/length)) : 0
    if ((x-dx*t)**2+(z-dz*t)**2<r*r) return false
  }
  for (const ob of boxes) if (hitsBox(a,b,ob,pad)) return false
  return true
}

export function fits(p: Point,r: number) {
  return Math.abs(p.x)<=LIMIT.x-r && Math.abs(p.z)<=LIMIT.z-r && clearPath(p,p,r)
}

export function slide(p: Point,dx: number,dz: number,r: number): Point {
  if (!dx && !dz) return p
  const x=Math.max(-LIMIT.x+r,Math.min(LIMIT.x-r,p.x+dx)),z=Math.max(-LIMIT.z+r,Math.min(LIMIT.z-r,p.z+dz))
  const both={x,z}; if (clearPath(p,both,r)) return both
  const axes=[{ x,z:p.z },{ x:p.x,z }]
  if (Math.abs(dz)>Math.abs(dx)) axes.reverse()
  return axes.find(next=>clearPath(p,next,r)) ?? p
}

const CELL=.78, COLS=Math.floor(LIMIT.x*2/CELL), ROWS=Math.floor(LIMIT.z*2/CELL)
const LEFT=-(COLS-1)*CELL/2, TOP=-(ROWS-1)*CELL/2
const coords=(index:number): Point=>({ x:LEFT+(index%COLS)*CELL,z:TOP+Math.floor(index/COLS)*CELL })
const cellOf=(p:Point)=>({ x:Math.max(0,Math.min(COLS-1,Math.round((p.x-LEFT)/CELL))),z:Math.max(0,Math.min(ROWS-1,Math.round((p.z-TOP)/CELL))) })
const STEPS=[[-1,0],[1,0],[0,-1],[0,1],[-1,-1],[1,-1],[-1,1],[1,1]]
const built=new Map<number,{ points: Point[]; edges: number[][]; allowed: Uint8Array }>()

function graph(radius: number) {
  const previous=built.get(radius); if (previous) return previous
  const points=Array.from({length:COLS*ROWS},(_,i)=>coords(i))
  const allowed=Uint8Array.from(points,p=>Number(fits(p,radius)))
  const edges=points.map((p,i)=>{
    if (!allowed[i]) return []
    const x=i%COLS,z=Math.floor(i/COLS),neighbors:number[]=[]
    for (const [dx,dz] of STEPS) {
      const nx=x+dx,nz=z+dz,to=nz*COLS+nx
      if (nx<0 || nx>=COLS || nz<0 || nz>=ROWS || !allowed[to]) continue
      if (dx && dz && (!allowed[i+dx] || !allowed[i+dz*COLS])) continue
      if (clearPath(p,points[to],radius)) neighbors.push(to)
    }
    return neighbors
  })
  const data={points,edges,allowed}; built.set(radius,data); return data
}

export class Routes {
  private grid: ReturnType<typeof graph> | null = null
  private readonly cost=new Int16Array(COLS*ROWS)
  private readonly queue=new Uint16Array(COLS*ROWS)
  private root=-1
  private x=Infinity
  private z=Infinity
  constructor(private readonly radius:number) {}

  target(p: Point) {
    if ((this.x-p.x)**2+(this.z-p.z)**2<.37**2) return
    this.x=p.x; this.z=p.z
    this.grid ??= graph(this.radius)
    const root=this.best(p,3,false,.34)
    if (root<0 || root===this.root) return
    this.root=root; this.cost.fill(-1); this.cost[root]=0; this.queue[0]=root
    let read=0,write=1
    while (read<write) {
      const i=this.queue[read++],next=this.cost[i]+1
      for (const j of this.grid.edges[i]) if (this.cost[j]<0) { this.cost[j]=next; this.queue[write++]=j }
    }
  }

  waypoint(p: Point,radius: number) {
    if (!this.grid || this.root<0) return null
    const next=this.best(p,3,true,radius)
    return next>=0 ? this.grid.points[next] : null
  }

  private best(p: Point,range:number,useCost:boolean,radius:number) {
    const { points,allowed }=this.grid!, cell=cellOf(p)
    let score=Infinity,nearest=-1
    for(let z=Math.max(0,cell.z-range);z<=Math.min(ROWS-1,cell.z+range);z++) for(let x=Math.max(0,cell.x-range);x<=Math.min(COLS-1,cell.x+range);x++) {
      const id=z*COLS+x
      if (!allowed[id] || (useCost && this.cost[id]<0)) continue
      const distance=Math.hypot(p.x-points[id].x,p.z-points[id].z)
      if (useCost && distance<.18) continue
      // Prefer reachable nodes farther down the route without getting too close to a corner.
      const value=useCost ? this.cost[id]+distance*.82 : distance
      if (value>=score || !clearPath(p,points[id],radius)) continue
      score=value; nearest=id
    }
    return nearest
  }
}
