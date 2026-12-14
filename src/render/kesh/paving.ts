import { banks, levelAt, steps } from './route'
import { CANAL } from '../buildings'
import { RENDER } from '../config'
import { BufferGeometry, Float32BufferAttribute, Group, Mesh, MeshStandardMaterial } from 'three'
import { besideCanal } from '../canal'
import { streetBounds } from '../edges'
import { pitRect } from '../layout'
import { art } from './art'

const surfaces = new Map<string, Group>()

/** Atlas pavers stop at both canal banks and wrap around the open stair. */
export function paving(wet: boolean, snow: boolean) {
  const key = snow ? 'snow' : wet ? 'rain' : 'dry'
  const cached = surfaces.get(key)
  if (cached) return cached.clone()
  const group = new Group()
  const mat = new MeshStandardMaterial({
    map: art('materials'), color: snow ? 0xe1edff : wet ? 0xa7b3d9 : 0xfff1de,
    roughness: wet && !snow ? .31 : .89, metalness: wet && !snow ? .18 : 0,
  })
  mat.customProgramCacheKey = () => 'kesh-road-' + key
  mat.onBeforeCompile = shader => {
    shader.fragmentShader = shader.fragmentShader.replace('#include <map_fragment>', `
      vec2 grid = vec2(2.35,2.12)*${RENDER.kesh.environmentPixels.toFixed(1)};
      vec2 cell = fract((floor(vMapUv*grid)+.5)/grid);
      vec2 tile = vec2(.504) + cell * .492;
      vec3 sett = textureGrad(map,tile,vec2(.492/grid.x,0.),vec2(0.,.492/grid.y)).rgb;
      float variation = .88 + .12 * sin(vMapUv.x * 4.8 + vMapUv.y * 3.);
      float value = dot(sett,vec3(.29,.58,.13));
      vec3 cool = value * vec3(.9,.93,1.17);
      diffuseColor.rgb *= (mix(cool,sett,.33) * 1.65 + vec3(.014,.018,.035)) * variation;
      ${snow ? 'diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.74,.8,.92), smoothstep(.025,.22,sett.r));' : ''}
    `)
  }
  // Duplicate vertices at each break so the treads have flat normals.
  // World-space UVs keep the same stone scale across the landings.
  function patch(a:number, b:number, z0:number, z1:number, surface=mat) {
    if (a >= b || z0 >= z1) return
    const road = surface !== mat
    const positions:number[] = [], uv:number[] = [], indices:number[] = []
    const cuts = steps.filter(s=>s.x>a && s.x<b).map(s=>s.x)
    let start = a
    for (const end of [...cuts,b]) {
      const y = levelAt((start+end)/2)+RENDER.kesh.pavingY+(road ? .016 : 0)
      for (let i=0;i<=1;i++) {
        const x = start+(end-start)*i
        const k = positions.length/3
        const shift = road ? RENDER.yard.laneZ : 0
        for (const z of [z0+shift,z1+shift]) {
          positions.push(x,y,z)
          uv.push(x/2.35,-z/2.12)
        }
        if (i===0) indices.push(k,k+1,k+2,k+2,k+1,k+3)
      }
      start = end
    }
    const geom = new BufferGeometry()
    geom.setAttribute('position',new Float32BufferAttribute(positions,3))
    geom.setAttribute('uv',new Float32BufferAttribute(uv,2))
    geom.setIndex(indices)
    geom.computeVertexNormals()
    const mesh = new Mesh(geom,surface)
    mesh.receiveShadow = true
    group.add(mesh)
  }
  function band(a: number,b: number,z0: number,z1: number) {
    if (a < banks[1] && b > banks[0]) {
      if (a < banks[0]) band(a,banks[0],z0,z1)
      if (b > banks[1]) band(banks[1],b,z0,z1)
      return
    }
    const r = RENDER.kesh.basin
    const mid = (CANAL.x0+CANAL.x1)/2
    if (b <= mid-r.half || a >= mid+r.half) return patch(a,b,z0,z1)
    patch(a,b,z0,r.near)
    patch(a,mid-r.half,r.near,r.far)
    patch(mid+r.half,b,r.near,r.far)
    patch(a,b,r.far,z1)
  }
  const { left, right } = streetBounds()
  const depth = RENDER.edges.reach
  // Both channels start at spillways. The paving continues behind them all
  // the way to the painted city, including the mill's two bank margins.
  patch(CANAL.x0-.3,CANAL.x1+.3,-13,RENDER.canal.far)
  patch(banks[0],banks[1],-13,RENDER.canal.far)
  patch(left-RENDER.edges.reach,left,-13,19.8)
  patch(right,right+depth,-13,19.8)
  const pit = pitRect()
  for (const [a,b] of besideCanal(left,right)) {
    if (b <= pit.x0 || a >= pit.x1) band(a,b,-13,19.8)
    else {
      band(a,pit.x0,-13,19.8)
      band(pit.x1,b,-13,19.8)
      band(pit.x0,pit.x1,-13,pit.z0)
      band(pit.x0,pit.x1,pit.z1,19.8)
    }
  }
  // A separate ribbon carries the wear of foot traffic across the terraces.
  const road = mat.clone()
  road.color.multiplyScalar(1.44)
  road.onBeforeCompile = mat.onBeforeCompile
  road.customProgramCacheKey = mat.customProgramCacheKey
  const half = RENDER.terraces.width/2
  for (const [a,b] of [[left-RENDER.edges.reach,CANAL.x0],[CANAL.x1,banks[0]],[banks[1],right+depth]]) {
    patch(a,b,-half,half,road)
  }
  surfaces.set(key,group)
  return group.clone()
}
