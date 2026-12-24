"use client";

// Adapted from Jahed’s Pixel perfect Hero, 21st.dev component 14681.
import { useCallback, useEffect, useRef, useState } from "react";
import { Brand } from "../brand";
import { ArrowRight, ArrowUpRight, Github, Orbit, Layers, CircuitBoard, Braces, ShieldCheck, Boxes } from "lucide-react";
import "@fontsource-variable/manrope";
import "@fontsource/instrument-serif/latin-400-italic.css";
import "./pixel-perfect-hero.css";

const TECHNOLOGIES = [
  [Orbit, "Stellar"], [Layers, "Soroban"], [CircuitBoard, "Circom"],
  [Braces, "snarkjs"], [ShieldCheck, "Groth16"], [Boxes, "BN254"],
] as const;

function TechnologyMarks() {
  return TECHNOLOGIES.map(([Icon, name]) => (
    <span key={name} className="inline-flex items-center gap-2 text-lg sm:text-2xl font-semibold opacity-60 hover:opacity-100 transition-opacity duration-300">
      <Icon size={26} aria-hidden="true" />{name}
    </span>
  ));
}

type Pixel = {
  x: number;
  y: number;
  color: string;
  ctx: CanvasRenderingContext2D;
  speed: number;
  size: number;
  sizeStep: number;
  minSize: number;
  maxSizeInt: number;
  maxSize: number;
  delay: number;
  counter: number;
  counterStep: number;
  isIdle: boolean;
  isReverse: boolean;
  isShimmer: boolean;
  draw: () => void;
  appear: () => void;
  disappear: () => void;
  shimmer: () => void;
};

function createPixel(
  ctx: CanvasRenderingContext2D,
  canvas: HTMLCanvasElement,
  x: number,
  y: number,
  color: string,
  baseSpeed: number,
  delay: number
): Pixel {
  const rand = (min: number, max: number) => Math.random() * (max - min) + min;

  const p: Pixel = {
    x, y, color, ctx,
    speed: rand(0.08, 0.4) * baseSpeed,
    size: 0,
    sizeStep: rand(0.12, 0.28),
    minSize: 0.5,
    maxSizeInt: 2,
    maxSize: rand(0.5, 2),
    delay,
    counter: 0,
    counterStep: rand(1.8, 3.2) + (canvas.width + canvas.height) * 0.008,
    isIdle: false,
    isReverse: false,
    isShimmer: false,
    draw() {
      const offset = p.maxSizeInt * 0.5 - p.size * 0.5;
      ctx.fillStyle = p.color;
      ctx.fillRect(p.x + offset, p.y + offset, p.size, p.size);
    },
    appear() {
      p.isIdle = false;
      if (p.counter <= p.delay) {
        p.counter += p.counterStep;
        return;
      }
      if (p.size >= p.maxSize) p.isShimmer = true;
      if (p.isShimmer) p.shimmer();
      else p.size += p.sizeStep;
      p.draw();
    },
    disappear() {
      p.isShimmer = false;
      p.counter = 0;
      if (p.size <= 0) {
        p.isIdle = true;
        return;
      }
      p.size -= 0.1;
      p.draw();
    },
    shimmer() {
      if (p.size >= p.maxSize) p.isReverse = true;
      else if (p.size <= p.minSize) p.isReverse = false;
      if (p.isReverse) p.size -= p.speed;
      else p.size += p.speed;
    },
  };

  return p;
}

type PixelCanvasProps = {
  colors: string[];
  gap?: number;
  speed?: number;
};

export function PixelCanvas({ colors, gap = 5, speed = 30 }: PixelCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  const pixelsRef = useRef<Pixel[]>([]);
  const animationRef = useRef<number>(0);
  const lastFrameRef = useRef(performance.now());
  const reducedMotionRef = useRef(false);

  const init = useCallback(() => {
    const canvas = canvasRef.current;
    const wrap = wrapRef.current;
    if (!canvas || !wrap || colors.length === 0) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const { width, height } = wrap.getBoundingClientRect();
    const w = Math.floor(width);
    const h = Math.floor(height);
    canvas.width = w;
    canvas.height = h;
    canvas.style.width = `${w}px`;
    canvas.style.height = `${h}px`;

    const effectiveSpeed = reducedMotionRef.current ? 0 : Math.min(speed, 100) * 0.001;
    const pixels: Pixel[] = [];

    for (let x = 0; x < w; x += gap) {
      for (let y = 0; y < h; y += gap) {
        const color = colors[Math.floor(Math.random() * colors.length)];
        const dx = x - w / 2;
        const dy = y - h / 2;
        const delay = reducedMotionRef.current ? 0 : Math.sqrt(dx * dx + dy * dy) * 0.65;
        pixels.push(createPixel(ctx, canvas, x, y, color, effectiveSpeed, delay));
      }
    }

    pixelsRef.current = pixels;
  }, [colors, gap, speed]);

  const animate = useCallback((mode: "appear" | "disappear") => {
    cancelAnimationFrame(animationRef.current);
    const frameInterval = 1000 / 60;

    const loop = () => {
      animationRef.current = requestAnimationFrame(loop);

      const now = performance.now();
      const elapsed = now - lastFrameRef.current;
      if (elapsed < frameInterval) return;
      lastFrameRef.current = now - (elapsed % frameInterval);

      const canvas = canvasRef.current;
      const ctx = canvas?.getContext("2d");
      if (!canvas || !ctx) return;

      ctx.clearRect(0, 0, canvas.width, canvas.height);

      const pixels = pixelsRef.current;
      for (const pixel of pixels) pixel[mode]();

      if (pixels.every((p) => p.isIdle)) {
        cancelAnimationFrame(animationRef.current);
      }
    };

    animationRef.current = requestAnimationFrame(loop);
  }, []);

  useEffect(() => {
    reducedMotionRef.current = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    init();

    const resizeObserver = new ResizeObserver(() => init());
    if (wrapRef.current) resizeObserver.observe(wrapRef.current);

    animate("appear");

    return () => {
      resizeObserver.disconnect();
      cancelAnimationFrame(animationRef.current);
    };
  }, [init, animate]);

  return (
    <div ref={wrapRef} className="absolute inset-0 overflow-hidden">
      <canvas ref={canvasRef} className="block w-full h-full" />
    </div>
  );
}


/* -----------------------------------------------------------------------------
 * HERO COMPONENT
 * -------------------------------------------------------------------------- */

const repository = "https://github.com/Maanyajha-12/SLUICE";

function Current() {
  return (
    <svg className="hero-current" viewBox="0 0 1440 360" preserveAspectRatio="none" aria-hidden="true">
      {Array.from({ length: 20 }, (_, i) => (
        <path
          key={i}
          d={`M-80 ${32 + i * 13} C300 ${-70 + i * 15} 370 ${410 - i * 8} 770 ${260 + i * 3}
              S1150 ${-30 + i * 16} 1520 ${118 - i * 4}`}
          opacity={0.14 + i * 0.017}
          vectorEffect="non-scaling-stroke"
        />
      ))}
    </svg>
  );
}

export function PixelHero() {
  const [isLoaded, setIsLoaded] = useState(false);
  const [themeColors, setThemeColors] = useState<string[]>([]);

  useEffect(() => {
    if (typeof document === "undefined") return;

    const theme = getComputedStyle(document.documentElement);
    const muted = theme.getPropertyValue("--hero-muted").trim();
    const primary = theme.getPropertyValue("--hero-accent").trim();

    setThemeColors([muted, muted, muted, muted, primary]);

    const loadTimer = setTimeout(() => setIsLoaded(true), 50);
    return () => clearTimeout(loadTimer);
  }, []);

  return (
    <main className="pixel-hero">
      <div className="pixel-field absolute inset-0 pointer-events-none" aria-hidden="true">
        {themeColors.length > 0 && <PixelCanvas colors={themeColors} gap={6} speed={30} />}
        <div className="field-fade absolute inset-0 opacity-80" />
      </div>

      <Current />

      <nav className="landing-nav" aria-label="Main navigation">
        <Brand />
        <a href={repository + "#readme"} target="_blank" rel="noopener noreferrer">
          Docs <ArrowUpRight size={15} />
        </a>
        <a href="/console">Console <ArrowUpRight size={15} /></a>
      </nav>

      <div className="hero-copy">
        <h1 className="tahoe-glass-text">
          <span className="hero-italic">Silent</span>{" "}
          <span className="hero-bold">Verification<b>.</b></span>
        </h1>
        <p>Batch more proofs. Reduce verification costs. Built on Stellar.</p>
      </div>

      <div
        className={`hero-actions flex items-center justify-center gap-3 transition-all duration-1000 transform ${isLoaded ? "opacity-100 translate-y-0" : "opacity-0 translate-y-8"}`}
        style={{ transitionDelay: "450ms" }}
      >
        <a href="/console" className="hero-submit transition-transform duration-200 hover:scale-[1.02] active:scale-[0.98]">
          Launch Console <ArrowRight size={17} />
        </a>
        <a href={repository} target="_blank" rel="noopener noreferrer" className="hero-source transition-transform duration-200 hover:scale-[1.02] active:scale-[0.98]">
          <Github size={17} /> View GitHub
        </a>
      </div>

      <div
        className={`hero-stack md:transition-all md:duration-1000 md:transform ${isLoaded ? "md:opacity-100 md:translate-y-0" : "md:opacity-0 md:translate-y-8"}`}
        style={{ transitionDelay: "600ms" }}
      >
        <div className="stack-label">Verification stack</div>
        <div className="stack-window">
          <div className="flex w-max animate-marquee">
            <div className="stack-group"><TechnologyMarks /></div>
            <div className="stack-group" aria-hidden="true"><TechnologyMarks /></div>
          </div>
        </div>
      </div>
    </main>
  );
}
