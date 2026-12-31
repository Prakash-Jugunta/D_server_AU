import { apiFetch, readError } from "./api";

export interface AuthorView {
  discordId: string;
  username: string;
  displayName: string;
  avatarUrl: string | null;
}

export interface MovieView {
  id: number;
  title: string;
  genre: string;
  rating: number;
  review: string;
  posterUrl: string | null;
  imageUrl?: string | null;
  sourceUrl?: string | null;
  year?: number | null;
  mediaType?: string | null;
  createdAt: string;
  likes: number;
  likedByMe: boolean;
  author: AuthorView;
}

export interface GameRecommendationView {
  id: number;
  gameName: string;
  platform: string;
  genre: string;
  whyRecommend: string;
  difficulty: string;
  playtime: string;
  rating: number;
  imageUrl?: string | null;
  sourceUrl?: string | null;
  year?: number | null;
  createdAt: string;
  author: AuthorView;
}

export interface ImportPreview {
  title: string;
  imageUrl: string | null;
  year: number | null;
  genre: string | null;
  description: string | null;
  type: string;
  sourceUrl: string;
}

export interface LeaderboardRow {
  rank: number;
  discordId: string;
  displayName: string;
  avatarUrl: string | null;
  wins: number;
  losses: number;
  draws: number;
  gamesPlayed: number;
  score: number;
}

export interface GamePlayerView {
  discordId: string;
  displayName: string;
  avatarUrl: string;
  seat: number;
}

export interface RoomState {
  code: string;
  status: string;
  board: number[][];
  currentPlayer: number;
  winnerSeat: number;
  winnerId: string;
  draw: boolean;
  players: GamePlayerView[];
  createdAt: string;
}

export interface PlaySession {
  token: string;
  wsUrl: string;
  discordId: string;
}

export interface SnakeLeaderboardRow {
  rank: number;
  discordId: string;
  displayName: string;
  avatarUrl: string | null;
  wins: number;
  losses: number;
  draws: number;
  gamesPlayed: number;
  score: number;
  highScore: number;
}

export interface SnakePublicRoom {
  code: string;
  players: number;
  maxPlayers: number;
  mode: string;
  speed: string;
  host: string;
}

export interface SnakePlayerView {
  discordId: string;
  displayName: string;
  avatarUrl: string;
  color: string;
  ready: boolean;
  connected: boolean;
  spectator: boolean;
  host: boolean;
}

export interface SnakeActor {
  id: string;
  name: string;
  alive: boolean;
  dir: string;
  score: number;
  kills: number;
  length: number;
  protect: number;
  color?: string;
  avatarUrl?: string;
  body: number[][];
}

export interface SnakeFood {
  x: number;
  y: number;
  bonus: boolean;
}

export interface SnakeFeedItem {
  victimId: string;
  victimName: string;
  killerId: string;
  killerName: string;
  reason: string;
  tick: number;
}

export interface SnakeMatchState {
  tick: number;
  cols: number;
  rows: number;
  tickMs: number;
  mode: string;
  snakes: SnakeActor[];
  foods: SnakeFood[];
  feed: SnakeFeedItem[];
  alive: number;
}

export interface SnakeRanking {
  discordId: string;
  displayName: string;
  score: number;
  kills: number;
  length: number;
  alive: boolean;
  placement: number;
}

export interface SnakeRoomView {
  code: string;
  status: string;
  hostId: string;
  publicRoom: boolean;
  mode: string;
  speed: string;
  countdown: number;
  players: SnakePlayerView[];
  state?: SnakeMatchState;
  results?: {
    winnerId: string;
    draw: boolean;
    rankings: SnakeRanking[];
  };
}

export interface AdminStats {
  databaseReady: boolean;
  users: number;
  movies: number;
  games: number;
  matches: number;
  openRooms: number;
}

export interface AdminUser {
  discordId: string;
  username: string;
  displayName: string;
  avatarUrl: string;
  lastSeenAt: string;
  createdAt: string;
}

async function parse<T>(response: Response): Promise<T> {
  if (response.status === 401) {
    throw new Error("UNAUTHENTICATED");
  }
  if (!response.ok) {
    throw new Error(await readError(response));
  }
  if (response.status === 204) {
    return undefined as T;
  }
  return response.json() as Promise<T>;
}

export async function listMovies(genre?: string, q?: string): Promise<MovieView[]> {
  const params = new URLSearchParams();
  if (genre) params.set("genre", genre);
  if (q) params.set("q", q);
  const suffix = params.toString() ? `?${params}` : "";
  return parse(await apiFetch(`/api/movies${suffix}`));
}

export async function createMovie(payload: {
  title: string;
  genre: string;
  rating: number;
  review: string;
  posterUrl?: string;
  imageUrl?: string;
  sourceUrl?: string;
  year?: number;
  mediaType?: string;
}): Promise<MovieView> {
  return parse(
    await apiFetch("/api/movies", {
      method: "POST",
      body: JSON.stringify(payload),
    })
  );
}

export async function likeMovie(id: number): Promise<MovieView> {
  return parse(await apiFetch(`/api/movies/${id}/like`, { method: "POST" }));
}

export async function listGameRecs(
  genre?: string,
  platform?: string,
  q?: string
): Promise<GameRecommendationView[]> {
  const params = new URLSearchParams();
  if (genre) params.set("genre", genre);
  if (platform) params.set("platform", platform);
  if (q) params.set("q", q);
  const suffix = params.toString() ? `?${params}` : "";
  return parse(await apiFetch(`/api/game-recs${suffix}`));
}

export async function createGameRec(payload: {
  gameName: string;
  platform: string;
  genre: string;
  whyRecommend: string;
  difficulty: string;
  playtime: string;
  rating: number;
  imageUrl?: string;
  sourceUrl?: string;
  year?: number;
}): Promise<GameRecommendationView> {
  return parse(
    await apiFetch("/api/game-recs", {
      method: "POST",
      body: JSON.stringify(payload),
    })
  );
}

export async function previewImport(url: string): Promise<ImportPreview> {
  return parse(
    await apiFetch("/api/import/preview", {
      method: "POST",
      body: JSON.stringify({ url }),
    })
  );
}

async function playRequest<T>(path: string, options: RequestInit = {}): Promise<T> {
  try {
    const response = await apiFetch(`/api/play/${path}`, {
      ...options, signal: AbortSignal.timeout(25_000), cache: "no-store",
    });
    return await parse<T>(response);
  } catch (err) {
    if (err instanceof Error && err.name === "TimeoutError") {
      throw new Error("The game server took too long to respond. Wait a moment and try again.");
    }
    throw err;
  }
}

export async function getPlaySession(): Promise<PlaySession> {
  return playRequest("session");
}

export async function createRoom(): Promise<RoomState> {
  return playRequest("rooms", { method: "POST" });
}

export async function joinRoom(code: string): Promise<RoomState> {
  return playRequest("rooms/join", { method: "POST", body: JSON.stringify({ code }) });
}

export async function getRoom(code: string): Promise<RoomState> {
  return playRequest(`rooms/${encodeURIComponent(code)}`);
}

export async function getLeaderboard(): Promise<LeaderboardRow[]> {
  return parse(await apiFetch("/api/play/leaderboard"));
}

export async function getSnakeSession(): Promise<PlaySession> {
  return parse(await apiFetch("/api/snake/session"));
}

export async function listSnakeRooms(): Promise<SnakePublicRoom[]> {
  return parse(await apiFetch("/api/snake/rooms"));
}

export async function getSnakeLeaderboard(): Promise<SnakeLeaderboardRow[]> {
  return parse(await apiFetch("/api/snake/leaderboard"));
}

export interface UnoPublicRoom {
  code: string;
  players: number;
  maxPlayers: number;
  stacking: boolean;
  host: string;
}

export interface UnoPlayerView {
  discordId: string;
  displayName: string;
  avatarUrl: string;
  ready: boolean;
  connected: boolean;
  spectator: boolean;
  host: boolean;
  cardCount?: number;
}

export interface UnoCardView {
  id: string;
  color: string;
  rank: string;
  label: string;
  points: number;
}

export interface UnoMatchPlayer {
  id: string;
  name: string;
  cardCount: number;
  saidUno: boolean;
  vulnerable: boolean;
}

export interface UnoEvent {
  kind: string;
  text: string;
}

export interface UnoMatchState {
  currentColor: string;
  direction: number;
  currentPlayerId: string;
  drawPileCount: number;
  discardCount: number;
  topDiscard: UnoCardView | null;
  awaitingColor: boolean;
  awaitingStartColor: boolean;
  pendingDrawFour: boolean;
  pendingDraw: number;
  stacking: boolean;
  drewThisTurn: boolean;
  unoVulnerable: string;
  seq: number;
  players: UnoMatchPlayer[];
  hand: UnoCardView[];
  playableIds: string[];
  events: UnoEvent[];
  finished: boolean;
  winnerId: string;
  winnerScore: number;
  turnEndsAt: number;
}

export interface UnoRanking {
  discordId: string;
  displayName: string;
  cardCount: number;
  handPoints: number;
  score: number;
  placement: number;
}

export interface UnoRoomView {
  code: string;
  status: string;
  hostId: string;
  publicRoom: boolean;
  stacking: boolean;
  countdown: number;
  turnEndsAt: number;
  players: UnoPlayerView[];
  state?: UnoMatchState;
  results?: {
    winnerId: string;
    winnerScore: number;
    rankings: UnoRanking[];
  };
}

export async function getUnoSession(): Promise<PlaySession> {
  return parse(await apiFetch("/api/uno/session"));
}

export async function listUnoRooms(): Promise<UnoPublicRoom[]> {
  return parse(await apiFetch("/api/uno/rooms"));
}

export async function getUnoLeaderboard(): Promise<LeaderboardRow[]> {
  return parse(await apiFetch("/api/uno/leaderboard"));
}

export async function getAdminStats(): Promise<AdminStats> {
  return parse(await apiFetch("/api/admin/stats"));
}

export async function getAdminUsers(): Promise<AdminUser[]> {
  return parse(await apiFetch("/api/admin/users"));
}

export async function getAdminMovies(): Promise<MovieView[]> {
  return parse(await apiFetch("/api/admin/movies"));
}

export async function deleteAdminMovie(id: number): Promise<void> {
  return parse(await apiFetch(`/api/admin/movies/${id}`, { method: "DELETE" }));
}

export async function getAdminGames(): Promise<GameRecommendationView[]> {
  return parse(await apiFetch("/api/admin/games"));
}

export async function deleteAdminGame(id: number): Promise<void> {
  return parse(await apiFetch(`/api/admin/games/${id}`, { method: "DELETE" }));
}

export async function getAdminRooms(): Promise<RoomState[]> {
  return parse(await apiFetch("/api/admin/rooms"));
}

export async function closeAdminRoom(code: string): Promise<void> {
  return parse(await apiFetch(`/api/admin/rooms/${code}`, { method: "DELETE" }));
}
