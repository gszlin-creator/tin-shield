import { BackSide, Color, DataTexture, MeshToonMaterial, NearestFilter, RedFormat, ShaderMaterial, type MeshToonMaterialParameters } from 'three'
import { RENDER } from './config'

let ramp: DataTexture | null = null

/** The shared light ramp. A few hard steps keep every face a flat band of colour. */
export function toonRamp(): DataTexture {
  if (ramp) return ramp
  const steps = Uint8Array.from(RENDER.toon.steps)
  ramp = new DataTexture(steps, steps.length, 1, RedFormat)
  ramp.minFilter = NearestFilter
  ramp.magFilter = NearestFilter
  ramp.generateMipmaps = false
  ramp.needsUpdate = true
  return ramp
}

export function toonMaterial(params: MeshToonMaterialParameters): MeshToonMaterial {
  return new MeshToonMaterial({ gradientMap: toonRamp(), ...params })
}

/**
 * Shading for the heroes and townsfolk, after the hand-shaded pixel sprites George likes:
 * a four-step ramp, shadows that shift cool and lights that shift warm instead of just
 * going darker, a thin rim of light on the edges facing away from the camera, and (see
 * `outlineMaterial`) a dark outline round the silhouette. The uniforms are shared, so the
 * street can retint the rim and shadows for night.
 */
export const heroShading = {
  rimColor: { value: new Color(RENDER.heroShade.rim) },
  rimStrength: { value: RENDER.heroShade.rimStrength },
  shadowTint: { value: new Color(RENDER.heroShade.shadowTint) },
  lightTint: { value: new Color(RENDER.heroShade.lightTint) },
}

let heroRamp: DataTexture | null = null

export function heroMaterial(params: MeshToonMaterialParameters): MeshToonMaterial {
  if (!heroRamp) {
    const steps = Uint8Array.from(RENDER.heroShade.steps)
    heroRamp = new DataTexture(steps, steps.length, 1, RedFormat)
    heroRamp.minFilter = NearestFilter
    heroRamp.magFilter = NearestFilter
    heroRamp.generateMipmaps = false
    heroRamp.needsUpdate = true
  }
  const material = new MeshToonMaterial({ gradientMap: heroRamp, ...params })
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, heroShading)
    shader.fragmentShader = shader.fragmentShader
      .replace(
        'void main() {',
        'uniform vec3 rimColor; uniform float rimStrength; uniform vec3 shadowTint; uniform vec3 lightTint;\nvoid main() {',
      )
      .replace(
        '#include <opaque_fragment>',
        `{
          float base = max(dot(diffuseColor.rgb, vec3(0.299, 0.587, 0.114)), 0.02);
          float lit = dot(outgoingLight, vec3(0.299, 0.587, 0.114)) / base;
          outgoingLight *= mix(shadowTint, lightTint, smoothstep(0.2, 0.95, lit));
          vec3 viewDir = normalize(vViewPosition);
          float edge = 1.0 - abs(dot(normalize(vNormal), viewDir));
          float rim = step(0.62, edge) * (0.5 + 0.5 * step(0.8, edge));
          outgoingLight += rimColor * rimStrength * rim * diffuseColor.rgb * 2.0;
        }
        #include <opaque_fragment>`,
      )
  }
  material.customProgramCacheKey = () => 'hero-shade'
  return material
}

/**
 * The dark outline: the same mesh drawn again, back faces only, pushed out along
 * smoothed normals (the `outline` attribute) so the corners stay closed.
 */
let outline: ShaderMaterial | null = null
export function outlineMaterial(): ShaderMaterial {
  if (outline) return outline
  outline = new ShaderMaterial({
    side: BackSide,
    uniforms: { color: { value: new Color(RENDER.heroShade.outline) }, width: { value: RENDER.heroShade.outlineWidth } },
    vertexShader: `attribute vec3 outline; uniform float width;
      void main() {
        vec4 world = modelMatrix * vec4(position, 1.0);
        vec3 n = normalize(mat3(modelMatrix) * outline);
        // Keep the line about the same thickness at any distance.
        float d = length(cameraPosition - world.xyz);
        world.xyz += n * width * clamp(d / 12.0, 0.6, 1.6);
        gl_Position = projectionMatrix * viewMatrix * world;
      }`,
    fragmentShader: 'uniform vec3 color; void main() { gl_FragColor = vec4(color, 1.0); }',
  })
  return outline
}
