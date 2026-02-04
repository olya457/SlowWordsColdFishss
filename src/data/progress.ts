import AsyncStorage from '@react-native-async-storage/async-storage';

const KEY = 'icechill_progress_v1';

export type DecorationId = 'penguin' | 'snowman' | 'rod';

export type Progress = {
  fishCount: number;
  coins: number;

  decorations: Record<DecorationId, boolean>;
  initialized: boolean;

  quizUnlockedMax: number; 
  quizLastLevel: number; 
};

const DEFAULT_PROGRESS: Progress = {
  fishCount: 0,
  coins: 0,
  decorations: {
    penguin: false,
    snowman: false,
    rod: false,
  },
  initialized: false,

  quizUnlockedMax: 1,
  quizLastLevel: 1,
};

function clampInt(n: number, a: number, b: number) {
  const x = Math.floor(Number.isFinite(n) ? n : a);
  return Math.max(a, Math.min(b, x));
}

async function readRaw(): Promise<Progress | null> {
  const s = await AsyncStorage.getItem(KEY);
  if (!s) return null;
  try {
    return JSON.parse(s) as Progress;
  } catch {
    return null;
  }
}

async function writeRaw(p: Progress) {
  await AsyncStorage.setItem(KEY, JSON.stringify(p));
}

function mergeProgress(existing: any): Progress {
  const dec = existing?.decorations ?? {};
  const merged: Progress = {
    ...DEFAULT_PROGRESS,
    ...(existing ?? {}),
    decorations: {
      penguin: Boolean(dec.penguin),
      snowman: Boolean(dec.snowman),
      rod: Boolean(dec.rod),
    },
  };

  merged.fishCount = clampInt(merged.fishCount, 0, 999999);
  merged.coins = clampInt(merged.coins, 0, 999999);

  merged.quizUnlockedMax = clampInt(merged.quizUnlockedMax, 1, 10);
  merged.quizLastLevel = clampInt(merged.quizLastLevel, 1, 10);
  merged.quizLastLevel = Math.min(merged.quizLastLevel, merged.quizUnlockedMax);

  return merged;
}

export async function getProgress(): Promise<Progress> {
  const existing = await readRaw();
  if (!existing) {
    const p: Progress = { ...DEFAULT_PROGRESS, coins: 50, initialized: true };
    await writeRaw(p);
    return p;
  }

  const merged = mergeProgress(existing);
  if (!merged.initialized) {
    merged.initialized = true;
    merged.coins = Math.max(merged.coins, 50);
    await writeRaw(merged);
    return merged;
  }

  await writeRaw(merged);
  return merged;
}

export async function setProgress(next: Progress) {
  const merged = mergeProgress(next);
  await writeRaw(merged);
  return merged;
}

export async function updateProgress(patch: Partial<Progress>) {
  const current = await getProgress();

  const patchDec = patch.decorations ?? undefined;

  const next: Progress = mergeProgress({
    ...current,
    ...patch,
    decorations: patchDec
      ? {
          ...current.decorations,
          ...patchDec,
        }
      : current.decorations,
  });

  await writeRaw(next);
  return next;
}

export async function addFish(count: number) {
  const p = await getProgress();
  p.fishCount = Math.max(0, p.fishCount + count);
  await writeRaw(p);
  return p;
}

export async function addCoins(count: number) {
  const p = await getProgress();
  p.coins = Math.max(0, p.coins + count);
  await writeRaw(p);
  return p;
}

export async function spendCoins(cost: number) {
  const p = await getProgress();
  if (p.coins < cost) return { ok: false as const, progress: p };
  p.coins -= cost;
  await writeRaw(p);
  return { ok: true as const, progress: p };
}

export async function unlockDecoration(id: DecorationId, cost: number) {
  const p = await getProgress();
  if (p.decorations[id]) return { ok: true as const, progress: p, already: true as const };

  if (p.coins < cost) return { ok: false as const, progress: p, already: false as const };

  p.coins -= cost;
  p.decorations[id] = true;
  await writeRaw(p);
  return { ok: true as const, progress: p, already: false as const };
}
