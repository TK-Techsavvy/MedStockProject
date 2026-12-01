
import React, { useMemo, useRef } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { OrbitControls, Html } from "@react-three/drei";
import * as THREE from "three";
import {
  FaCapsules,
  FaChartLine,
  FaBriefcaseMedical,
  FaFileAlt,
  FaUserMd,
  FaShoppingCart,
  FaClipboardList,
} from "react-icons/fa";

/* =========================================================
   MEDISTOCK MODULES
   Existing 5 + 2 new icons = 7 total
========================================================= */

const modules = [
  {
    name: "Inventory System",
    icon: FaCapsules,
    position: [0, 3.1, 0],
  },
  {
    name: "Reports System",
    icon: FaChartLine,
    position: [2.43, 1.93, 0],
  },
  {
    name: "Orders / Procurement",
    icon: FaShoppingCart,
    position: [3.04, -0.69, 0],
  },
  {
    name: "Transactions / Activity",
    icon: FaClipboardList,
    position: [1.35, -2.79, 0],
  },
  {
    name: "Support System",
    icon: FaBriefcaseMedical,
    position: [-1.35, -2.79, 0],
  },
  {
    name: "Records / Database",
    icon: FaFileAlt,
    position: [-3.04, -0.69, 0],
  },
  {
    name: "User / Analysis",
    icon: FaUserMd,
    position: [-2.43, 1.93, 0],
  },
];

/* =========================================================
   PARTICLES
   Particles continuously rotate even while zooming
========================================================= */

const Particles = () => {
  const particlesRef = useRef();

  const positions = useMemo(() => {
    const array = new Float32Array(800 * 3);

    for (let i = 0; i < 800; i++) {
      array[i * 3] = (Math.random() - 0.5) * 14;
      array[i * 3 + 1] = (Math.random() - 0.5) * 14;
      array[i * 3 + 2] = (Math.random() - 0.5) * 14;
    }

    return array;
  }, []);

  useFrame((state, delta) => {
    if (!particlesRef.current) return;

    // Particles NEVER stop spinning
    particlesRef.current.rotation.y += delta * 0.035;
    particlesRef.current.rotation.x += delta * 0.008;
  });

  return (
    <points ref={particlesRef}>
      <bufferGeometry>
        <bufferAttribute
          attach="attributes-position"
          count={positions.length / 3}
          array={positions}
          itemSize={3}
        />
      </bufferGeometry>

      <pointsMaterial
        size={0.025}
        transparent
        opacity={0.65}
        depthWrite={false}
      />
    </points>
  );
};

/* =========================================================
   CONNECTION LINES
   All lines remain attached to the same network group
========================================================= */

const ConnectionLines = () => {
  return (
    <>
      {modules.map((module, index) => {
        const points = [
          new THREE.Vector3(0, 0, 0),
          new THREE.Vector3(...module.position),
        ];

        const geometry = new THREE.BufferGeometry().setFromPoints(points);

        return (
          <group key={index}>
            {/* Glow line */}
            <line geometry={geometry}>
              <lineBasicMaterial
                transparent
                opacity={0.15}
                linewidth={2}
              />
            </line>

            {/* Main connection */}
            <line geometry={geometry}>
              <lineBasicMaterial
                transparent
                opacity={0.5}
              />
            </line>

            {/* Endpoint */}
            <mesh position={module.position}>
              <sphereGeometry args={[0.055, 12, 12]} />
              <meshBasicMaterial />
            </mesh>
          </group>
        );
      })}
    </>
  );
};

/* =========================================================
   MEDISTOCK CENTRE
========================================================= */

const MediStockCenter = () => {
  return (
    <group>
      {/* Outer glow */}
      <mesh>
        <sphereGeometry args={[0.72, 32, 32]} />
        <meshBasicMaterial
          transparent
          opacity={0.08}
        />
      </mesh>

      {/* Main centre */}
      <mesh>
        <sphereGeometry args={[0.48, 32, 32]} />
        <meshBasicMaterial />
      </mesh>

      {/* Inner sphere */}
      <mesh>
        <sphereGeometry args={[0.34, 32, 32]} />
        <meshBasicMaterial />
      </mesh>

      {/* Rings */}
      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.7, 0.018, 12, 80]} />
        <meshBasicMaterial
          transparent
          opacity={0.65}
        />
      </mesh>

      <mesh rotation={[0, Math.PI / 2, 0]}>
        <torusGeometry args={[0.62, 0.012, 12, 80]} />
        <meshBasicMaterial
          transparent
          opacity={0.4}
        />
      </mesh>

      {/* Centre label */}
      <Html
        center
        distanceFactor={8}
        transform={false}
      >
        <div
          style={{
            color: "#ffffff",
            fontSize: "13px",
            fontWeight: "700",
            letterSpacing: "1px",
            whiteSpace: "nowrap",
            textShadow: "0 0 10px rgba(0,150,255,0.9)",
            pointerEvents: "none",
          }}
        >
          MediStock
        </div>
      </Html>
    </group>
  );
};

/* =========================================================
   MODULE ICONS
   Fixed positions relative to the network
========================================================= */

const ModuleIcons = () => {
  return (
    <>
      {modules.map((module, index) => {
        const Icon = module.icon;

        return (
          <group
            key={index}
            position={module.position}
          >
            <Html
              center
              transform={false}
            >
              <div
                style={{
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  justifyContent: "center",
                  pointerEvents: "none",
                }}
              >
                {/* Icon */}
                <div
                  style={{
                    width: "44px",
                    height: "44px",
                    borderRadius: "50%",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    background:
                      "rgba(0, 84, 154, 0.92)",
                    border:
                      "1px solid rgba(100,190,255,0.9)",
                    boxShadow:
                      "0 0 16px rgba(0,140,255,0.75)",
                  }}
                >
                  <Icon
                    size={19}
                    color="#ffffff"
                  />
                </div>

                {/* Label */}
                <div
                  style={{
                    marginTop: "7px",
                    color: "#ffffff",
                    fontSize: "9px",
                    fontWeight: "600",
                    whiteSpace: "nowrap",
                    textAlign: "center",
                    textShadow:
                      "0 0 8px rgba(0,0,0,0.95)",
                  }}
                >
                  {module.name}
                </div>
              </div>
            </Html>
          </group>
        );
      })}
    </>
  );
};

/* =========================================================
   MEDISTOCK NETWORK
   EVERYTHING IS ONE SINGLE 3D GROUP
========================================================= */

const MediStockNetwork = () => {
  const networkRef = useRef();
  const { camera } = useThree();

  useFrame((state, delta) => {
    if (!networkRef.current) return;

    /*
      Clockwise rotation.
      Z-axis rotation makes the complete network
      rotate like a clock.
    */
    networkRef.current.rotation.z -= delta * 0.18;

    /*
      Very small floating movement for the entire
      network only. Nothing inside moves independently.
    */
    networkRef.current.position.x =
      Math.sin(Date.now() * 0.0005) * 0.04;

    /*
      Reveal the complete network when the user
      zooms toward the centre.
    */
    const distance = camera.position.length();

    networkRef.current.visible = distance <= 8.5;
  });

  return (
    /*
      IMPORTANT:
      Centre + 7 icons + all connection lines
      are contained in ONE group.
    */
    <group ref={networkRef}>
      <ConnectionLines />
      <MediStockCenter />
      <ModuleIcons />
    </group>
  );
};

/* =========================================================
   SCENE
========================================================= */

const Scene = () => {
  return (
    <>
      {/* Always-moving background */}
      <Particles />

      {/* Complete MediStock network */}
      <MediStockNetwork />

      <OrbitControls
        target={[0, 0, 0]}
        enableZoom={true}
        enableRotate={true}
        enablePan={false}
        minDistance={2.5}
        maxDistance={13}
        zoomSpeed={1.15}
        rotateSpeed={0.45}
        enableDamping={true}
        dampingFactor={0.08}
      />
    </>
  );
};

/* =========================================================
   MAIN COMPONENT
========================================================= */

const ParticleBackground = () => {
  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 0,
        overflow: "hidden",
        background:
          "radial-gradient(circle at center, #06182b 0%, #020912 55%, #01050a 100%)",
      }}
    >
      <Canvas
        camera={{
          position: [0, 0, 13],
          fov: 50,
          near: 0.1,
          far: 100,
        }}
        dpr={[1, 2]}
        gl={{
          antialias: true,
          alpha: true,
        }}
      >
        <Scene />
      </Canvas>

      {/* Subtle overlay */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          pointerEvents: "none",
          background:
            "radial-gradient(circle at center, transparent 30%, rgba(0,0,0,0.25) 100%)",
        }}
      />
    </div>
  );
};

export default ParticleBackground;
