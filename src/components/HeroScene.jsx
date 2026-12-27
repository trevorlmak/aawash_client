import { useEffect, useRef, useState } from "react";
import * as THREE from "three";

/**
 * A small animated architectural model (a minimal house) rendered with Three.js.
 * Flat materials, hard edges, slow rotation and subtle pointer parallax.
 */
export default function HeroScene({ tone = "light" }) {
  const mountRef = useRef(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;

    const dark = tone === "dark";
    const clearColor = dark ? 0x18181b : 0xf6f5f2;

    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
    } catch {
      setFailed(true);
      return;
    }

    const width = mount.clientWidth || 480;
    const height = mount.clientHeight || 440;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    renderer.setClearColor(clearColor, 1);
    mount.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(38, width / height, 0.1, 100);
    camera.position.set(7.5, 5.8, 8.5);
    camera.lookAt(0, 0.7, 0);

    scene.add(new THREE.AmbientLight(0xffffff, dark ? 1.1 : 1.6));
    const sun = new THREE.DirectionalLight(0xffffff, dark ? 1.4 : 1.5);
    sun.position.set(6, 10, 7);
    scene.add(sun);
    const fill = new THREE.DirectionalLight(0x93c5fd, dark ? 0.5 : 0.6);
    fill.position.set(-7, 4, -5);
    scene.add(fill);

    const model = new THREE.Group();
    scene.add(model);

    const matte = (color) =>
      new THREE.MeshStandardMaterial({ color, roughness: 0.85, metalness: 0, flatShading: true });
    const edgeMaterial = new THREE.LineBasicMaterial({
      color: dark ? 0xe4e4e7 : 0x27272a,
      transparent: true,
      opacity: dark ? 0.3 : 0.28,
    });

    const addBlock = (w, h, d, x, y, z, color, outline = true) => {
      const geo = new THREE.BoxGeometry(w, h, d);
      const mesh = new THREE.Mesh(geo, matte(color));
      mesh.position.set(x, y, z);
      model.add(mesh);
      if (outline) {
        const edges = new THREE.LineSegments(new THREE.EdgesGeometry(geo), edgeMaterial);
        edges.position.copy(mesh.position);
        model.add(edges);
      }
      return mesh;
    };

    // Ground plinth and a subtle grid
    addBlock(5.2, 0.18, 5.2, 0, -0.09, 0, dark ? 0x27272a : 0xe7e5e0, false);
    const grid = new THREE.GridHelper(5.2, 10, dark ? 0x52525b : 0xcbd5e1, dark ? 0x3f3f46 : 0xe2e8f0);
    grid.position.y = 0.005;
    grid.material.transparent = true;
    grid.material.opacity = dark ? 0.35 : 0.5;
    model.add(grid);

    // Main structure: open-front room so you can see inside
    addBlock(3.0, 0.12, 2.6, 0, 0.06, 0, dark ? 0xd4d4d8 : 0xffffff); // floor
    addBlock(3.0, 2.1, 0.14, 0, 1.12, -1.23, dark ? 0xf4f4f5 : 0xf8fafc); // back wall
    addBlock(0.14, 2.1, 2.6, -1.43, 1.12, 0, dark ? 0xe4e4e7 : 0xf1f5f9); // left wall
    addBlock(0.14, 2.1, 1.1, 1.43, 1.12, -0.75, dark ? 0xf4f4f5 : 0xf8fafc); // partial right wall
    addBlock(3.3, 0.14, 2.9, 0, 2.24, 0, dark ? 0x52525b : 0x27272a); // roof slab

    // Window openings and frames on the back wall
    addBlock(0.9, 0.85, 0.06, -0.7, 1.35, -1.14, 0x93c5fd);
    addBlock(0.9, 0.85, 0.06, 0.7, 1.35, -1.14, 0x93c5fd);
    addBlock(0.04, 0.9, 0.08, -0.7, 1.35, -1.1, dark ? 0xe4e4e7 : 0x27272a, false);
    addBlock(0.94, 0.04, 0.08, -0.7, 1.35, -1.1, dark ? 0xe4e4e7 : 0x27272a, false);
    addBlock(0.04, 0.9, 0.08, 0.7, 1.35, -1.1, dark ? 0xe4e4e7 : 0x27272a, false);
    addBlock(0.94, 0.04, 0.08, 0.7, 1.35, -1.1, dark ? 0xe4e4e7 : 0x27272a, false);

    // Minimal furniture inside: bed, desk
    addBlock(1.15, 0.28, 1.45, -0.65, 0.26, -0.25, 0x2563eb); // bed base
    addBlock(1.15, 0.14, 0.35, -0.65, 0.47, -0.8, 0xffffff); // pillow
    addBlock(0.85, 0.06, 0.5, 0.85, 0.62, 0.4, dark ? 0xa1a1aa : 0xd6d3d1); // desk top
    addBlock(0.06, 0.55, 0.06, 0.5, 0.33, 0.6, dark ? 0xd4d4d8 : 0x52525b, false);
    addBlock(0.06, 0.55, 0.06, 1.2, 0.33, 0.6, dark ? 0xd4d4d8 : 0x52525b, false);

    // Small step and planter outside
    addBlock(1.2, 0.1, 0.5, 0, 0.05, 1.55, dark ? 0x71717a : 0xd6d3d1);
    addBlock(0.45, 0.35, 0.45, -1.85, 0.175, 1.5, 0xa8a29e);
    addBlock(0.3, 0.45, 0.3, -1.85, 0.55, 1.5, 0x4d7c0f, false);

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let targetX = 0;
    let targetY = 0;
    let currentX = 0;
    let currentY = 0;
    let frameId = 0;
    let last = performance.now();

    const onPointerMove = (e) => {
      const rect = mount.getBoundingClientRect();
      targetY = ((e.clientX - rect.left) / rect.width - 0.5) * 0.5;
      targetX = ((e.clientY - rect.top) / rect.height - 0.5) * 0.25;
    };
    const onPointerLeave = () => {
      targetX = 0;
      targetY = 0;
    };

    const animate = (now) => {
      const delta = Math.min((now - last) / 1000, 0.05);
      last = now;
      currentX += (targetX - currentX) * 0.06;
      currentY += (targetY - currentY) * 0.06;
      model.rotation.y += delta * 0.22;
      model.rotation.x = currentX;
      model.position.y = Math.sin(now * 0.0009) * 0.06;
      camera.position.x = 7.5 + currentY * 2;
      camera.lookAt(0, 0.7, 0);
      renderer.render(scene, camera);
      frameId = requestAnimationFrame(animate);
    };

    if (reducedMotion) {
      renderer.render(scene, camera);
    } else {
      mount.addEventListener("pointermove", onPointerMove);
      mount.addEventListener("pointerleave", onPointerLeave);
      frameId = requestAnimationFrame(animate);
    }

    const resize = () => {
      const w = mount.clientWidth || 480;
      const h = mount.clientHeight || 440;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      if (reducedMotion) renderer.render(scene, camera);
    };
    const observer = new ResizeObserver(resize);
    observer.observe(mount);

    return () => {
      cancelAnimationFrame(frameId);
      observer.disconnect();
      mount.removeEventListener("pointermove", onPointerMove);
      mount.removeEventListener("pointerleave", onPointerLeave);
      scene.traverse((obj) => {
        if (obj.geometry) obj.geometry.dispose();
        if (obj.material) {
          if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose());
          else obj.material.dispose();
        }
      });
      renderer.dispose();
      if (renderer.domElement.parentNode === mount) mount.removeChild(renderer.domElement);
    };
  }, [tone]);

  if (failed) {
    return (
      <div className={`h-full w-full flex items-center justify-center text-sm ${tone === "dark" ? "text-slate-500" : "text-slate-400"}`}>
        3D preview unavailable
      </div>
    );
  }

  return <div ref={mountRef} className="h-full w-full" aria-label="Animated 3D architectural home model" />;
}
