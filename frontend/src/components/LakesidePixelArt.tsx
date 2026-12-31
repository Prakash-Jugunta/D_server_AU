/**
 * LakesidePixelArt
 * Draws the animated summer landscape behind the entire landing page hero.
 * Everything is generated in code in ./lakeside. A small offscreen canvas holds
 * the art pixels; this component enlarges it, adds dark gaps and a soft glow.
 * Animation stops when the canvas is offscreen or the browser tab is hidden.
 */
import { useEffect, useRef } from "react";
import { LOOP_SECONDS } from "./lakeside/pixels";
import { createLakeside } from "./lakeside/scene";
import type { Lakeside } from "./lakeside/scene";
import "./LakesidePixelArt.css";

const FRAME_INTERVAL = 1000 / 30;
const MAX_DEVICE_PIXEL_RATIO = 2;
const STATIC_SUMMER_TIME = 1;
const TARGET_PIXEL_SIZE = 6; // CSS pixels per art pixel.

export default function LakesidePixelArt() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const context = canvas.getContext("2d", { alpha: false });
    if (!context) return;

    const glowCanvas = document.createElement("canvas");
    const gridCanvas = document.createElement("canvas");
    const glowContext = glowCanvas.getContext("2d", { willReadFrequently: true });
    const gridContext = gridCanvas.getContext("2d");
    if (!glowContext || !gridContext) return;

    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let scene: Lakeside | null = null;

    let time = STATIC_SUMMER_TIME;
    let animationId = 0;
    let previousTime: number | null = null;
    let accumulated = 0;
    let visible = false;
    let currentDpr = 0;
    let resolutionQuery: MediaQueryList | null = null;

    let lastWidth = 0;
    let lastHeight = 0;

    function positionBackground(): void {
      if (!canvas) return;
      const background = canvas.parentElement;
      const hero = canvas.closest("section");
      const shell = canvas.closest<HTMLElement>(".app-shell");
      if (!background || !hero || !shell) return;

      // Extend across the whole page and upward behind the navbar.
      const shellRect = shell.getBoundingClientRect();
      const heroRect = hero.getBoundingClientRect();
      background.style.left = (shellRect.left - heroRect.left) + "px";
      background.style.top = (shellRect.top - heroRect.top) + "px";
      background.style.width = shell.clientWidth + "px";
      background.style.height = (heroRect.bottom - shellRect.top) + "px";
    }

    function render(): void {
      if (!canvas || !context || !glowContext || !scene) return;
      const art = scene.draw(motion.matches ? STATIC_SUMMER_TIME : time);

      // Enlarge the low-resolution art without smoothing its square pixels.
      context.globalCompositeOperation = "source-over";
      context.globalAlpha = 1;
      context.imageSmoothingEnabled = false;
      context.drawImage(art, 0, 0, canvas.width, canvas.height);
      context.drawImage(gridCanvas, 0, 0);

      // Keep only bright pixels for a cheap additive glow.
      glowContext.clearRect(0, 0, glowCanvas.width, glowCanvas.height);
      glowContext.drawImage(art, 0, 0, glowCanvas.width, glowCanvas.height);
      const glow = glowContext.getImageData(0, 0, glowCanvas.width, glowCanvas.height);
      const data = glow.data;
      for (let i = 0; i < data.length; i += 4) {
        const brightness = Math.max(data[i], data[i + 1], data[i + 2]);
        data[i + 3] = Math.max(0, (brightness - 150) / 105) * 255;
      }
      glowContext.putImageData(glow, 0, 0);

      context.globalCompositeOperation = "lighter";
      context.globalAlpha = 0.18;
      context.imageSmoothingEnabled = true;
      context.drawImage(glowCanvas, 0, 0, canvas.width, canvas.height);
      context.globalAlpha = 1;
      context.globalCompositeOperation = "source-over";
    }

    function resize(): void {
      if (!canvas || !gridContext) return;
      positionBackground();
      const width = canvas.clientWidth;
      const height = canvas.clientHeight;
      if (width === 0 || height === 0) return;

      const dpr = Math.min(window.devicePixelRatio || 1, MAX_DEVICE_PIXEL_RATIO);
      if (scene && width === lastWidth && height === lastHeight && dpr === currentDpr) return;
      lastWidth = width;
      lastHeight = height;
      currentDpr = dpr;
      canvas.width = Math.max(1, Math.round(width * dpr));
      canvas.height = Math.max(1, Math.round(height * dpr));

      // Keep art pixels square; a wider screen reveals more landscape.
      const pixelSize = width < 600 ? 5 : TARGET_PIXEL_SIZE;
      const columns = Math.max(1, Math.round(width / pixelSize));
      const rows = Math.max(1, Math.round(height / (width / columns)));
      if (!scene || scene.width !== columns || scene.height !== rows) {
        scene = createLakeside(columns, rows);
        glowCanvas.width = Math.max(1, Math.ceil(columns / 2));
        glowCanvas.height = Math.max(1, Math.ceil(rows / 2));
      }

      // The gap overlay only changes when the canvas size changes.
      gridCanvas.width = canvas.width;
      gridCanvas.height = canvas.height;
      const cellWidth = canvas.width / columns;
      const cellHeight = canvas.height / rows;
      const gapX = Math.max(0.5, cellWidth * 0.18);
      const gapY = Math.max(0.5, cellHeight * 0.18);
      gridContext.fillStyle = "rgba(5, 12, 10, 0.32)";
      for (let x = 0; x <= columns; x++) {
        gridContext.fillRect(Math.round(x * cellWidth - gapX / 2), 0, gapX, canvas.height);
      }
      for (let y = 0; y <= rows; y++) {
        gridContext.fillRect(0, Math.round(y * cellHeight - gapY / 2), canvas.width, gapY);
      }
      render();
    }

    function animate(now: number): void {
      animationId = requestAnimationFrame(animate);
      if (previousTime === null) {
        previousTime = now;
        return;
      }
      const elapsed = now - previousTime;
      previousTime = now;
      accumulated += Math.min(elapsed, 250);
      if (accumulated < FRAME_INTERVAL - 1) return;

      time = (time + accumulated / 1000) % LOOP_SECONDS;
      accumulated = Math.max(0, accumulated - FRAME_INTERVAL);
      if (accumulated >= FRAME_INTERVAL) accumulated %= FRAME_INTERVAL;
      render();
    }

    function updatePlayback(): void {
      const shouldRun = visible && !document.hidden && !motion.matches;
      if (shouldRun && animationId === 0) {
        previousTime = null;
        accumulated = 0;
        animationId = requestAnimationFrame(animate);
      } else if (!shouldRun && animationId !== 0) {
        cancelAnimationFrame(animationId);
        animationId = 0;
      }
    }

    function handleMotionChange(): void {
      updatePlayback();
      render();
    }

    function watchResolution(): void {
      resolutionQuery?.removeEventListener("change", handleResolutionChange);
      resolutionQuery = window.matchMedia(`(resolution: ${window.devicePixelRatio || 1}dppx)`);
      resolutionQuery.addEventListener("change", handleResolutionChange);
    }

    function handleResolutionChange(): void {
      watchResolution();
      if (currentDpr !== Math.min(window.devicePixelRatio || 1, MAX_DEVICE_PIXEL_RATIO)) resize();
    }

    const resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(canvas);
    const hero = canvas.closest("section");
    const shell = canvas.closest(".app-shell");
    if (hero) resizeObserver.observe(hero);
    if (shell) resizeObserver.observe(shell);
    const intersectionObserver = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      updatePlayback();
    });
    intersectionObserver.observe(canvas);

    document.addEventListener("visibilitychange", updatePlayback);
    motion.addEventListener("change", handleMotionChange);
    window.addEventListener("resize", resize);
    watchResolution();
    resize();

    return () => {
      cancelAnimationFrame(animationId);
      resizeObserver.disconnect();
      intersectionObserver.disconnect();
      document.removeEventListener("visibilitychange", updatePlayback);
      motion.removeEventListener("change", handleMotionChange);
      window.removeEventListener("resize", resize);
      resolutionQuery?.removeEventListener("change", handleResolutionChange);
    };
  }, []);

  return (
    <div className="lakeside-background" aria-hidden="true">
      <canvas ref={canvasRef} className="lakeside-pixel-art" />
    </div>
  );
}
