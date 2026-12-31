// Remembers which user's portrait animation has played in this browser tab.
// Logging out clears it, so the next login plays the animation again.
const KEY = "lobby-portrait-reveal";
let rememberedUser: string | null = null;

export function hasPlayedPortraitReveal(userId: string): boolean {
  if (rememberedUser === userId) return true;
  try {
    return sessionStorage.getItem(KEY) === userId;
  } catch {
    return false;
  }
}

export function rememberPortraitReveal(userId: string): void {
  rememberedUser = userId;
  try {
    sessionStorage.setItem(KEY, userId);
  } catch {
    // The in-memory value still prevents repeats if browser storage is blocked.
  }
}

export function resetPortraitReveal(): void {
  rememberedUser = null;
  try {
    sessionStorage.removeItem(KEY);
  } catch {
    // Storage may be unavailable in private browsing.
  }
}
