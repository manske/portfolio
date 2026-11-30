"use client";

import * as React from "react";

import { EngineOptions, ScatterEngine } from "./scatterEngine";
import cls from "./ScatterCanvas.module.css";

export interface ScatterCanvasProps extends Omit<EngineOptions, "glowCanvas" | "webgl"> {
  /** Render points with WebGL (large datasets); the background image gets its own canvas. */
  webgl?: boolean;
  /** Adds a blurred, screen-blended copy behind the points. */
  glow?: boolean;
  /** Pointer repulsion follows the mouse when > 0. */
  className?: string;
  onReady?: (engine: ScatterEngine) => void;
  children?: React.ReactNode;
}

/**
 * Mounts a ScatterEngine. Props are read once at mount; drive changes through
 * the engine handed to `onReady` (setPositions, setColors, ...).
 */
export function ScatterCanvas({ glow, webgl, className, onReady, children, ...opts }: ScatterCanvasProps) {
  const canvasRef = React.useRef<HTMLCanvasElement>(null);
  const glowRef = React.useRef<HTMLCanvasElement>(null);
  const bgRef = React.useRef<HTMLCanvasElement>(null);
  const engineRef = React.useRef<ScatterEngine | null>(null);
  const init = React.useRef({ opts, onReady });

  React.useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const engine = new ScatterEngine(canvas, {
      ...init.current.opts,
      glowCanvas: glowRef.current,
      webgl: bgRef.current ? { backgroundCanvas: bgRef.current } : undefined,
    });
    engineRef.current = engine;
    init.current.onReady?.(engine);
    return () => {
      engine.destroy();
      engineRef.current = null;
    };
  }, []);

  const onMove = React.useCallback((e: React.PointerEvent) => {
    const r = e.currentTarget.getBoundingClientRect();
    engineRef.current?.setPointer(e.clientX - r.left, e.clientY - r.top);
  }, []);
  const onLeave = React.useCallback(() => engineRef.current?.setPointer(null), []);

  return (
    <div
      className={[cls.root, className].filter(Boolean).join(" ")}
      onPointerMove={opts.repel ? onMove : undefined}
      onPointerLeave={opts.repel ? onLeave : undefined}
    >
      {webgl && <canvas ref={bgRef} className={cls.canvas} aria-hidden />}
      {glow && <canvas ref={glowRef} className={cls.glow} aria-hidden />}
      <canvas ref={canvasRef} className={cls.canvas} aria-hidden />
      {children}
    </div>
  );
}
