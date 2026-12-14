import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { type BufferGeometry, BoxGeometry, CircleGeometry, CylinderGeometry, Group, Mesh, MeshBasicMaterial, MeshStandardMaterial, TorusGeometry } from 'three'

// Geometry is shared across street rebuilds. Keep the working surface at wrist height.
const block = new BoxGeometry()
const disc = new CircleGeometry(1,16)
const ring = new TorusGeometry(.35,.037,5,16)
const drum = new CylinderGeometry(1,1,1,12)
const belly = new CylinderGeometry(.36,.26,.29,12)
const neck = new CylinderGeometry(.31,.36,.15,12)
const iron = new MeshStandardMaterial({color:0x524955,roughness:.68})
const steel = new MeshStandardMaterial({color:0xaca3a1,roughness:.48})
const wood = new MeshStandardMaterial({color:0x84452d})
const coal = new MeshBasicMaterial({color:0xed6525})
const brew = new MeshBasicMaterial({color:0x5fc6a5})
const shadow = new MeshBasicMaterial({color:0x160f1c,transparent:true,opacity:.52,depthWrite:false})
export function workshop(smith:boolean) {
  const group=new Group()
  function put(shape:typeof block | typeof drum | typeof ring | typeof disc, material:typeof iron | typeof shadow,
    x:number,y:number,z:number,w=1,h=1,d=1) {
    const part=new Mesh(shape,material)
    part.position.set(x,y,z)
    part.scale.set(w,h,d)
    group.add(part)
    return part
  }
  put(disc,shadow,0,.014,0,.62,.47,1).rotation.x=-Math.PI/2
  if(smith) {
    put(drum,wood,0,.21,0,.32,.42,.32)
    for(const y of [.08,.34]) put(drum,iron,0,y,0,.33,.05,.33)
    put(block,iron,0,.46,0,.57,.09,.42)
    put(block,iron,0,.57,0,.31,.19,.28)
    put(block,iron,.04,.69,0,.67,.15,.33)
    put(block,steel,.04,.78,0,.7,.055,.34)
    for(let i=0;i<5;i++) put(block,i===4?steel:iron,-.33-i*.06,.717+i*.009,0,.065,.13-i*.023,.29-i*.05)
    put(block,coal,.09,.83,0,.36,.04,.065).rotation.y=.35
    group.rotation.y=-.37
  } else {
    put(drum,coal,0,.085,0,.32,.1,.32)
    for(let i=0;i<9;i++) {
      const a=i*Math.PI*2/9
      put(block,i%2?iron:wood,.4*Math.sin(a),.08,.4*Math.cos(a),.26,.15,.16).rotation.y=a
    }
    put(belly,iron,0,.32,0)
    put(neck,iron,0,.54,0)
    put(drum,brew,0,.62,0,.31,.02,.31)
    put(ring,steel,0,.64,0).rotation.x=Math.PI/2
    for(const side of [-1,1]) put(ring,iron,.36*side,.52,0,.28,.24,.55)
    put(block,wood,.15,.8,0,.045,.55,.045).rotation.z=-.4
  }
  // One static draw per finish, even with the small stones and iron bands.
  const batches=new Map<MeshBasicMaterial|MeshStandardMaterial,BufferGeometry[]>()
  for(const child of group.children) {
    const mesh=child as Mesh<BufferGeometry,MeshBasicMaterial|MeshStandardMaterial>
    mesh.updateMatrix()
    const parts=batches.get(mesh.material)??[]
    parts.push(mesh.geometry.clone().applyMatrix4(mesh.matrix))
    batches.set(mesh.material,parts)
  }
  group.clear()
  for(const [finish,parts] of batches) {
    group.add(new Mesh(mergeGeometries(parts),finish))
    for(const part of parts) part.dispose()
  }
  return group
}

export function distillery() {
  const group=workshop(false)
  const foam=new MeshBasicMaterial({color:0xa7f7bd})
  const flecks=Array.from({length:4},()=>{
    const fleck=new Mesh(block,foam)
    group.add(fleck)
    return fleck
  })
  return {group,step(t:number) {
    flecks.forEach((fleck,i)=>{
      const age=(t*.72+i*.25)%1
      fleck.position.set(.16*Math.sin(i*2+age*1.8),.63+age*.47,.12*Math.cos(i*4))
      fleck.scale.setScalar(.047*(1-age))
    })
  }}
}
