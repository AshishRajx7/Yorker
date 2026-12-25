import type {
  AchievementId,
  CareerStatus,
  CricketFormat,
  EligibleAnswerEntity,
  EntityKind,
  FranchiseId,
} from './database';

export type RarityTier =
  | 'common'
  | 'uncommon'
  | 'rare'
  | 'very_rare'
  | 'legendary';

export type RarityCode =
  | 'COMMON'
  | 'UNCOMMON'
  | 'RARE'
  | 'VERY_RARE'
  | 'LEGENDARY';

export type QuestionDifficulty = 'EASY' | 'MEDIUM' | 'HARD';
export type QuestionMode = 'DAILY' | 'COMPETITIVE';

export type QuestionCategory =
  | 'ipl'
  | 'australia_test'
  | 'australia_test_retired'
  | 'odi_hat_tricks'
  | 'dual_franchises'
  | 'multi_franchise_ipl'
  | 'world_cup'
  | 't20_world_cup'
  | 'ipl_champions'
  | 'defunct_ipl'
  | 'franchise_mi'
  | 'franchise_csk'
  | 'franchise_rcb'
  | 'franchise_kkr'
  | 'india_test'
  | 'india_odi'
  | 'india_t20i'
  | 'test_ten_wickets'
  | 'test_triple_century'
  | 'test_500_wickets';

export type EligibilityRule =
  | {
      entityKind: 'PLAYER';
      nationality?: string;
      internationalCareer?: boolean;
      internationalFormatsAll?: CricketFormat[];
      iplParticipant?: boolean;
      iplTeamsAll?: FranchiseId[];
      minIplTeams?: number;
      careerStatus?: CareerStatus;
      achievementsAll?: AchievementId[];
    }
  | {
      entityKind: 'FRANCHISE';
      activeOnly?: boolean;
      inactiveOnly?: boolean;
      minIplTitles?: number;
    }
  | {
      entityKind: 'INTERNATIONAL_TEAM';
      testNation?: boolean;
      minOdiWorldCups?: number;
      minT20WorldCups?: number;
    };

export interface QuestionDefinition {
  id: string;
  prompt: string;
  hint?: string;
  category: QuestionCategory;
  difficulty: QuestionDifficulty;
  mode: QuestionMode;
  eligibilityRule: EligibilityRule;
  rarityOverrides?: Record<string, RarityCode>;
  knownInvalidAnswers?: string[];
}

export interface CricketQuestion {
  id: string;
  prompt: string;
  hint?: string;
  category: QuestionCategory;
  difficulty: QuestionDifficulty;
  mode: QuestionMode;
  entityKind: EntityKind;
  eligibilityRule: EligibilityRule;
  rarityOverrides: Record<string, RarityCode>;
  eligibleEntities: EligibleAnswerEntity[];
  outOfCategoryEntities: EligibleAnswerEntity[];
  knownInvalidAnswers: string[];
}
