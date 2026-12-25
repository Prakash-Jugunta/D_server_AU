import { useCallback, useEffect, useRef, useState } from "react";
import Phaser from "phaser";
import "./SnakeGame.css";

type Direction = "UP" | "DOWN" | "LEFT" | "RIGHT";
type GameStatus = "ready" | "playing" | "paused" | "gameover";

const BOARD_WIDTH = 640;
const BOARD_HEIGHT = 480;
const CELL_SIZE = 32;
const COLUMNS = BOARD_WIDTH / CELL_SIZE;
const ROWS = BOARD_HEIGHT / CELL_SIZE;
const BEST_SCORE_KEY = "the-lobby-snake-best";

class SnakeScene extends Phaser.Scene {
  private snake: Phaser.Math.Vector2[] = [];
  private food!: Phaser.Math.Vector2;

  private direction: Direction = "RIGHT";
  private nextDirection: Direction = "RIGHT";

  private score = 0;
  private running = false;
  private gameOver = false;

  private moveTimer?: Phaser.Time.TimerEvent;
  private graphics!: Phaser.GameObjects.Graphics;
  private message!: Phaser.GameObjects.Text;
  private avatarHead?: Phaser.GameObjects.Image;

  private readonly avatarUrl?: string;
  private readonly onScoreChange: (score: number) => void;
    private readonly onStatusChange: (status: GameStatus) => void;
    private readonly onReady: () => void;

    constructor(
    onScoreChange: (score: number) => void,
    onStatusChange: (status: GameStatus) => void,
    onReady: () => void,
    avatarUrl?: string,
    ) {
    super({ key: "SnakeScene" });

    this.avatarUrl = avatarUrl;
    this.onScoreChange = onScoreChange;
    this.onStatusChange = onStatusChange;
    this.onReady = onReady;
    }

  preload(): void {
    if (this.avatarUrl) {
      // Discord CDN supports requesting a larger source image. This keeps
      // the small in-game avatar crisp instead of scaling up a tiny thumbnail.
      let highResolutionAvatar = this.avatarUrl;

      try {
        const avatar = new URL(this.avatarUrl);
        if (avatar.hostname.endsWith("discordapp.com") || avatar.hostname.endsWith("discord.com")) {
          avatar.searchParams.set("size", "512");
          highResolutionAvatar = avatar.toString();
        }
      } catch {
        // Keep the original URL if it cannot be parsed.
      }

      this.load.image("snake-player-avatar", highResolutionAvatar);
    }
  }

  create(): void {
    this.graphics = this.add.graphics();

    if (this.textures.exists("snake-player-avatar")) {
      // Create a high-resolution rounded avatar texture. Drawing the image
      // through a rounded canvas clip is more reliable here than a Phaser
      // geometry mask, which was leaving the avatar's corners square.
      const avatarTextureKey = "snake-player-avatar-rounded";
      const avatarResolution = 128;
      const roundedTexture = this.textures.createCanvas(
        avatarTextureKey,
        avatarResolution,
        avatarResolution,
      );

      if (roundedTexture) {
        const context = roundedTexture.getContext();
        const sourceImage = this.textures
          .get("snake-player-avatar")
          .getSourceImage() as CanvasImageSource;
        const radius = 28;

        context.clearRect(0, 0, avatarResolution, avatarResolution);
        context.beginPath();
        context.moveTo(radius, 0);
        context.lineTo(avatarResolution - radius, 0);
        context.quadraticCurveTo(avatarResolution, 0, avatarResolution, radius);
        context.lineTo(avatarResolution, avatarResolution - radius);
        context.quadraticCurveTo(
          avatarResolution,
          avatarResolution,
          avatarResolution - radius,
          avatarResolution,
        );
        context.lineTo(radius, avatarResolution);
        context.quadraticCurveTo(0, avatarResolution, 0, avatarResolution - radius);
        context.lineTo(0, radius);
        context.quadraticCurveTo(0, 0, radius, 0);
        context.closePath();
        context.clip();
        context.drawImage(sourceImage, 0, 0, avatarResolution, avatarResolution);
        roundedTexture.refresh();

        this.avatarHead = this.add
          .image(0, 0, avatarTextureKey)
          .setDisplaySize(CELL_SIZE - 2, CELL_SIZE - 2);
      }
    }

    this.message = this.add
      .text(BOARD_WIDTH / 2, BOARD_HEIGHT / 2, "", {
        fontFamily: "Arial, sans-serif",
        fontSize: "25px",
        fontStyle: "bold",
        color: "#ffffff",
        align: "center",
        backgroundColor: "#172338",
        padding: { x: 20, y: 15 },
      })
      .setOrigin(0.5);

    this.moveTimer = this.time.addEvent({
      delay: 130,
      loop: true,
      callback: this.advance,
      callbackScope: this,
      paused: true,
    });

    this.input.keyboard?.on("keydown", this.handleKeyboard);

    this.resetBoard();
    this.onReady();
  }

  private handleKeyboard = (event: KeyboardEvent): void => {
    const key = event.key.toLowerCase();

    // Keep browser scrolling/navigation from reacting to game controls.
    // Only suppress the default action for keys used by Snake.
    const gameControlKeys = [
      "arrowup",
      "arrowdown",
      "arrowleft",
      "arrowright",
      "w",
      "a",
      "s",
      "d",
      " ",
    ];

    if (gameControlKeys.includes(key)) {
      event.preventDefault();
    }

    switch (key) {
      case "arrowup":
      case "w":
        this.changeDirection("UP");
        break;
      case "arrowdown":
      case "s":
        this.changeDirection("DOWN");
        break;
      case "arrowleft":
      case "a":
        this.changeDirection("LEFT");
        break;
      case "arrowright":
      case "d":
        this.changeDirection("RIGHT");
        break;
      case " ":
        if (this.running) {
          this.pauseGame();
        } else {
          this.startGame();
        }
        break;
    }
  };

  public startGame(): void {
    if (this.gameOver) {
      this.resetBoard();
    }

    this.running = true;

    if (this.moveTimer) {
      this.moveTimer.paused = false;
    }

    this.message.setVisible(false);
    this.onStatusChange("playing");
  }

  public pauseGame(): void {
    if (!this.running) return;

    this.running = false;

    if (this.moveTimer) {
      this.moveTimer.paused = true;
    }

    this.message
      .setText("PAUSED")
      .setVisible(true);

    this.onStatusChange("paused");
  }

  public restartGame(): void {
    this.resetBoard();
    this.startGame();
  }

  public changeDirection(newDirection: Direction): void {
    if (this.gameOver) return;

    const opposite: Record<Direction, Direction> = {
      UP: "DOWN",
      DOWN: "UP",
      LEFT: "RIGHT",
      RIGHT: "LEFT",
    };

    if (newDirection === opposite[this.direction]) return;

    this.nextDirection = newDirection;
  }

  private resetBoard(): void {
    this.snake = [
      new Phaser.Math.Vector2(8, 7),
      new Phaser.Math.Vector2(7, 7),
      new Phaser.Math.Vector2(6, 7),
    ];

    this.direction = "RIGHT";
    this.nextDirection = "RIGHT";

    this.score = 0;
    this.running = false;
    this.gameOver = false;

    if (this.moveTimer) {
      this.moveTimer.paused = true;
    }

    this.onScoreChange(0);
    this.onStatusChange("ready");

    this.spawnFood();

    this.message
      .setText("READY TO PLAY\nPress Start or Space")
      .setVisible(true);

    this.drawBoard();
  }

  private advance(): void {
    if (!this.running) return;

    this.direction = this.nextDirection;

    const head = this.snake[0];
    const nextHead = new Phaser.Math.Vector2(head.x, head.y);

    switch (this.direction) {
      case "UP":
        nextHead.y -= 1;
        break;
      case "DOWN":
        nextHead.y += 1;
        break;
      case "LEFT":
        nextHead.x -= 1;
        break;
      case "RIGHT":
        nextHead.x += 1;
        break;
    }

    const eating = nextHead.x === this.food.x && nextHead.y === this.food.y;

    const hitWall =
      nextHead.x < 0 ||
      nextHead.x >= COLUMNS ||
      nextHead.y < 0 ||
      nextHead.y >= ROWS;

    // The tail moves forward when not eating, so its current cell
    // is allowed as the next head position.
    const bodyToCheck = eating ? this.snake : this.snake.slice(0, -1);

    const hitSelf = bodyToCheck.some(
      (segment) => segment.x === nextHead.x && segment.y === nextHead.y,
    );

    if (hitWall || hitSelf) {
      this.finishGame();
      return;
    }

    this.snake.unshift(nextHead);

    if (eating) {
      this.score += 10;
      this.onScoreChange(this.score);
      this.spawnFood();
    } else {
      this.snake.pop();
    }

    this.drawBoard();
  }

  private spawnFood(): void {
    const emptyCells: Phaser.Math.Vector2[] = [];

    for (let y = 0; y < ROWS; y++) {
      for (let x = 0; x < COLUMNS; x++) {
        const occupied = this.snake.some(
          (segment) => segment.x === x && segment.y === y,
        );

        if (!occupied) {
          emptyCells.push(new Phaser.Math.Vector2(x, y));
        }
      }
    }

    if (emptyCells.length === 0) {
      this.finishGame();
      return;
    }

    this.food = Phaser.Utils.Array.GetRandom(emptyCells);
  }

  private finishGame(): void {
    this.running = false;
    this.gameOver = true;

    if (this.moveTimer) {
      this.moveTimer.paused = true;
    }

    this.message
      .setText("GAME OVER\nPress Play Again")
      .setVisible(true);

    this.onStatusChange("gameover");
  }

  private drawBoard(): void {
    this.graphics.clear();

    // Board background.
    this.graphics.fillStyle(0x0b1424, 1);
    this.graphics.fillRoundedRect(0, 0, BOARD_WIDTH, BOARD_HEIGHT, 12);

    // Grid.
    this.graphics.lineStyle(1, 0x223149, 0.55);

    for (let x = 0; x <= COLUMNS; x++) {
      this.graphics.lineBetween(
        x * CELL_SIZE,
        0,
        x * CELL_SIZE,
        BOARD_HEIGHT,
      );
    }

    for (let y = 0; y <= ROWS; y++) {
      this.graphics.lineBetween(
        0,
        y * CELL_SIZE,
        BOARD_WIDTH,
        y * CELL_SIZE,
      );
    }

    // Snake body. The head uses the logged-in member's Discord avatar when available.
    this.snake.forEach((segment, index) => {
      if (index === 0 && this.avatarHead) {
        const centerX = segment.x * CELL_SIZE + CELL_SIZE / 2;
        const centerY = segment.y * CELL_SIZE + CELL_SIZE / 2;

        this.avatarHead.setPosition(centerX, centerY).setVisible(true);
        return;
      }

      this.graphics.fillStyle(index === 0 ? 0xa7f3d0 : 0x34d399, 1);
      this.graphics.fillRoundedRect(
        segment.x * CELL_SIZE + 3,
        segment.y * CELL_SIZE + 3,
        CELL_SIZE - 6,
        CELL_SIZE - 6,
        8,
      );
    });

    // Food.
    if (this.food) {
      this.graphics.fillStyle(0xfb7185, 1);

      this.graphics.fillCircle(
        this.food.x * CELL_SIZE + CELL_SIZE / 2,
        this.food.y * CELL_SIZE + CELL_SIZE / 2,
        11,
      );
    }
  }
}

function readBestScore(): number {
  try {
    const saved = Number(window.localStorage.getItem(BEST_SCORE_KEY) ?? 0);
    return Number.isFinite(saved) ? saved : 0;
  } catch {
    return 0;
  }
}

export default function SnakeGame({ avatarUrl }: { avatarUrl?: string }) {
  const gameHostRef = useRef<HTMLDivElement>(null);
  const gameRef = useRef<Phaser.Game | null>(null);

  const [score, setScore] = useState(0);
  const [bestScore, setBestScore] = useState(readBestScore);
  const [status, setStatus] = useState<GameStatus>("ready");
  const [gameReady, setGameReady] = useState(false);

  const handleScoreChange = useCallback((newScore: number) => {
    setScore(newScore);

    setBestScore((currentBest) => {
      if (newScore <= currentBest) return currentBest;

      try {
        window.localStorage.setItem(BEST_SCORE_KEY, String(newScore));
      } catch {
        // The game remains playable even if browser storage is unavailable.
      }

      return newScore;
    });
  }, []);

  const handleGameReady = useCallback(() => {
    setGameReady(true);
  }, []);

  useEffect(() => {
    const host = gameHostRef.current;

    if (!host) return;

    const game = new Phaser.Game({
      type: Phaser.AUTO,
      width: BOARD_WIDTH,
      height: BOARD_HEIGHT,
      parent: host,
      backgroundColor: "#0b1424",
      scene: new SnakeScene(handleScoreChange, setStatus, handleGameReady, avatarUrl),
      scale: {
        mode: Phaser.Scale.FIT,
        autoCenter: Phaser.Scale.CENTER_BOTH,
        width: BOARD_WIDTH,
        height: BOARD_HEIGHT,
      },
      render: {
        antialias: true,
        pixelArt: false,
      },
    });

    gameRef.current = game;

    return () => {
      game.destroy(true);
      gameRef.current = null;
    };
  }, [handleScoreChange, handleGameReady, avatarUrl]);

  const getScene = (): SnakeScene | null => {
    const game = gameRef.current;

    if (!game) return null;

    try {
      return game.scene.getScene("SnakeScene") as SnakeScene;
    } catch {
      return null;
    }
  };

  const handleStart = () => {
    getScene()?.startGame();
  };

  const handlePause = () => {
    getScene()?.pauseGame();
  };

  const handleRestart = () => {
    getScene()?.restartGame();
  };

  const handleDirection = (direction: Direction) => {
    getScene()?.changeDirection(direction);
  };

  return (
    <div className="snake-game">
      <div className="snake-game__heading">
        <div className="snake-game__scores">
          <div className="snake-game__score">
            <span>Score</span>
            <strong>{score}</strong>
          </div>

          <div className="snake-game__score">
            <span>Best</span>
            <strong>{bestScore}</strong>
          </div>
        </div>
      </div>

      <div
        className="snake-game__canvas-wrap"
        ref={gameHostRef}
        aria-label="Snake game board"
      />

      <div className="snake-game__toolbar">
        <div className="snake-game__actions">
          {status === "playing" ? (
            <button
              className="snake-game__button"
              onClick={handlePause}
            >
              Pause
            </button>
          ) : (
            <button
              className="snake-game__button"
              onClick={handleStart}
              disabled={!gameReady}
            >
              {status === "paused"
                ? "Resume"
                : status === "gameover"
                  ? "Play Again"
                  : "Start Game"}
            </button>
          )}

          <button
            className="snake-game__button snake-game__button--secondary"
            onClick={handleRestart}
            disabled={!gameReady}
          >
            Restart
          </button>

          <span className="snake-game__status">
            {status === "ready" && "Ready"}
            {status === "playing" && "Playing"}
            {status === "paused" && "Paused"}
            {status === "gameover" && "Game over"}
          </span>
        </div>

        <p className="snake-game__instructions">
          Keyboard: Arrow keys or WASD · Space to pause
        </p>
      </div>

      <div className="snake-game__mobile-controls">
        <p>Touch controls</p>

        <div className="snake-game__dpad">
          <button
            aria-label="Move up"
            onClick={() => handleDirection("UP")}
          >
            ↑
          </button>

          <button
            aria-label="Move left"
            onClick={() => handleDirection("LEFT")}
          >
            ←
          </button>

          <button
            aria-label="Move down"
            onClick={() => handleDirection("DOWN")}
          >
            ↓
          </button>

          <button
            aria-label="Move right"
            onClick={() => handleDirection("RIGHT")}
          >
            →
          </button>
        </div>
      </div>
    </div>
  );
}