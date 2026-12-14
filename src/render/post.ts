import {
  DepthTexture,
  Matrix4,
  HalfFloatType,
  LinearFilter,
  Mesh,
  OrthographicCamera,
  PlaneGeometry,
  Scene,
  ShaderMaterial,
  Color,
  UnsignedByteType,
  Raycaster,
  Vector2,
  Vector3,
  WebGLRenderer,
  WebGLRenderTarget,
  type Camera,
  type Scene as ThreeScene,
  type TextureDataType,
} from 'three'
import { RENDER, type Look } from './config'

/**
 * HD-2D finish. The scene is drawn into a linear HDR target. A quarter-size
 * copy supplies bloom and distant softness. The half-size copy softens
 * objects in front of the local walking lane without lifting shadows.
 * Tone mapping and sRGB happen once, at the end.
 */
export class PostPass {
  look: Look
  private readonly full: WebGLRenderTarget
  private readonly half: WebGLRenderTarget
  private readonly blurA: WebGLRenderTarget
  private readonly blurB: WebGLRenderTarget
  private readonly quad: Mesh
  private readonly postScene = new Scene()
  private readonly postCam = new OrthographicCamera(-1, 1, 1, -1, 0, 1)
  private readonly down = copyMaterial()
  private readonly blur = blurMaterial()
  private readonly composite = compositeMaterial()
  private active = true
  private checked = false
  private type: TextureDataType = HalfFloatType
  private note = ''
  private focal = 20
  private readonly ray = new Raycaster()
  private readonly focusNdc = new Vector2()
  private readonly point = new Vector3()

  constructor(private readonly renderer: WebGLRenderer, look: Look) {
    this.look = look
    this.full = target(this.type, true)
    this.half = target(this.type, false)
    this.blurA = target(this.type, false)
    this.blurB = target(this.type, false)
    this.quad = new Mesh(new PlaneGeometry(2, 2), this.composite)
    this.quad.frustumCulled = false
    this.postScene.add(this.quad)
    this.apply()
  }

  setLook(look: Look): void {
    this.look = look
    this.apply()
  }

  resize(width: number, height: number): void {
    const w = Math.max(2, width)
    const h = Math.max(2, height)
    const qw = Math.max(2, Math.floor(w / RENDER.post.downscale))
    const qh = Math.max(2, Math.floor(h / RENDER.post.downscale))
    try {
      this.full.setSize(w, h)
      this.half.setSize(Math.max(2, Math.floor(w / 2)), Math.max(2, Math.floor(h / 2)))
      this.blurA.setSize(qw, qh)
      this.blurB.setSize(qw, qh)
      this.blur.uniforms.texel.value.set(1 / qw, 1 / qh)
      this.down.uniforms.texel.value.set(1 / w, 1 / h)
      this.checked = false
      this.active = true
    } catch {
      this.active = false
      this.note = 'off · render target failed, scene drawn direct'
    }
    this.apply()
  }

  report(): string {
    const tier = this.look === 'full' ? 'Detail' : 'Simple'
    const hdr = this.type === HalfFloatType ? 'HDR' : '8-bit'
    return this.active ? `${tier} · on · ${this.note || (this.look === 'full' ? 'depth fade and bloom' : 'bloom')} · ${hdr}` : `${tier} · ${this.note}`
  }

  render(scene: ThreeScene, camera: Camera, glideBlur = 0, surfaceY = 0): void {
    const r = this.renderer
    if (!this.active) {
      r.setRenderTarget(null)
      r.render(scene, camera)
      return
    }
    r.setRenderTarget(this.full)
    r.render(scene, camera)
    if (!this.confirm()) {
      r.setRenderTarget(null)
      r.render(scene, camera)
      return
    }
    // Full -> half -> quarter, each a four-tap box, so small lights do not flicker.
    this.pass(this.down, { src: this.full.texture }, this.half, 1 / this.full.width, 1 / this.full.height)
    this.pass(this.down, { src: this.half.texture }, this.blurA, 1 / this.half.width, 1 / this.half.height)
    for (let i = 0; i < RENDER.post.blurPasses; i++) {
      this.pass(this.blur, { src: this.blurA.texture, dir: new Vector2(1, 0) }, this.blurB)
      this.pass(this.blur, { src: this.blurB.texture, dir: new Vector2(0, 1) }, this.blurA)
    }
    const u = this.composite.uniforms
    u.glideBlur.value = glideBlur
    u.base.value = this.full.texture
    u.mid.value = this.half.texture
    u.soft.value = this.blurA.texture
    u.depth.value = this.full.depthTexture
    if (camera instanceof OrthographicCamera) {
      u.clip.value.set(camera.near, camera.far)
      u.focal.value = this.focalDistance(camera, surfaceY)
      u.toWorld.value.multiplyMatrices(camera.matrixWorld, camera.projectionMatrixInverse)
    }
    this.quad.material = this.composite
    r.setRenderTarget(null)
    r.render(this.postScene, this.postCam)
  }

  /** View-space distance to the local road plane along the focus line. Constant while the camera pans sideways. */
  private focalDistance(camera: OrthographicCamera, surfaceY: number): number {
    camera.updateMatrixWorld()
    this.ray.setFromCamera(this.focusNdc.set(0, RENDER.post.focusY * 2 - 1), camera)
    const dir = this.ray.ray.direction
    const t = dir.y < -1e-4 ? (surfaceY - this.ray.ray.origin.y) / dir.y : 0
    if (t <= 0) return this.focal
    this.point.copy(this.ray.ray.origin).addScaledVector(dir, t)
    this.focal = Math.max(camera.near, -this.point.applyMatrix4(camera.matrixWorldInverse).z)
    return this.focal
  }

  dispose(): void {
    this.quad.geometry.dispose()
    for (const material of [this.composite, this.blur, this.down]) material.dispose()
    for (const t of [this.full, this.half, this.blurA, this.blurB]) t.dispose()
  }

  private pass(material: ShaderMaterial, uniforms: Record<string, unknown>, out: WebGLRenderTarget, tx?: number, ty?: number): void {
    for (const [key, value] of Object.entries(uniforms)) material.uniforms[key].value = value
    if (tx !== undefined && ty !== undefined) material.uniforms.texel.value.set(tx, ty)
    this.quad.material = material
    this.renderer.setRenderTarget(out)
    this.renderer.render(this.postScene, this.postCam)
  }

  private confirm(): boolean {
    if (this.checked) return this.active
    this.checked = true
    const gl = this.renderer.getContext()
    const status = gl.checkFramebufferStatus(gl.FRAMEBUFFER)
    if (status === gl.FRAMEBUFFER_COMPLETE) return true
    if (this.type === HalfFloatType) {
      // No float targets on this device. Retry in 8-bit before giving up.
      this.type = UnsignedByteType
      for (const t of [this.full, this.half, this.blurA, this.blurB]) {
        t.texture.type = UnsignedByteType
        t.dispose()
      }
      this.checked = false
      return false
    }
    this.active = false
    this.note = `off · framebuffer ${status}, scene drawn direct`
    return false
  }

  private apply(): void {
    const p = RENDER.post
    const u = this.composite.uniforms
    u.bloom.value = this.look === 'full' ? p.fullBloom : p.lightBloom
    u.fade.value = this.look === 'full' ? p.depthFade : p.lightDepthFade
  }

  /** The colour distant things fade towards. Lighting sets it from the horizon. */
  setHaze(hex: number): void {
    this.composite.uniforms.haze.value.setHex(hex)
  }
}

function target(type: TextureDataType, depth: boolean): WebGLRenderTarget {
  return new WebGLRenderTarget(2, 2, {
    type,
    depthBuffer: depth,
    depthTexture: depth ? new DepthTexture(2, 2) : null,
    stencilBuffer: false,
    minFilter: LinearFilter,
    magFilter: LinearFilter,
    generateMipmaps: false,
  })
}

const VERT = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`

function copyMaterial(): ShaderMaterial {
  return new ShaderMaterial({
    uniforms: { src: { value: null }, texel: { value: new Vector2(1, 1) } },
    vertexShader: VERT,
    fragmentShader: /* glsl */ `
      uniform sampler2D src;
      uniform vec2 texel;
      varying vec2 vUv;
      void main() {
        vec3 c = texture2D(src, vUv + texel * vec2(-0.5, -0.5)).rgb;
        c += texture2D(src, vUv + texel * vec2(0.5, -0.5)).rgb;
        c += texture2D(src, vUv + texel * vec2(-0.5, 0.5)).rgb;
        c += texture2D(src, vUv + texel * vec2(0.5, 0.5)).rgb;
        gl_FragColor = vec4(c * 0.25, 1.0);
      }
    `,
    depthTest: false,
    depthWrite: false,
    toneMapped: false,
  })
}

function blurMaterial(): ShaderMaterial {
  return new ShaderMaterial({
    uniforms: { src: { value: null }, texel: { value: new Vector2(1, 1) }, dir: { value: new Vector2(1, 0) } },
    vertexShader: VERT,
    fragmentShader: /* glsl */ `
      uniform sampler2D src;
      uniform vec2 texel;
      uniform vec2 dir;
      varying vec2 vUv;
      void main() {
        // Nine-tap Gaussian folded into five linear samples.
        vec2 s = dir * texel * ${RENDER.post.blurStep.toFixed(2)};
        vec3 c = texture2D(src, vUv).rgb * 0.2270270;
        c += texture2D(src, vUv + s * 1.3846154).rgb * 0.3162162;
        c += texture2D(src, vUv - s * 1.3846154).rgb * 0.3162162;
        c += texture2D(src, vUv + s * 3.2307692).rgb * 0.0702703;
        c += texture2D(src, vUv - s * 3.2307692).rgb * 0.0702703;
        gl_FragColor = vec4(c, 1.0);
      }
    `,
    depthTest: false,
    depthWrite: false,
    toneMapped: false,
  })
}

function compositeMaterial(): ShaderMaterial {
  const p = RENDER.post
  return new ShaderMaterial({
    uniforms: {
      glideBlur: { value: 0 },
      base: { value: null },
      mid: { value: null },
      soft: { value: null },
      depth: { value: null },
      clip: { value: new Vector2(0.1, 240) },
      toWorld: { value: new Matrix4() },
      focal: { value: 20 },
      haze: { value: new Color(p.haze) },
      bloom: { value: p.fullBloom },
      fade: { value: p.depthFade },
    },
    vertexShader: VERT,
    fragmentShader: /* glsl */ `
      #include <packing>
      uniform float glideBlur;
      uniform sampler2D base;
      uniform sampler2D mid;
      uniform sampler2D soft;
      uniform highp sampler2D depth;
      uniform vec2 clip;
      uniform mat4 toWorld;
      uniform float focal;
      uniform vec3 haze;
      uniform float bloom;
      uniform float fade;
      varying vec2 vUv;
      void main() {
        vec3 sharp = texture2D(base, vUv).rgb;
        // Five taps along the street only during a glide. The DOM HUD stays sharp.
        if (glideBlur > 0.0) {
          vec2 stepUv = vec2(glideBlur * 0.5, -glideBlur * 0.055);
          sharp = (sharp * 4.0
            + 2.0 * (texture2D(base, vUv + stepUv).rgb + texture2D(base, vUv - stepUv).rgb)
            + texture2D(base, vUv + 2.0 * stepUv).rgb + texture2D(base, vUv - 2.0 * stepUv).rgb) * 0.1;
        }
        vec3 halfBlur = texture2D(mid, vUv).rgb;
        vec3 blurred = texture2D(soft, vUv).rgb;
        float z = texture2D(depth, vUv).x;
        vec4 world = toWorld * vec4(vec3(vUv, z) * 2.0 - 1.0, 1.0);
        vec2 pos = world.xz / world.w;
        float laneZ = ${RENDER.yard.laneZ.toFixed(3)};
        float front = pos.y - laneZ;
        float closeUp = smoothstep(${p.foregroundStart}, ${p.foregroundEnd}, front) * fade;
        vec3 color = mix(sharp, halfBlur, closeUp * ${p.foregroundBlur});
        color = mix(color, blurred, closeUp * closeUp * ${p.foregroundSoft});
        // The far fade follows view depth, guarded against blurring walkers.
        float past = min(-orthographicDepthToViewZ(z, clip.x, clip.y) - focal, -front);
        float near = smoothstep(${p.fadeStart.toFixed(3)}, ${p.fadeMid.toFixed(3)}, past) * fade;
        float far = smoothstep(${p.fadeMid.toFixed(3)}, ${p.fadeEnd.toFixed(3)}, past) * fade;
        color = mix(color, halfBlur, near * ${p.midBlur.toFixed(3)});
        color = mix(color, blurred, far * ${p.farBlur.toFixed(3)});
        color = mix(color, haze, (near * 0.4 + far * 0.6) * ${p.hazeStrength.toFixed(3)});
        float lum = dot(blurred, vec3(0.2126, 0.7152, 0.0722));
        float knee = smoothstep(${p.threshold.toFixed(3)}, ${(p.threshold + p.knee).toFixed(3)}, lum);
        // Warm highlights spill into the cool dusk without lifting the entire street.
        float amber = max(0., blurred.r - max(blurred.g, blurred.b));
        // Keep a lantern halo local instead of washing the paving in orange.
        float spill = smoothstep(.04, .24, amber);
        color += (blurred * knee + vec3(1., .39, .095) * amber * spill * .18) * bloom;
        color += vec3(.004,.009,.022) * (1. - smoothstep(.014,.17,lum));
        vec2 v = (vUv - 0.5) * vec2(${p.vignetteX.toFixed(3)}, ${p.vignetteY.toFixed(3)});
        float grey = dot(color, vec3(0.2126, 0.7152, 0.0722));
        color = max(mix(vec3(grey), color, ${p.saturation.toFixed(3)}), 0.0) * vec3(${p.warmth.map((n) => n.toFixed(3)).join(', ')});
        color *= mix(${p.vignetteFloor.toFixed(3)}, 1.0, 1.0 - smoothstep(${p.vignetteNear.toFixed(3)}, ${p.vignetteFar.toFixed(3)}, length(v)));
        gl_FragColor = vec4(color, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
    depthTest: false,
    depthWrite: false,
    toneMapped: true,
  })
}
