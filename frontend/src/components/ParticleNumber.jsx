import { useEffect, useRef } from "react";

const PALETTE = ["#d8c18f", "#a8b9a9", "#c18e83", "#eee2ca"];

export default function ParticleNumber() {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;

    const context = canvas.getContext("2d", { alpha: true });
    if (!context) return undefined;

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches || window.matchMedia("(pointer: coarse)").matches;
    const pointer = { x: -1000, y: -1000, active: false };
    let particles = [];
    let width = 0;
    let height = 0;
    let frameId = 0;
    let alive = true;

    const draw = () => {
      if (!alive) return;
      context.clearRect(0, 0, width, height);

      for (const particle of particles) {
        if (!reducedMotion && pointer.active) {
          const dx = particle.x - pointer.x;
          const dy = particle.y - pointer.y;
          const distance = Math.hypot(dx, dy) || 1;
          const radius = 76;
          if (distance < radius) {
            const force = (1 - distance / radius) * 2.8;
            particle.vx += (dx / distance) * force;
            particle.vy += (dy / distance) * force;
          }
        }

        if (!reducedMotion) {
          particle.vx = (particle.vx + (particle.tx - particle.x) * 0.055) * 0.84;
          particle.vy = (particle.vy + (particle.ty - particle.y) * 0.055) * 0.84;
          particle.x += particle.vx;
          particle.y += particle.vy;
        } else {
          particle.x = particle.tx;
          particle.y = particle.ty;
        }

        context.fillStyle = particle.color;
        context.beginPath();
        context.arc(particle.x, particle.y, particle.radius, 0, Math.PI * 2);
        context.fill();
      }

      if (!reducedMotion) frameId = window.requestAnimationFrame(draw);
    };

    const rebuild = () => {
      const rect = canvas.getBoundingClientRect();
      if (!rect.width || !rect.height) return;

      width = rect.width;
      height = rect.height;
      const pixelRatio = Math.min(window.devicePixelRatio || 1, 1.6);
      canvas.width = Math.round(width * pixelRatio);
      canvas.height = Math.round(height * pixelRatio);
      context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);

      const sampler = document.createElement("canvas");
      sampler.width = Math.round(width);
      sampler.height = Math.round(height);
      const samplerContext = sampler.getContext("2d", { willReadFrequently: true });
      if (!samplerContext) return;

      const fontSize = Math.min(height * 0.94, width * 0.72);
      samplerContext.font = `900 ${fontSize}px Alexandria, Arial, sans-serif`;
      samplerContext.textAlign = "center";
      samplerContext.textBaseline = "middle";
      samplerContext.fillStyle = "#fff";
      samplerContext.fillText("10", width / 2, height * 0.53);

      const pixels = samplerContext.getImageData(0, 0, sampler.width, sampler.height).data;
      const step = width < 460 ? 5 : 6;
      const targets = [];

      for (let y = 0; y < sampler.height; y += step) {
        for (let x = 0; x < sampler.width; x += step) {
          if (pixels[(y * sampler.width + x) * 4 + 3] > 120) {
            targets.push({ x: x + Math.random() * 1.5, y: y + Math.random() * 1.5 });
          }
        }
      }

      particles = targets.map((target, index) => ({
        tx: target.x,
        ty: target.y,
        x: reducedMotion ? target.x : Math.random() * width,
        y: reducedMotion ? target.y : Math.random() * height,
        vx: 0,
        vy: 0,
        radius: width < 460 ? 2.15 : 2.45,
        color: PALETTE[index % PALETTE.length],
      }));

      if (reducedMotion) draw();
    };

    const onPointerMove = (event) => {
      if (reducedMotion || event.pointerType !== "mouse") return;
      const rect = canvas.getBoundingClientRect();
      pointer.x = event.clientX - rect.left;
      pointer.y = event.clientY - rect.top;
      pointer.active = true;
    };

    const clearPointer = () => {
      pointer.active = false;
      pointer.x = -1000;
      pointer.y = -1000;
    };

    const observer = new ResizeObserver(rebuild);
    observer.observe(canvas);
    canvas.addEventListener("pointermove", onPointerMove);
    canvas.addEventListener("pointerleave", clearPointer);
    window.addEventListener("resize", rebuild);
    document.fonts?.ready?.then(() => alive && rebuild());
    rebuild();
    if (!reducedMotion) frameId = window.requestAnimationFrame(draw);

    return () => {
      alive = false;
      window.cancelAnimationFrame(frameId);
      observer.disconnect();
      canvas.removeEventListener("pointermove", onPointerMove);
      canvas.removeEventListener("pointerleave", clearPointer);
      window.removeEventListener("resize", rebuild);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="particle-number block h-[110px] w-full touch-pan-y sm:h-[205px]"
    />
  );
}
