import { CRICKET_DATABASE } from '../db';
import { GLOBAL_NON_CRICKET_TOKENS } from '../data/knownInvalidCatalog';
import type { EligibleAnswerEntity } from '../types/database';
import type { CricketQuestion } from '../types/question';

export type ValidationStatus =
  | 'KNOWN_VALID'
  | 'KNOWN_INVALID'
  | 'AMBIGUOUS'
  | 'UNKNOWN';

export interface ValidationResult {
  status: ValidationStatus;
  matched: boolean;
  entity: EligibleAnswerEntity | null;
  normalizedInput: string;
}

/**
 * Future server-side or external cricket data verification contract.
 * Not implemented in the offline frontend prototype.
 */
export interface VerificationProvider {
  verify(question: CricketQuestion, rawInput: string): Promise<ValidationResult>;
}

const FOLD_CHARS: Record<string, string> = {
  ø: 'o',
  ł: 'l',
  đ: 'd',
  ð: 'd',
  ı: 'i',
  ß: 'ss',
  æ: 'ae',
  œ: 'oe',
};

const KNOWN_TWO_LETTER_CODES = new Set([
  'vk',
  'sl',
  'wi',
  'nz',
  'sa',
  'kl',
  'dk',
  'pk',
  'km',
  'mi',
  'rr',
  'dc',
  'gt',
  'gl',
]);

export function normalizeAnswer(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[øłđðıßæœ]/g, (ch) => FOLD_CHARS[ch] ?? ch)
    .replace(/&/g, ' and ')
    .replace(/['’`]/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function collapseInitials(normalized: string): string {
  const parts = normalized.split(' ').filter(Boolean);
  const out: string[] = [];
  let buf = '';
  for (const part of parts) {
    if (part.length === 1 && /[a-z]/.test(part)) {
      buf += part;
    } else {
      if (buf) {
        out.push(buf);
        buf = '';
      }
      out.push(part);
    }
  }
  if (buf) out.push(buf);
  return out.join(' ');
}

function stripLeadingArticle(normalized: string): string {
  return normalized.startsWith('the ') ? normalized.slice(4) : normalized;
}

function isGibberishOrTooShort(normalized: string): boolean {
  if (!normalized || !/[a-z]/.test(normalized)) return true;
  if (normalized.length < 2) return true;
  if (normalized.length === 2 && !KNOWN_TWO_LETTER_CODES.has(normalized)) {
    return true;
  }
  if (/^(.)\1{2,}$/.test(normalized)) return true;
  if (/^[0-9\s]+$/.test(normalized)) return true;
  return false;
}

function entityMatchesInput(
  entity: EligibleAnswerEntity,
  normalizedInput: string,
  collapsedInput: string,
): boolean {
  const forms = [entity.canonicalName, ...entity.aliases];
  for (const form of forms) {
    const normForm = normalizeAnswer(form);
    if (!normForm) continue;
    const collapsedForm = collapseInitials(stripLeadingArticle(normForm));
    if (normForm === normalizedInput || collapsedForm === collapsedInput) {
      return true;
    }
  }
  return false;
}

/**
 * Pure Answer Validator: resolves user input against eligible canonical entity IDs.
 * Intentionally decoupled from rarity classification and run scoring.
 * Security/integrity rule: NEVER exposes candidate entity names on AMBIGUOUS results.
 */
export function validateAnswer(
  question: CricketQuestion,
  rawInput: string,
): ValidationResult {
  const normalizedInput = normalizeAnswer(rawInput);
  if (!normalizedInput) {
    return {
      status: 'KNOWN_INVALID',
      matched: false,
      entity: null,
      normalizedInput: '',
    };
  }

  const collapsedInput = collapseInitials(stripLeadingArticle(normalizedInput));

  // 1. Exact canonical or curated alias match among eligible entities (deduped by entity ID)
  const exactMatchesById = new Map<string, EligibleAnswerEntity>();
  for (const candidate of question.eligibleEntities) {
    if (!candidate.verified) continue;
    if (entityMatchesInput(candidate, normalizedInput, collapsedInput)) {
      exactMatchesById.set(candidate.id, candidate);
    }
  }
  const exactMatches = Array.from(exactMatchesById.values());

  if (exactMatches.length === 1) {
    return {
      status: 'KNOWN_VALID',
      matched: true,
      entity: exactMatches[0],
      normalizedInput,
    };
  }

  if (exactMatches.length > 1) {
    return {
      status: 'AMBIGUOUS',
      matched: false,
      entity: null,
      normalizedInput,
    };
  }

  // 2. Ambiguous single-token surname / shared name token check (never reveals candidates)
  const tokens = collapsedInput.split(' ').filter(Boolean);
  if (question.entityKind === 'PLAYER' && tokens.length === 1 && tokens[0].length >= 3) {
    const tok = tokens[0];
    const eligibleTokenHits = question.eligibleEntities.filter((candidate) => {
      const nameParts = collapseInitials(normalizeAnswer(candidate.canonicalName)).split(' ');
      return nameParts.some((p) => p === tok);
    });
    const outOfCatTokenHits = question.outOfCategoryEntities.filter((candidate) => {
      const nameParts = collapseInitials(normalizeAnswer(candidate.canonicalName)).split(' ');
      return nameParts.some((p) => p === tok);
    });
    const totalTokenHits = eligibleTokenHits.length + outOfCatTokenHits.length;

    if (
      eligibleTokenHits.length > 1 ||
      (eligibleTokenHits.length === 1 && totalTokenHits > 1)
    ) {
      return {
        status: 'AMBIGUOUS',
        matched: false,
        entity: null,
        normalizedInput,
      };
    }

    if (eligibleTokenHits.length === 0 && outOfCatTokenHits.length > 0) {
      return {
        status: 'KNOWN_INVALID',
        matched: false,
        entity: null,
        normalizedInput,
      };
    }
  }

  // 3. Explicit known-invalid or non-cricket input
  if (isGibberishOrTooShort(collapsedInput)) {
    return {
      status: 'KNOWN_INVALID',
      matched: false,
      entity: null,
      normalizedInput,
    };
  }

  // Verified DB entities outside the question's eligibility criteria are KNOWN_INVALID
  for (const outEntity of question.outOfCategoryEntities) {
    if (entityMatchesInput(outEntity, normalizedInput, collapsedInput)) {
      return {
        status: 'KNOWN_INVALID',
        matched: false,
        entity: null,
        normalizedInput,
      };
    }
  }

  // Team / franchise names entered on a player question are known-invalid
  if (question.entityKind === 'PLAYER') {
    const nonPlayerEntityNames = new Set([
      ...CRICKET_DATABASE.franchises.flatMap((f) => [
        f.canonicalName,
        f.shortName,
        ...f.aliases,
      ]),
      ...CRICKET_DATABASE.internationalTeams.flatMap((t) => [
        t.canonicalName,
        t.shortCode,
        ...t.aliases,
      ]),
    ].map((x) => collapseInitials(normalizeAnswer(x))));

    if (nonPlayerEntityNames.has(collapsedInput) || nonPlayerEntityNames.has(normalizedInput)) {
      return {
        status: 'KNOWN_INVALID',
        matched: false,
        entity: null,
        normalizedInput,
      };
    }
  }

  const invalidSet = new Set([
    ...GLOBAL_NON_CRICKET_TOKENS.map((t) => collapseInitials(normalizeAnswer(t))),
    ...question.knownInvalidAnswers.map((t) => collapseInitials(normalizeAnswer(t))),
  ]);

  if (invalidSet.has(collapsedInput) || invalidSet.has(normalizedInput)) {
    return {
      status: 'KNOWN_INVALID',
      matched: false,
      entity: null,
      normalizedInput,
    };
  }

  // 4. Unrecognized input -> inconclusive state (never confirmed automatically offline)
  return {
    status: 'UNKNOWN',
    matched: false,
    entity: null,
    normalizedInput,
  };
}
