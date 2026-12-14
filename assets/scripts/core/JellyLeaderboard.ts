// Jelly Cube 3D — Speed Challenge Recommendations, Daily Streak Rewards & Cloudflare Global Leaderboard

import { SizeRecord } from './JellyStorage';

export const CHALLENGE_SIZES = [3, 4, 5, 9, 10] as const;
export type ChallengeSize = (typeof CHALLENGE_SIZES)[number];

/**
 * Deployed Cloudflare Worker used by online global rankings. If the endpoint
 * is unavailable or this value is empty, the game shows no ranking entries;
 * it must never substitute generated or benchmark players for live results.
 */
export const CLOUDFLARE_LB_URL = 'https://jelly-cube-3d-leaderboard.rwecho.workers.dev';

export interface LeaderboardEntry {
    rank: number;
    name: string;
    region: string;
    timeMs: number;
    moves: number;
    isPlayer?: boolean;
}

export interface ChallengeRecommendation {
    size: ChallengeSize;
    title: string;
    badge: string;
    scrambleSteps: number;
}

export function getRecommendedChallenge(unlockedLevel: number): ChallengeRecommendation {
    if (unlockedLevel <= 8) {
        return { size: 3, title: '3×3 Speed Sprint', badge: 'PICK FOR YOU', scrambleSteps: 10 };
    }
    if (unlockedLevel <= 18) {
        return { size: 4, title: '4×4 Pro Challenge', badge: 'TRENDING', scrambleSteps: 14 };
    }
    if (unlockedLevel <= 24) {
        return { size: 5, title: '5×5 Master Trial', badge: 'HARDCORE', scrambleSteps: 18 };
    }
    if (unlockedLevel <= 28) {
        return { size: 9, title: '9×9 Extreme Jelly', badge: 'ELITE', scrambleSteps: 22 };
    }
    return { size: 10, title: '10×10 Ultimate Boss', badge: 'LEGEND', scrambleSteps: 26 };
}

export function scrambleStepsForChallenge(size: ChallengeSize): number {
    if (size === 3) return 10;
    if (size === 4) return 14;
    if (size === 5) return 18;
    if (size === 9) return 22;
    return 26;
}

export function getDailyStreakReward(nextStreak: number): {
    hints: number;
    label: string;
} {
    if (nextStreak >= 7 && nextStreak % 7 === 0) {
        return {
            hints: 5,
            label: `${nextStreak}-Day Streak! +5 Hints`,
        };
    }
    if (nextStreak >= 5) return { hints: 3, label: `${nextStreak}-Day Streak! +3 Hints` };
    if (nextStreak >= 3) return { hints: 2, label: `${nextStreak}-Day Streak! +2 Hints` };
    if (nextStreak === 2) return { hints: 2, label: '2-Day Streak! +2 Hints' };
    return { hints: 1, label: 'Daily Solved! +1 Hint' };
}

export function getCheckInReward(nextStreak: number): { hints: number; label: string } {
    const hints = nextStreak >= 5 ? 2 : 1;
    return { hints, label: `Day ${nextStreak} Check-in! +${hints} Hint${hints > 1 ? 's' : ''}` };
}

export function formatDurationMs(ms: number): string {
    const clamped = Math.max(0, Math.floor(ms));
    const totalSec = Math.floor(clamped / 1000);
    const mins = Math.floor(totalSec / 60);
    const secs = totalSec % 60;
    const tenths = Math.floor((clamped % 1000) / 100);
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}.${tenths}`;
}

function unavailableLeaderboard(): {
    entries: LeaderboardEntry[];
    playerRank: null;
    beatPercent: 0;
    isLive: false;
} {
    // Never fill a live leaderboard with invented names, regions or records.
    return { entries: [], playerRank: null, beatPercent: 0, isLive: false };
}

/** Fetches live global leaderboard from Cloudflare Worker + D1 when configured. */
export async function fetchGlobalLeaderboard(
    size: ChallengeSize,
    playerId: string,
): Promise<{ entries: LeaderboardEntry[]; playerRank: number | null; beatPercent: number; isLive: boolean }> {
    if (!CLOUDFLARE_LB_URL) {
        return unavailableLeaderboard();
    }
    try {
        const res = await fetch(`${CLOUDFLARE_LB_URL}/api/leaderboard?size=${size}`);
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = (await res.json()) as {
            entries?: Array<{ player_id: string; name: string; region: string; time_ms: number; moves: number }>;
        };
        const raw = data.entries ?? [];
        const entries: LeaderboardEntry[] = raw.map((r, idx) => ({
            rank: idx + 1,
            name: r.player_id === playerId ? `${r.name} (You)` : r.name,
            region: r.region,
            timeMs: r.time_ms,
            moves: r.moves,
            isPlayer: r.player_id === playerId,
        }));
        const me = entries.find((e) => e.isPlayer);
        const playerRank = me ? me.rank : null;
        const beatPercent =
            playerRank !== null
                ? Math.max(5, Math.round(((entries.length - playerRank) / Math.max(1, entries.length - 1)) * 99))
                : 0;
        return { entries, playerRank, beatPercent, isLive: true };
    } catch {
        return unavailableLeaderboard();
    }
}

/** Submits player's PB to Cloudflare Worker + D1 when configured. */
export async function submitGlobalScore(
    size: ChallengeSize,
    playerId: string,
    playerName: string,
    record: SizeRecord,
): Promise<boolean> {
    if (!CLOUDFLARE_LB_URL) return false;
    try {
        const res = await fetch(`${CLOUDFLARE_LB_URL}/api/score`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                size,
                playerId,
                name: playerName,
                timeMs: record.timeMs,
                moves: record.moves,
            }),
        });
        return res.ok;
    } catch {
        return false;
    }
}
