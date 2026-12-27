"use client";

import { Canvas, useFrame, useThree, type ThreeEvent } from "@react-three/fiber";
import gsap from "gsap";
import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { drawCover, drawInside, drawSpine, coverTone, displayFamily, loadArt } from "@/lib/covers";
import { onPace, paced, reportFrame } from "@/lib/pace";
import type { Project } from "@/types/content";

const W = 2;
const H = 2.76;
const DEPTH = 0.3;
const BOARD = 0.045;

/** The canvas is taller than its section (see .works-stage in globals.css), so an open book is never cropped. */
const BLEED = 1.4;
const FOV = (2 * Math.atan(Math.tan((17 * Math.PI) / 180) * BLEED) * 180) / Math.PI;

/** Highest pixel ratio of the stage, from full detail to the lightest. */
const DETAIL = [1.75, 1.4, 1.1, 0.85];

type Drawer = (ctx: CanvasRenderingContext2D, w: number, h: number) => void;

function makeTexture(width: number, height: number, draw: Drawer) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  draw(canvas.getContext("2d")!, width, height);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

function makeShadow() {
  return makeTexture(256, 128, (ctx, w, h) => {
    ctx.scale(1, h / w);
    const g = ctx.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2);
    g.addColorStop(0, "rgba(11,10,9,.72)");
    g.addColorStop(0.45, "rgba(11,10,9,.32)");
    g.addColorStop(1, "rgba(11,10,9,0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, w);
  });
}

function makePageEdges() {
  return makeTexture(64, 256, (ctx, w, h) => {
    ctx.fillStyle = "#e9e3d7";
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = "rgba(11,10,9,.16)";
    for (let x = 0; x < w; x += 3) ctx.fillRect(x, 0, 1, h);
  });
}

export interface StageProps {
  projects: Project[];
  /** Unbounded position. 4 with three projects means the second one. */
  position: number;
  /** Live drag offset, in project steps. */
  drag: React.RefObject<number>;
  opening: number | null;
  running: boolean;
  onSelect(index: number): void;
  onReady(): void;
}

interface BookProps extends Pick<StageProps, "drag" | "position" | "opening" | "onSelect"> {
  art: HTMLImageElement | null;
  project: Project;
  index: number;
  count: number;
  edges: THREE.Texture;
  shadow: THREE.Texture;
}

function Book({ art, project, index, count, position, drag, opening, onSelect, edges, shadow }: BookProps) {
  const group = useRef<THREE.Group>(null);
  const hinge = useRef<THREE.Group>(null);
  const shadowRef = useRef<THREE.Mesh>(null);
  const angle = useRef<number | null>(null);
  const hovered = useRef(false);
  const open = useRef({ cover: 0, pull: 0 });
  const viewport = useThree((s) => s.viewport);

  const { cover, inside, spine, tone } = useMemo(
    () => ({
      cover: makeTexture(900, 1242, (c, w, h) => drawCover(c, project.slug, art, project.title, w, h)),
      inside: makeTexture(768, 1060, (c, w, h) => drawInside(c, project.title, project.subtitle, w, h)),
      spine: makeTexture(128, 1180, (c, w, h) => drawSpine(c, project.slug, project.title, w, h)),
      tone: coverTone(project.slug),
    }),
    [project, art],
  );
  useEffect(() => () => [cover, inside, spine].forEach((t) => t.dispose()), [cover, inside, spine]);

  useEffect(() => {
    const isOpen = opening === index;
    const tween = gsap.to(open.current, {
      cover: isOpen ? 1 : 0,
      pull: isOpen ? 1 : 0,
      duration: isOpen ? 1.25 : 0.7,
      ease: "power3.inOut",
    });
    return () => void tween.kill();
  }, [opening, index]);

  useFrame(({ clock, pointer }, delta) => {
    const g = group.current;
    if (!g || !hinge.current || !shadowRef.current) return;
    const target = index - (position + (drag.current ?? 0));
    if (angle.current === null) angle.current = target;
    angle.current = THREE.MathUtils.damp(angle.current, target, 5.5, Math.min(delta, 0.05));

    // Wrap to the nearest turn, so the shelf is endless in both directions.
    let turn = angle.current % count;
    if (turn > count / 2) turn -= count;
    if (turn < -count / 2) turn += count;
    const theta = (turn / count) * Math.PI * 2;
    const front = Math.max(0, Math.cos(theta));
    const focus = Math.max(0, 1 - Math.abs(turn) * 1.6);
    const pull = open.current.pull;
    const others = opening !== null && opening !== index ? 1 : 0;

    const spread = Math.min(viewport.width * 0.36, 3.5);
    const t = clock.elapsedTime + index * 2.1;
    g.position.set(
      Math.sin(theta) * spread + pull * 0.72 + Math.sign(turn) * others * 1.2,
      Math.sin(t * 0.8) * 0.055 * (1 - pull) + 0.08,
      (Math.cos(theta) - 1) * 1.45 + pull * 0.5 - others * 1.2,
    );
    const tilt = focus * (1 - pull);
    g.rotation.set(
      -pointer.y * 0.13 * tilt + Math.sin(t * 0.6) * 0.02,
      0.36 * (1 - pull) * front - theta * 0.42 + pointer.x * 0.2 * tilt,
      Math.cos(t * 0.5) * 0.014,
    );
    const ajar = hovered.current && focus > 0.8 && opening === null ? 0.3 : 0;
    const current = hinge.current.rotation.y;
    const goal = -(open.current.cover * 2.55 + ajar);
    hinge.current.rotation.y = pull > 0 ? Math.min(current, goal) : THREE.MathUtils.damp(current, goal, 6, delta);
    if (pull > 0) hinge.current.rotation.y = goal - 0.0001;

    shadowRef.current.position.set(g.position.x, -1.72, g.position.z);
    (shadowRef.current.material as THREE.MeshBasicMaterial).opacity = 0.65 + focus * 0.35;
  });

  const over = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation();
    hovered.current = true;
  };

  return (
    <>
      <group
        ref={group}
        onPointerOver={over}
        onPointerOut={() => (hovered.current = false)}
        onClick={(e) => {
          e.stopPropagation();
          onSelect(index);
        }}
      >
        {/* back board */}
        <mesh position={[0, 0, -DEPTH / 2]}>
          <boxGeometry args={[W, H, BOARD]} />
          <meshPhongMaterial color={tone.ground} specular="#2a2824" shininess={34} />
        </mesh>
        {/* spine */}
        <mesh position={[-W / 2 - BOARD / 2 + 0.01, 0, 0]} rotation={[0, -Math.PI / 2, 0]}>
          <boxGeometry args={[DEPTH + BOARD, H, BOARD]} />
          <meshPhongMaterial map={spine} specular="#2a2824" shininess={34} />
        </mesh>
        {/* page block */}
        <mesh position={[-0.025, 0, -0.005]}>
          <boxGeometry args={[W - 0.09, H - 0.1, DEPTH - BOARD - 0.015]} />
          <meshLambertMaterial map={edges} />
        </mesh>
        <mesh position={[-0.025, 0, DEPTH / 2 - BOARD / 2 - 0.009]}>
          <planeGeometry args={[W - 0.092, H - 0.102]} />
          <meshLambertMaterial map={inside} />
        </mesh>
        {/* front board, hinged at the spine */}
        <group ref={hinge} position={[-W / 2, 0, DEPTH / 2]}>
          <mesh position={[W / 2, 0, 0]}>
            <boxGeometry args={[W, H, BOARD]} />
            <meshPhongMaterial color={tone.ground} specular="#2a2824" shininess={34} />
          </mesh>
          <mesh position={[W / 2, 0, BOARD / 2 + 0.002]}>
            <planeGeometry args={[W, H]} />
            <meshPhongMaterial map={cover} specular="#2a2824" shininess={34} />
          </mesh>
          <mesh position={[W / 2, 0, -BOARD / 2 - 0.002]} rotation={[0, Math.PI, 0]}>
            <planeGeometry args={[W - 0.08, H - 0.08]} />
            <meshLambertMaterial color="#d9d3c7" />
          </mesh>
        </group>
      </group>
      <mesh ref={shadowRef} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[3.5, 1.7]} />
        <meshBasicMaterial map={shadow} transparent depthWrite={false} />
      </mesh>
    </>
  );
}

function Fit() {
  const { camera, size } = useThree();
  useEffect(() => {
    const cam = camera as THREE.PerspectiveCamera;
    const aspect = (size.width / size.height) * BLEED;
    // Step back on narrow screens so the focused book always fits.
    cam.position.set(0, 0.12, aspect < 0.8 ? 6.3 + (0.8 - aspect) * 4.4 : 6.1);
    cam.lookAt(0, -0.04, 0);
    cam.updateProjectionMatrix();
  }, [camera, size]);
  return null;
}

export default function BookStage(props: StageProps) {
  const { projects, running, onReady } = props;
  const [art, setArt] = useState<(HTMLImageElement | null)[] | null>(null);
  const [dpr, setDpr] = useState(() => paced(DETAIL));

  useEffect(() => onPace(() => setDpr(paced(DETAIL))), []);

  useEffect(() => {
    let live = true;
    const family = displayFamily();
    const fonts = Promise.all([
      document.fonts.load(`700 100px ${family}`, "PulmoLens"),
      document.fonts.load(`italic 600 100px ${family}`, "UF"),
    ]).catch(() => {});
    Promise.all([Promise.all(projects.map((p) => loadArt(p.slug))), fonts]).then(([images]) => live && setArt(images));
    return () => {
      live = false;
    };
  }, [projects]);

  if (!art) return null;
  return (
    <Canvas
      dpr={Math.min(window.devicePixelRatio || 1, dpr)}
      flat
      frameloop={running ? "always" : "never"}
      camera={{ fov: FOV, near: 0.1, far: 40 }}
      gl={{ alpha: true, antialias: true, powerPreference: "high-performance" }}
      onCreated={onReady}
      aria-hidden="true"
    >
      <Fit />
      <ambientLight intensity={1.55} color="#fffaf0" />
      <directionalLight position={[-3, 4, 6]} intensity={2.1} color="#ffffff" />
      <directionalLight position={[5, 1, 2]} intensity={0.55} color="#fff6e6" />
      <Shelf {...props} art={art} />
    </Canvas>
  );
}

function Shelf({ projects, art, position, drag, opening, onSelect }: StageProps & { art: (HTMLImageElement | null)[] }) {
  useFrame(() => reportFrame(performance.now()));
  const edges = useMemo(makePageEdges, []);
  const shadow = useMemo(makeShadow, []);
  useEffect(
    () => () => {
      edges.dispose();
      shadow.dispose();
    },
    [edges, shadow],
  );
  return projects.map((project, index) => (
    <Book
      key={project.slug}
      art={art[index]}
      {...{ project, index, position, drag, opening, onSelect, edges, shadow }}
      count={projects.length}
    />
  ));
}
