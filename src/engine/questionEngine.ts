import { CRICKET_DATABASE } from '../db';
import type {
  CricketFranchise,
  CricketKnowledgeDatabase,
  CricketPlayer,
  EligibleAnswerEntity,
  InternationalTeam,
} from '../types/database';
import type { GameMode } from '../types/game';
import type {
  CricketQuestion,
  EligibilityRule,
  QuestionDefinition,
  QuestionMode,
  RarityCode,
  RarityTier,
} from '../types/question';

export const BALLS_PER_OVER = 6;
export const KOLKATA_TIME_ZONE = 'Asia/Kolkata';

const RARITY_CODE_TO_TIER: Record<RarityCode, RarityTier> = {
  COMMON: 'common',
  UNCOMMON: 'uncommon',
  RARE: 'rare',
  VERY_RARE: 'very_rare',
  LEGENDARY: 'legendary',
};

export function rarityCodeToTier(code: RarityCode): RarityTier {
  return RARITY_CODE_TO_TIER[code];
}

function playerMatchesRule(
  player: CricketPlayer,
  rule: Extract<EligibilityRule, { entityKind: 'PLAYER' }>,
): boolean {
  if (!player.verified) return false;
  if (rule.nationality && player.nationality !== rule.nationality) return false;
  if (
    rule.internationalCareer !== undefined &&
    player.internationalCareer !== rule.internationalCareer
  ) {
    return false;
  }
  if (
    rule.internationalFormatsAll &&
    !rule.internationalFormatsAll.every((fmt) =>
      player.internationalFormats.includes(fmt),
    )
  ) {
    return false;
  }
  if (
    rule.iplParticipant !== undefined &&
    player.iplParticipant !== rule.iplParticipant
  ) {
    return false;
  }
  if (
    rule.iplTeamsAll &&
    !rule.iplTeamsAll.every((team) => player.iplTeams.includes(team))
  ) {
    return false;
  }
  if (rule.minIplTeams !== undefined && player.iplTeams.length < rule.minIplTeams) {
    return false;
  }
  if (rule.careerStatus && player.careerStatus !== rule.careerStatus) {
    return false;
  }
  if (
    rule.achievementsAll &&
    !rule.achievementsAll.every((ach) => player.achievements.includes(ach))
  ) {
    return false;
  }
  return true;
}

function franchiseMatchesRule(
  franchise: CricketFranchise,
  rule: Extract<EligibilityRule, { entityKind: 'FRANCHISE' }>,
): boolean {
  if (!franchise.verified) return false;
  if (rule.activeOnly && !franchise.active) return false;
  if (rule.inactiveOnly && franchise.active) return false;
  if (
    rule.minIplTitles !== undefined &&
    franchise.titlesWon.length < rule.minIplTitles
  ) {
    return false;
  }
  return true;
}

function teamMatchesRule(
  team: InternationalTeam,
  rule: Extract<EligibilityRule, { entityKind: 'INTERNATIONAL_TEAM' }>,
): boolean {
  if (!team.verified) return false;
  if (rule.testNation !== undefined && team.testNation !== rule.testNation) {
    return false;
  }
  if (
    rule.minOdiWorldCups !== undefined &&
    team.odiWorldCupTitles.length < rule.minOdiWorldCups
  ) {
    return false;
  }
  if (
    rule.minT20WorldCups !== undefined &&
    team.t20WorldCupTitles.length < rule.minT20WorldCups
  ) {
    return false;
  }
  return true;
}

function playerToEntity(player: CricketPlayer): EligibleAnswerEntity {
  return {
    id: player.id,
    kind: 'PLAYER',
    canonicalName: player.canonicalName,
    aliases: Array.from(new Set([...player.aliases, ...player.nicknames].filter(Boolean))),
    defaultRarity: rarityCodeToTier(player.defaultRarity),
    rarityCode: player.defaultRarity,
    verified: player.verified,
    source: player.source,
  };
}

function franchiseToEntity(franchise: CricketFranchise): EligibleAnswerEntity {
  return {
    id: franchise.id,
    kind: 'FRANCHISE',
    canonicalName: franchise.canonicalName,
    aliases: Array.from(
      new Set([franchise.shortName, ...franchise.aliases].filter(Boolean)),
    ),
    defaultRarity: rarityCodeToTier(franchise.defaultRarity),
    rarityCode: franchise.defaultRarity,
    verified: franchise.verified,
    source: franchise.source,
  };
}

function teamToEntity(team: InternationalTeam): EligibleAnswerEntity {
  return {
    id: team.id,
    kind: 'INTERNATIONAL_TEAM',
    canonicalName: team.canonicalName,
    aliases: Array.from(new Set([team.shortCode, ...team.aliases].filter(Boolean))),
    defaultRarity: rarityCodeToTier(team.defaultRarity),
    rarityCode: team.defaultRarity,
    verified: team.verified,
    source: team.source,
  };
}

export function resolveEligibleEntities(
  rule: EligibilityRule,
  db: CricketKnowledgeDatabase = CRICKET_DATABASE,
): EligibleAnswerEntity[] {
  if (rule.entityKind === 'PLAYER') {
    return db.players.filter((p) => playerMatchesRule(p, rule)).map(playerToEntity);
  }
  if (rule.entityKind === 'FRANCHISE') {
    return db.franchises
      .filter((f) => franchiseMatchesRule(f, rule))
      .map(franchiseToEntity);
  }
  return db.internationalTeams
    .filter((t) => teamMatchesRule(t, rule))
    .map(teamToEntity);
}

/**
 * Verified entities of the same entityKind that fail the question's eligibility rule,
 * allowing deterministic KNOWN_INVALID detection without duplicating negative lists.
 */
export function resolveOutOfCategoryEntities(
  rule: EligibilityRule,
  db: CricketKnowledgeDatabase = CRICKET_DATABASE,
): EligibleAnswerEntity[] {
  if (rule.entityKind === 'PLAYER') {
    return db.players
      .filter((p) => p.verified && !playerMatchesRule(p, rule))
      .map(playerToEntity);
  }
  if (rule.entityKind === 'FRANCHISE') {
    return db.franchises
      .filter((f) => f.verified && !franchiseMatchesRule(f, rule))
      .map(franchiseToEntity);
  }
  return db.internationalTeams
    .filter((t) => t.verified && !teamMatchesRule(t, rule))
    .map(teamToEntity);
}

export function resolveQuestion(
  def: QuestionDefinition,
  db: CricketKnowledgeDatabase = CRICKET_DATABASE,
): CricketQuestion {
  return {
    id: def.id,
    prompt: def.prompt,
    hint: def.hint,
    category: def.category,
    difficulty: def.difficulty,
    mode: def.mode,
    entityKind: def.eligibilityRule.entityKind,
    eligibilityRule: def.eligibilityRule,
    rarityOverrides: def.rarityOverrides ?? {},
    eligibleEntities: resolveEligibleEntities(def.eligibilityRule, db),
    outOfCategoryEntities: resolveOutOfCategoryEntities(def.eligibilityRule, db),
    knownInvalidAnswers: def.knownInvalidAnswers ?? [],
  };
}

/**
 * Current calendar date (YYYY-MM-DD) in Asia/Kolkata (IST) for deterministic daily reset.
 */
export function getKolkataDateKey(date: Date = new Date()): string {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: KOLKATA_TIME_ZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(date);

  const year = parts.find((p) => p.type === 'year')?.value ?? '2026';
  const month = parts.find((p) => p.type === 'month')?.value ?? '01';
  const day = parts.find((p) => p.type === 'day')?.value ?? '01';
  return `${year}-${month}-${day}`;
}

function fnv1aHash(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i += 1) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function seededShuffle<T>(items: T[], seedStr: string): T[] {
  const arr = [...items];
  let s = fnv1aHash(seedStr) || 1;
  for (let i = arr.length - 1; i > 0; i -= 1) {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    const j = s % (i + 1);
    const tmp = arr[i];
    arr[i] = arr[j];
    arr[j] = tmp;
  }
  return arr;
}

function parseUtcDayIndex(dateKey: string): number {
  const [yStr, mStr, dStr] = dateKey.split('-');
  const y = Number(yStr) || 2026;
  const m = Number(mStr) || 1;
  const d = Number(dStr) || 1;
  return Math.floor(Date.UTC(y, m - 1, d) / 86_400_000);
}

const SCHEDULER_ANCHOR_DAY = parseUtcDayIndex('2025-01-01');

/**
 * Deterministic daily question selection from mode-specific pools.
 *
 * Production note: Frontend-only date-seeded selection keeps offline refreshes and shared
 * calendars consistent, but production competitive integrity requires server-controlled
 * daily question issuance and server-side answer validation so clients cannot inspect
 * question pools or accepted answers ahead of play.
 */
export function selectDailyQuestionSet(
  definitions: QuestionDefinition[],
  mode: GameMode,
  dateKey: string = getKolkataDateKey(),
  db: CricketKnowledgeDatabase = CRICKET_DATABASE,
): CricketQuestion[] {
  const targetMode: QuestionMode = mode === 'daily' ? 'DAILY' : 'COMPETITIVE';
  const pool = definitions.filter((q) => q.mode === targetMode);
  const targetDay = parseUtcDayIndex(dateKey);

  if (targetDay < SCHEDULER_ANCHOR_DAY) {
    const fallback = seededShuffle(pool, `${targetMode}:legacy:${dateKey}`).slice(
      0,
      BALLS_PER_OVER,
    );
    return fallback.map((def) => resolveQuestion(def, db));
  }

  let prevIds = new Set<string>();
  let selected: QuestionDefinition[] = [];
  for (let d = SCHEDULER_ANCHOR_DAY; d <= targetDay; d += 1) {
    const shuffled = seededShuffle(pool, `${targetMode}:step:${d}`);
    const fresh = shuffled.filter((q) => !prevIds.has(q.id));
    const reused = shuffled.filter((q) => prevIds.has(q.id));
    selected = [...fresh, ...reused].slice(0, BALLS_PER_OVER);
    prevIds = new Set(selected.map((q) => q.id));
  }

  const ordered = seededShuffle(selected, `${targetMode}:order:${dateKey}`);
  return ordered.map((def) => resolveQuestion(def, db));
}
