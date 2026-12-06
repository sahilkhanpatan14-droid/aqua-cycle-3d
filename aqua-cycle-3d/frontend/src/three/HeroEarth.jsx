import { Canvas, useFrame } from "@react-three/fiber";
import { useRef } from "react";
import * as THREE from "three";
import { useIsMobile, useReducedMotion } from "./useEnv";

const vertexShader = /* glsl */ `
  varying vec3 vNormal;
  varying vec3 vPosition;
  varying vec3 vViewPosition;

  void main() {
    vNormal = normalize(normalMatrix * normal);
    vec4 world = modelMatrix * vec4(position, 1.0);
    vPosition = world.xyz;
    vec4 mvPosition = viewMatrix * world;
    vViewPosition = -mvPosition.xyz;
    gl_Position = projectionMatrix * mvPosition;
  }
`;

const fragmentShader = /* glsl */ `
  varying vec3 vNormal;
  varying vec3 vPosition;
  varying vec3 vViewPosition;

  uniform float uTime;
  uniform vec3 uDeep;
  uniform vec3 uShallow;
  uniform vec3 uLand;
  uniform vec3 uShore;
  uniform vec3 uGlow;

  float hash(vec3 p) {
    p = fract(p * 0.3183099 + vec3(0.11, 0.27, 0.39));
    p *= 17.0;
    return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
  }

  float noise(vec3 x) {
    vec3 i = floor(x);
    vec3 f = fract(x);
    f = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(mix(hash(i + vec3(0.0, 0.0, 0.0)), hash(i + vec3(1.0, 0.0, 0.0)), f.x),
          mix(hash(i + vec3(0.0, 1.0, 0.0)), hash(i + vec3(1.0, 1.0, 0.0)), f.x), f.y),
      mix(mix(hash(i + vec3(0.0, 0.0, 1.0)), hash(i + vec3(1.0, 0.0, 1.0)), f.x),
          mix(hash(i + vec3(0.0, 1.0, 1.0)), hash(i + vec3(1.0, 1.0, 1.0)), f.x), f.y),
      f.z);
  }

  float fbm(vec3 p) {
    float amplitude = 0.5;
    float total = 0.0;
    for (int i = 0; i < 5; i++) {
      total += amplitude * noise(p);
      p *= 2.03;
      amplitude *= 0.5;
    }
    return total;
  }

  void main() {
    vec3 normal = normalize(vNormal);
    vec3 viewDir = normalize(vViewPosition);
    vec3 p = normalize(vPosition);

    float continents = fbm(p * 2.15 + vec3(4.2));
    float detail = fbm(p * 6.4);
    float land = smoothstep(0.505, 0.545, continents + detail * 0.06);

    float depth = smoothstep(0.16, 0.55, continents);
    vec3 ocean = mix(uDeep, uShallow, depth);

    // Glowing current bands across the oceans.
    float current = sin((p.y * 16.0) + uTime * 0.35 + fbm(p * 3.0) * 5.0);
    ocean += uGlow * smoothstep(0.86, 1.0, current) * 0.24 * (1.0 - land);

    vec3 landColor = mix(uShore, uLand, smoothstep(0.52, 0.66, continents + detail * 0.05));
    vec3 color = mix(ocean, landColor, land);

    float rim = pow(1.0 - clamp(dot(normal, viewDir), 0.0, 1.0), 2.6);
    color += uGlow * rim * 0.85;

    // Water-network filaments on land.
    float filaments = smoothstep(0.93, 1.0, sin((p.x + p.z) * 22.0 + fbm(p * 4.0) * 8.0));
    color += vec3(0.0, 0.85, 0.95) * filaments * land * 0.16;

    gl_FragColor = vec4(color, 1.0);
  }
`;

const atmosphereShader = {
  vertexShader: /* glsl */ `
    varying vec3 vNormal;
    varying vec3 vViewPosition;
    void main() {
      vNormal = normalize(normalMatrix * normal);
      vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
      vViewPosition = -mvPosition.xyz;
      gl_Position = projectionMatrix * mvPosition;
    }
  `,
  fragmentShader: /* glsl */ `
    varying vec3 vNormal;
    varying vec3 vViewPosition;
    uniform vec3 uColor;
    void main() {
      float intensity = pow(0.62 - dot(vNormal, normalize(vViewPosition)), 3.4);
      gl_FragColor = vec4(uColor, 1.0) * intensity * 0.9;
    }
  `,
};

function Earth({ pointer, reduced }) {
  const group = useRef();
  const material = useRef();
  const speed = useRef(0.055);

  useFrame((state, delta) => {
    const time = state.clock.elapsedTime;
    if (material.current) material.current.uniforms.uTime.value = time;
    if (!group.current) return;
    if (!reduced) {
      group.current.rotation.y += delta * speed.current;
      group.current.rotation.x += ((pointer.current.y * -0.16) - group.current.rotation.x) * 0.04;
      group.current.rotation.z += ((pointer.current.x * -0.09) - group.current.rotation.z) * 0.04;
    }
    const scale = 1 + Math.sin(time * 0.7) * 0.004;
    group.current.scale.setScalar(scale);
  });

  return (
    <group ref={group}>
      <mesh>
        <sphereGeometry args={[2.85, 96, 96]} />
        <shaderMaterial
          ref={material}
          vertexShader={vertexShader}
          fragmentShader={fragmentShader}
          uniforms={{
            uTime: { value: 0 },
            uDeep: { value: new THREE.Color("#03263F") },
            uShallow: { value: new THREE.Color("#0A7E9B") },
            uLand: { value: new THREE.Color("#0C3A44") },
            uShore: { value: new THREE.Color("#12A38F") },
            uGlow: { value: new THREE.Color("#4FE9FF") },
          }}
        />
      </mesh>

      {/* Atmospheric halo */}
      <mesh scale={1.16}>
        <sphereGeometry args={[2.85, 48, 48]} />
        <shaderMaterial
          vertexShader={atmosphereShader.vertexShader}
          fragmentShader={atmosphereShader.fragmentShader}
          uniforms={{ uColor: { value: new THREE.Color("#29E0FF") } }}
          blending={THREE.AdditiveBlending}
          side={THREE.BackSide}
          transparent
          depthWrite={false}
        />
      </mesh>

      {/* Glowing latitude / longitude network */}
      {[0.42, 0.86, 1.34].map((tilt) => (
        <mesh key={tilt} rotation={[Math.PI / 2 + tilt * 0.35, 0, tilt * 0.18]}>
          <torusGeometry args={[2.92, 0.006, 8, 160]} />
          <meshBasicMaterial color="#4FE9FF" transparent opacity={0.4} />
        </mesh>
      ))}
      {[0, 1, 2, 3].map((index) => (
        <mesh key={`m-${index}`} rotation={[0, (index * Math.PI) / 4, 0]}>
          <torusGeometry args={[2.92, 0.004, 8, 160]} />
          <meshBasicMaterial color="#00FFC6" transparent opacity={0.16} />
        </mesh>
      ))}

      {/* Orbit particles */}
      <OrbitDust />
    </group>
  );
}

function OrbitDust() {
  const group = useRef();
  const positions = useRef(
    (() => {
      const count = 260;
      const array = new Float32Array(count * 3);
      for (let i = 0; i < count; i += 1) {
        const radius = 3.3 + Math.random() * 1.6;
        const theta = Math.random() * Math.PI * 2;
        const phi = Math.acos(2 * Math.random() - 1);
        array[i * 3] = radius * Math.sin(phi) * Math.cos(theta);
        array[i * 3 + 1] = radius * Math.cos(phi) * 0.55;
        array[i * 3 + 2] = radius * Math.sin(phi) * Math.sin(theta);
      }
      return array;
    })()
  );

  useFrame((state, delta) => {
    if (group.current) group.current.rotation.y -= delta * 0.06;
  });

  return (
    <points ref={group}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions.current, 3]} />
      </bufferGeometry>
      <pointsMaterial
        size={0.045}
        color="#8FF6FF"
        transparent
        opacity={0.8}
        blending={THREE.AdditiveBlending}
        depthWrite={false}
      />
    </points>
  );
}

export default function HeroEarth({ height = 480 }) {
  const reduced = useReducedMotion();
  const mobile = useIsMobile();
  const pointer = useRef({ x: 0, y: 0 });

  return (
    <div style={{ height }} className="relative w-full">
      <Canvas
        dpr={mobile ? [1, 1.3] : [1, 1.75]}
        camera={{ position: [0, 0, 8.4], fov: 42 }}
        gl={{ antialias: true, alpha: true }}
        onCreated={({ gl }) => gl.setClearColor("#000000", 0)}
        onPointerMove={(event) => {
          pointer.current.x = (event.clientX / window.innerWidth) * 2 - 1;
          pointer.current.y = (event.clientY / window.innerHeight) * 2 - 1;
        }}
      >
        <ambientLight intensity={0.9} color="#7FE9FF" />
        <directionalLight position={[6, 4, 8]} intensity={1.7} color="#BFF6FF" />
        <pointLight position={[-6, -3, -4]} intensity={18} color="#00FFC6" />
        <Earth pointer={pointer} reduced={reduced} />
      </Canvas>
    </div>
  );
}
