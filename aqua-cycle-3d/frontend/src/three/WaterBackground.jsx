import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import CanvasFallback from "./CanvasFallback";
import { useIsMobile, useReducedMotion, useWebGLSupport } from "./useEnv";

const FIELD = { width: 46, height: 26, depth: 22 };
const CLICKABLE_SELECTOR =
  'a,button,input,select,textarea,label,summary,[role="button"],[role="link"],[role="tab"],[data-no-ripple],.no-ripple';

function Particles({ pointer, rippleRef, reduced, count }) {
  const points = useRef();
  const { width, height, camera } = useThree();

  const { positions, base, speeds } = useMemo(() => {
    const positions = new Float32Array(count * 3);
    const base = new Float32Array(count * 3);
    const speeds = new Float32Array(count);
    for (let i = 0; i < count; i += 1) {
      const x = (Math.random() - 0.5) * FIELD.width;
      const y = (Math.random() - 0.5) * FIELD.height;
      const z = (Math.random() - 0.5) * FIELD.depth;
      positions.set([x, y, z], i * 3);
      base.set([x, y, z], i * 3);
      speeds[i] = 0.25 + Math.random() * 0.9;
    }
    return { positions, base, speeds };
  }, [count]);

  const colors = useMemo(() => {
    const array = new Float32Array(count * 3);
    const cyan = new THREE.Color("#00D9FF");
    const aqua = new THREE.Color("#00FFC6");
    const pale = new THREE.Color("#BFF6FF");
    for (let i = 0; i < count; i += 1) {
      const pick = Math.random();
      const color = pick > 0.82 ? pale : pick > 0.5 ? aqua : cyan;
      array.set([color.r, color.g, color.b], i * 3);
    }
    return array;
  }, [count]);

  useFrame((state, delta) => {
    if (!points.current) return;
    const time = state.clock.elapsedTime;
    const attribute = points.current.geometry.attributes.position;
    const array = attribute.array;
    const pointerWorld = pointer.current;
    const ripple = rippleRef.current;
    const rippleAge = ripple ? time - ripple.time : 99;
    const step = Math.min(delta, 0.05);

    for (let i = 0; i < count; i += 1) {
      const index = i * 3;
      const bx = base[index];
      const by = base[index + 1];
      const bz = base[index + 2];
      const speed = speeds[i];

      let x = bx + Math.sin(time * 0.18 * speed + by * 0.22) * 1.5;
      let y = by + Math.cos(time * 0.15 * speed + bx * 0.18) * 1.05;
      let z = bz + Math.sin(time * 0.1 * speed + bx * 0.12) * 0.9;

      // Cursor: gentle fluid displacement around the pointer.
      const px = pointerWorld.x;
      const py = pointerWorld.y;
      const dx = x - px;
      const dy = y - py;
      const distance = Math.sqrt(dx * dx + dy * dy) + 0.0001;
      const influence = Math.max(0, 1 - distance / 6.5);
      if (influence > 0) {
        const push = influence * influence * 1.6;
        x += (dx / distance) * push + Math.sin(time * 1.6 + i) * 0.04;
        y += (dy / distance) * push + Math.cos(time * 1.4 + i) * 0.04;
      }

      // Click: outward burst that decays.
      if (rippleAge < 1.6) {
        const rx = x - ripple.x;
        const ry = y - ripple.y;
        const rd = Math.sqrt(rx * rx + ry * ry) + 0.0001;
        const wave = Math.max(0, 1 - Math.abs(rd - rippleAge * 9) / 4);
        const burst = wave * (1 - rippleAge / 1.6) * 2.4;
        x += (rx / rd) * burst;
        y += (ry / rd) * burst;
        z += burst * 0.35;
      }

      array[index] = x;
      array[index + 1] = y;
      array[index + 2] = z;
    }
    attribute.needsUpdate = true;

    // Subtle camera parallax toward the pointer.
    if (!reduced) {
      const targetX = pointerWorld.x * 0.035;
      const targetY = pointerWorld.y * 0.02;
      camera.position.x += (targetX - camera.position.x) * 0.04;
      camera.position.y += (targetY - camera.position.y) * 0.04;
      camera.lookAt(0, 0, 0);
    }
  });

  return (
    <points ref={points} frustumCulled={false}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
        <bufferAttribute attach="attributes-color" args={[colors, 3]} />
      </bufferGeometry>
      <pointsMaterial
        size={0.13}
        sizeAttenuation
        vertexColors
        transparent
        opacity={0.85}
        depthWrite={false}
        blending={THREE.AdditiveBlending}
      />
    </points>
  );
}

function Ripple({ x, y, color, onDone, reduced }) {
  const ring = useRef();
  const second = useRef();
  const started = useRef(null);

  useFrame((state) => {
    if (started.current === null) started.current = state.clock.elapsedTime;
    const age = state.clock.elapsedTime - started.current;
    const life = reduced ? 0.9 : 2.1;
    const t = Math.min(1, age / life);
    if (ring.current) {
      const scale = 0.15 + t * 4.6;
      ring.current.scale.setScalar(scale);
      ring.current.material.opacity = (1 - t) * 0.55;
    }
    if (second.current) {
      const scale = 0.1 + Math.max(0, t - 0.12) * 3.2;
      second.current.scale.setScalar(scale);
      second.current.material.opacity = Math.max(0, (1 - t) * 0.3);
    }
    if (t >= 1) onDone();
  });

  return (
    <group position={[x, y, -1]}>
      <mesh ref={ring}>
        <ringGeometry args={[0.93, 1, 64]} />
        <meshBasicMaterial
          color={color}
          transparent
          opacity={0.55}
          side={THREE.DoubleSide}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </mesh>
      <mesh ref={second}>
        <ringGeometry args={[0.88, 1, 48]} />
        <meshBasicMaterial
          color="#00FFC6"
          transparent
          opacity={0.3}
          side={THREE.DoubleSide}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </mesh>
      <mesh>
        <circleGeometry args={[0.34, 20]} />
        <meshBasicMaterial color={color} transparent opacity={0.22} blending={THREE.AdditiveBlending} />
      </mesh>
    </group>
  );
}

function Scene({ reduced, count, rippleRef }) {
  const pointer = useRef(new THREE.Vector3(0, 0, 0));
  const { camera, size } = useThree();
  const [ripples, setRipples] = useState([]);

  useEffect(() => {
    const handlePointer = (event) => {
      const visibleHeight = 2 * Math.tan((camera.fov * Math.PI) / 360) * camera.position.z;
      const visibleWidth = (visibleHeight * (size.width / size.height)) / 1;
      pointer.current.x = (event.clientX / window.innerWidth - 0.5) * visibleWidth;
      pointer.current.y = -(event.clientY / window.innerHeight - 0.5) * visibleHeight;
    };
    window.addEventListener("pointermove", handlePointer, { passive: true });

    const handleClick = (event) => {
      const target = event.target;
      if (target instanceof Element && target.closest(CLICKABLE_SELECTOR)) return;
      const visibleHeight = 2 * Math.tan((camera.fov * Math.PI) / 360) * camera.position.z;
      const visibleWidth = visibleHeight * (size.width / size.height);
      const x = (event.clientX / window.innerWidth - 0.5) * visibleWidth;
      const y = -(event.clientY / window.innerHeight - 0.5) * visibleHeight;
      const color = Math.random() > 0.55 ? "#00FFC6" : "#00D9FF";
      rippleRef.current = { x, y, time: 0 };
      setRipples((current) => [
        ...current.slice(-4),
        { id: `${Date.now()}-${Math.random()}`, x, y, color },
      ]);
    };

    window.addEventListener("click", handleClick);
    return () => {
      window.removeEventListener("pointermove", handlePointer);
      window.removeEventListener("click", handleClick);
    };
  }, [camera, size.width, size.height, rippleRef]);

  // Translate the stored screen-space click into a ripple-start timestamp for particles.
  useFrame((state) => {
    if (rippleRef.current && rippleRef.current.time === 0) {
      rippleRef.current.time = state.clock.elapsedTime;
    }
  });

  return (
    <>
      <fog attach="fog" args={["#061525", 16, 46]} />
      <ambientLight intensity={0.7} color="#5FE8FF" />
      <pointLight position={[14, 10, 16]} intensity={70} color="#00D9FF" distance={60} decay={2} />
      <pointLight position={[-16, -8, 10]} intensity={60} color="#00FFC6" distance={55} decay={2} />
      <Particles pointer={pointer} rippleRef={rippleRef} reduced={reduced} count={count} />
      {ripples.map((ripple) => (
        <Ripple
          key={ripple.id}
          x={ripple.x}
          y={ripple.y}
          color={ripple.color}
          reduced={reduced}
          onDone={() => setRipples((current) => current.filter((item) => item.id !== ripple.id))}
        />
      ))}
    </>
  );
}

export default function WaterBackground() {
  const supported = useWebGLSupport();
  const reduced = useReducedMotion();
  const mobile = useIsMobile();
  const rippleRef = useRef(null);
  const [failed, setFailed] = useState(false);

  const handleCreated = useCallback(({ gl }) => {
    gl.setClearColor("#061525", 1);
  }, []);

  if (!supported || failed) {
    return (
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0"
        style={{
          background:
            "radial-gradient(1000px 600px at 20% 0%, rgba(0,217,255,0.16), transparent 60%), radial-gradient(900px 700px at 80% 100%, rgba(0,255,198,0.1), transparent 60%)",
        }}
      />
    );
  }

  return (
    <div className="pointer-events-none fixed inset-0 z-0" aria-hidden="true">
      <Canvas
        dpr={mobile ? [1, 1.25] : [1, 1.7]}
        camera={{ position: [0, 0, 18], fov: 55, near: 0.1, far: 90 }}
        gl={{ antialias: false, alpha: true, powerPreference: "high-performance" }}
        onCreated={handleCreated}
        onError={() => setFailed(true)}
      >
        <Scene reduced={reduced} count={mobile ? 420 : 1150} rippleRef={rippleRef} />
      </Canvas>
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_25%,rgba(4,16,28,0.72)_100%)]" />
    </div>
  );
}

export { CanvasFallback };
