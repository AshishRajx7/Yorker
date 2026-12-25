import type {
  AchievementId,
  CareerStatus,
  CricketFormat,
  CricketPlayer,
  FranchiseId,
} from '../../types/database';
import type { RarityCode } from '../../types/question';

export interface PlayerSeedInput {
  canonicalName: string;
  aliases?: string[];
  nicknames?: string[];
  nationality: string;
  internationalFormats?: CricketFormat[];
  iplParticipant?: boolean;
  iplTeams?: FranchiseId[];
  careerStatus?: CareerStatus;
  achievements?: AchievementId[];
  defaultRarity: RarityCode;
  source: string;
}

function slugId(nationality: string, name: string): string {
  const nat = nationality.toLowerCase().replace(/[^a-z0-9]+/g, '-');
  const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  return `plr-${nat}-${slug}`;
}

export function buildPlayers(inputs: PlayerSeedInput[]): CricketPlayer[] {
  const seen = new Set<string>();
  return inputs.map((item) => {
    let id = slugId(item.nationality, item.canonicalName);
    if (seen.has(id)) {
      id = `${id}-${seen.size}`;
    }
    seen.add(id);

    const formats = item.internationalFormats ?? [];
    const iplTeams = item.iplTeams ?? [];
    const iplParticipant = item.iplParticipant ?? iplTeams.length > 0;

    return {
      id,
      canonicalName: item.canonicalName,
      aliases: item.aliases ?? [],
      nicknames: item.nicknames ?? [],
      nationality: item.nationality,
      internationalCareer: formats.length > 0,
      internationalFormats: formats,
      iplParticipant,
      iplTeams,
      careerStatus: item.careerStatus ?? 'RETIRED',
      achievements: item.achievements ?? [],
      defaultRarity: item.defaultRarity,
      verified: true,
      source: item.source,
    };
  });
}
