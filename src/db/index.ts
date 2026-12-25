import type { CricketKnowledgeDatabase, CricketPlayer } from '../types/database';
import { CRICKET_ACHIEVEMENTS } from './achievements';
import { IPL_FRANCHISES } from './franchises';
import { INTERNATIONAL_TEAMS } from './internationalTeams';
import { AUSTRALIAN_PLAYERS } from './players/australianPlayers';
import { GLOBAL_PLAYERS } from './players/globalPlayers';
import { INDIAN_PLAYERS } from './players/indianPlayers';

export const CRICKET_PLAYERS: CricketPlayer[] = [
  ...INDIAN_PLAYERS,
  ...AUSTRALIAN_PLAYERS,
  ...GLOBAL_PLAYERS,
];

export const CRICKET_DATABASE: CricketKnowledgeDatabase = {
  players: CRICKET_PLAYERS,
  franchises: IPL_FRANCHISES,
  internationalTeams: INTERNATIONAL_TEAMS,
  achievements: CRICKET_ACHIEVEMENTS,
};
