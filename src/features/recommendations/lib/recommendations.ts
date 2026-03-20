import type { DefensiveTypeAnalysis } from '../../analysis/lib/typeAnalysis';
import type { OffensiveTypeAnalysis } from '../../analysis/lib/typeAnalysis';
import type { RoleAnalysisResult } from '../../analysis/lib/roleAnalysis';
import { fetchAllTypes, getTypeMultiplier, getTypeRelations } from '../../pokemon/api/pokeApi';
import type { NormalizedPokemon } from '../../pokemon/api/pokeApi';

export type RecommendationItem = {
  title: string;
  detail: string;
};

function pick<T>(arr: T[], fallback: T): T {
  return arr.length > 0 ? arr[0] : fallback;
}

function titleCase(value: string) {
  return value.charAt(0).toUpperCase() + value.slice(1);
}

export async function generateRecommendations(
  team: NormalizedPokemon[],
  defensive: DefensiveTypeAnalysis,
  offensive: OffensiveTypeAnalysis,
  roles: RoleAnalysisResult
): Promise<RecommendationItem[]> {
  if (team.length === 0) return [];

  const items: RecommendationItem[] = [];

  // 1) Defensive / stacking weaknesses
  const worst = defensive.stackedWeaknesses[0] ?? defensive.topWeaknesses[0];
  if (worst) {
    const relations = await getTypeRelations(worst.attackType);
    const bestResistType =
      relations.noDamageTo[0] ?? pick(relations.halfDamageTo, '') ?? '';
    const weakMemberNames = worst.weakMembers
      .slice(0, 3)
      .map((member) => titleCase(member.pokemonName))
      .join(', ');
    const severityText =
      worst.quadWeakCount > 0
        ? `${worst.quadWeakCount} of them are severe 4x weaknesses`
        : `${worst.doubleWeakCount} of them are standard 2x weaknesses`;

    const resistText = bestResistType
      ? `Consider adding a Pokémon with a ${bestResistType}-type so you have a safer switch-in.`
      : 'Consider swapping one of your team members to reduce this stacked weakness.';

    items.push({
      title: `Reduce ${worst.attackType} weakness`,
      detail: `Your team has ${worst.weakCount} Pokémon weak to ${worst.attackType}-type attacks, and ${severityText}. The most exposed members are ${weakMemberNames || 'multiple team members'}. ${resistText}`,
    });
  }

  // 2) Missing role coverage
  if (roles.counts.defender === 0) {
    items.push({
      title: 'Add more defensive presence',
      detail: `Role analysis finds no true defensive anchor, and your average bulk is ${Math.round(roles.bulkAverages.physicalBulk)} physical / ${Math.round(roles.bulkAverages.specialBulk)} special. Add a bulkier Pokémon to absorb pressure from your stacked weaknesses.`,
    });
  }
  if (roles.counts.speedster === 0) {
    items.push({
      title: 'Improve speed control',
      detail: `Your speed distribution has 0 Pokémon in the fast bucket, with an average Speed of ${Math.round(roles.speedDistribution.avg)}. Consider replacing one slower slot with a faster Pokémon to help you attack first more often.`,
    });
  }

  // 3) Offensive coverage gaps
  const worstOffense = offensive.coverageGaps[0] ?? offensive.topUncovered[0];
  if (worstOffense) {
    const allTypes = await fetchAllTypes();
    const strongAttackTypes: string[] = [];
    for (const attackType of allTypes) {
      const m = await getTypeMultiplier(attackType, [worstOffense.opponentType]);
      if (m >= 2) strongAttackTypes.push(attackType);
      if (strongAttackTypes.length >= 3) break;
    }
    const weakOffenseMembers = worstOffense.memberBestMultipliers
      .filter((member) => member.multiplier <= 1)
      .slice(0, 3)
      .map((member) => titleCase(member.pokemonName))
      .join(', ');
    const strongText =
      strongAttackTypes.length > 0
        ? strongAttackTypes.join(', ')
        : 'a strong matchup type';

    items.push({
      title: `Fix coverage vs ${worstOffense.opponentType}`,
      detail: `Against ${worstOffense.opponentType}-type Pokémon, only ${worstOffense.effectiveMemberCount} team member(s) reach 2x, while ${worstOffense.resistedMemberCount} are resisted and ${worstOffense.noDamageMemberCount} do no damage. The weakest pressure currently comes from ${weakOffenseMembers || 'multiple team members'}. Consider adding attack types like ${strongText}.`,
    });
  }

  // Keep it readable for 1–2 day builds.
  const maxItems = 5;
  return items.slice(0, maxItems);
}

