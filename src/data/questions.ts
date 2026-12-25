import {
  getKolkataDateKey,
  resolveQuestion,
  selectDailyQuestionSet,
} from '../engine/questionEngine';
import type { CricketQuestion } from '../types/question';
import { QUESTION_DEFINITIONS } from './questionDefinitions';

export const QUESTION_BANK: CricketQuestion[] = QUESTION_DEFINITIONS.map((def) =>
  resolveQuestion(def),
);

export function getTodayKey(): string {
  return getKolkataDateKey();
}

export function getDailyQuestions(dateKey: string = getTodayKey()): CricketQuestion[] {
  return selectDailyQuestionSet(QUESTION_DEFINITIONS, 'daily', dateKey);
}

export function getCompetitiveQuestions(
  dateKey: string = getTodayKey(),
): CricketQuestion[] {
  return selectDailyQuestionSet(QUESTION_DEFINITIONS, 'competitive', dateKey);
}
