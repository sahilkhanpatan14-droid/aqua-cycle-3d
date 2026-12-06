import { Canvas, useFrame } from "@react-three/fiber";
import { useRef } from "react";
import * as THREE from "three";
import { useIsMobile, useReducedMotion } from "./useEnv";

const vertex = /* glsl */ `
  uniform float uTime;
  varying vec3 vNormal;
  varying vec3 vView;
  varying float vWave;

  void main() {
    vec3 p = position;
    float wave = sin(p.y * 4.0 + uTime * 0.9) * 0.055
               + sin(p.x * 3.2 - uTime * 0.7) * 0.045
               + sin(p.z * 5.0 + uTime * 0.5) * 0.03;
    p += normal * wave;
    vWave = wave;
    vNormal = normalize(normalMatrix * normal);
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    vView = -mv.xyz;
    gl_Position = projectionMatrix * mv;
  }
`;

const fragment = /* glsl */ `
  uniform float uTime;
  varying vec3 vNormal;
  varying vec3 vView;
  varying float vWave;

  void main() {
    vec3 n = normalize(vNormal);
    vec3 v = normalize(vView);
    float fres = pow(1.0 - clamp(dot(n, v), 0.0, 1.0), 2.2);
    vec3 deep = vec3(0.01, 0.16, 0.27);
    vec3 shallow = vec3(0.0, 0.72, 0.86);
    vec3 aqua = vec3(0.0, 1.0, 0.78);
    vec3 color = mix(deep, shallow, 0.45 + vWave * 3.0);
    color = mix(color, aqua, fres * 0.85);
    float band = smoothstep(0.85, 1.0, sin(v.y * 22.0 + uTime * 0.6));
    color += aqua * band * 0.18;
    gl_FragColor = vec4(color, 1.0);
  }
`;

function Orb() {
  const mesh = useRef();
  const material = useRef();
  const reduced = useReducedMotion();

  useFrame((state, delta) => {
    if (material.current) material.current.uniforms.uTime.value = state.clock.elapsedTime;
    if (mesh.current && !reduced) {
      mesh.current.rotation.y += delta * 0.18;
      mesh.current.rotation.x = Math.sin(state.clock.elapsedTime * 0.2) * 0.12;
    }
  });

  return (
    <group>
      <mesh ref={mesh}>
        <icosahedronGeometry args={[1.35, 48]} />
        <shaderMaterial ref={material} vertexShader={vertex} fragmentShader={fragment} uniforms={{ uTime: { value: 0 } }} />
      </mesh>
      <mesh rotation={[Math.PI / 2.2, 0.1, 0]}>
        <torusGeometry args={[1.8, 0.006, 6, 120]} />
        <meshBasicMaterial color="#00D9FF" transparent opacity={0.35} />
      </mesh>
      <mesh rotation={[Math.PI / 1.7, 0.6, 0.4]}>
        <torusGeometry args={[2.0, 0.004, 6, 120]} />
        <meshBasicMaterial color="#00FFC6" transparent opacity={0.22} />
      </mesh>
      <mesh>
        <sphereGeometry args={[1.42, 32, 32]} />
        <meshBasicMaterial color="#4FE9FF" wireframe transparent opacity={0.08} />
      </mesh>
    </group>
  );
}

export default function WaterOrb({ height = 240 }) {
  const mobile = useIsMobile();
  return (
    <div style={{ height }} className="relative w-full">
      <Canvas
        dpr={mobile ? [1, 1.2] : [1, 1.6]}
        camera={{ position: [0, 0, 4.8], fov: 42 }}
        gl={{ antialias: true, alpha: true }}
        onCreated={({ gl }) => {
          gl.setClearColor(new THREE.Color("#041019"), 0);
        }}
      >
        <ambientLight intensity={0.8} />
        <Orb />
      </Canvas>
    </div>
  );
}
