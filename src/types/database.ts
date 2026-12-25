import type { RarityCode, RarityTier } from './question';

export type CricketFormat = 'TEST' | 'ODI' | 'T20I';
export type CareerStatus = 'ACTIVE' | 'RETIRED';

export type FranchiseId =
  | 'CSK'
  | 'MI'
  | 'RCB'
  | 'KKR'
  | 'RR'
  | 'SRH'
  | 'DC'
  | 'PBKS'
  | 'GT'
  | 'LSG'
  | 'DCH'
  | 'PWI'
  | 'KTK'
  | 'GL'
  | 'RPS';

export type AchievementId =
  | 'odi_hat_trick'
  | 'test_ten_wickets'
  | 'test_triple_century'
  | 'test_500_wickets';

export interface CricketPlayer {
  id: string;
  canonicalName: string;
  aliases: string[];
  nicknames: string[];
  nationality: string;
  internationalCareer: boolean;
  internationalFormats: CricketFormat[];
  iplParticipant: boolean;
  iplTeams: FranchiseId[];
  iplAppearances?: number;
  careerStatus: CareerStatus;
  achievements: AchievementId[];
  defaultRarity: RarityCode;
  verified: boolean;
  source: string;
}

export interface CricketFranchise {
  id: FranchiseId;
  canonicalName: string;
  shortName: string;
  aliases: string[];
  league: 'IPL';
  titlesWon: number[];
  active: boolean;
  defaultRarity: RarityCode;
  verified: boolean;
  source: string;
}

export interface InternationalTeam {
  id: string;
  canonicalName: string;
  shortCode: string;
  aliases: string[];
  testNation: boolean;
  odiWorldCupTitles: number[];
  t20WorldCupTitles: number[];
  defaultRarity: RarityCode;
  verified: boolean;
  source: string;
}

export interface CricketAchievement {
  id: AchievementId;
  title: string;
  format: CricketFormat | 'ALL';
  description: string;
  verified: boolean;
  source: string;
}

export interface CricketKnowledgeDatabase {
  players: CricketPlayer[];
  franchises: CricketFranchise[];
  internationalTeams: InternationalTeam[];
  achievements: CricketAchievement[];
}

export type EntityKind = 'PLAYER' | 'FRANCHISE' | 'INTERNATIONAL_TEAM';

export interface EligibleAnswerEntity {
  id: string;
  kind: EntityKind;
  canonicalName: string;
  aliases: string[];
  defaultRarity: RarityTier;
  rarityCode: RarityCode;
  verified: boolean;
  source: string;
}
