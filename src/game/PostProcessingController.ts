import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';

const GravityDistortionShader = {
  uniforms: {
    tDiffuse: { value: null as THREE.Texture | null },
    uTime: { value: 0 },
    uDistortion: { value: 0 },
    uTransitionPulse: { value: 0 },
    uChromatic: { value: 0 },
  },
  vertexShader: /* glsl */ `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: /* glsl */ `
    uniform sampler2D tDiffuse;
    uniform float uTime;
    uniform float uDistortion;
    uniform float uTransitionPulse;
    uniform float uChromatic;
    varying vec2 vUv;

    void main() {
      vec2 centered = vUv - 0.5;
      float dist = length(centered);
      vec2 dir = dist > 0.0001 ? centered / dist : vec2(0.0);

      // Subtle barrel/pincushion lens warp driven by extreme gravity
      float radialFactor = dist * dist;
      float warp = uDistortion * radialFactor;

      // Smooth spacetime ripple pulse during extreme dimension/gravity transitions
      float ripple = uTransitionPulse * sin(dist * 26.0 - uTime * 9.0) * 0.012 * (1.0 - smoothstep(0.0, 0.75, dist));

      vec2 warpedUv = vUv + dir * (warp + ripple);
      warpedUv = clamp(warpedUv, vec2(0.001), vec2(0.999));

      // Subtle chromatic aberration scaled at screen periphery
      float chromaOffset = (uChromatic + uTransitionPulse * 0.0045) * dist;
      vec2 rUv = clamp(warpedUv - dir * chromaOffset, vec2(0.001), vec2(0.999));
      vec2 bUv = clamp(warpedUv + dir * chromaOffset, vec2(0.001), vec2(0.999));

      float r = texture2D(tDiffuse, rUv).r;
      float g = texture2D(tDiffuse, warpedUv).g;
      float b = texture2D(tDiffuse, bUv).b;
      vec3 color = vec3(r, g, b);

      // Subtle edge tint for low-G (cool cyan lift) vs heavy-G (dense indigo/amber crush)
      float edgeMask = smoothstep(0.32, 0.78, dist);
      if (uDistortion < -0.005) {
        float lowGStrength = clamp(-uDistortion * 6.5, 0.0, 0.22);
        color = mix(color, vec3(0.22, 0.74, 0.97), edgeMask * lowGStrength);
      } else if (uDistortion > 0.005) {
        float heavyGStrength = clamp(uDistortion * 5.5, 0.0, 0.28);
        color *= 1.0 - edgeMask * heavyGStrength * 0.65;
        color = mix(color, vec3(0.96, 0.45, 0.09), edgeMask * heavyGStrength * 0.22);
      }

      gl_FragColor = vec4(color, 1.0);
    }
  `,
};

export class PostProcessingController {
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.Camera;
  private isSoftwareGl: boolean;

  private composer: EffectComposer | null = null;
  private gravityPass: ShaderPass | null = null;

  private targetGravity: number;
  private currentGravity: number;
  private transitionPulse: number = 0;
  private elapsed: number = 0;

  constructor(
    renderer: THREE.WebGLRenderer,
    scene: THREE.Scene,
    camera: THREE.Camera,
    initialGravity: number,
    isSoftwareGl: boolean
  ) {
    this.renderer = renderer;
    this.scene = scene;
    this.camera = camera;
    this.isSoftwareGl = isSoftwareGl;
    this.targetGravity = initialGravity;
    this.currentGravity = initialGravity;

    if (!this.isSoftwareGl) {
      this.composer = new EffectComposer(this.renderer);
      const renderPass = new RenderPass(this.scene, this.camera);
      this.composer.addPass(renderPass);

      this.gravityPass = new ShaderPass(GravityDistortionShader);
      this.gravityPass.renderToScreen = true;
      this.composer.addPass(this.gravityPass);
    }
  }

  public onGravityChanged(newGravity: number) {
    const delta = Math.abs(newGravity - this.targetGravity);
    if (delta >= 2.0) {
      // Trigger subtle spacetime distortion ripple proportional to gravity jump
      this.transitionPulse = Math.min(1.0, Math.max(this.transitionPulse, delta / 12.0));
    }
    this.targetGravity = newGravity;
  }

  public update(dt: number) {
    this.elapsed += dt;
    this.currentGravity = THREE.MathUtils.damp(this.currentGravity, this.targetGravity, 4.5, dt);
    this.transitionPulse = THREE.MathUtils.damp(this.transitionPulse, 0, 2.8, dt);
    if (this.transitionPulse < 0.002) {
      this.transitionPulse = 0;
    }

    if (!this.gravityPass) return;

    // Compute subtle distortion intensity based on extremity away from Earth -9.8 m/s²
    let distortion = 0;
    let chromatic = 0;

    if (this.currentGravity > -6.0) {
      // Low gravity: subtle outward weightless expansion (-0.06 max at -2 m/s²)
      const ratio = Math.min(1, (-6.0 - this.currentGravity) / -4.0);
      distortion = -0.065 * ratio;
      chromatic = 0.0025 * ratio;
    } else if (this.currentGravity < -13.5) {
      // Heavy gravity: subtle inward barrel compression (+0.085 max at -25 m/s²)
      const ratio = Math.min(1, (this.currentGravity - -13.5) / -11.5);
      distortion = 0.085 * ratio;
      chromatic = 0.0035 * ratio;
    }

    this.gravityPass.uniforms.uTime.value = this.elapsed;
    this.gravityPass.uniforms.uDistortion.value = distortion;
    this.gravityPass.uniforms.uTransitionPulse.value = this.transitionPulse;
    this.gravityPass.uniforms.uChromatic.value = chromatic;
  }

  public setSize(width: number, height: number) {
    if (this.composer) {
      this.composer.setSize(width, height);
    }
  }

  public render() {
    if (this.isSoftwareGl || !this.composer) {
      this.renderer.render(this.scene, this.camera);
      return;
    }

    // Bypass extra shader pass cost when distortion is negligible at standard gravity
    const distortion = this.gravityPass?.uniforms.uDistortion.value ?? 0;
    if (Math.abs(distortion) < 0.001 && this.transitionPulse < 0.002) {
      this.renderer.render(this.scene, this.camera);
    } else {
      this.composer.render();
    }
  }

  public dispose() {
    if (this.composer) {
      this.composer.dispose();
    }
  }
}
