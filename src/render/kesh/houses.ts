import { AdditiveBlending, Group, Mesh, MeshBasicMaterial, PlaneGeometry } from 'three'
import type { BuildingId } from '../../data/buildings'
import { RENDER } from '../config'
import { facade, streetTime, twilight } from './art'

const heights:Record<BuildingId,number> = {
  guild:7.6, tavern:5.87, alchemist:6.45, forge:5.42,
  shrine:8.04, market:5.1, gate:5.44,
}
const panel=new PlaneGeometry(1,1)
const shade=new MeshBasicMaterial({color:0x1b1024,transparent:true,opacity:.82,depthWrite:false})
shade.onBeforeCompile=shader=>{
  shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>', `
    vec2 edge=abs(vUv-.5)*2.;
    diffuseColor.a*=(1.-smoothstep(.62,1.,edge.x))*(1.-smoothstep(.04,1.,edge.y));
  `)
}
Object.assign(shade,{defines:{USE_UV:''}})
// Shared soft spill for painted doors. Only the ground receives this wash.
const spill=new MeshBasicMaterial({color:0xff9b49,transparent:true,blending:AdditiveBlending,depthWrite:false})
Object.assign(spill,{defines:{USE_UV:''}})
spill.onBeforeCompile=shader=>{
  shader.uniforms.dusk=twilight
  shader.fragmentShader='uniform float dusk;\n'+shader.fragmentShader.replace('#include <map_fragment>', `
    vec2 p=(vUv-.5)*2.;
    float pool=max(0.,1.-dot(p,p));
    diffuseColor.a*=pool*pool*(.056+.32*dusk);
  `)
}
const smoke = new MeshBasicMaterial({transparent:true, depthWrite:false, toneMapped:false})
smoke.onBeforeCompile = shader => {
  shader.uniforms.clockTime=streetTime
  shader.fragmentShader='varying vec2 plumeUV; uniform float clockTime;\n'+shader.fragmentShader.replace('#include <map_fragment>',`
    vec2 p=floor(plumeUV*36.)/36.;
    float alpha=0.;
    for(int i=0;i<5;i++) {
      float life=fract(clockTime*.27+float(i)*.2);
      vec2 drift=vec2(.25+life*.42+sin(life*9.)*.047,life);
      alpha+=max(0.,1.-length(p-drift)/(.075+life*.17))*(1.-life);
    }
    diffuseColor=vec4(.89,.69,.56,alpha*.52);
  `)
  shader.vertexShader='varying vec2 plumeUV;\n'+shader.vertexShader.replace('#include <uv_vertex>', '#include <uv_vertex>\nplumeUV=uv;')
}

export function house(id:BuildingId,level:number,width:number) {
  const group=new Group()
  const height=heights[id]*(1+.028*(level-1))
  const front=id==='gate'?RENDER.stair.modelFront:
    RENDER.yard.setBack+(id==='guild'?RENDER.terraces.guildLip-.08:.18)
  const anchor = id === 'guild' ? .39 : .5
  const face=facade(id,height,anchor)
  const mid=width/2
  group.position.set(mid,0,front)
  group.add(face.root)
  const shadow=new Mesh(panel,shade)
  shadow.raycast=()=>{}
  shadow.rotation.x=-Math.PI/2
  shadow.position.set(0,.006,-.12)
  shadow.scale.set(width*1.3,2.1,1)
  group.add(shadow)
  if (id!=='gate' && id!=='guild') {
    const pool=new Mesh(panel,spill)
    pool.rotation.x=-Math.PI/2
    pool.position.set(0,.026,1.12)
    pool.scale.set(width*.94,3.84,1)
    pool.raycast=()=>{}
    group.add(pool)
  }
  // Use the same local axes as the windows, including during upgrades.
  const chimney:Partial<Record<BuildingId,number[]>> = {guild:[.64,.95],tavern:[.71,.96],market:[.23,.91],forge:[.47,.83],alchemist:[.67,.85]}
  const vent=chimney[id]
  if (vent) {
    const [x,y]=vent
    const plume=new Mesh(panel,smoke)
    plume.position.set((x-anchor)*face.width+.525,(y-face.base)*height+1.25,.01)
    plume.scale.set(2.1,2.5,1)
    plume.raycast=()=>{}
    group.add(plume)
  }
  return group
}
