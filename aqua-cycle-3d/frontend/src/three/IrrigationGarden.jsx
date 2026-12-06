import { Canvas, useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import * as THREE from "three";
import { useIsMobile, useReducedMotion } from "./useEnv";

const BEDS = [
  { x: -2.5, color: "#1F6F52", plant: "leafy" },
  { x: 0, color: "#257A5C", plant: "tomato" },
  { x: 2.5, color: "#1B6647", plant: "herb" },
];

function Soil({ moisture }) {
  const material = useRef();
  useFrame(() => {
    if (!material.current) return;
    const wet = Math.min(1, moisture / 100);
    material.current.color.lerpColors(
      new THREE.Color("#4A3A2C"),
      new THREE.Color("#24382F"),
      wet
    );
    material.current.roughness = 1 - wet * 0.35;
  });
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow>
      <planeGeometry args={[11, 5.2, 40, 24]} />
      <meshStandardMaterial ref={material} color="#4A3A2C" roughness={1} />
    </mesh>
  );
}

function MoistureMap({ moisture, animated }) {
  const surface = useRef();
  useFrame((state) => {
    if (!surface.current) return;
    const wet = Math.min(1, moisture / 100);
    surface.current.material.opacity = animated ? 0.16 + wet * 0.26 : 0.05 + wet * 0.2;
    if (animated) {
      surface.current.position.z = Math.sin(state.clock.elapsedTime * 0.6) * 0.02;
    }
  });
  return (
    <mesh ref={surface} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.012, 0]}>
      <planeGeometry args={[10.4, 4.6]} />
      <meshBasicMaterial color="#2C8C7B" transparent opacity={0.25} depthWrite={false} />
    </mesh>
  );
}

function DripPipe({ x, flowing, progress = 0, color = "#0E3F52" }) {
  const drops = useRef();
  const flowRing = useRef();

  useFrame((state) => {
    if (drops.current) {
      drops.current.children.forEach((child, i) => {
        if (!flowing) {
          child.position.y = 0.35;
          child.visible = false;
          return;
        }
        child.visible = i / drops.current.children.length < progress;
        const t = (state.clock.elapsedTime * 0.55 + i * 0.18) % 1;
        child.position.y = 0.44 - t * 0.36;
        child.scale.setScalar(0.6 + Math.sin(t * Math.PI) * 0.7);
      });
    }
    if (flowRing.current && flowing) {
      const t = (state.clock.elapsedTime * 0.5) % 1;
      flowRing.current.scale.setScalar(0.5 + t * 1.4);
      flowRing.current.material.opacity = (1 - t) * 0.3;
    }
  });

  return (
    <group position={[x, 0.02, 0]}>
      <mesh rotation={[0, 0, Math.PI / 2]} position={[0, 0.36, 1.9]}>
        <cylinderGeometry args={[0.055, 0.055, 4.2, 12]} />
        <meshStandardMaterial color={color} metalness={0.35} roughness={0.55} />
      </mesh>
      <mesh rotation={[0, 0, Math.PI / 2]} position={[0, 0.36, 1.9]}>
        <cylinderGeometry args={[0.058, 0.058, 4.2, 12]} />
        <meshBasicMaterial
          color={flowing ? "#2DE0C6" : "#123B4A"}
          transparent
          opacity={flowing ? 0.35 : 0.6}
        />
      </mesh>

      <group ref={drops}>
        {Array.from({ length: 9 }).map((_, i) => (
          <mesh key={i} position={[0, 0.3, 1.9 - (i / 8) * 3.8]}>
            <sphereGeometry args={[0.045, 8, 8]} />
            <meshBasicMaterial color="#7FF6E4" transparent opacity={0.9} toneMapped={false} />
          </mesh>
        ))}
      </group>

      <mesh ref={flowRing} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 0]}>
        <ringGeometry args={[0.5, 1.2, 32]} />
        <meshBasicMaterial color="#00FFC6" transparent opacity={0.2} side={THREE.DoubleSide} />
      </mesh>
    </group>
  );
}

function Plant({ position, scale = 1, type = "leafy", wet }) {
  const group = useRef();
  useFrame((state) => {
    if (!group.current) return;
    const t = state.clock.elapsedTime;
    group.current.rotation.z = Math.sin(t * 0.8 + position[0]) * 0.03;
  });

  const leaves = type === "tomato" ? 6 : type === "herb" ? 8 : 7;

  return (
    <group ref={group} position={position} scale={scale}>
      <mesh position={[0, 0.24, 0]}>
        <cylinderGeometry args={[0.028, 0.045, 0.48, 6]} />
        <meshStandardMaterial color={wet ? "#2E7D57" : "#2F6B4A"} roughness={0.8} />
      </mesh>
      {Array.from({ length: leaves }).map((_, i) => {
        const angle = (i / leaves) * Math.PI * 2;
        const height = 0.26 + (i % 3) * 0.13;
        return (
          <mesh
            key={i}
            position={[Math.cos(angle) * 0.17, height, Math.sin(angle) * 0.17]}
            rotation={[0.5, angle, 0.35]}
            scale={[0.2, 0.05, 0.11]}
          >
            <sphereGeometry args={[1, 8, 6]} />
            <meshStandardMaterial
              color={wet ? "#21C98C" : "#1F9A6A"}
              roughness={0.72}
              metalness={0.05}
              emissive={wet ? "#0B5B40" : "#063326"}
              emissiveIntensity={0.35}
            />
          </mesh>
        );
      })}
      {type === "tomato" &&
        [0, 1, 2].map((i) => (
          <mesh key={i} position={[Math.cos(i * 2.1) * 0.12, 0.34 + i * 0.08, Math.sin(i * 2.1) * 0.12]}>
            <sphereGeometry args={[0.045, 10, 10]} />
            <meshStandardMaterial color="#E4573D" roughness={0.5} />
          </mesh>
        ))}
      {type === "herb" &&
        [0, 1, 2, 3].map((i) => (
          <mesh key={`h-${i}`} position={[Math.cos(i * 1.6) * 0.1, 0.55 + i * 0.03, Math.sin(i * 1.6) * 0.1]}>
            <coneGeometry args={[0.03, 0.16, 5]} />
            <meshStandardMaterial color="#8FE3B0" />
          </mesh>
        ))}
    </group>
  );
}

function EmitterStream({ from, to, active, progress }) {
  const particles = useRef();
  useFrame((state) => {
    if (!particles.current) return;
    particles.current.children.forEach((child, i) => {
      child.visible = active && i / particles.current.children.length < progress;
      const t = (state.clock.elapsedTime * 0.9 + i * 0.12) % 1;
      child.position.lerpVectors(from, to, t);
      child.position.y += Math.sin(t * Math.PI) * 0.16;
    });
  });
  return (
    <group ref={particles}>
      {Array.from({ length: 7 }).map((_, i) => (
        <mesh key={i}>
          <sphereGeometry args={[0.03, 6, 6]} />
          <meshBasicMaterial color="#9CFBE9" toneMapped={false} transparent opacity={0.85} />
        </mesh>
      ))}
    </group>
  );
}

function Scene({ moisture, flowing, progress, reduced, mobile }) {
  const group = useRef();
  const wet = moisture >= 60;

  useFrame((state, delta) => {
    if (!group.current || reduced) return;
    group.current.rotation.y = Math.sin(state.clock.elapsedTime * 0.12) * 0.12;
  });

  return (
    <>
      <color attach="background" args={["#05141D"]} />
      <fog attach="fog" args={["#05141D", 9, 22]} />
      <ambientLight intensity={0.7} color="#A9E8FF" />
      <directionalLight position={[4, 8, 5]} intensity={1.6} color="#E6FBFF" />
      <pointLight position={[-4, 2.5, 3]} intensity={14} color="#00FFC6" distance={14} decay={2} />
      <pointLight position={[4, 2, -3]} intensity={12} color="#00D9FF" distance={14} decay={2} />

      <group ref={group}>
        <Soil moisture={moisture} />
        <MoistureMap moisture={moisture} animated={flowing} />

        {BEDS.map((bed, index) => (
          <group key={bed.x}>
            <mesh position={[bed.x, 0.09, 0]} receiveShadow>
              <boxGeometry args={[2.2, 0.18, 4.4]} />
              <meshStandardMaterial
                color={moisture >= 55 ? "#26392F" : "#3B2E23"}
                roughness={1}
              />
            </mesh>
            <DripPipe x={bed.x} flowing={flowing} progress={progress} />
            <EmitterStream
              from={new THREE.Vector3(bed.x, 0.32, 0.6)}
              to={new THREE.Vector3(bed.x + 0.2, 0.06, 0.6)}
              active={flowing}
              progress={progress}
            />
            <EmitterStream
              from={new THREE.Vector3(bed.x, 0.32, -0.9)}
              to={new THREE.Vector3(bed.x - 0.2, 0.06, -0.9)}
              active={flowing}
              progress={progress}
            />
            {[-1.55, -0.35, 0.9].map((z, plantIndex) => (
              <Plant
                key={`${bed.x}-${z}`}
                position={[bed.x + (plantIndex % 2 === 0 ? -0.35 : 0.32), 0.16, z]}
                scale={0.9 + ((index + plantIndex) % 3) * 0.1}
                type={bed.plant}
                wet={wet}
              />
            ))}
          </group>
        ))}

        {!mobile &&
          Array.from({ length: 22 }).map((_, i) => (
            <mesh
              key={`stone-${i}`}
              position={[
                (Math.random() - 0.5) * 10,
                0.02,
                (Math.random() - 0.5) * 4.6,
              ]}
              rotation={[0, Math.random() * 3, 0]}
            >
              <dodecahedronGeometry args={[0.04 + Math.random() * 0.04, 0]} />
              <meshStandardMaterial color="#37505B" roughness={1} />
            </mesh>
          ))}
      </group>
    </>
  );
}

export default function IrrigationGarden({
  moisture = 45,
  flowing = false,
  height = 380,
}) {
  const mobile = useIsMobile(900);
  const reduced = useReducedMotion();
  const progress = Math.min(1, Math.max(0.25, moisture / 100));

  return (
    <div
      style={{ height }}
      className="relative w-full overflow-hidden rounded-2xl border border-aqua/15 bg-[#05141D]"
    >
      <Canvas
        dpr={mobile ? [1, 1.25] : [1, 1.7]}
        camera={{ position: [0, 3.4, 7.4], fov: 45 }}
        gl={{ antialias: !mobile, alpha: false }}
      >
        <Scene moisture={moisture} flowing={flowing} progress={progress} reduced={reduced} mobile={mobile} />
      </Canvas>
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-[#05141D] to-transparent" />
      <div className="pointer-events-none absolute left-3 top-3 rounded-lg border border-white/10 bg-abyss/70 px-2.5 py-1.5 text-[10px] uppercase tracking-widest text-mist backdrop-blur">
        Simulated drip bed · {Math.round(moisture)}% soil moisture
      </div>
    </div>
  );
}
