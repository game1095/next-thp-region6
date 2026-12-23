"use client";

import React, {
  Component,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import Image from "next/image";
import * as THREE from "three";
import { Canvas, useFrame } from "@react-three/fiber";
import { Edges, OrbitControls } from "@react-three/drei";
import type { OrbitControls as OrbitControlsImpl } from "three-stdlib";
import { Loader2, Move, RotateCcw, Sun, Sunset } from "lucide-react";
import { useReducedMotion } from "framer-motion";
import { TactileIcon } from "./TactileIcon";
import {
  getLandingSectionPrefsServerSnapshot,
  getLandingSectionPrefsSnapshot,
  parseLandingSectionPrefs,
  subscribeToLandingSectionPrefs,
} from "./landingSectionPrefs";
import {
  createCourtyardTexture,
  createLogoPanelTexture,
  createMainSignTexture,
  createThaiFlagTexture,
} from "./hero3dTextures";

type LightingMode = "day" | "sunset";

interface EdgeTheme {
  color: string;
  opacity: number;
  lineWidth: number;
}

const DEFAULT_CAM_POS = new THREE.Vector3(0.25, 3.65, 16.4);
const DEFAULT_CAM_TARGET = new THREE.Vector3(0, 2.75, -1.1);

// ---------------------------------------------------------------------------
// SSR-safe WebGL availability check ("checking" on SSR prevents flashing fallback image)
// ---------------------------------------------------------------------------
type WebGLSupportStatus = "checking" | "supported" | "unsupported";
let cachedWebGLSupport: WebGLSupportStatus | null = null;

function subscribeNoop() {
  return () => {};
}

function getWebGLSupportSnapshot(): WebGLSupportStatus {
  if (cachedWebGLSupport !== null) return cachedWebGLSupport;
  if (typeof window === "undefined") return "checking";
  try {
    const canvas = document.createElement("canvas");
    const gl =
      canvas.getContext("webgl2") ||
      canvas.getContext("webgl") ||
      canvas.getContext("experimental-webgl");
    cachedWebGLSupport = gl ? "supported" : "unsupported";
  } catch {
    cachedWebGLSupport = "unsupported";
  }
  return cachedWebGLSupport;
}

function getWebGLSupportServerSnapshot(): WebGLSupportStatus {
  return "checking";
}

// ---------------------------------------------------------------------------
// Error Boundary for safe GPU/WebGL fallback to static image
// ---------------------------------------------------------------------------
interface WebGLErrorBoundaryProps {
  fallback: React.ReactNode;
  children: React.ReactNode;
}

interface WebGLErrorBoundaryState {
  hasError: boolean;
}

class WebGLErrorBoundary extends Component<
  WebGLErrorBoundaryProps,
  WebGLErrorBoundaryState
> {
  constructor(props: WebGLErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(): WebGLErrorBoundaryState {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return this.props.fallback;
    }
    return this.props.children;
  }
}

// Helper for crisp landing.md ink outlines (subtle in Lite Mode, bold in Tactile Pop)
function TactileEdges({
  edgeTheme,
  threshold = 22,
}: {
  edgeTheme: EdgeTheme;
  threshold?: number;
}) {
  return (
    <Edges
      threshold={threshold}
      color={edgeTheme.color}
      lineWidth={edgeTheme.lineWidth}
      transparent
      opacity={edgeTheme.opacity}
    />
  );
}

// ---------------------------------------------------------------------------
// 1. Pastel-Pop Sky Dome Shader (Sky Pop #38BDF8 -> Warm Cream #FFFDF8 horizon)
// ---------------------------------------------------------------------------
const SKY_VERTEX_SHADER = `
  varying vec3 vWorldPosition;
  void main() {
    vec4 worldPosition = modelMatrix * vec4(position, 1.0);
    vWorldPosition = worldPosition.xyz;
    gl_Position = projectionMatrix * viewMatrix * worldPosition;
  }
`;

const SKY_FRAGMENT_SHADER = `
  uniform vec3 uTopColor;
  uniform vec3 uMidColor;
  uniform vec3 uHorizonColor;
  uniform vec3 uSunColor;
  uniform vec3 uSunDir;
  varying vec3 vWorldPosition;

  void main() {
    vec3 dir = normalize(vWorldPosition);
    float h = clamp(dir.y, 0.0, 1.0);

    vec3 col = mix(uHorizonColor, uMidColor, smoothstep(0.0, 0.25, h));
    col = mix(col, uTopColor, smoothstep(0.22, 0.72, h));

    float sunAmt = max(dot(dir, normalize(uSunDir)), 0.0);
    col += uSunColor * pow(sunAmt, 12.0) * 0.24;
    col += uSunColor * pow(sunAmt, 96.0) * 0.36;

    gl_FragColor = vec4(col, 1.0);
  }
`;

function PostalSkyDome({ mode }: { mode: LightingMode }) {
  const matRef = useRef<THREE.ShaderMaterial>(null);

  const uniforms = useMemo(
    () => ({
      uTopColor: { value: new THREE.Color("#38BDF8") },
      uMidColor: { value: new THREE.Color("#93DDFA") },
      uHorizonColor: { value: new THREE.Color("#FFFDF8") },
      uSunColor: { value: new THREE.Color("#FEF08A") },
      uSunDir: { value: new THREE.Vector3(-0.52, 0.55, -0.62) },
    }),
    []
  );

  const targets = useMemo(
    () => ({
      day: {
        top: new THREE.Color("#38BDF8"), // landing.md accent-skypop
        mid: new THREE.Color("#93DDFA"),
        horizon: new THREE.Color("#FFFDF8"), // landing.md bg-shell warm cream
        sun: new THREE.Color("#FEF08A"), // landing.md accent-sticky
        sunDir: new THREE.Vector3(-0.52, 0.55, -0.62),
      },
      sunset: {
        top: new THREE.Color("#6D5BD0"), // soft lilac-indigo
        mid: new THREE.Color("#FB923C"), // warm coral-orange
        horizon: new THREE.Color("#FEF08A"), // sunshine horizon
        sun: new THREE.Color("#FFD43B"),
        sunDir: new THREE.Vector3(-0.68, 0.24, -0.68),
      },
    }),
    []
  );

  useFrame((_, delta) => {
    const mat = matRef.current;
    if (!mat) return;
    const t = Math.min(1, delta * 3.5);
    const palette = targets[mode];
    mat.uniforms.uTopColor.value.lerp(palette.top, t);
    mat.uniforms.uMidColor.value.lerp(palette.mid, t);
    mat.uniforms.uHorizonColor.value.lerp(palette.horizon, t);
    mat.uniforms.uSunColor.value.lerp(palette.sun, t);
    mat.uniforms.uSunDir.value.lerp(palette.sunDir, t);
  });

  return (
    <mesh scale={[95, 95, 95]}>
      <sphereGeometry args={[1, 32, 24]} />
      <shaderMaterial
        ref={matRef}
        vertexShader={SKY_VERTEX_SHADER}
        fragmentShader={SKY_FRAGMENT_SHADER}
        uniforms={uniforms}
        side={THREE.BackSide}
        depthWrite={false}
      />
    </mesh>
  );
}

// ---------------------------------------------------------------------------
// 2. Soft Spline-Style Drifting Cream Clouds
// ---------------------------------------------------------------------------
interface CloudClusterDef {
  baseX: number;
  y: number;
  z: number;
  scale: number;
  speed: number;
  puffs: ReadonlyArray<[number, number, number, number]>;
}

const CLOUD_CLUSTERS: readonly CloudClusterDef[] = [
  {
    baseX: -17,
    y: 13.5,
    z: -24,
    scale: 1.32,
    speed: 0.26,
    puffs: [
      [0, 0, 0, 2.25],
      [-2.0, -0.45, 0.2, 1.7],
      [2.0, -0.35, -0.2, 1.8],
      [0.65, 1.3, 0.1, 1.55],
      [-1.05, 0.85, -0.1, 1.3],
    ],
  },
  {
    baseX: -4.2,
    y: 16.3,
    z: -27,
    scale: 1.5,
    speed: 0.2,
    puffs: [
      [0, 0.2, 0, 2.45],
      [-2.35, -0.5, 0.2, 1.75],
      [2.25, -0.4, 0.1, 1.95],
      [-0.65, 1.65, 0, 1.8],
      [1.15, 1.2, -0.1, 1.45],
      [-3.6, -0.95, 0.1, 1.25],
    ],
  },
  {
    baseX: 11.5,
    y: 12.2,
    z: -22,
    scale: 1.4,
    speed: 0.3,
    puffs: [
      [0, 0, 0, 2.4],
      [-2.15, -0.4, 0.3, 1.85],
      [2.4, -0.35, -0.1, 2.0],
      [0.55, 1.35, 0.1, 1.65],
      [3.8, -0.8, 0.1, 1.4],
      [-3.7, -0.9, 0, 1.25],
    ],
  },
  {
    baseX: 23,
    y: 15.6,
    z: -28,
    scale: 1.22,
    speed: 0.22,
    puffs: [
      [0, 0, 0, 2.15],
      [-1.95, -0.4, 0.1, 1.6],
      [1.95, -0.5, -0.1, 1.65],
      [0.35, 1.15, 0, 1.4],
    ],
  },
  {
    baseX: -26,
    y: 9.8,
    z: -23,
    scale: 1.12,
    speed: 0.32,
    puffs: [
      [0, 0, 0, 1.95],
      [1.85, -0.45, 0.1, 1.45],
      [-1.75, -0.5, -0.1, 1.4],
    ],
  },
  {
    baseX: 4.5,
    y: 9.6,
    z: -25,
    scale: 1.02,
    speed: 0.34,
    puffs: [
      [0, 0, 0, 1.8],
      [-1.65, -0.35, 0.1, 1.3],
      [1.75, -0.4, 0, 1.4],
    ],
  },
];

function SoftPostalClouds({
  mode,
  reducedMotion,
}: {
  mode: LightingMode;
  reducedMotion: boolean;
}) {
  const groupRefs = useRef<Array<THREE.Group | null>>([]);
  const topColor = mode === "day" ? "#FFFDF8" : "#FFF1DC";
  const shadowColor = mode === "day" ? "#D5EEFD" : "#FBC4A8";

  useFrame((_, delta) => {
    if (reducedMotion) return;
    for (let i = 0; i < CLOUD_CLUSTERS.length; i++) {
      const grp = groupRefs.current[i];
      if (!grp) continue;
      grp.position.x += CLOUD_CLUSTERS[i].speed * delta;
      if (grp.position.x > 34) {
        grp.position.x = -34;
      }
    }
  });

  return (
    <group>
      {CLOUD_CLUSTERS.map((cloud, idx) => (
        <group
          key={idx}
          ref={(el) => {
            groupRefs.current[idx] = el;
          }}
          position={[cloud.baseX, cloud.y, cloud.z]}
          scale={cloud.scale}
        >
          {cloud.puffs.map(([px, py, pz, radius], pIdx) => (
            <group key={pIdx} position={[px, py, pz]}>
              <mesh>
                <sphereGeometry args={[radius, 18, 14]} />
                <meshBasicMaterial color={topColor} />
              </mesh>
              <mesh
                position={[0.06, -radius * 0.22, 0.1]}
                scale={[0.96, 0.58, 0.92]}
              >
                <sphereGeometry args={[radius, 14, 12]} />
                <meshBasicMaterial color={shadowColor} />
              </mesh>
            </group>
          ))}
        </group>
      ))}
    </group>
  );
}

// ---------------------------------------------------------------------------
// 3. Vertex-Animated Waving Thai Flag (ธงไตรรงค์)
// ---------------------------------------------------------------------------
function WavingThaiFlag({
  flagTexture,
  reducedMotion,
}: {
  flagTexture: THREE.CanvasTexture;
  reducedMotion: boolean;
}) {
  const meshRef = useRef<THREE.Mesh>(null);
  const width = 2.65;
  const height = 1.72;

  const geometry = useMemo(() => {
    const geom = new THREE.PlaneGeometry(width, height, 24, 12);
    geom.translate(-width / 2, 0, 0);
    return geom;
  }, []);

  const basePositions = useMemo(() => {
    const pos = geometry.attributes.position;
    return new Float32Array(pos.array as Float32Array);
  }, [geometry]);

  useEffect(() => {
    return () => {
      geometry.dispose();
    };
  }, [geometry]);

  useFrame(({ clock }) => {
    const mesh = meshRef.current;
    if (!mesh) return;
    const t = reducedMotion ? 1.2 : clock.getElapsedTime() * 3.1;
    const pos = mesh.geometry.attributes.position as THREE.BufferAttribute;

    for (let i = 0; i < pos.count; i++) {
      const ix = i * 3;
      const bx = basePositions[ix];
      const by = basePositions[ix + 1];
      const dist = Math.min(1, Math.abs(bx) / width);
      const wave1 = Math.sin(dist * 5.2 - t) * 0.28 * dist;
      const wave2 = Math.sin(dist * 9.5 - t * 1.45 + by * 1.1) * 0.09 * dist;
      const droop = -0.2 * dist * dist;

      pos.setXYZ(
        i,
        bx + Math.sin(dist * 3.0 - t) * 0.04 * dist,
        by + droop + Math.cos(dist * 4.5 - t) * 0.06 * dist,
        wave1 + wave2
      );
    }
    pos.needsUpdate = true;
    mesh.geometry.computeVertexNormals();
  });

  return (
    <mesh
      ref={meshRef}
      geometry={geometry}
      position={[-0.04, 8.35, 0]}
      rotation={[0, -0.34, 0]}
      castShadow
    >
      <meshStandardMaterial
        map={flagTexture}
        roughness={0.68}
        metalness={0.02}
        side={THREE.DoubleSide}
      />
    </mesh>
  );
}

// ---------------------------------------------------------------------------
// 4. Candy-Coated Tactile Toybox Cars (harmonized with landing.md palette!)
// ---------------------------------------------------------------------------
interface CarDef {
  position: [number, number, number];
  rotationY: number;
  color: string;
  isPickup?: boolean;
  isSuv?: boolean;
  isPostalVan?: boolean;
}

const PARKED_CARS: readonly CarDef[] = [
  // Left wing colonnade bays — clean landing.md postal & pastel-pop palette
  { position: [-9.9, 0, -1.65], rotationY: 0.05, color: "#FFD43B", isPickup: true }, // Sunshine
  { position: [-8.2, 0, -1.55], rotationY: -0.02, color: "#FFFDF8" }, // Cream White
  { position: [-6.5, 0, -1.6], rotationY: 0.02, color: "#38BDF8" }, // Sky Pop
  { position: [-4.8, 0, -1.5], rotationY: -0.04, color: "#27272A", isSuv: true }, // Tactile Ink
  { position: [-3.2, 0, -1.55], rotationY: 0.03, color: "#FF3B30", isPostalVan: true }, // Thailand Post Red Van!
  // Right wing colonnade bays
  { position: [3.2, 0, -1.55], rotationY: -0.02, color: "#FFFDF8" }, // Cream White
  { position: [5.0, 0, -1.6], rotationY: 0.03, color: "#34D399", isSuv: true }, // Mint
  { position: [6.8, 0, -1.52], rotationY: -0.04, color: "#C084FC", isSuv: true }, // Lilac
  { position: [8.6, 0, -1.58], rotationY: 0.02, color: "#FFD43B" }, // Sunshine
  // Foreground far-left parked cars
  { position: [-8.9, 0, 7.6], rotationY: 0.42, color: "#FFFDF8" },
  { position: [-11.4, 0, 6.8], rotationY: 0.35, color: "#38BDF8" },
  // Far-right courtyard cars
  { position: [12.3, 0, 0.35], rotationY: -0.85, color: "#FB923C", isSuv: true }, // Coral Orange
  { position: [14.1, 0, 1.9], rotationY: -0.62, color: "#FF3B30", isPostalVan: true }, // Postal Red Van
];

function TactileToyCar({
  car,
  edgeTheme,
}: {
  car: CarDef;
  edgeTheme: EdgeTheme;
}) {
  const cabinHeight = car.isPostalVan ? 0.68 : car.isSuv ? 0.54 : 0.44;
  const cabinLength = car.isPostalVan
    ? 2.25
    : car.isPickup
      ? 1.12
      : car.isSuv
        ? 1.85
        : 1.45;
  const cabinZ = car.isPostalVan ? -0.15 : car.isPickup ? 0.35 : -0.1;

  return (
    <group position={car.position} rotation={[0, car.rotationY, 0]}>
      {/* Main lower body */}
      <mesh position={[0, 0.44, 0]} castShadow receiveShadow>
        <boxGeometry args={[1.28, 0.46, 2.82]} />
        <meshStandardMaterial color={car.color} roughness={0.62} metalness={0.05} />
        <TactileEdges edgeTheme={edgeTheme} />
      </mesh>

      {/* Cabin / roof */}
      <mesh position={[0, 0.67 + cabinHeight / 2, cabinZ]} castShadow>
        <boxGeometry args={[1.14, cabinHeight, cabinLength]} />
        <meshStandardMaterial
          color={car.isPostalVan ? "#FFFDF8" : car.color}
          roughness={0.62}
          metalness={0.05}
        />
        <TactileEdges edgeTheme={edgeTheme} />
      </mesh>

      {/* Postal Van signature red roof cap */}
      {car.isPostalVan && (
        <mesh position={[0, 0.67 + cabinHeight + 0.05, cabinZ]}>
          <boxGeometry args={[1.1, 0.1, cabinLength * 0.96]} />
          <meshStandardMaterial color="#FF3B30" roughness={0.6} />
        </mesh>
      )}

      {/* Dark tinted windshield & side windows band */}
      <mesh
        position={[
          0,
          0.67 + cabinHeight * (car.isPostalVan ? 0.58 : 0.46),
          car.isPostalVan ? 0.45 : cabinZ,
        ]}
      >
        <boxGeometry
          args={[
            1.16,
            cabinHeight * (car.isPostalVan ? 0.46 : 0.64),
            car.isPostalVan ? 0.96 : cabinLength * 0.93,
          ]}
        />
        <meshStandardMaterial color="#25364A" roughness={0.28} metalness={0.18} />
      </mesh>

      {/* Warm headlights */}
      <mesh position={[-0.44, 0.46, 1.42]}>
        <boxGeometry args={[0.24, 0.12, 0.04]} />
        <meshBasicMaterial color="#FEF08A" />
      </mesh>
      <mesh position={[0.44, 0.46, 1.42]}>
        <boxGeometry args={[0.24, 0.12, 0.04]} />
        <meshBasicMaterial color="#FEF08A" />
      </mesh>

      {/* 4 Wheels with crisp hubcaps */}
      {[
        [-0.62, 0.22, 0.85],
        [0.62, 0.22, 0.85],
        [-0.62, 0.22, -0.85],
        [0.62, 0.22, -0.85],
      ].map(([wx, wy, wz], idx) => (
        <mesh
          key={idx}
          position={[wx, wy, wz]}
          rotation={[0, 0, Math.PI / 2]}
          castShadow
        >
          <cylinderGeometry args={[0.22, 0.22, 0.18, 14]} />
          <meshStandardMaterial color="#18181B" roughness={0.82} />
        </mesh>
      ))}
    </group>
  );
}

// ---------------------------------------------------------------------------
// 5. Lush Tactile Mint-Spring Clay Trees (landing.md #34D399 family)
// ---------------------------------------------------------------------------
interface TreeDef {
  position: [number, number, number];
  scale: number;
  tint: string;
}

const SURROUNDING_TREES: readonly TreeDef[] = [
  { position: [-13.4, 0, -2.5], scale: 1.25, tint: "#34D399" },
  { position: [-15.2, 0, -4.4], scale: 1.45, tint: "#22C55E" },
  { position: [13.2, 0, -2.8], scale: 1.38, tint: "#34D399" },
  { position: [15.4, 0, -4.0], scale: 1.55, tint: "#10B981" },
  { position: [14.6, 0, -1.1], scale: 1.15, tint: "#4ADE80" },
];

function PostalClayTree({ tree }: { tree: TreeDef }) {
  return (
    <group position={tree.position} scale={tree.scale}>
      {/* Warm wood trunk */}
      <mesh position={[0, 1.15, 0]} castShadow>
        <cylinderGeometry args={[0.17, 0.26, 2.3, 10]} />
        <meshStandardMaterial color="#9A6B4C" roughness={0.88} />
      </mesh>
      {/* Rounded Spline-style clay foliage spheres */}
      <mesh position={[0, 2.85, 0]} castShadow receiveShadow>
        <sphereGeometry args={[1.38, 16, 14]} />
        <meshStandardMaterial color={tree.tint} roughness={0.78} />
      </mesh>
      <mesh position={[-0.85, 2.4, 0.45]} castShadow>
        <sphereGeometry args={[0.98, 14, 12]} />
        <meshStandardMaterial color="#22C55E" roughness={0.8} />
      </mesh>
      <mesh position={[0.92, 2.55, 0.35]} castShadow>
        <sphereGeometry args={[1.05, 14, 12]} />
        <meshStandardMaterial color="#4ADE80" roughness={0.76} />
      </mesh>
      <mesh position={[0.15, 3.62, -0.15]} castShadow>
        <sphereGeometry args={[0.92, 14, 12]} />
        <meshStandardMaterial color="#6EE7B7" roughness={0.74} />
      </mesh>
    </group>
  );
}

// ---------------------------------------------------------------------------
// 6. Main Thailand Post Region 6 Building (Warm Cream Clay + Crisp Postal Edges)
// ---------------------------------------------------------------------------
const LEFT_WING_FIN_XS = [-11.2, -10.05, -8.9, -7.75, -6.6, -5.45, -4.3, -3.15, -2.15];
const RIGHT_WING_FIN_XS = [2.15, 3.15, 4.3, 5.45, 6.6, 7.75, 8.9, 10.05, 11.2];
const LEFT_COLUMNS_XS = [-11.1, -9.6, -8.1, -6.6, -5.1, -3.6, -2.2];
const RIGHT_COLUMNS_XS = [2.2, 3.6, 5.1, 6.6, 8.1, 9.6, 11.1];
const AC_UNIT_XS = [-9.5, -7.2, -4.9, -2.7, 2.75, 4.95, 7.15, 9.4];

function Region6Building({
  mode,
  edgeTheme,
  signTexture,
  logoTexture,
}: {
  mode: LightingMode;
  edgeTheme: EdgeTheme;
  signTexture: THREE.CanvasTexture;
  logoTexture: THREE.CanvasTexture;
}) {
  // landing.md Warm Cream Paper architectural surfaces
  const creamLight = "#FFFDF8";
  const creamMid = "#F4EEE3";
  const creamShadow = "#E8E0D2";
  const windowColor = mode === "day" ? "#2E4A68" : "#4A3E63";
  const windowEmissive = mode === "day" ? "#38BDF8" : "#FFD43B";
  const windowEmissiveIntensity = mode === "day" ? 0.14 : 0.72;

  const renderWing = (side: "left" | "right") => {
    const sign = side === "left" ? -1 : 1;
    const centerX = sign * 6.68;
    const finXs = side === "left" ? LEFT_WING_FIN_XS : RIGHT_WING_FIN_XS;
    const colXs = side === "left" ? LEFT_COLUMNS_XS : RIGHT_COLUMNS_XS;

    return (
      <group key={side}>
        {/* 1st Floor recessed back wall */}
        <mesh position={[centerX, 1.25, -4.45]} castShadow receiveShadow>
          <boxGeometry args={[9.15, 2.5, 1.3]} />
          <meshStandardMaterial color={creamShadow} roughness={0.84} />
        </mesh>

        {/* Ground floor office window ribbon */}
        <mesh position={[centerX, 1.4, -3.76]}>
          <boxGeometry args={[8.5, 1.35, 0.12]} />
          <meshStandardMaterial
            color={windowColor}
            emissive={windowEmissive}
            emissiveIntensity={windowEmissiveIntensity * 0.65}
            roughness={0.24}
            metalness={0.18}
          />
        </mesh>

        {/* Ground floor concrete pilotis columns */}
        {colXs.map((cx, i) => (
          <mesh key={i} position={[cx, 1.24, -0.45]} castShadow receiveShadow>
            <boxGeometry args={[0.26, 2.48, 0.28]} />
            <meshStandardMaterial color={creamMid} roughness={0.8} />
            <TactileEdges edgeTheme={edgeTheme} />
          </mesh>
        ))}

        {/* 2nd Floor main volume */}
        <mesh position={[centerX, 3.95, -3.15]} castShadow receiveShadow>
          <boxGeometry args={[9.18, 2.85, 3.9]} />
          <meshStandardMaterial color={creamMid} roughness={0.82} />
        </mesh>

        {/* 2nd-floor continuous office windows */}
        <mesh position={[centerX, 4.18, -1.16]}>
          <boxGeometry args={[8.8, 1.48, 0.12]} />
          <meshStandardMaterial
            color={windowColor}
            emissive={windowEmissive}
            emissiveIntensity={windowEmissiveIntensity}
            roughness={0.22}
            metalness={0.2}
          />
        </mesh>

        {/* Crisp horizontal window mullion */}
        <mesh position={[centerX, 4.3, -1.08]}>
          <boxGeometry args={[8.85, 0.08, 0.08]} />
          <meshStandardMaterial color="#FFFDF8" roughness={0.6} />
        </mesh>

        {/* Overhanging 2nd-floor concrete slab */}
        <mesh position={[centerX, 2.6, -1.55]} castShadow receiveShadow>
          <boxGeometry args={[9.35, 0.34, 4.45]} />
          <meshStandardMaterial color={creamLight} roughness={0.78} />
          <TactileEdges edgeTheme={edgeTheme} />
        </mesh>

        {/* Balcony corridor handrail */}
        <mesh position={[centerX, 3.12, 0.15]} castShadow>
          <boxGeometry args={[9.15, 0.12, 0.14]} />
          <meshStandardMaterial color="#D6CFC2" roughness={0.78} />
        </mesh>

        {/* Overhanging upper roof fascia (projects further forward for iconic slanted silhouette) */}
        <mesh position={[centerX, 5.38, -1.35]} castShadow receiveShadow>
          <boxGeometry args={[9.42, 0.42, 5.1]} />
          <meshStandardMaterial color={creamLight} roughness={0.76} />
          <TactileEdges edgeTheme={edgeTheme} />
        </mesh>

        {/* Crisp ink fascia accent trim */}
        <mesh position={[centerX, 5.16, 1.18]}>
          <boxGeometry args={[9.38, 0.07, 0.08]} />
          <meshStandardMaterial color="#18181B" roughness={0.8} />
        </mesh>

        {/* Signature Slanted Concrete Brise-Soleil Fins */}
        {finXs.map((fx, idx) => (
          <mesh
            key={idx}
            position={[fx, 3.98, 0.72]}
            rotation={[-0.24, 0, 0]}
            castShadow
            receiveShadow
          >
            <boxGeometry args={[0.16, 2.75, 0.72]} />
            <meshStandardMaterial color={creamLight} roughness={0.78} />
            <TactileEdges edgeTheme={edgeTheme} />
          </mesh>
        ))}

        {/* Side outer concrete wall */}
        <mesh position={[sign * 11.34, 3.98, -1.35]} castShadow receiveShadow>
          <boxGeometry args={[0.24, 2.85, 4.8]} />
          <meshStandardMaterial color={creamLight} roughness={0.78} />
          <TactileEdges edgeTheme={edgeTheme} />
        </mesh>
      </group>
    );
  };

  return (
    <group position={[0, 0, -2.0]}>
      {renderWing("left")}
      {renderWing("right")}

      {/* Compact AC outdoor condenser units inside 2nd-floor bays */}
      {AC_UNIT_XS.map((ax, idx) => (
        <group key={idx} position={[ax, 3.18, -0.52]}>
          <mesh castShadow>
            <boxGeometry args={[0.68, 0.56, 0.34]} />
            <meshStandardMaterial color="#FFFDF8" roughness={0.75} />
            <TactileEdges edgeTheme={edgeTheme} />
          </mesh>
          <mesh position={[-0.1, 0, 0.18]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.18, 0.18, 0.03, 14]} />
            <meshStandardMaterial color="#3F4756" roughness={0.7} />
          </mesh>
        </group>
      ))}

      {/* --- CENTRAL ENTRANCE TOWER & SIGNBOARD --- */}
      <mesh position={[0, 2.85, -2.2]} castShadow receiveShadow>
        <boxGeometry args={[4.3, 5.7, 5.2]} />
        <meshStandardMaterial color={creamLight} roughness={0.78} />
        <TactileEdges edgeTheme={edgeTheme} />
      </mesh>

      {/* Recessed white top panel with Thailand Post emblem */}
      <mesh position={[0, 4.92, 0.44]}>
        <planeGeometry args={[3.72, 1.12]} />
        <meshBasicMaterial map={logoTexture} />
      </mesh>

      {/* Iconic Postal Red Main Signboard (#FF3B30) */}
      <mesh position={[0, 3.55, 0.46]} castShadow>
        <boxGeometry args={[3.78, 1.48, 0.14]} />
        <meshStandardMaterial color="#FF3B30" roughness={0.58} />
        <TactileEdges edgeTheme={edgeTheme} />
      </mesh>
      <mesh position={[0, 3.55, 0.54]}>
        <planeGeometry args={[3.72, 1.42]} />
        <meshBasicMaterial map={signTexture} />
      </mesh>

      {/* Central glass entrance doors */}
      <mesh position={[0, 1.2, 0.38]}>
        <boxGeometry args={[3.2, 2.15, 0.12]} />
        <meshStandardMaterial
          color={mode === "day" ? "#254261" : "#3E3852"}
          emissive={mode === "day" ? "#38BDF8" : "#FFD43B"}
          emissiveIntensity={mode === "day" ? 0.18 : 0.78}
          roughness={0.22}
          metalness={0.22}
        />
      </mesh>
      <mesh position={[0, 1.2, 0.46]}>
        <boxGeometry args={[0.08, 2.15, 0.06]} />
        <meshStandardMaterial color="#FFFDF8" roughness={0.5} />
      </mesh>

      {/* Projecting Covered Entrance Portico */}
      <mesh position={[0, 2.48, 1.12]} castShadow receiveShadow>
        <boxGeometry args={[4.25, 0.28, 1.9]} />
        <meshStandardMaterial color={creamLight} roughness={0.76} />
        <TactileEdges edgeTheme={edgeTheme} />
      </mesh>
      {/* Postal Red inner fascia accent (#FF3B30) */}
      <mesh position={[0, 2.31, 1.05]}>
        <boxGeometry args={[3.75, 0.14, 1.55]} />
        <meshStandardMaterial color="#FF3B30" roughness={0.58} />
      </mesh>

      {/* Twin White Portico Columns */}
      {[-1.88, 1.88].map((px, i) => (
        <mesh key={i} position={[px, 1.22, 1.88]} castShadow receiveShadow>
          <boxGeometry args={[0.26, 2.44, 0.26]} />
          <meshStandardMaterial color={creamLight} roughness={0.76} />
          <TactileEdges edgeTheme={edgeTheme} />
        </mesh>
      ))}

      {/* Entrance Steps */}
      <mesh position={[0, 0.12, 1.45]} receiveShadow>
        <boxGeometry args={[4.05, 0.24, 1.75]} />
        <meshStandardMaterial color="#F1EAE0" roughness={0.82} />
        <TactileEdges edgeTheme={edgeTheme} />
      </mesh>
      <mesh position={[0, 0.05, 2.42]} receiveShadow>
        <boxGeometry args={[4.35, 0.1, 0.45]} />
        <meshStandardMaterial color="#E5DDD0" roughness={0.84} />
      </mesh>

      {/* Twin Ornamental Potted Plants */}
      {[-1.35, 1.35].map((px, i) => (
        <group key={i} position={[px, 0.24, 2.02]}>
          <mesh position={[0, 0.22, 0]} castShadow>
            <cylinderGeometry args={[0.24, 0.17, 0.44, 12]} />
            <meshStandardMaterial color="#FEF08A" roughness={0.72} />
          </mesh>
          <mesh position={[0, 0.62, 0]} castShadow>
            <sphereGeometry args={[0.31, 12, 10]} />
            <meshStandardMaterial color="#34D399" roughness={0.78} />
          </mesh>
        </group>
      ))}

      {/* Twin Warm Cream Stone Benches */}
      {[-0.62, 0.62].map((bx, i) => (
        <group key={i} position={[bx, 0.24, 2.28]}>
          <mesh position={[0, 0.24, 0]} castShadow>
            <boxGeometry args={[0.78, 0.08, 0.28]} />
            <meshStandardMaterial color="#FFFDF8" roughness={0.76} />
            <TactileEdges edgeTheme={edgeTheme} />
          </mesh>
          <mesh position={[-0.24, 0.11, 0]}>
            <boxGeometry args={[0.1, 0.22, 0.22]} />
            <meshStandardMaterial color="#E5DDD0" roughness={0.82} />
          </mesh>
          <mesh position={[0.24, 0.11, 0]}>
            <boxGeometry args={[0.1, 0.22, 0.22]} />
            <meshStandardMaterial color="#E5DDD0" roughness={0.82} />
          </mesh>
        </group>
      ))}

      {/* Iconic Miniature Red Thailand Post Mailbox (ตู้ไปรษณีย์แดง!) */}
      <group position={[2.42, 0, 1.88]}>
        {/* Pedestal stand */}
        <mesh position={[0, 0.24, 0]} castShadow>
          <cylinderGeometry args={[0.09, 0.12, 0.48, 12]} />
          <meshStandardMaterial color="#18181B" roughness={0.75} />
        </mesh>
        {/* Classic round red cylinder body */}
        <mesh position={[0, 0.72, 0]} castShadow>
          <cylinderGeometry args={[0.22, 0.22, 0.56, 16]} />
          <meshStandardMaterial color="#FF3B30" roughness={0.52} />
        </mesh>
        {/* Domed top cap */}
        <mesh position={[0, 1.02, 0]} castShadow>
          <sphereGeometry args={[0.23, 16, 12, 0, Math.PI * 2, 0, Math.PI / 2]} />
          <meshStandardMaterial color="#18181B" roughness={0.62} />
        </mesh>
        {/* Mail drop slot & sunshine badge */}
        <mesh position={[0, 0.85, 0.21]}>
          <boxGeometry args={[0.2, 0.05, 0.04]} />
          <meshStandardMaterial color="#18181B" roughness={0.7} />
        </mesh>
        <mesh position={[0, 0.68, 0.22]}>
          <boxGeometry args={[0.14, 0.1, 0.02]} />
          <meshStandardMaterial color="#FFD43B" roughness={0.55} />
        </mesh>
      </group>
    </group>
  );
}

// ---------------------------------------------------------------------------
// 7. Foreground Left Flagpole Lawn Island & Right Sacred Shrine Garden
// ---------------------------------------------------------------------------
function ForegroundGrounds({
  flagTexture,
  edgeTheme,
  reducedMotion,
}: {
  flagTexture: THREE.CanvasTexture;
  edgeTheme: EdgeTheme;
  reducedMotion: boolean;
}) {
  return (
    <group>
      {/* --- LEFT-CENTER FLAGPOLE LAWN ISLAND --- */}
      <group position={[-3.3, 0, 5.75]}>
        {/* Warm cream concrete curb */}
        <mesh position={[0, 0.09, 0]} receiveShadow>
          <cylinderGeometry args={[3.25, 3.35, 0.18, 32]} />
          <meshStandardMaterial color="#FFFDF8" roughness={0.82} />
        </mesh>
        {/* Fresh Mint-Spring grass pad */}
        <mesh position={[0, 0.15, 0]} receiveShadow>
          <cylinderGeometry args={[3.05, 3.12, 0.12, 32]} />
          <meshStandardMaterial color="#4ADE80" roughness={0.85} />
        </mesh>
        {/* Rounded manicured hedges */}
        {[
          [-2.3, 0.34, 0.8, 0.52],
          [-1.55, 0.38, 1.55, 0.58],
          [-0.4, 0.35, 1.95, 0.48],
          [1.2, 0.36, 1.65, 0.52],
          [2.15, 0.32, 0.9, 0.45],
          [0.2, 0.35, -1.1, 0.45],
        ].map(([bx, by, bz, r], i) => (
          <mesh
            key={i}
            position={[bx, by, bz]}
            scale={[1.32, 0.72, 1.0]}
            castShadow
          >
            <sphereGeometry args={[r, 14, 12]} />
            <meshStandardMaterial
              color={i % 2 === 0 ? "#22C55E" : "#34D399"}
              roughness={0.8}
            />
          </mesh>
        ))}

        {/* Decorative terracotta planter ring */}
        <mesh position={[0.45, 0.24, 0.35]} rotation={[-Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.48, 0.09, 10, 22]} />
          <meshStandardMaterial color="#FB923C" roughness={0.74} />
        </mesh>

        {/* Compact silver info board on left lawn edge */}
        <group position={[-2.15, 0.2, -0.75]}>
          <mesh position={[-0.35, 0.45, 0]}>
            <cylinderGeometry args={[0.03, 0.03, 0.9, 8]} />
            <meshStandardMaterial color="#71717A" roughness={0.6} />
          </mesh>
          <mesh position={[0.35, 0.45, 0]}>
            <cylinderGeometry args={[0.03, 0.03, 0.9, 8]} />
            <meshStandardMaterial color="#71717A" roughness={0.6} />
          </mesh>
          <mesh position={[0, 0.68, 0]} castShadow>
            <boxGeometry args={[1.05, 0.58, 0.06]} />
            <meshStandardMaterial color="#FFFDF8" roughness={0.72} />
            <TactileEdges edgeTheme={edgeTheme} />
          </mesh>
        </group>

        {/* Tall Metallic Silver Flagpole + Waving Thai Flag */}
        <group position={[-0.95, 0.18, -0.35]}>
          {/* Stepped cream base */}
          <mesh position={[0, 0.16, 0]} castShadow>
            <cylinderGeometry args={[0.34, 0.42, 0.32, 16]} />
            <meshStandardMaterial color="#FFFDF8" roughness={0.78} />
          </mesh>
          {/* Tapered metallic pole */}
          <mesh position={[0, 4.9, 0]} castShadow>
            <cylinderGeometry args={[0.045, 0.095, 9.6, 14]} />
            <meshStandardMaterial
              color="#E2E8F0"
              roughness={0.32}
              metalness={0.55}
            />
          </mesh>
          {/* Sunshine Gold finial orb */}
          <mesh position={[0, 9.75, 0]}>
            <sphereGeometry args={[0.14, 14, 14]} />
            <meshStandardMaterial
              color="#FFD43B"
              roughness={0.28}
              metalness={0.5}
            />
          </mesh>

          <WavingThaiFlag
            flagTexture={flagTexture}
            reducedMotion={reducedMotion}
          />
        </group>
      </group>

      {/* Postal Red-framed notice stand between lawn and entrance */}
      <group position={[-2.95, 0, 2.35]} rotation={[0, 0.25, 0]}>
        <mesh position={[-0.36, 0.55, 0]}>
          <cylinderGeometry args={[0.03, 0.03, 1.1, 8]} />
          <meshStandardMaterial color="#FF3B30" roughness={0.6} />
        </mesh>
        <mesh position={[0.36, 0.55, 0]}>
          <cylinderGeometry args={[0.03, 0.03, 1.1, 8]} />
          <meshStandardMaterial color="#FF3B30" roughness={0.6} />
        </mesh>
        <mesh position={[0, 0.72, 0]} castShadow>
          <boxGeometry args={[0.88, 0.56, 0.07]} />
          <meshStandardMaterial color="#FF3B30" roughness={0.58} />
          <TactileEdges edgeTheme={edgeTheme} />
        </mesh>
        <mesh position={[0, 0.72, 0.045]}>
          <planeGeometry args={[0.74, 0.42]} />
          <meshBasicMaterial color="#FFFDF8" />
        </mesh>
      </group>

      {/* --- RIGHT FOREGROUND SACRED SHRINE LAWN & GOLDEN STATUE --- */}
      <group position={[8.65, 0, 5.75]}>
        <mesh position={[0, 0.09, 0]} receiveShadow>
          <cylinderGeometry args={[2.55, 2.65, 0.18, 28]} />
          <meshStandardMaterial color="#FFFDF8" roughness={0.82} />
        </mesh>
        <mesh position={[0, 0.15, 0]} receiveShadow>
          <cylinderGeometry args={[2.35, 2.42, 0.12, 28]} />
          <meshStandardMaterial color="#4ADE80" roughness={0.85} />
        </mesh>

        {/* Rounded tropical bushes */}
        {[
          [-1.4, 0.36, 0.8, 0.46],
          [-0.95, 0.4, -0.75, 0.5],
          [0.35, 0.34, 1.2, 0.4],
          [-0.3, 0.32, 0.9, 0.34],
        ].map(([bx, by, bz, r], i) => (
          <mesh key={i} position={[bx, by, bz]} castShadow>
            <sphereGeometry args={[r, 14, 12]} />
            <meshStandardMaterial
              color={i % 2 === 0 ? "#10B981" : "#34D399"}
              roughness={0.78}
            />
          </mesh>
        ))}

        {/* Stepped Warm Cream Pedestal + Gleaming Sunshine Gold Seated Statue */}
        <group position={[0.75, 0.2, 0.2]} rotation={[0, -0.55, 0]}>
          <mesh position={[0, 0.24, 0]} castShadow receiveShadow>
            <boxGeometry args={[1.45, 0.48, 1.45]} />
            <meshStandardMaterial color="#FFFDF8" roughness={0.76} />
            <TactileEdges edgeTheme={edgeTheme} />
          </mesh>
          <mesh position={[0, 0.62, 0]} castShadow>
            <boxGeometry args={[1.15, 0.28, 1.15]} />
            <meshStandardMaterial color="#F4EEE3" roughness={0.78} />
            <TactileEdges edgeTheme={edgeTheme} />
          </mesh>
          <mesh position={[0, 0.86, 0]} castShadow>
            <cylinderGeometry args={[0.46, 0.54, 0.2, 16]} />
            <meshStandardMaterial
              color="#F59E0B"
              roughness={0.32}
              metalness={0.45}
            />
          </mesh>
          <mesh position={[0, 1.24, 0]} castShadow>
            <coneGeometry args={[0.42, 0.68, 14]} />
            <meshStandardMaterial
              color="#FFD43B"
              roughness={0.28}
              metalness={0.48}
            />
          </mesh>
          <mesh position={[0, 1.66, 0]} castShadow>
            <sphereGeometry args={[0.2, 14, 14]} />
            <meshStandardMaterial
              color="#FFD43B"
              roughness={0.26}
              metalness={0.48}
            />
          </mesh>
          <mesh position={[0, 1.94, 0]} castShadow>
            <coneGeometry args={[0.1, 0.28, 10]} />
            <meshStandardMaterial
              color="#FEF08A"
              roughness={0.25}
              metalness={0.5}
            />
          </mesh>
        </group>
      </group>

      {/* Ceremonial Golden Tiered Chatra (ฉัตรทอง) */}
      <group position={[12.3, 0, 3.05]}>
        <mesh position={[0, 0.85, 0]} castShadow>
          <cylinderGeometry args={[0.04, 0.06, 1.7, 10]} />
          <meshStandardMaterial color="#D97706" roughness={0.35} metalness={0.5} />
        </mesh>
        {[0.55, 0.88, 1.18, 1.44].map((ty, idx) => (
          <mesh key={idx} position={[0, ty, 0]} castShadow>
            <coneGeometry args={[0.48 - idx * 0.09, 0.16, 12]} />
            <meshStandardMaterial
              color="#FFD43B"
              roughness={0.3}
              metalness={0.45}
            />
          </mesh>
        ))}
      </group>
    </group>
  );
}

// ---------------------------------------------------------------------------
// 8. Interactive Camera Rig (Mouse Parallax + Smooth Orbit + Reset)
// ---------------------------------------------------------------------------
function InteractiveCameraRig({
  resetCounter,
  reducedMotion,
  onFirstInteract,
}: {
  resetCounter: number;
  reducedMotion: boolean;
  onFirstInteract: () => void;
}) {
  const controlsRef = useRef<OrbitControlsImpl>(null);
  const isUserInteracting = useRef(false);
  const hasInteractedOnce = useRef(false);
  const isResetting = useRef(false);

  useEffect(() => {
    if (resetCounter > 0) {
      isResetting.current = true;
    }
  }, [resetCounter]);

  useFrame((state, delta) => {
    const controls = controlsRef.current;
    if (!controls) return;
    const cam = state.camera;

    if (isResetting.current) {
      const t = Math.min(1, delta * 5.2);
      cam.position.lerp(DEFAULT_CAM_POS, t);
      controls.target.lerp(DEFAULT_CAM_TARGET, t);
      controls.update();
      if (
        cam.position.distanceTo(DEFAULT_CAM_POS) < 0.04 &&
        controls.target.distanceTo(DEFAULT_CAM_TARGET) < 0.04
      ) {
        cam.position.copy(DEFAULT_CAM_POS);
        controls.target.copy(DEFAULT_CAM_TARGET);
        controls.update();
        isResetting.current = false;
        hasInteractedOnce.current = false;
      }
      return;
    }

    if (!reducedMotion && !isUserInteracting.current && !hasInteractedOnce.current) {
      const targetX = DEFAULT_CAM_POS.x + state.pointer.x * 1.15;
      const targetY = DEFAULT_CAM_POS.y + state.pointer.y * 0.42;
      const t = Math.min(1, delta * 2.4);
      cam.position.set(
        THREE.MathUtils.lerp(cam.position.x, targetX, t),
        THREE.MathUtils.lerp(cam.position.y, targetY, t),
        cam.position.z
      );
      controls.update();
    }
  });

  return (
    <OrbitControls
      ref={controlsRef}
      makeDefault
      target={[DEFAULT_CAM_TARGET.x, DEFAULT_CAM_TARGET.y, DEFAULT_CAM_TARGET.z]}
      enableDamping
      dampingFactor={0.07}
      enablePan={false}
      minDistance={10.5}
      maxDistance={21.5}
      minPolarAngle={0.34}
      maxPolarAngle={Math.PI / 2 - 0.05}
      minAzimuthAngle={-0.62}
      maxAzimuthAngle={0.62}
      onStart={() => {
        isUserInteracting.current = true;
        isResetting.current = false;
        if (!hasInteractedOnce.current) {
          hasInteractedOnce.current = true;
          onFirstInteract();
        }
      }}
      onEnd={() => {
        isUserInteracting.current = false;
      }}
    />
  );
}

// ---------------------------------------------------------------------------
// 9. Complete Region 6 Tactile Postal World
// ---------------------------------------------------------------------------
function Region6DioramaWorld({
  mode,
  liteMode,
  resetCounter,
  reducedMotion,
  onFirstInteract,
}: {
  mode: LightingMode;
  liteMode: boolean;
  resetCounter: number;
  reducedMotion: boolean;
  onFirstInteract: () => void;
}) {
  const textures = useMemo(
    () => ({
      signTexture: createMainSignTexture(),
      logoTexture: createLogoPanelTexture(),
      flagTexture: createThaiFlagTexture(),
      courtyardTexture: createCourtyardTexture(),
    }),
    []
  );

  useEffect(() => {
    return () => {
      textures.signTexture.dispose();
      textures.logoTexture.dispose();
      textures.flagTexture.dispose();
      textures.courtyardTexture.dispose();
    };
  }, [textures]);

  const edgeTheme = useMemo<EdgeTheme>(
    () =>
      liteMode
        ? { color: "#52525B", opacity: 0.18, lineWidth: 1 }
        : { color: "#18181B", opacity: 0.52, lineWidth: 1.3 },
    [liteMode]
  );

  const sunColor = mode === "day" ? "#FFFBEB" : "#FDBA74";
  const sunIntensity = mode === "day" ? 1.85 : 1.55;
  const sunPosition: [number, number, number] =
    mode === "day" ? [-15, 22, 14] : [-20, 9.5, 11];
  const hemiSky = mode === "day" ? "#E0F2FE" : "#FDE68A";
  const hemiGround = mode === "day" ? "#F3EDE2" : "#7C6378";
  const fogColor = mode === "day" ? "#E6F5FD" : "#FDE0B6";

  return (
    <>
      <fog attach="fog" args={[fogColor, 40, 88]} />
      <PostalSkyDome mode={mode} />

      {/* Bright, creamy Spline-style studio daylight rig (zero harsh dark shadows) */}
      <ambientLight intensity={mode === "day" ? 0.55 : 0.42} color="#FFFDF8" />
      <hemisphereLight args={[hemiSky, hemiGround, mode === "day" ? 1.05 : 0.85]} />
      <directionalLight
        position={sunPosition}
        intensity={sunIntensity}
        color={sunColor}
        castShadow
        shadow-mapSize-width={1024}
        shadow-mapSize-height={1024}
        shadow-camera-left={-18}
        shadow-camera-right={18}
        shadow-camera-top={16}
        shadow-camera-bottom={-14}
        shadow-camera-near={2}
        shadow-camera-far={55}
        shadow-bias={-0.0005}
      />
      {/* Soft pastel sky-pop / lilac rim bounce from right */}
      <directionalLight
        position={[14, 10, 8]}
        intensity={mode === "day" ? 0.52 : 0.42}
        color={mode === "day" ? "#BAE6FD" : "#C084FC"}
      />

      {/* Warm Cream Sunlit Courtyard Plaza */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 1.5]} receiveShadow>
        <planeGeometry args={[46, 36]} />
        <meshStandardMaterial
          map={textures.courtyardTexture}
          roughness={0.88}
          metalness={0}
        />
      </mesh>

      {/* Distant warm-cream / mint horizon apron */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.04, 0]}>
        <planeGeometry args={[160, 160]} />
        <meshBasicMaterial color={mode === "day" ? "#DDF3E4" : "#E5C8B0"} />
      </mesh>

      {/* Main Thailand Post Region 6 Building */}
      <Region6Building
        mode={mode}
        edgeTheme={edgeTheme}
        signTexture={textures.signTexture}
        logoTexture={textures.logoTexture}
      />

      {/* Foreground Flagpole Lawn & Right Shrine Garden */}
      <ForegroundGrounds
        flagTexture={textures.flagTexture}
        edgeTheme={edgeTheme}
        reducedMotion={reducedMotion}
      />

      {/* Candy-Coated Parked Vehicles & Thailand Post Vans */}
      {PARKED_CARS.map((car, idx) => (
        <TactileToyCar key={idx} car={car} edgeTheme={edgeTheme} />
      ))}

      {/* Flanking Mint-Spring Clay Trees */}
      {SURROUNDING_TREES.map((tree, idx) => (
        <PostalClayTree key={idx} tree={tree} />
      ))}

      {/* Distant Neighboring Shed on Far Right */}
      <group position={[15.5, 0, 0.8]}>
        <mesh position={[0, 1.1, 0]} castShadow receiveShadow>
          <boxGeometry args={[3.4, 2.2, 4.2]} />
          <meshStandardMaterial color="#F4EEE3" roughness={0.82} />
          <TactileEdges edgeTheme={edgeTheme} />
        </mesh>
        <mesh position={[0, 2.28, 0]} castShadow>
          <boxGeometry args={[3.8, 0.22, 4.5]} />
          <meshStandardMaterial color="#38BDF8" roughness={0.72} />
        </mesh>
      </group>

      {/* Soft Cream Clouds */}
      <SoftPostalClouds mode={mode} reducedMotion={reducedMotion} />

      {/* Camera & Orbit Controls */}
      <InteractiveCameraRig
        resetCounter={resetCounter}
        reducedMotion={reducedMotion}
        onFirstInteract={onFirstInteract}
      />
    </>
  );
}

// ---------------------------------------------------------------------------
// 10. Static Image Fallback
// ---------------------------------------------------------------------------
function StaticHeroPosterFallback() {
  return (
    <div className="relative h-full w-full">
      <Image
        src="/images/hero.webp"
        alt="อาคารสำนักงานไปรษณีย์เขต 6 นครสวรรค์"
        fill
        sizes="(max-width: 1024px) 100vw, 50vw"
        className="object-cover object-center"
      />
      <div className="absolute bottom-2.5 left-2.5 inline-flex items-center gap-1.5 rounded-xl border-2 border-[#18181B] bg-white px-2.5 py-1 font-mono text-[11px] font-bold text-[#18181B] shadow-[2px_2px_0px_#18181B]">
        <TactileIcon name="pin-hq" size={14} />
        <span>Nakhon Sawan</span>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// 11. Exported Hero Interactive WebGL Showcase Component
// ---------------------------------------------------------------------------
export default function HeroBuildingScene3D() {
  const webglSupported = useSyncExternalStore(
    subscribeNoop,
    getWebGLSupportSnapshot,
    getWebGLSupportServerSnapshot
  );
  const rawPrefs = useSyncExternalStore(
    subscribeToLandingSectionPrefs,
    getLandingSectionPrefsSnapshot,
    getLandingSectionPrefsServerSnapshot
  );
  const { liteMode } = useMemo(
    () => parseLandingSectionPrefs(rawPrefs),
    [rawPrefs]
  );

  const prefersReducedMotion = Boolean(useReducedMotion());
  const [lightingMode, setLightingMode] = useState<LightingMode>("day");
  const [resetCounter, setResetCounter] = useState(0);
  const [hasInteracted, setHasInteracted] = useState(false);
  const [canvasReady, setCanvasReady] = useState(false);

  const handleFirstInteract = useCallback(() => {
    setHasInteracted(true);
  }, []);

  const handleResetView = useCallback(() => {
    setResetCounter((c) => c + 1);
    setHasInteracted(false);
  }, []);

  if (webglSupported === "unsupported") {
    return <StaticHeroPosterFallback />;
  }

  if (webglSupported === "checking") {
    return (
      <div className="relative flex h-full w-full items-center justify-center overflow-hidden bg-gradient-to-b from-[#38BDF8] via-[#93DDFA] to-[#F7F3EA]">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-[34%] bg-gradient-to-t from-[#EFE9DE] to-[#F7F3EA]/90"
        />
        <div className="relative z-10 inline-flex items-center gap-2 rounded-2xl border-2 border-[#18181B] bg-[#FFFDF8]/95 px-3.5 py-2 text-[12px] font-bold text-[#18181B] shadow-[3px_3px_0px_#18181B]">
          <Loader2 size={14} className="animate-spin text-[#FF3B30]" />
          <span>กำลังโหลดอาคาร 3 มิติ...</span>
        </div>
      </div>
    );
  }

  return (
    <WebGLErrorBoundary fallback={<StaticHeroPosterFallback />}>
      <div
        className="relative h-full w-full select-none bg-gradient-to-b from-[#38BDF8] via-[#93DDFA] to-[#F7F3EA]"
        aria-label="แบบจำลอง 3 มิติแบบโต้ตอบ อาคารสำนักงานไปรษณีย์เขต 6 นครสวรรค์"
      >
        <Canvas
          shadows="percentage"
          dpr={[1, 2]}
          onCreated={() => setCanvasReady(true)}
          camera={{
            position: [DEFAULT_CAM_POS.x, DEFAULT_CAM_POS.y, DEFAULT_CAM_POS.z],
            fov: 38,
            near: 0.2,
            far: 160,
          }}
          gl={{
            antialias: true,
            powerPreference: "high-performance",
            toneMapping: THREE.ACESFilmicToneMapping,
            toneMappingExposure: 1.02,
          }}
          className={`h-full w-full cursor-grab transition-opacity duration-300 active:cursor-grabbing ${
            canvasReady ? "opacity-100" : "opacity-0"
          }`}
        >
          <Region6DioramaWorld
            mode={lightingMode}
            liteMode={liteMode}
            resetCounter={resetCounter}
            reducedMotion={prefersReducedMotion}
            onFirstInteract={handleFirstInteract}
          />
        </Canvas>

        {/* Top-Left Interactive 3D Badge */}
        <div className="pointer-events-none absolute top-2.5 left-2.5 z-10 inline-flex items-center gap-1.5 rounded-xl border-2 border-[#18181B] bg-[#FFFDF8]/95 px-2.5 py-1 font-mono text-[10.5px] font-bold text-[#18181B] shadow-[2px_2px_0px_#18181B]">
          <span className="h-2 w-2 rounded-full bg-[#34D399]" />
          <span>3D VIEW</span>
        </div>

        {/* Bottom-Left Location Sticker + Interactive Drag Hint */}
        <div className="pointer-events-none absolute bottom-2.5 left-2.5 z-10 flex flex-wrap items-center gap-1.5">
          <div className="inline-flex items-center gap-1.5 rounded-xl border-2 border-[#18181B] bg-[#FFFDF8] px-2.5 py-1 font-mono text-[11px] font-bold text-[#18181B] shadow-[2px_2px_0px_#18181B]">
            <TactileIcon name="pin-hq" size={14} />
            <span>Nakhon Sawan</span>
          </div>

          {!hasInteracted && (
            <div className="hidden items-center gap-1 rounded-xl border-2 border-[#18181B] bg-[#FEF08A]/95 px-2.5 py-1 text-[10.5px] font-bold text-[#18181B] shadow-[2px_2px_0px_#18181B] sm:inline-flex">
              <Move size={11.5} strokeWidth={2.5} />
              <span>ลากเพื่อหมุนมุมมอง</span>
            </div>
          )}
        </div>

        {/* Bottom-Right Tactile Controls: Day/Sunset + Reset Camera */}
        <div className="absolute right-2.5 bottom-2.5 z-10 flex items-center gap-1.5">
          <button
            type="button"
            onClick={() =>
              setLightingMode((prev) => (prev === "day" ? "sunset" : "day"))
            }
            title={
              lightingMode === "day"
                ? "สลับบรรยากาศยามเย็น (Golden Hour)"
                : "สลับบรรยากาศฟ้าใส (Daylight)"
            }
            aria-label={
              lightingMode === "day"
                ? "สลับบรรยากาศยามเย็น"
                : "สลับบรรยากาศฟ้าใส"
            }
            className="tactile-btn-xs inline-flex h-8 cursor-pointer items-center gap-1 rounded-xl bg-[#FFFDF8] px-2.5 text-[11px] font-bold text-[#18181B] hover:bg-[#FFD43B] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF3B30]"
          >
            {lightingMode === "day" ? (
              <>
                <Sun size={13.5} strokeWidth={2.4} className="text-[#D97706]" />
                <span className="hidden sm:inline">กลางวัน</span>
              </>
            ) : (
              <>
                <Sunset
                  size={13.5}
                  strokeWidth={2.4}
                  className="text-[#EA580C]"
                />
                <span className="hidden sm:inline">ยามเย็น</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={handleResetView}
            title="รีเซ็ตมุมกล้องเริ่มต้น"
            aria-label="รีเซ็ตมุมกล้องเริ่มต้น"
            className="tactile-btn-xs inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-xl bg-[#FFFDF8] text-[#18181B] hover:bg-[#38BDF8] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF3B30]"
          >
            <RotateCcw size={13.5} strokeWidth={2.4} />
          </button>
        </div>
      </div>
    </WebGLErrorBoundary>
  );
}
