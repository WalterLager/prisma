import { PrismaUser, SoulboundBadge } from '../core/types';

const STORAGE_KEY = 'prisma_anon_passport_v5';

export const AVATAR_PRESETS = [
  { id: 'prism', symbol: '▲', label: 'Призма' },
  { id: 'spark', symbol: '✦', label: 'Искра' },
  { id: 'atom', symbol: '⚛', label: 'Атом' },
  { id: 'wave', symbol: '≈', label: 'Волна' },
  { id: 'compass', symbol: '◈', label: 'Компас' },
  { id: 'bolt', symbol: '⚡', label: 'Импульс' }
];

export function getAvatarSymbol(avatarId: string): string {
  return AVATAR_PRESETS.find((a) => a.id === avatarId)?.symbol || '▲';
}

export async function deriveAnonymousPrismaId(rawSecretSeed: string): Promise<string> {
  const payload = new TextEncoder().encode(`prisma_zk_v2:${rawSecretSeed}`);
  if (typeof crypto !== 'undefined' && crypto.subtle) {
    const hashBuffer = await crypto.subtle.digest('SHA-256', payload);
    const hex = Array.from(new Uint8Array(hashBuffer))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('')
      .toUpperCase();
    return `PRZ-${hex.slice(0, 4)}-${hex.slice(4, 8)}`;
  }
  const fallback = Math.random().toString(16).slice(2, 10).toUpperCase();
  return `PRZ-${fallback.slice(0, 4)}-${fallback.slice(4, 8)}`;
}

export function getTelegramWebApp(): any {
  if (typeof window === 'undefined') return null;
  return (window as any).Telegram?.WebApp || null;
}

export function getSavedUser(): PrismaUser | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as PrismaUser;
    return { ...parsed, bookPoints: typeof parsed.bookPoints === 'number' ? parsed.bookPoints : 120 };
  } catch {
    return null;
  }
}

export function saveUserSession(user: PrismaUser): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(user));
}

export function clearUserSession(): void {
  localStorage.removeItem(STORAGE_KEY);
}

export function rewardUserForContribution(
  current: PrismaUser,
  earnedPoints: number,
  newBadge: SoulboundBadge
): PrismaUser {
  const hasBadge = current.badges.some((b) => b.title === newBadge.title);
  const updated: PrismaUser = {
    ...current,
    bookPoints: (current.bookPoints || 0) + earnedPoints,
    badges: hasBadge ? current.badges : [...current.badges, newBadge]
  };
  saveUserSession(updated);
  return updated;
}

export function updateUserProfile(
  current: PrismaUser,
  updates: { displayName: string; avatarId: string }
): { ok: true; user: PrismaUser } | { ok: false; error: string } {
  const cleanName = updates.displayName.trim();
  if (cleanName.length < 2) {
    return { ok: false, error: 'Имя должно быть не короче 2 символов' };
  }
  const updated: PrismaUser = {
    ...current,
    displayName: cleanName,
    nickname: current.publicHash.toLowerCase(),
    avatarId: updates.avatarId
  };
  saveUserSession(updated);
  return { ok: true, user: updated };
}
