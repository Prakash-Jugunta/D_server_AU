import { useEffect, useRef } from "react";
import Phaser from "phaser";
import type { SnakeMatchState } from "../../services/lobbyApi";

type Snapshot = {
  state: SnakeMatchState;
  receivedAt: number;
};

class MultiSnakeScene extends Phaser.Scene {
  private graphics!: Phaser.GameObjects.Graphics;
  private labels = new Map<string, Phaser.GameObjects.Text>();
  private heads = new Map<string, Phaser.GameObjects.Image>();
  private previous: Snapshot | null = null;
  private current: Snapshot | null = null;
  private pendingAvatars = new Set<string>();

  constructor() {
    super({ key: "MultiSnakeScene" });
  }

  create(): void {
    this.graphics = this.add.graphics();
    if (this.current) {
      this.ensureAvatars(this.current.state);
    }
  }

  applyState(state: SnakeMatchState): void {
    this.previous = this.current;
    this.current = { state, receivedAt: performance.now() };
    if (this.graphics) {
      this.ensureAvatars(state);
    }
  }

  update(): void {
    if (!this.current || !this.graphics) {
      return;
    }
    const tickMs = this.current.state.tickMs || 120;
    const elapsed = performance.now() - this.current.receivedAt;
    const alpha = this.previous ? Math.min(1, elapsed / tickMs) : 1;
    try {
      this.draw(this.previous?.state ?? this.current.state, this.current.state, alpha);
    } catch (error) {
      console.error("Snake board draw failed", error);
    }
  }

  private ensureAvatars(state: SnakeMatchState): void {
    const snakes = Array.isArray(state.snakes) ? state.snakes : [];
    for (const snake of snakes) {
      const url = snake.avatarUrl;
      if (!url || this.textures.exists(textureKey(snake.id)) || this.pendingAvatars.has(snake.id)) {
        continue;
      }
      this.pendingAvatars.add(snake.id);
      const image = new Image();
      image.crossOrigin = "anonymous";
      image.onload = () => {
        if (!this.textures.exists(textureKey(snake.id))) {
          this.textures.addImage(textureKey(snake.id), image);
        }
        this.pendingAvatars.delete(snake.id);
      };
      image.onerror = () => {
        this.pendingAvatars.delete(snake.id);
      };
      image.src = highRes(url);
    }
  }

  private draw(from: SnakeMatchState, to: SnakeMatchState, alpha: number): void {
    const cols = to.cols || 24;
    const rows = to.rows || 18;
    const snakes = Array.isArray(to.snakes) ? to.snakes : [];
    const foods = Array.isArray(to.foods) ? to.foods : [];
    const width = this.scale.width;
    const height = this.scale.height;
    const cell = Math.min(width / cols, height / rows);
    const boardW = cell * cols;
    const boardH = cell * rows;
    const ox = (width - boardW) / 2;
    const oy = (height - boardH) / 2;

    this.graphics.clear();
    this.graphics.fillStyle(0x0b1424, 1);
    this.graphics.fillRoundedRect(ox, oy, boardW, boardH, 12);
    this.graphics.lineStyle(1, 0x223149, 0.55);
    for (let x = 0; x <= cols; x++) {
      this.graphics.lineBetween(ox + x * cell, oy, ox + x * cell, oy + boardH);
    }
    for (let y = 0; y <= rows; y++) {
      this.graphics.lineBetween(ox, oy + y * cell, ox + boardW, oy + y * cell);
    }

    for (const food of foods) {
      this.graphics.fillStyle(food.bonus ? 0xfbbf24 : 0xfb7185, 1);
      this.graphics.fillCircle(
        ox + food.x * cell + cell / 2,
        oy + food.y * cell + cell / 2,
        food.bonus ? cell * 0.38 : cell * 0.28
      );
    }

    const seen = new Set<string>();
    for (const snake of snakes) {
      seen.add(snake.id);
      const prevSnakes = Array.isArray(from.snakes) ? from.snakes : [];
      const prev = prevSnakes.find((item) => item.id === snake.id);
      const body = Array.isArray(snake.body) ? snake.body : [];
      const color = parseColor(snake.color);
      body.forEach((segment, index) => {
        const fromSeg = prev?.body[index] ?? prev?.body[prev.body.length - 1] ?? segment;
        const x = lerp(fromSeg[0], segment[0], alpha);
        const y = lerp(fromSeg[1], segment[1], alpha);
        const px = ox + x * cell;
        const py = oy + y * cell;
        if (index === 0 && this.textures.exists(textureKey(snake.id))) {
          let head = this.heads.get(snake.id);
          if (!head) {
            head = this.add.image(0, 0, textureKey(snake.id)).setDepth(3);
            this.heads.set(snake.id, head);
          }
          head.setTexture(textureKey(snake.id));
          head.setDisplaySize(cell - 2, cell - 2);
          head.setPosition(px + cell / 2, py + cell / 2);
          head.setVisible(snake.alive || body.length > 0);
          head.setAlpha(snake.alive ? 1 : 0.35);
        } else {
          this.graphics.fillStyle(index === 0 ? lighten(color) : color, snake.alive ? 1 : 0.35);
          this.graphics.fillRoundedRect(px + 2, py + 2, cell - 4, cell - 4, Math.max(4, cell * 0.22));
        }
      });

      const headCell = body[0];
      if (headCell) {
        let label = this.labels.get(snake.id);
        if (!label) {
          label = this.add
            .text(0, 0, snake.name, {
              fontFamily: "Arial, sans-serif",
              fontSize: "11px",
              color: "#ffffff",
              backgroundColor: "#172338aa",
              padding: { x: 4, y: 2 },
            })
            .setOrigin(0.5, 1)
            .setDepth(4);
          this.labels.set(snake.id, label);
        }
        const fromHead = prev?.body[0] ?? headCell;
        label.setText(snake.name);
        label.setPosition(
          ox + lerp(fromHead[0], headCell[0], alpha) * cell + cell / 2,
          oy + lerp(fromHead[1], headCell[1], alpha) * cell - 2
        );
        label.setVisible(body.length > 0);
      }
    }

    for (const [id, label] of this.labels) {
      if (!seen.has(id)) {
        label.setVisible(false);
      }
    }
    for (const [id, head] of this.heads) {
      if (!seen.has(id)) {
        head.setVisible(false);
      }
    }
  }
}

function textureKey(id: string): string {
  return `snake-avatar-${id}`;
}

function highRes(url: string): string {
  try {
    const parsed = new URL(url);
    if (parsed.hostname.endsWith("discordapp.com") || parsed.hostname.endsWith("discord.com")) {
      parsed.searchParams.set("size", "128");
      return parsed.toString();
    }
  } catch {
    // Keep the original URL.
  }
  return url;
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function parseColor(color?: string): number {
  if (!color) {
    return 0x34d399;
  }
  return Number.parseInt(color.replace("#", ""), 16);
}

function lighten(color: number): number {
  const r = Math.min(255, ((color >> 16) & 255) + 40);
  const g = Math.min(255, ((color >> 8) & 255) + 40);
  const b = Math.min(255, (color & 255) + 40);
  return (r << 16) | (g << 8) | b;
}

export default function MultiplayerSnakeBoard({ state }: { state: SnakeMatchState | null }) {
  const hostRef = useRef<HTMLDivElement>(null);
  const gameRef = useRef<Phaser.Game | null>(null);
  const sceneRef = useRef<MultiSnakeScene | null>(null);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) {
      return;
    }
    const scene = new MultiSnakeScene();
    sceneRef.current = scene;
    let game: Phaser.Game | null = null;
    try {
      game = new Phaser.Game({
        type: Phaser.AUTO,
        width: 720,
        height: 540,
        parent: host,
        backgroundColor: "#0b1424",
        scene,
        scale: {
          mode: Phaser.Scale.FIT,
          autoCenter: Phaser.Scale.CENTER_BOTH,
          width: 720,
          height: 540,
        },
      });
      gameRef.current = game;
    } catch (error) {
      console.error("Snake board failed to start", error);
    }
    return () => {
      try {
        game?.destroy(true);
      } catch {
        // Phaser can throw if the canvas was already torn down.
      }
      gameRef.current = null;
      sceneRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (state) {
      sceneRef.current?.applyState(state);
    }
  }, [state]);

  return <div className="snake-game__canvas-wrap multi-snake__canvas" ref={hostRef} aria-label="Multiplayer Snake board" />;
}
