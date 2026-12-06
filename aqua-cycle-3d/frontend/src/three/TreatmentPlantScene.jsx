import { Canvas, useFrame } from "@react-three/fiber";
import { Html, RoundedBox } from "@react-three/drei";
import { useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { STAGES } from "../lib/constants";
import { useIsMobile, useReducedMotion } from "./useEnv";

const ACCENT = {
  collection: "#7A8C99",
  screening: "#A9B6C0",
  sedimentation: "#3FA7C7",
  sand_filtration: "#D9C7A0",
  carbon_filtration: "#3B4A57",
  disinfection: "#8E7CFF",
  quality_monitoring: "#00D9FF",
  storage: "#00FFC6",
};

const KEY_INDEX = Object.fromEntries(STAGES.map((stage, index) => [stage.key, index]));

function Water({ color = "#2E90B8", clarity = 0.5, level = 0.6, width = 1, depth = 0.8, y = 0 }) {
  const material = useRef();
  useFrame((state) => {
    if (!material.current) return;
    material.current.opacity = 0.62 + Math.sin(state.clock.elapsedTime * 1.2 + y) * 0.04;
  });
  return (
    <mesh position={[0, y + level / 2, 0]} scale={[width, level, depth]}>
      <boxGeometry args={[1, 1, 1]} />
      <meshPhysicalMaterial
        ref={material}
        color={color}
        transparent
        opacity={0.64}
        roughness={0.08}
        metalness={0.1}
        transmission={0.55}
        thickness={0.8}
        emissive={color}
        emissiveIntensity={0.12 + (1 - clarity) * 0.32}
      />
    </mesh>
  );
}

function Tank({ width = 3, height = 2, depth = 2.4, accent = "#00D9FF", children }) {
  return (
    <group>
      <RoundedBox args={[width, height, depth]} radius={0.09} smoothness={3} position={[0, height / 2, 0]}>
        <meshPhysicalMaterial
          color="#0B2B3E"
          transparent
          opacity={0.34}
          roughness={0.12}
          metalness={0.22}
          transmission={0.7}
          thickness={1.2}
          clearcoat={1}
          clearcoatRoughness={0.08}
          side={THREE.DoubleSide}
        />
      </RoundedBox>
      <RoundedBox args={[width, height, depth]} radius={0.09} smoothness={3} position={[0, height / 2, 0]}>
        <meshBasicMaterial color={accent} wireframe transparent opacity={0.14} />
      </RoundedBox>
      {children}
    </group>
  );
}

function Label({ title, order, active, done }) {
  return (
    <Html center distanceFactor={14} position={[0, 3.2, 0]} zIndexRange={[20, 0]}>
      <div
        className={`whitespace-nowrap rounded-full border px-2.5 py-1 text-[10px] font-medium tracking-wide backdrop-blur-md transition ${
          active
            ? "border-cyan/70 bg-cyan/20 text-white shadow-[0_0_18px_rgba(0,217,255,0.5)]"
            : done
              ? "border-aqua/40 bg-aqua/10 text-aqua"
              : "border-white/10 bg-abyss/70 text-mist"
        }`}
      >
        <span className="mr-1 opacity-60">{String(order).padStart(2, "0")}</span>
        {title}
      </div>
    </Html>
  );
}

function Station({ stage, state, position, index, onSelect, hovered, current, hasData, isMobile }) {
  const group = useRef();
  const particles = useRef();
  const scanning = current && state === "running";
  const active = current;

  const debris = useMemo(
    () =>
      Array.from({ length: 16 }, () => ({
        x: (Math.random() - 0.5) * 2.2,
        y: Math.random() * 1.2,
        z: (Math.random() - 0.5) * 1.4,
        s: 0.04 + Math.random() * 0.07,
        speed: 0.3 + Math.random() * 0.8,
      })),
    []
  );

  const bubbles = useMemo(
    () =>
      Array.from({ length: 12 }, () => ({
        x: (Math.random() - 0.5) * 1.8,
        z: (Math.random() - 0.5) * 1.1,
        offset: Math.random() * 2,
        speed: 0.4 + Math.random() * 0.7,
      })),
    []
  );

  useFrame((clock, delta) => {
    const time = clock.clock.elapsedTime;
    if (particles.current && (scanning || active)) {
      particles.current.rotation.y += delta * 0.35;
      particles.current.position.y = active ? Math.sin(time * 2) * 0.04 : 0;
    }
    if (group.current) {
      const target = active ? 0.1 : hovered ? 0.04 : 0;
      group.current.position.y += (target - group.current.position.y) * 0.08;
    }
  });

  function done(status, i) {
    return status === "completed" && i <= 7;
  }

  return (
    <group
      ref={group}
      position={position}
      onClick={(event) => {
        event.stopPropagation();
        onSelect(stage.key);
      }}
      onPointerOver={(event) => {
        event.stopPropagation();
        document.body.style.cursor = "pointer";
      }}
      onPointerOut={() => {
        document.body.style.cursor = "auto";
      }}
    >
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, 0]}>
        <circleGeometry args={[2.35, 48]} />
        <meshBasicMaterial color={ACCENT[stage.key]} transparent opacity={active ? 0.09 : 0.03} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 0]}>
        <ringGeometry args={[2.28, 2.34, 64]} />
        <meshBasicMaterial
          color={ACCENT[stage.key]}
          transparent
          opacity={active ? 0.55 : 0.17}
          side={THREE.DoubleSide}
        />
      </mesh>

      <mesh position={[0, 0.05, 0]}>
        <cylinderGeometry args={[2.02, 2.12, 0.16, 48]} />
        <meshStandardMaterial color="#082333" metalness={0.6} roughness={0.35} />
      </mesh>

      <group position={[0, 0.1, 0]}>
        {stage.key === "collection" && (
          <Tank accent={ACCENT.collection}>
            <Water color="#5C7482" clarity={0.15} level={1.3} width={2.7} depth={2.1} />
            {isMobile
              ? null
              : debris.map((item, i) => (
                  <mesh key={i} position={[item.x, item.y + 0.2, item.z]}>
                    <sphereGeometry args={[item.s, 6, 6]} />
                    <meshStandardMaterial color="#7E8B84" roughness={0.9} />
                  </mesh>
                ))}
          </Tank>
        )}

        {stage.key === "screening" && (
          <Tank accent={ACCENT.screening}>
            <Water color="#77909C" clarity={0.25} level={0.95} width={2.7} depth={2.1} />
            {[-0.6, 0, 0.6].map((x) => (
              <mesh key={x} position={[x, 0.75, 0]} rotation={[0, 0, Math.PI / 2]}>
                <cylinderGeometry args={[0.03, 0.03, 2.1, 8]} />
                <meshStandardMaterial color="#B9C6CE" metalness={0.8} roughness={0.3} />
              </mesh>
            ))}
            <mesh position={[0, 1.72, -0.7]} rotation={[-0.5, 0, 0]}>
              <boxGeometry args={[2.7, 0.06, 0.9]} />
              <meshStandardMaterial color="#C9B26A" metalness={0.3} roughness={0.5} />
            </mesh>
            {debris.slice(0, 10).map((item, i) => (
              <mesh key={`d-${i}`} position={[item.x, 1.1 + item.y * 0.5, item.z]}>
                <sphereGeometry args={[item.s, 5, 5]} />
                <meshStandardMaterial color="#9AA79F" />
              </mesh>
            ))}
          </Tank>
        )}

        {stage.key === "sedimentation" && (
          <Tank accent={ACCENT.sedimentation}>
            <Water color="#2F8DA8" clarity={0.4} level={1.55} width={2.7} depth={2.1} />
            <mesh position={[0, 0.12, 0]} scale={[2.6, 0.18, 2.0]}>
              <boxGeometry args={[1, 1, 1]} />
              <meshStandardMaterial color="#6B5A42" roughness={0.95} />
            </mesh>
            <SettlingParticles />
          </Tank>
        )}

        {stage.key === "sand_filtration" && (
          <Tank accent={ACCENT.sand_filtration}>
            <mesh position={[0, 0.75, 0]}>
              <boxGeometry args={[2.7, 0.34, 2.1]} />
              <meshStandardMaterial color="#D8C69E" roughness={1} />
            </mesh>
            <mesh position={[0, 0.4, 0]}>
              <boxGeometry args={[2.7, 0.3, 2.1]} />
              <meshStandardMaterial color="#AE9C77" roughness={1} />
            </mesh>
            <mesh position={[0, 0.06, 0]}>
              <boxGeometry args={[2.7, 0.26, 2.1]} />
              <meshStandardMaterial color="#6D7C82" roughness={1} />
            </mesh>
            <Water color="#3BA2B8" clarity={0.55} level={0.72} width={2.7} depth={2.1} y={0.92} />
            <DripLines />
          </Tank>
        )}

        {stage.key === "carbon_filtration" && (
          <Tank accent={ACCENT.carbon_filtration}>
            <mesh position={[0, 0.62, 0]}>
              <cylinderGeometry args={[1.02, 1.02, 1.15, 24]} />
              <meshStandardMaterial color="#1C252D" roughness={0.55} metalness={0.3} />
            </mesh>
            <mesh position={[0, 0.62, 0]}>
              <cylinderGeometry args={[1.02, 1.02, 1.15, 24]} />
              <meshBasicMaterial color="#5BE0F5" wireframe transparent opacity={0.22} />
            </mesh>
            <Water color="#2F98B0" clarity={0.6} level={0.5} width={2.7} depth={2.1} y={1.2} />
            <CarbonParticles />
          </Tank>
        )}

        {stage.key === "disinfection" && (
          <group>
            <mesh position={[0, 0.85, 0]} rotation={[0, 0, Math.PI / 2]}>
              <cylinderGeometry args={[0.5, 0.5, 2.6, 32]} />
              <meshPhysicalMaterial
                color="#6F5BFF"
                transparent
                opacity={0.32}
                transmission={0.8}
                roughness={0.1}
                metalness={0.1}
              />
            </mesh>
            <mesh position={[0, 0.85, 0]} rotation={[0, 0, Math.PI / 2]}>
              <cylinderGeometry args={[0.26, 0.26, 2.5, 20]} />
              <meshStandardMaterial
                color="#C6D8FF"
                emissive="#8E7CFF"
                emissiveIntensity={2.4}
                toneMapped={false}
              />
            </mesh>
            <Water color="#3F9EC2" clarity={0.78} level={0.42} width={2.6} depth={1.0} y={0.35} />
            {[0.6, 0.85, 1.1].map((y, i) => (
              <pointLight key={i} position={[0, y, 0]} color="#9F8BFF" intensity={5} distance={1.4} />
            ))}
            <LampRays />
            {[-1.1, 1.1].map((x) => (
              <mesh key={x} position={[x, 0.85, 0]}>
                <cylinderGeometry args={[0.34, 0.4, 0.3, 16]} />
                <meshStandardMaterial color="#22333F" metalness={0.7} roughness={0.3} />
              </mesh>
            ))}
          </group>
        )}

        {stage.key === "quality_monitoring" && (
          <group>
            <mesh position={[0, 0.12, 0]}>
              <boxGeometry args={[2.7, 0.16, 1.9]} />
              <meshStandardMaterial color="#082333" metalness={0.5} roughness={0.4} />
            </mesh>
            {[[-0.75, 0.7], [0, 0.95], [0.75, 0.7]].map(([x, height], i) => (
              <mesh key={i} position={[x, height / 2 + 0.18, 0]}>
                <cylinderGeometry args={[0.14, 0.14, height, 16]} />
                <meshPhysicalMaterial color="#28566B" transparent opacity={0.7} transmission={0.5} />
              </mesh>
            ))}
            {[[-0.75, 0.7], [0, 0.95], [0.75, 0.7]].map(([x, height], i) => (
              <mesh key={`lvl-${i}`} position={[x, 0.42 + i * 0.08, 0]}>
                <cylinderGeometry args={[0.13, 0.13, 0.5, 16]} />
                <meshStandardMaterial
                  color={["#4ED6A0", "#7DE3FF", "#C7F5FF"][i]}
                  emissive={["#00FFC6", "#00D9FF", "#BFF6FF"][i]}
                  emissiveIntensity={1.6}
                  toneMapped={false}
                />
              </mesh>
            ))}
            <ScanBeam />
            <RoundedBox args={[2.3, 0.06, 0.7]} radius={0.03} position={[0, 0.2, 1.05]}>
              <meshStandardMaterial color="#0C394B" metalness={0.6} />
            </RoundedBox>
          </group>
        )}

        {stage.key === "storage" && (
          <Tank accent={ACCENT.storage}>
            <Water color="#2FCFB4" clarity={0.95} level={1.62} width={2.6} depth={2.0} y={0.05} />
            {bubbles.map((bubble, i) => (
              <mesh key={i} position={[bubble.x, 0.3 + i * 0.08, bubble.z]}>
                <sphereGeometry args={[0.035, 6, 6]} />
                <meshBasicMaterial color="#CFFFF4" transparent opacity={0.55} />
              </mesh>
            ))}
          </Tank>
        )}
      </group>

      {!isMobile && (
        <Label
          title={stage.short}
          order={stage.order}
          active={active}
          done={done(state, index)}
        />
      )}


    </group>
  );
}

function SettlingParticles() {
  const group = useRef();
  useFrame((state) => {
    if (!group.current) return;
    group.current.children.forEach((child, i) => {
      const t = (state.clock.elapsedTime * (0.25 + (i % 5) * 0.06) + i * 0.4) % 1;
      child.position.y = 1.5 - t * 1.3;
      child.position.x = Math.sin(i * 2.1 + t * 6) * 0.9;
    });
  });
  return (
    <group ref={group}>
      {Array.from({ length: 22 }).map((_, i) => (
        <mesh key={i}>
          <sphereGeometry args={[0.025 + (i % 4) * 0.012, 6, 6]} />
          <meshStandardMaterial color="#B9D7DE" transparent opacity={0.7} />
        </mesh>
      ))}
    </group>
  );
}

function CarbonParticles() {
  const group = useRef();
  useFrame((state) => {
    if (!group.current) return;
    group.current.children.forEach((child, i) => {
      const angle = state.clock.elapsedTime * 0.6 + i;
      child.position.x = Math.cos(angle) * 0.75;
      child.position.z = Math.sin(angle) * 0.55;
      child.position.y = 0.4 + Math.sin(angle * 1.6) * 0.35;
    });
  });
  return (
    <group ref={group}>
      {Array.from({ length: 18 }).map((_, i) => (
        <mesh key={i}>
          <octahedronGeometry args={[0.055, 0]} />
          <meshStandardMaterial color="#22303A" roughness={0.9} metalness={0.15} />
        </mesh>
      ))}
    </group>
  );
}

function LampRays() {
  const group = useRef();
  useFrame((state) => {
    if (!group.current) return;
    group.current.children.forEach((child, i) => {
      const t = (state.clock.elapsedTime * 0.5 + i * 0.33) % 1;
      child.scale.setScalar(0.6 + t * 2.4);
      child.material.opacity = (1 - t) * 0.22;
    });
  });
  return (
    <group ref={group}>
      {[0, 1, 2].map((i) => (
        <mesh key={i} rotation={[0, 0, Math.PI / 2]} position={[0, 0.85, 0]}>
          <torusGeometry args={[0.62 + i * 0.05, 0.012, 6, 24]} />
          <meshBasicMaterial color="#A997FF" transparent opacity={0.2} />
        </mesh>
      ))}
    </group>
  );
}

function ScanBeam() {
  const mesh = useRef();
  useFrame((state) => {
    if (!mesh.current) return;
    const t = (state.clock.elapsedTime * 0.5) % 1;
    mesh.current.position.y = 0.28 + t * 1.05;
    mesh.current.material.opacity = 0.5 - Math.abs(t - 0.5) * 0.6;
  });
  return (
    <mesh ref={mesh} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.9, 0]}>
      <ringGeometry args={[0.4, 1.1, 32]} />
      <meshBasicMaterial color="#00D9FF" transparent opacity={0.4} side={THREE.DoubleSide} />
    </mesh>
  );
}

function DripLines() {
  const group = useRef();
  useFrame((state) => {
    if (!group.current) return;
    group.current.children.forEach((child, i) => {
      const t = (state.clock.elapsedTime * 0.45 + i * 0.18) % 1;
      child.position.y = 1.62 - t * 0.62;
      child.position.x = -1.0 + (i % 5) * 0.5;
      child.position.z = -0.55 + Math.floor(i / 5) * 0.55;
      child.material.opacity = 0.75 * (1 - t * 0.35);
    });
  });
  return (
    <group ref={group}>
      {Array.from({ length: 10 }).map((_, i) => (
        <mesh key={i}>
          <sphereGeometry args={[0.028, 6, 6]} />
          <meshBasicMaterial color="#8FEFFF" transparent opacity={0.75} />
        </mesh>
      ))}
    </group>
  );
}

function FlowTube({ from, to, color, active, flowing }) {
  const points = useMemo(() => {
    const [x1, , z1] = from;
    const [x2, , z2] = to;
    const mid = new THREE.Vector3((x1 + x2) / 2, Math.max(1, Math.abs(x1 - x2) * 0.1) + 0.55, (z1 + z2) / 2);
    return new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(x1, 0.75, z1),
      mid,
      new THREE.Vector3(x2, 0.75, z2)
    );
  }, [from, to]);

  const tube = useRef();
  useFrame((state) => {
    if (!tube.current) return;
    const pulse = active ? 0.85 + Math.sin(state.clock.elapsedTime * 6) * 0.15 : 0.35;
    tube.current.material.emissiveIntensity = pulse;
  });

  return (
    <group>
      <mesh>
        <tubeGeometry args={[points, 40, 0.055, 6, false]} />
        <meshStandardMaterial
          color="#0E4D66"
          metalness={0.4}
          roughness={0.5}
          transparent
          opacity={0.85}
        />
      </mesh>
      <mesh ref={tube}>
        <tubeGeometry args={[points, 40, 0.032, 6, false]} />
        <meshStandardMaterial
          color={color}
          emissive={color}
          emissiveIntensity={0.4}
          transparent
          opacity={active ? 0.95 : 0.35}
          toneMapped={false}
        />
      </mesh>
      {flowing && <FlowDots curve={points} color={color} />}
    </group>
  );
}

function FlowDots({ curve, color }) {
  const group = useRef();
  useFrame((state) => {
    if (!group.current) return;
    const time = state.clock.elapsedTime;
    group.current.children.forEach((child, i) => {
      const t = (time * 0.28 + i * 0.16) % 1;
      const point = curve.getPoint(t);
      child.position.copy(point);
      child.scale.setScalar(0.6 + Math.sin(t * Math.PI) * 0.6);
    });
  });
  return (
    <group ref={group}>
      {[0, 1, 2].map((i) => (
        <mesh key={i}>
          <sphereGeometry args={[0.055, 8, 8]} />
          <meshBasicMaterial color={color} transparent opacity={0.9} toneMapped={false} />
        </mesh>
      ))}
    </group>
  );
}

function Platform() {
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.09, 0]}>
        <planeGeometry args={[16.8, 7.6]} />
        <meshStandardMaterial color="#051824" metalness={0.5} roughness={0.7} />
      </mesh>
      <gridHelper args={[18, 34, "#0B3A4E", "#082A3A"]} position={[0, -0.04, 0]} />
    </group>
  );
}

function Scene({ currentStage, status, completed, selectedKey, onSelect, hovered, onHover, isMobile, reduced }) {
  const positions = useMemo(() => {
    const rows = [STAGES.slice(0, 4), STAGES.slice(4)];
    const result = {};
    rows.forEach((row, rowIndex) => {
      const spacing = 3.5;
      const offset = ((row.length - 1) * spacing) / 2;
      row.forEach((stage, index) => {
        result[stage.key] = [index * spacing - offset, 0, rowIndex === 0 ? 0.4 : -3.5];
      });
    });
    return result;
  }, []);

  const camera = useRef();
  useFrame((state, delta) => {
    if (!camera.current) return;
    const key = selectedKey || currentStage;
    const position = positions[key] || [0, 0, 0];
    const targetX = position[0] * (isMobile ? 0.12 : 0.34);
    const targetZ = position[2] * 0.34 + 1.6;
    const baseZ = isMobile ? 16.8 : 8.2;
    const baseY = isMobile ? 7.6 : 4.9;
    camera.current.position.x += (targetX - camera.current.position.x) * 0.025;
    camera.current.position.z += (targetZ + baseZ - camera.current.position.z) * 0.025;
    camera.current.lookAt(0, isMobile ? 1.5 : 1.05, isMobile ? -0.4 : position[2] * 0.6);
    if (!reduced) {
      camera.current.position.y = baseY + Math.sin(state.clock.elapsedTime * 0.2) * 0.12;
    }
  });

  return (
    <>
      <color attach="background" args={["#041019"]} />
      <fog attach="fog" args={["#041019", 12, 34]} />
      <perspectiveCamera
        ref={camera}
        makeDefault
        position={isMobile ? [0, 7.6, 16.8] : [0, 4.9, 9.8]}
        fov={isMobile ? 46 : 44}
      />
      <ambientLight intensity={0.55} color="#7BC8E8" />
      <directionalLight position={[4, 9, 6]} intensity={1.5} color="#CDEFFF" />
      <pointLight position={[-6, 3, 2]} intensity={22} color="#00D9FF" distance={22} decay={2} />
      <pointLight position={[6, 3, -4]} intensity={20} color="#00FFC6" distance={22} decay={2} />

      <Platform />

      {STAGES.slice(0, -1).map((stage, index) => {
        const next = STAGES[index + 1];
        const from = positions[stage.key];
        const to = positions[next.key];
        const currentIndex = KEY_INDEX[currentStage];
        const completedThrough = status === "completed" ? 8 : currentIndex;
        const stageIndex = KEY_INDEX[stage.key];
        return (
          <FlowTube
            key={`${stage.key}-${next.key}`}
            from={from}
            to={to}
            color={ACCENT[next.key]}
            active={stageIndex < completedThrough && stageIndex >= completedThrough - 2}
            flowing={status === "running" && stageIndex === completedThrough - 1}
          />
        );
      })}

      {STAGES.map((stage, index) => (
        <Station
          key={stage.key}
          stage={stage}
          index={index}
          state={status}
          position={positions[stage.key]}
          onSelect={onSelect}
          hovered={hovered === stage.key}
          current={currentStage === stage.key && status !== "completed"}
          hasData={completed}
          isMobile={isMobile}
        />
      ))}
    </>
  );
}

export default function TreatmentPlantScene({
  currentStage = "collection",
  status = "idle",
  completed = false,
  selectedKey,
  onSelect,
  height = 460,
}) {
  const isMobile = useIsMobile(900);
  const reduced = useReducedMotion();
  const [hovered, setHovered] = useState(null);

  return (
    <div style={{ height }} className="relative w-full overflow-hidden rounded-2xl border border-cyan/15 bg-abyss">
      <Canvas
        dpr={isMobile ? [1, 1.3] : [1, 1.75]}
        gl={{ antialias: !isMobile, alpha: false }}
        camera={{ position: isMobile ? [0, 7.6, 16.8] : [0, 4.9, 9.8], fov: isMobile ? 46 : 44 }}
        onPointerMissed={() => onSelect?.(null)}
      >
        <Scene
          currentStage={currentStage}
          status={status}
          completed={completed}
          selectedKey={selectedKey}
          onSelect={onSelect}
          hovered={hovered}
          onHover={setHovered}
          isMobile={isMobile}
          reduced={reduced}
        />
      </Canvas>
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-abyss to-transparent" />
      <div className="pointer-events-none absolute left-3 top-3 rounded-lg border border-white/10 bg-abyss/70 px-2.5 py-1.5 text-[10px] uppercase tracking-widest text-mist backdrop-blur">
        Simulated plant · click a stage
      </div>
    </div>
  );
}
