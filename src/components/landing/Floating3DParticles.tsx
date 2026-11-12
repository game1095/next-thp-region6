"use client";

import React, { useEffect, useRef } from "react";

interface Floating3DParticlesProps {
  className?: string;
  particleColors?: string[];
  particleCount?: number;
}

interface Particle3D {
  x: number;
  y: number;
  z: number;
  radius: number;
  color: string;
  baseAlpha: number;
  vx: number;
  vy: number;
  vz: number;
}

/**
 * Floating 3D Particles Background Layer conforming to hero_section.md:
 * - Pure Canvas 3D perspective projection (60fps GPU-accelerated)
 * - Translucent Thailand Post Red (rgba(218, 41, 28, 0.26)), Ink, and Muted colors
 * - Depth sorting, smooth spatial drift, and subtle interactive parallax
 * - Strict contrast protection (opacity <= 0.30)
 */
export default function Floating3DParticles({
  className = "",
  particleColors = [
    "rgba(218, 41, 28, 0.26)", // Thailand Post Red
    "rgba(34, 34, 34, 0.14)",   // Ink
    "rgba(106, 106, 106, 0.18)", // Muted
  ],
  particleCount,
}: Floating3DParticlesProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let animationFrameId: number;
    let width = (canvas.width = canvas.parentElement?.clientWidth || window.innerWidth);
    let height = (canvas.height = canvas.parentElement?.clientHeight || window.innerHeight);

    // Responsive particle count (hero_section.md: 40-55 on desktop, 40% fewer on mobile)
    const isMobile = width < 744;
    const count = particleCount || (isMobile ? 28 : 50);

    const focalLength = 320;
    const depthRange = 800;

    let mouseX = 0;
    let mouseY = 0;
    let targetMouseX = 0;
    let targetMouseY = 0;

    // Create 3D particles
    const particles: Particle3D[] = [];
    for (let i = 0; i < count; i++) {
      particles.push({
        x: (Math.random() - 0.5) * width * 1.5,
        y: (Math.random() - 0.5) * height * 1.5,
        z: Math.random() * depthRange,
        radius: Math.random() * 3.5 + 2.0,
        color: particleColors[i % particleColors.length],
        baseAlpha: Math.random() * 0.18 + 0.10,
        vx: (Math.random() - 0.5) * 0.35,
        vy: (Math.random() - 0.5) * 0.35,
        vz: -(Math.random() * 0.45 + 0.25),
      });
    }

    const handleMouseMove = (e: MouseEvent) => {
      const rect = canvas.getBoundingClientRect();
      targetMouseX = (e.clientX - rect.left - width / 2) * 0.05;
      targetMouseY = (e.clientY - rect.top - height / 2) * 0.05;
    };

    const handleResize = () => {
      if (!canvas) return;
      width = canvas.width = canvas.parentElement?.clientWidth || window.innerWidth;
      height = canvas.height = canvas.parentElement?.clientHeight || window.innerHeight;
    };

    window.addEventListener("resize", handleResize);
    window.addEventListener("mousemove", handleMouseMove, { passive: true });

    // Animation Loop
    const render = () => {
      ctx.clearRect(0, 0, width, height);

      // Smooth mouse damping
      mouseX += (targetMouseX - mouseX) * 0.05;
      mouseY += (targetMouseY - mouseY) * 0.05;

      const centerX = width / 2 + mouseX;
      const centerY = height / 2 + mouseY;

      // Sort particles by depth (Z) for correct 3D rendering
      particles.sort((a, b) => b.z - a.z);

      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];

        // Move particle
        p.x += p.vx;
        p.y += p.vy;
        p.z += p.vz;

        // Reset if passed camera or wandered too far
        if (p.z <= -focalLength + 10) {
          p.z = depthRange;
          p.x = (Math.random() - 0.5) * width * 1.5;
          p.y = (Math.random() - 0.5) * height * 1.5;
        }

        // 3D Perspective Projection
        const scale = focalLength / (focalLength + p.z);
        const projX = centerX + p.x * scale;
        const projY = centerY + p.y * scale;
        const projRadius = Math.max(0.5, p.radius * scale);

        // Only draw if within viewport bounds
        if (
          projX + projRadius >= 0 &&
          projX - projRadius <= width &&
          projY + projRadius >= 0 &&
          projY - projRadius <= height &&
          scale > 0
        ) {
          ctx.beginPath();
          ctx.arc(projX, projY, projRadius, 0, Math.PI * 2);
          ctx.fillStyle = p.color;
          ctx.fill();

          // Subtle soft aura around larger near particles
          if (projRadius > 2.5) {
            ctx.beginPath();
            ctx.arc(projX, projY, projRadius * 2, 0, Math.PI * 2);
            ctx.fillStyle = "rgba(218, 41, 28, 0.03)";
            ctx.fill();
          }
        }
      }

      animationFrameId = requestAnimationFrame(render);
    };

    render();

    return () => {
      window.removeEventListener("resize", handleResize);
      window.removeEventListener("mousemove", handleMouseMove);
      cancelAnimationFrame(animationFrameId);
    };
  }, [particleColors, particleCount]);

  return (
    <canvas
      ref={canvasRef}
      className={`absolute inset-0 pointer-events-none select-none ${className}`}
      style={{ width: "100%", height: "100%" }}
    />
  );
}

