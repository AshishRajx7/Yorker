import type { CricketAchievement } from '../types/database';

export const CRICKET_ACHIEVEMENTS: CricketAchievement[] = [
  {
    id: 'odi_hat_trick',
    title: 'International ODI Hat-Trick',
    format: 'ODI',
    description: 'Bowlers who dismissed three batters in three consecutive deliveries in a Men’s or Women’s ODI.',
    verified: true,
    source: 'ICC / ESPNcricinfo ODI Hat-Trick Records',
  },
  {
    id: 'test_ten_wickets',
    title: 'Ten Wickets in a Test Innings',
    format: 'TEST',
    description: 'Bowlers who claimed all 10 opposition wickets in a single Men’s Test innings.',
    verified: true,
    source: 'ICC Test Bowling Records (Laker 1956, Kumble 1999, Patel 2021)',
  },
  {
    id: 'test_triple_century',
    title: 'Test Triple Century (300+)',
    format: 'TEST',
    description: 'Batters who scored 300 or more runs in a single Men’s Test innings.',
    verified: true,
    source: 'ICC Test Batting Records',
  },
  {
    id: 'test_500_wickets',
    title: '500+ Test Wickets Club',
    format: 'TEST',
    description: 'Bowlers who reached 500 or more career wickets in Men’s Test cricket.',
    verified: true,
    source: 'ICC Career Test Wicket Records',
  },
];
