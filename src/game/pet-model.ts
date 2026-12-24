import * as T from 'three'
import type { Pet, PetTrail } from './pets'
import { block, flat, softBlock, surface } from './world'

const palettes = { dog:['#db9c67','#fff0d1','#a36a53','#f68991'], cat:['#61577f','#d0b6e8','#4d4166','#91ffce'], rabbit:['#a5dac9','#ecfff6','#6aaba5','#ff9bbd'], bat:['#68519a','#cbb1ff','#382956','#f69ae2'], raccoon:['#8796ae','#e0e5ed','#343a56','#ffc77d'], crow:['#283349','#51698f','#181f34','#96deff'] } as const

export function makePetModel(kind: Pet, halo: T.Texture) {
  const actor=new T.Group(), rig=new T.Group(), head=new T.Group(), tail=new T.Group()
  actor.name=`pet-${kind}`; actor.add(rig); rig.add(head,tail)
  const crow=kind==='crow', flying=kind==='bat'||crow, hopping=kind==='rabbit', puppy=kind==='dog', kitten=kind==='cat'
  const [base,accent,shadow,detail]=palettes[kind]
  const fur=surface(base), tip=surface(accent), dark=surface(shadow), trim=surface(detail,'#4b254e'), ink=surface('#261936'), light=surface('#fff4d9','#805d56')
  const shade=new T.MeshBasicMaterial({map:halo,color:'#130a26',transparent:true,opacity:flying ? .44 : .66,depthWrite:false})
  flat(actor,shade,0,0,1.82,flying ? 1.25 : 1.62,.04)

  const legs: T.Group[] = [], wings: T.Group[] = []
  if (crow) {
    softBlock(rig,fur,0,.27,-.09,.45,.39,.68)
    head.position.set(0,.52,.17)
    softBlock(head,dark,0,-.11,.36,.17,.14,.37).rotation.x=.14
    block(head,tip,0,-.055,.421,.139,.035,.25)
    for (const side of [-1,1]) {
      softBlock(tail,dark,side*.095,.185,-.48,.16,.083,.43).rotation.y=-side*.18
      const wing=new T.Group(); wings.push(wing); wing.position.set(side*.19,.32,-.07); rig.add(wing)
      softBlock(wing,tip,side*.22,0,0,.55,.11,.38).rotation.y=side*.22
      for (let i=0;i<4;i++) softBlock(wing,dark,side*(.32+i*.13),-.024,-.19-i*.018,.16,.08,.48-i*.06).rotation.y=side*.35
    }
  } else if (flying) {
    softBlock(rig,fur,0,.29,-.04,.47,.49,.43)
    softBlock(rig,tip,0,.253,.168,.29,.32,.069)
    head.position.set(0,.57,.079)
    const wingMat=surface('#b36ec1'); wingMat.side=T.DoubleSide
    for (const side of [-1,1]) {
      const wing=new T.Group(); wings.push(wing); wing.position.set(side*.21,.34,.001); rig.add(wing)
      const sheet=new T.Shape(); sheet.moveTo(0,0); sheet.lineTo(side*.25,.28); sheet.lineTo(side*.78,.31)
      sheet.lineTo(side*.62,-.055); sheet.lineTo(side*.49,.015); sheet.lineTo(side*.4,-.17)
      sheet.lineTo(side*.23,-.097); sheet.lineTo(side*.13,-.2); sheet.closePath()
      const membrane=new T.Mesh(new T.ShapeGeometry(sheet),wingMat); membrane.rotation.x=-.49; wing.add(membrane)
      block(wing,dark,side*.32,.18,-.09,.61,.039,.055).rotation.z=side*.32
      block(wing,dark,side*.37,.072,-.031,.049,.29,.048).rotation.z=side*.61
      softBlock(head,fur,side*.2,.241,-.028,.128,.29,.126).rotation.z=-side*.25
      softBlock(head,trim,side*.207,.255,.034,.068,.194,.029).rotation.z=-side*.25
      block(head,light,side*.068,-.128,.301,.04,.086,.033)
    }
  } else {
    softBlock(rig,fur,0,.37,-.056,hopping ? .58 : .54,.50,.76)
    softBlock(rig,tip,0,.355,.176,.31,.34,.39)
    head.position.set(0,hopping ? .62 : .588,.285)
    for (const z of [-.305,.197]) for (const side of [-1,1]) {
      const leg=new T.Group(); legs.push(leg); leg.position.set(side*.18,.26,z); rig.add(leg)
      softBlock(leg,fur,0,-.095,0,.177,.226,.192)
      softBlock(leg,tip,0,-.188,.049,.193,.139,.255)
    }
    for (const side of [-1,1]) {
      const height=hopping ? .46 : puppy ? .285 : .21, x=side*(hopping ? .122 : .235), y=hopping ? .325 : puppy ? .077 : .214
      softBlock(head,puppy ? dark : fur,x,y,-.009,hopping ? .142 : .154,height,.165).rotation.z=side*(puppy ? .29 : -.23)
      if (!puppy) softBlock(head,trim,x,y+.03,.075,.075,height*.65,.031).rotation.z=-side*.23
    }
    tail.position.set(0,.43,-.392)
    if (hopping) softBlock(tail,tip,0,-.01,-.088,.239,.205,.237)
    else {
      const length=kitten ? .48 : puppy ? .34 : .53
      softBlock(tail,fur,0,.035,-length*.45,kitten ? .125 : .231,.157,length).rotation.x=kitten ? .74 : .28
      if (kitten) softBlock(tail,tip,0,.225,-.347,.14,.112,.152)
      if (kind==='raccoon') for (const z of [-.15,-.325,-.49]) softBlock(tail,dark,0,.053-z*.19,z,.233,.16,.096).rotation.x=.28
      if (puppy) softBlock(tail,tip,0,.11,-.315,.216,.135,.117).rotation.x=.28
    }
    if (puppy) {
      softBlock(rig,trim,0,.454,.296,.52,.116,.143)
      block(rig,trim,0,.364,.41,.152,.155,.057).rotation.z=Math.PI/4
    }
  }
  softBlock(head,fur,0,0,0,.55,.41,.51)
  if (!flying) softBlock(head,tip,0,-.094,.238,puppy ? .328 : .236,.164,.186)
  for (const side of [-1,1]) {
    if (kind==='raccoon') softBlock(head,dark,side*.136,.019,.243,.238,.146,.086).rotation.z=-side*.235
    softBlock(head,kitten || crow ? trim : ink,side*.139,.038,.264,.086,.105,.048)
    block(head,light,side*.139-.015,.061,.291,.026,.028,.016)
    if (hopping) softBlock(head,trim,side*.169,-.064,.261,.071,.037,.026)
  }
  if (!crow) softBlock(head,hopping ? trim : ink,0,-.06,flying ? .257 : .34,.083,.062,.062)
  rig.scale.setScalar(flying ? 1.13 : 1.3)

  return { actor, draw(trail: PetTrail,time: number,reduced: boolean) {
    actor.position.set(trail.point.x,0,trail.point.z); actor.rotation.y=trail.angle
    const stride=reduced ? 0 : Math.sin(trail.stride)*trail.pace
    rig.position.y=flying ? (crow ? 1.76 : 1.43)+Math.sin(time*4.5)*.12 : hopping ? Math.abs(stride)*.24 : Math.abs(stride)*.062
    for (let i=0;i<legs.length;i++) legs[i].rotation.x=stride*(i===0 || i===3 ? .64 : -.64)
    tail.rotation.y=reduced ? 0 : Math.sin(time*5.5)*(puppy ? .37 : .14)
    for (let i=0;i<wings.length;i++) wings[i].rotation.z=(i===0 ? 1 : -1) * (.16 + Math.sin(time*11)*.36)
  } }
}
