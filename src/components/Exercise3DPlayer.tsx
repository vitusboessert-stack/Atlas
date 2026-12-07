import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { Pause, Play } from 'lucide-react';
import type { ExerciseMotionType } from '../types/atlas';
import {
  getExerciseVisualSpec,
  MUSCLE_LABELS,
  resolveExerciseVisualSource,
  type ResolvedVisualSource,
} from '../lib/visualization';

interface Exercise3DPlayerProps {
  exerciseId: string;
  exerciseName: string;
  motionType: ExerciseMotionType;
}

type CameraPreset = 'iso' | 'side' | 'front' | 'back';

function computeCameraPosition(
  preset: CameraPreset,
  center: THREE.Vector3,
  radius: number,
): THREE.Vector3 {
  const dist = Math.max(1.9, radius * 2.25);
  switch (preset) {
    case 'side':
      return new THREE.Vector3(center.x + dist, center.y + radius * 0.25, center.z);
    case 'front':
      return new THREE.Vector3(center.x, center.y + radius * 0.25, center.z + dist);
    case 'back':
      return new THREE.Vector3(center.x - dist * 0.55, center.y + radius * 0.35, center.z - dist * 0.85);
    case 'iso':
    default:
      return new THREE.Vector3(center.x + dist * 0.72, center.y + radius * 0.42, center.z + dist * 0.74);
  }
}

function detectSoftwareWebGL(): boolean {
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return false;
  }
}

export const Exercise3DPlayer: React.FC<Exercise3DPlayerProps> = ({
  exerciseId,
  exerciseName,
}) => {
  const spec = useMemo(() => getExerciseVisualSpec(exerciseId), [exerciseId]);

  const [source, setSource] = useState<ResolvedVisualSource>({
    kind: 'repdb',
    startUrl: spec.repdbStartUrl,
    peakUrl: spec.repdbPeakUrl,
    muscleUrl: spec.muscleDiagramUrl,
  });
  const [playing, setPlaying] = useState(true);
  const [phase, setPhase] = useState<'start' | 'peak'>('start');

  const glbMountRef = useRef<HTMLDivElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const repdbContainerRef = useRef<HTMLDivElement | null>(null);
  const mixerRef = useRef<THREE.AnimationMixer | null>(null);
  const boundsRef = useRef<{ center: THREE.Vector3; radius: number }>({
    center: new THREE.Vector3(0, 0.9, 0),
    radius: 1.0,
  });
  const targetCamPosRef = useRef<THREE.Vector3 | null>(null);

  const playingRef = useRef(playing);
  playingRef.current = playing;

  useEffect(() => {
    let cancelled = false;
    setPhase('start');

    resolveExerciseVisualSource(spec).then((resolved) => {
      if (!cancelled) {
        setSource(resolved);
      }
    });

    return () => {
      cancelled = true;
    };
  }, [spec]);

  // RepDB Start <-> Peak cycle playback with IntersectionObserver auto-pause
  useEffect(() => {
    if (source.kind !== 'repdb' || !playing) return;
    let isVisible = true;
    const el = repdbContainerRef.current;

    const observer = el
      ? new IntersectionObserver(
          (entries) => {
            isVisible = entries.some((e) => e.isIntersecting);
          },
          { threshold: 0.05 },
        )
      : null;
    if (el && observer) observer.observe(el);

    const timer = window.setInterval(() => {
      if (!isVisible || document.visibilityState === 'hidden') return;
      setPhase((prev) => (prev === 'start' ? 'peak' : 'start'));
    }, 1100);

    return () => {
      clearInterval(timer);
      observer?.disconnect();
    };
  }, [source.kind, playing]);

  // Sync MP4 video playback when video asset is present
  useEffect(() => {
    if (source.kind !== 'video') return;
    const vid = videoRef.current;
    if (!vid) return;

    vid.playbackRate = 1.0;
    if (playing) {
      vid.play().catch(() => {});
    } else {
      vid.pause();
    }

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries.some((e) => e.isIntersecting);
        if (!visible) {
          vid.pause();
        } else if (playingRef.current) {
          vid.play().catch(() => {});
        }
      },
      { threshold: 0.05 },
    );
    observer.observe(vid);
    return () => observer.disconnect();
  }, [source, playing]);

  // Load rigged GLB model when a GLB file is present
  useEffect(() => {
    if (source.kind !== 'glb') return;
    const container = glbMountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareWebGL();
    const width = container.clientWidth || 560;
    const height = container.clientHeight || 340;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0b0b0e);

    const camera = new THREE.PerspectiveCamera(38, width / height, 0.05, 50);

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(renderer.domElement);

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTexture = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTexture;
    scene.environmentIntensity = 0.65;
    pmremGenerator.dispose();

    scene.add(new THREE.HemisphereLight(0xffffff, 0x27272a, 1.0));
    const keyLight = new THREE.DirectionalLight(0xffffff, 1.6);
    keyLight.position.set(2.8, 5.2, 3.2);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.bias = -0.0004;
    scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight(0xdbeafe, 0.7);
    fillLight.position.set(-2.5, 2.5, -2.5);
    scene.add(fillLight);

    const shadowGeo = new THREE.PlaneGeometry(8, 8);
    const shadowMat = new THREE.ShadowMaterial({ opacity: 0.28 });
    const shadowPlane = new THREE.Mesh(shadowGeo, shadowMat);
    shadowPlane.rotation.x = -Math.PI / 2;
    shadowPlane.receiveShadow = true;
    scene.add(shadowPlane);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.08;
    controls.enablePan = false;
    controls.minPolarAngle = 0.2;
    controls.maxPolarAngle = Math.PI / 2 - 0.03;

    const onControlStart = () => {
      targetCamPosRef.current = null;
    };
    controls.addEventListener('start', onControlStart);

    let loadedRoot: THREE.Object3D | null = null;
    const loader = new GLTFLoader();
    let disposed = false;

    loader.load(
      source.url,
      (gltf) => {
        if (disposed) return;
        loadedRoot = gltf.scene;
        loadedRoot.traverse((child) => {
          if ((child as THREE.Mesh).isMesh) {
            child.castShadow = true;
            child.receiveShadow = true;
          }
        });
        scene.add(loadedRoot);

        const box = new THREE.Box3().setFromObject(loadedRoot);
        const size = box.getSize(new THREE.Vector3());
        const center = box.getCenter(new THREE.Vector3());
        loadedRoot.position.y -= box.min.y;
        center.y -= box.min.y;

        const radius = Math.max(0.75, size.length() * 0.5);
        boundsRef.current = { center, radius };
        controls.target.copy(center);
        camera.position.copy(computeCameraPosition(spec.cameraPreset, center, radius));
        controls.minDistance = radius * 1.1;
        controls.maxDistance = radius * 4.5;
        controls.update();

        if (gltf.animations.length > 0) {
          const mixer = new THREE.AnimationMixer(loadedRoot);
          const matchingClip =
            (source.clipName
              ? THREE.AnimationClip.findByName(gltf.animations, source.clipName)
              : null) ?? gltf.animations[0];
          const action = mixer.clipAction(matchingClip);
          action.setLoop(THREE.LoopRepeat, Infinity);
          action.play();
          mixerRef.current = mixer;
        }
      },
      undefined,
      () => {
        if (!disposed) {
          setSource({
            kind: 'repdb',
            startUrl: spec.repdbStartUrl,
            peakUrl: spec.repdbPeakUrl,
            muscleUrl: spec.muscleDiagramUrl,
          });
        }
      },
    );

    let inViewport = true;
    const intersectionObserver = new IntersectionObserver(
      (entries) => {
        inViewport = entries.some((e) => e.isIntersecting);
      },
      { threshold: 0.05 },
    );
    intersectionObserver.observe(container);

    const resizeObserver = new ResizeObserver(() => {
      const w = container.clientWidth;
      const h = container.clientHeight;
      if (w > 0 && h > 0) {
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
      }
    });
    resizeObserver.observe(container);

    let frameId = 0;
    let lastNow = performance.now();

    const tick = () => {
      if (disposed) return;
      const now = performance.now();
      const dtSec = Math.min(0.08, (now - lastNow) / 1000);
      lastNow = now;

      if (mixerRef.current && playingRef.current && inViewport && document.visibilityState !== 'hidden') {
        mixerRef.current.update(dtSec);
      }

      if (targetCamPosRef.current) {
        camera.position.lerp(targetCamPosRef.current, Math.min(1, dtSec * 8));
        if (camera.position.distanceTo(targetCamPosRef.current) < 0.02) {
          targetCamPosRef.current = null;
        }
      }

      controls.update();
      renderer.render(scene, camera);
      frameId = requestAnimationFrame(tick);
    };

    frameId = requestAnimationFrame(tick);

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      resizeObserver.disconnect();
      intersectionObserver.disconnect();
      controls.removeEventListener('start', onControlStart);
      controls.dispose();
      envTexture.dispose();
      shadowGeo.dispose();
      shadowMat.dispose();
      if (loadedRoot) {
        loadedRoot.traverse((obj) => {
          const m = obj as THREE.Mesh;
          if (m.geometry) m.geometry.dispose();
          if (Array.isArray(m.material)) {
            m.material.forEach((mat) => mat.dispose());
          } else if (m.material) {
            m.material.dispose();
          }
        });
      }
      mixerRef.current = null;
      renderer.dispose();
      if (renderer.domElement.parentElement === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [source, spec]);

  return (
    <div className="space-y-2.5">
      {/* Clean Exercise Card matching Reference Screenshot */}
      <div className="relative w-full h-[280px] sm:h-[320px] rounded-2xl flex items-center justify-center bg-[#ECEEF2] border border-white/10 overflow-hidden">
        {source.kind === 'glb' && (
          <div
            ref={glbMountRef}
            className="w-full h-full cursor-grab active:cursor-grabbing bg-[#0B0B0E]"
            aria-label={`Anatomische 3D-Ansicht für ${exerciseName}`}
          />
        )}

        {source.kind === 'video' && (
          <video
            ref={videoRef}
            src={source.url}
            autoPlay
            loop
            muted
            playsInline
            className="w-full h-full object-contain bg-[#0B0B0E]"
            aria-label={`Anatomisches Übungsvideo für ${exerciseName}`}
          />
        )}

        {source.kind === 'repdb' && (
          <div
            ref={repdbContainerRef}
            className="w-full h-full flex items-center justify-center relative bg-[#ECEEF2]"
          >
            <img
              src={source.startUrl}
              alt={`${exerciseName} – Ausgangsposition`}
              className={`absolute inset-0 w-full h-full object-contain transition-opacity duration-300 ${
                phase === 'start' ? 'opacity-100' : 'opacity-0'
              }`}
            />
            <img
              src={source.peakUrl}
              alt={`${exerciseName} – Endposition`}
              className={`absolute inset-0 w-full h-full object-contain transition-opacity duration-300 ${
                phase === 'peak' ? 'opacity-100' : 'opacity-0'
              }`}
            />
          </div>
        )}

        {/* Minimal Play / Pause Icon Button in bottom-right corner matching Screenshot */}
        <button
          type="button"
          onClick={() => setPlaying((p) => !p)}
          className="absolute bottom-3 right-3 w-10 h-9 rounded-xl bg-[#0A84FF]/15 hover:bg-[#0A84FF]/25 text-[#0A84FF] flex items-center justify-center transition-colors"
          aria-label={playing ? 'Animation pausieren' : 'Animation abspielen'}
        >
          {playing ? (
            <Pause className="w-4 h-4 fill-current" />
          ) : (
            <Play className="w-4 h-4 fill-current" />
          )}
        </button>
      </div>

      {/* Subtle Target Muscle Legend & RepDB Attribution */}
      <div className="flex items-center flex-wrap gap-x-4 gap-y-1 px-1 text-[11px] text-zinc-400">
        <span className="flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-sm bg-[#22C55E] inline-block" />
          <span className="text-zinc-200 font-medium">
            Zielmuskulatur: {spec.primaryMuscles.map((m) => MUSCLE_LABELS[m]).join(', ')}
          </span>
        </span>
        {spec.secondaryMuscles.length > 0 && (
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-sm bg-[#529B6C] inline-block" />
            <span>
              Unterstützend: {spec.secondaryMuscles.map((m) => MUSCLE_LABELS[m]).join(', ')}
            </span>
          </span>
        )}
        {source.kind === 'repdb' && (
          <a
            href="https://repdb.co"
            target="_blank"
            rel="nofollow noreferrer"
            className="ml-auto text-[10px] text-zinc-500 hover:text-zinc-300"
          >
            Exercise data by RepDB (repdb.co)
          </a>
        )}
      </div>
    </div>
  );
};
