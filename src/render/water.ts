import { hd } from './kesh/art'
import { Color, Mesh, PlaneGeometry, ShaderMaterial } from 'three'
import { RENDER } from './config'

export interface Water {
  mesh: Mesh
  /** `seconds` is any running clock. `night` dims the water and warms its glints. */
  step(seconds: number, night: boolean, frozen: boolean): void
}

/**
 * A water surface. One plane with a shader: flow lines drift downstream (+z,
 * towards the viewer) on a voxel-sized grid, foam gathers at the banks, and
 * glints flicker. No lighting, so it costs almost nothing.
 */
export function createWater(width: number, length: number, x: number, y: number, z: number, surface: 'flat' | 'fall' | 'mill' = 'flat'): Water {
  const spec = RENDER.water
  const cascade = surface==='fall'
  const geo = new PlaneGeometry(width, length)
  if (!cascade) geo.rotateX(-Math.PI / 2)
  const material = new ShaderMaterial({
    defines: hd ? { KESH: 1, CASCADE: cascade ? 1 : 0 } : {},
    uniforms: {
      time: { value: 0 },
      light: { value: 1 },
      deep: { value: new Color(spec.deep) },
      shallow: { value: new Color(spec.shallow) },
      foam: { value: new Color(spec.foam) },
      glint: { value: new Color(spec.glint) },
      ice: { value: 0 },
    },
    vertexShader: /* glsl */ `
      varying vec2 vWorld;
      varying float vAcross;
      void main() {
        vec4 world = modelMatrix * vec4(position, 1.0);
        #if CASCADE
          vWorld = world.xy;
        #else
          vWorld = world.xz;
        #endif
        vAcross = uv.x;
        gl_Position = projectionMatrix * viewMatrix * world;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float time;
      uniform float light;
      uniform float ice;
      uniform vec3 deep;
      uniform vec3 shallow;
      uniform vec3 foam;
      uniform vec3 glint;
      varying vec2 vWorld;
      varying float vAcross;
      float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      void main() {
        // Snap to a voxel grid so the water reads as blocks, like everything else.
        vec2 cell = floor(vWorld / ${spec.cell.toFixed(3)});
        float across = abs(vAcross - 0.5) * 2.0;
        vec3 color = mix(deep, shallow, across * 0.7);
        // Flow lines: stripes drifting downstream, broken up per row.
        float row = cell.x;
        float flow = fract(-cell.y * 0.11 + hash(vec2(row, 3.0)) - time * ${spec.speed.toFixed(3)} * (0.8 + hash(vec2(row, 7.0)) * 0.4));
        float streak = step(0.86, flow) * (1.0 - ice);
        color = mix(color, shallow * 1.25, streak * 0.6);
        // Foam where the water meets the stone.
        float edge = step(0.78, across + hash(cell + floor(time * 3.0)) * 0.12);
        color = mix(color, foam, edge * 0.55 * (1.0 - ice));
        // Glints that blink in and out.
        float g = hash(cell + floor(time * ${spec.glintRate.toFixed(2)}));
        color += glint * step(0.985, g) * (1.0 - ice);
        #ifdef KESH
          vec2 p = floor(vWorld * ${RENDER.kesh.environmentPixels.toFixed(1)});
        #endif
        #if CASCADE
          float h=(p.y+.5)/${RENDER.kesh.environmentPixels.toFixed(1)}-(${y.toFixed(3)});
          float strands=hash(vec2(p.x,1.));
          float surge=.5+.5*sin(h*10.+time*6.+strands*5.);
          float froth=smoothstep(.38,.62,abs(h)+.13*surge);
          color=mix(vec3(.018,.083,.135),vec3(.095,.32,.35),strands*.56+surge*.44);
          color+=vec3(.32,.48,.46)*froth*(.45+.55*strands);
        #elif defined(KESH)
          float ripple = sin(p.y*.83 + time*3.)*.11 + sin(p.y*.32 - time*2.)*.15;
          float wave = hash(vec2(floor(p.x*.21 + ripple),p.y)) + .16*sin(p.y + time*2.);
          float lantern = abs(fract((vWorld.x + ripple)*.39) - .5);
          float glimmer = (1. - smoothstep(.01,.16,lantern)) * smoothstep(.55,1.04,wave);
          color = mix(vec3(.006,.042,.081),vec3(.035,.235,.26),smoothstep(.06,1.1,wave));
          color += vec3(.14,.28,.35) * smoothstep(.98,1.14,wave);
          color += vec3(2.2,.86,.17) * glimmer * (.7 + .3*cos(vWorld.y*1.3));
          ${surface==='mill'?`
            // Disturb the water at the two intersections of rim and surface.
            float reach=sqrt(${(RENDER.canal.wheelDepth*(2*RENDER.canal.wheelRadius-RENDER.canal.wheelDepth)).toFixed(4)});
            vec2 local=(p+.5)/${RENDER.kesh.environmentPixels.toFixed(1)}-vec2(${x.toFixed(3)},${RENDER.canal.wheelZ.toFixed(3)});
            float pulse=sin(time*${(RENDER.canal.wheelSpin*RENDER.canal.paddles).toFixed(2)}-local.y*9.);
            float churn=1.-smoothstep(.08,.43,abs(abs(local.y)-reach)+.066*pulse);
            churn*=1.-smoothstep(${(RENDER.canal.wheelWidth/2).toFixed(3)},.68,abs(local.x));
            color=mix(color,vec3(.35,.61,.64),churn*(.38+.54*wave));
          `:''}
        #endif
        color = mix(color, vec3(0.82, 0.88, 0.95), ice);
        gl_FragColor = vec4(color * light, 1.0);
      }
    `,
  })
  const mesh = new Mesh(geo, material)
  mesh.position.set(x, y, z)
  mesh.frustumCulled = false
  return {
    mesh,
    step(seconds, night, frozen) {
      material.uniforms.time.value = frozen ? 0 : seconds
      material.uniforms.light.value = night ? spec.nightLight : 1
      material.uniforms.ice.value = frozen ? 1 : 0
      ;(material.uniforms.glint.value as Color).setHex(night ? spec.nightGlint : spec.glint)
    },
  }
}
