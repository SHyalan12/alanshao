"use client";

import { useEffect, useRef } from "react";

interface Particle {
  x: number;
  y: number;
  screenY: number;
  vx: number;
  vy: number;
  radius: number;
  color: "blue" | "red";
}

// Muted, darkened Barça blue and red; lifted for night mode so they show on the dark background.
// Lines between mixed colors use a blended neutral.
const PALETTES = {
  light: { blue: "0, 50, 120", red: "120, 10, 40", mixed: "60, 30, 80" },
  dark: { blue: "110, 145, 215", red: "205, 105, 135", mixed: "150, 125, 180" },
};
const COUNT = 70;
const MAX_DIST = 200;
// Background scrolls at this fraction of page speed
const PARALLAX = 0.25;

export default function NetworkBackground() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let animId: number;
    let particles: Particle[] = [];
    let fieldHeight = 0;
    let lastWidth = 0;
    const speed = window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : PARALLAX;

    const resize = () => {
      const dpr = window.devicePixelRatio || 1;
      canvas.width = window.innerWidth * dpr;
      canvas.height = window.innerHeight * dpr;
      canvas.style.width = window.innerWidth + "px";
      canvas.style.height = window.innerHeight + "px";
      ctx.scale(dpr, dpr);
      // Taller than the canvas so particles wrap around out of sight while scrolling
      fieldHeight = canvas.height + MAX_DIST * 2;
    };

    const init = () => {
      const count = Math.round((COUNT * fieldHeight) / canvas.height);
      particles = Array.from({ length: count }, (_, i) => ({
        x: Math.random() * canvas.width,
        y: Math.random() * fieldHeight,
        screenY: 0,
        vx: (Math.random() - 0.5) * 0.35,
        vy: (Math.random() - 0.5) * 0.35,
        radius: Math.random() * 2.5 + 1,
        color: i % 3 === 0 ? "red" : "blue",
      }));
    };

    const draw = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      const offset = window.scrollY * speed;
      const palette = PALETTES[document.documentElement.classList.contains("dark") ? "dark" : "light"];

      for (const p of particles) {
        p.x += p.vx;
        p.y = (p.y + p.vy + fieldHeight) % fieldHeight;
        if (p.x < 0 || p.x > canvas.width) p.vx *= -1;
        p.screenY = (((p.y - offset) % fieldHeight) + fieldHeight) % fieldHeight - MAX_DIST;

        ctx.beginPath();
        ctx.arc(p.x, p.screenY, p.radius, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(${palette[p.color]}, 0.5)`;
        ctx.fill();
      }

      for (let i = 0; i < particles.length; i++) {
        for (let j = i + 1; j < particles.length; j++) {
          const dx = particles[i].x - particles[j].x;
          const dy = particles[i].screenY - particles[j].screenY;
          const dist = Math.sqrt(dx * dx + dy * dy);
          if (dist < MAX_DIST) {
            const alpha = (1 - dist / MAX_DIST) * 0.25;
            const lineColor = particles[i].color === particles[j].color
              ? palette[particles[i].color]
              : palette.mixed;
            ctx.beginPath();
            ctx.moveTo(particles[i].x, particles[i].screenY);
            ctx.lineTo(particles[j].x, particles[j].screenY);
            ctx.strokeStyle = `rgba(${lineColor}, ${alpha})`;
            ctx.lineWidth = 0.7;
            ctx.stroke();
          }
        }
      }

      animId = requestAnimationFrame(draw);
    };

    // Phones fire resize when the address bar hides on scroll; only reshuffle when the width changes
    const handleResize = () => {
      resize();
      if (window.innerWidth !== lastWidth) {
        lastWidth = window.innerWidth;
        init();
      }
    };

    resize();
    lastWidth = window.innerWidth;
    init();
    draw();
    window.addEventListener("resize", handleResize);

    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener("resize", handleResize);
    };
  }, []);

  return <canvas ref={canvasRef} className="fixed inset-0 -z-10 pointer-events-none" />;
}
