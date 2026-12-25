import { rarityCodeToTier } from '../engine/questionEngine';
import type { EligibleAnswerEntity } from '../types/database';
import type { CricketQuestion, RarityCode, RarityTier } from '../types/question';

export interface RarityClassification {
  rarity: RarityTier;
  rarityCode: RarityCode;
  classificationSource: 'question_override' | 'entity_default';
}

/**
 * Pure Rarity Classifier: evaluates editorial obscurity for a validated entity
 * in the context of a specific question (`rarityOverrides` first, then `defaultRarity`).
 * Intentionally decoupled from factual validation and run scoring.
 */
export function classifyAnswerRarity(
  entity: EligibleAnswerEntity,
  question: CricketQuestion,
): RarityClassification {
  const override = question.rarityOverrides[entity.id];
  const rarityCode = override ?? entity.rarityCode;
  return {
    rarity: rarityCodeToTier(rarityCode),
    rarityCode,
    classificationSource: override ? 'question_override' : 'entity_default',
  };
}
