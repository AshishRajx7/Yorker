import { QUESTION_BANK } from '../data/questions';
import type { CricketKnowledgeDatabase } from '../types/database';
import type { CricketQuestion, QuestionMode } from '../types/question';
import { CRICKET_DATABASE } from './index';

export interface QuestionCoverageRow {
  questionId: string;
  mode: QuestionMode;
  category: string;
  prompt: string;
  acceptedAnswersCount: number;
  unverifiedEntitiesExcluded: number;
}

export interface DatabaseQualityReport {
  verifiedCricketers: number;
  unverifiedOrMissingCricketerRecords: number;
  verifiedFranchises: number;
  verifiedInternationalTeams: number;
  verifiedAchievements: number;
  totalQuestions: number;
  dailyPoolQuestions: number;
  competitivePoolQuestions: number;
  duplicatePlayerIds: string[];
  duplicateCanonicalNames: string[];
  perQuestionCoverage: QuestionCoverageRow[];
}

export function generateDatabaseQualityReport(
  db: CricketKnowledgeDatabase = CRICKET_DATABASE,
  questions: CricketQuestion[] = QUESTION_BANK,
): DatabaseQualityReport {
  const seenIds = new Set<string>();
  const duplicatePlayerIds: string[] = [];
  const seenNames = new Set<string>();
  const duplicateCanonicalNames: string[] = [];

  for (const player of db.players) {
    if (seenIds.has(player.id)) duplicatePlayerIds.push(player.id);
    seenIds.add(player.id);

    const key = player.canonicalName.trim().toLowerCase();
    if (seenNames.has(key)) duplicateCanonicalNames.push(player.canonicalName);
    seenNames.add(key);
  }

  const verifiedCricketers = db.players.filter((p) => p.verified).length;
  const unverifiedCricketers = db.players.filter(
    (p) => !p.verified || !p.source || !p.canonicalName.trim(),
  ).length;

  const perQuestionCoverage: QuestionCoverageRow[] = questions.map((q) => ({
    questionId: q.id,
    mode: q.mode,
    category: q.category,
    prompt: q.prompt,
    acceptedAnswersCount: q.eligibleEntities.length,
    unverifiedEntitiesExcluded: q.eligibleEntities.filter((e) => !e.verified).length,
  }));

  return {
    verifiedCricketers,
    unverifiedOrMissingCricketerRecords: unverifiedCricketers,
    verifiedFranchises: db.franchises.filter((f) => f.verified).length,
    verifiedInternationalTeams: db.internationalTeams.filter((t) => t.verified).length,
    verifiedAchievements: db.achievements.filter((a) => a.verified).length,
    totalQuestions: questions.length,
    dailyPoolQuestions: questions.filter((q) => q.mode === 'DAILY').length,
    competitivePoolQuestions: questions.filter((q) => q.mode === 'COMPETITIVE').length,
    duplicatePlayerIds,
    duplicateCanonicalNames,
    perQuestionCoverage,
  };
}
