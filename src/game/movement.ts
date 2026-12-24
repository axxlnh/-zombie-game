import { slide, type Point } from './arena'

type Body = Point & { radius: number }

function firstContact(from: Point,to: Point,radius: number,bodies: readonly Body[]) {
  const vx=to.x-from.x,vz=to.z-from.z,a=vx*vx+vz*vz
  let t=1, body: Body | undefined
  if (a<1e-10) return {t,body}
  for (const other of bodies) {
    const dx=from.x-other.x,dz=from.z-other.z,reach=radius+other.radius+.003
    const c=dx*dx+dz*dz-reach*reach, dot=dx*vx+dz*vz
    if (dot>=-1e-9) continue
    const discriminant=dot*dot-a*c
    if (discriminant<=0) continue
    const hit=c<=0 ? 0 : (-dot-Math.sqrt(discriminant))/a
    if (hit>=0 && hit<t) { t=hit; body=other }
  }
  return {t,body}
}

const between = (from: Point,to: Point,t: number): Point => ({ x:from.x+(to.x-from.x)*t,z:from.z+(to.z-from.z)*t })

export function slidePastBodies(from: Point,dx: number,dz: number,radius: number,bodies: readonly Body[]): Point {
  const end=slide(from,dx,dz,radius)
  const {t,body}=firstContact(from,end,radius,bodies)
  if (!body) return end
  const contact=between(from,end,t)
  const nx=contact.x-body.x,nz=contact.z-body.z,n2=nx*nx+nz*nz
  if (n2<1e-8) return contact
  const vx=end.x-contact.x,vz=end.z-contact.z,into=Math.min(0,(vx*nx+vz*nz)/n2)
  const tangent=slide(contact,vx-into*nx,vz-into*nz,radius)
  return between(contact,tangent,firstContact(contact,tangent,radius,bodies).t)
}
