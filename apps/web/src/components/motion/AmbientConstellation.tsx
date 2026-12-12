"use client";

import { useEffect, useRef } from "react";
import { useEditorialTheme } from "@/components/ThemeProvider";

interface AmbientConstellationProps {
  paused?: boolean;
  className?: string;
}

const NODE_COUNT = 34;
const FIBONACCI_NODES = Array.from({ length: NODE_COUNT }, (_, i) => {
  const phi = Math.acos(1 - (2 * (i + 0.5)) / NODE_COUNT);
  const theta = Math.PI * (1 + Math.sqrt(5)) * i;
  return {
    x: Math.sin(phi) * Math.cos(theta),
    y: Math.sin(phi) * Math.sin(theta),
    z: Math.cos(phi),
  };
});

export default function AmbientConstellation({
  paused = false,
  className = "",
}: AmbientConstellationProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const { theme } = useEditorialTheme();
  const pausedRef = useRef(paused);
  const themeRef = useRef(theme);

  useEffect(() => {
    pausedRef.current = paused;
  }, [paused]);

  useEffect(() => {
    themeRef.current = theme;
  }, [theme]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let rafId = 0;
    let t = 0.6;

    const resize = () => {
      const parent = canvas.parentElement;
      if (!parent) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.max(1, parent.clientWidth);
      const h = Math.max(1, parent.clientHeight);
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const renderFrame = () => {
      const parent = canvas.parentElement;
      if (!parent) return;
      const w = parent.clientWidth;
      const h = parent.clientHeight;
      const isDark = themeRef.current === "dark";

      if (!pausedRef.current && !prefersReduced) {
        t += 0.0055;
      }

      ctx.clearRect(0, 0, w, h);

      // Top-down Obsidian specular sapphire beam
      const beam = ctx.createRadialGradient(
        w * 0.64,
        h * 0.14,
        12,
        w * 0.64,
        h * 0.14,
        Math.max(w * 0.56, 420)
      );
      beam.addColorStop(0, isDark ? "rgba(56, 189, 248, 0.20)" : "rgba(2, 132, 199, 0.11)");
      beam.addColorStop(0.45, isDark ? "rgba(99, 102, 241, 0.09)" : "rgba(37, 99, 235, 0.045)");
      beam.addColorStop(1, "transparent");
      ctx.fillStyle = beam;
      ctx.fillRect(0, 0, w, h);

      // Secondary emerald depth glow bottom-left
      const secondary = ctx.createRadialGradient(
        w * 0.14,
        h * 0.85,
        10,
        w * 0.14,
        h * 0.85,
        Math.max(w * 0.38, 280)
      );
      secondary.addColorStop(0, isDark ? "rgba(16, 185, 129, 0.10)" : "rgba(5, 150, 105, 0.06)");
      secondary.addColorStop(1, "transparent");
      ctx.fillStyle = secondary;
      ctx.fillRect(0, 0, w, h);

      // 3D Rotating Fibonacci Knowledge Constellation Sphere
      const cx = w > 1024 ? w * 0.74 : w * 0.5;
      const cy = w > 1024 ? h * 0.44 : h * 0.28;
      const rad = Math.min(w, h) * (w > 1024 ? 0.34 : 0.24);
      const cosY = Math.cos(t);
      const sinY = Math.sin(t);
      const cosX = Math.cos(0.32);
      const sinX = Math.sin(0.32);

      const projected = FIBONACCI_NODES.map((n) => {
        const x1 = n.x * cosY - n.z * sinY;
        const z1 = n.x * sinY + n.z * cosY;
        const y2 = n.y * cosX - z1 * sinX;
        const z2 = n.y * sinX + z1 * cosX;
        const scale = 2.6 / (2.6 - z2);
        return { x: cx + x1 * rad * scale, y: cy + y2 * rad * scale, z: z2 };
      });

      ctx.lineWidth = 1;
      const maxEdgeDist = rad * 0.64;
      for (let i = 0; i < projected.length; i++) {
        for (let j = i + 1; j < projected.length; j++) {
          const dist = Math.hypot(
            projected[i].x - projected[j].x,
            projected[i].y - projected[j].y
          );
          if (dist < maxEdgeDist) {
            const alpha = (1 - dist / maxEdgeDist) * (isDark ? 0.22 : 0.13);
            ctx.strokeStyle = isDark
              ? `rgba(56, 189, 248, ${alpha.toFixed(3)})`
              : `rgba(2, 132, 199, ${alpha.toFixed(3)})`;
            ctx.beginPath();
            ctx.moveTo(projected[i].x, projected[i].y);
            ctx.lineTo(projected[j].x, projected[j].y);
            ctx.stroke();
          }
        }
      }

      for (const p of projected) {
        const r = 1.5 + (p.z + 1) * 1.1;
        ctx.fillStyle = isDark ? "rgba(186, 230, 253, 0.72)" : "rgba(2, 132, 199, 0.50)";
        ctx.beginPath();
        ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
        ctx.fill();
      }

      rafId = window.requestAnimationFrame(renderFrame);
    };

    resize();
    window.addEventListener("resize", resize);
    rafId = window.requestAnimationFrame(renderFrame);

    return () => {
      window.removeEventListener("resize", resize);
      window.cancelAnimationFrame(rafId);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={`absolute inset-0 w-full h-full pointer-events-none ${className}`}
    />
  );
}
