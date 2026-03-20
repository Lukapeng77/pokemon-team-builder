import { fetchAllTypes, getTypeMultiplier } from '../../pokemon/api/pokeApi';
import type { NormalizedPokemon } from '../../pokemon/api/pokeApi';

export type MemberMultiplierRow = {
  pokemonId: number;
  pokemonName: string;
  multiplier: number;
};

export type DefensiveTypeAnalysisRow = {
  attackType: string;
  averageMultiplier: number;
  weakCount: number;
  doubleWeakCount: number;
  quadWeakCount: number;
  resistCount: number;
  doubleResistCount: number;
  immuneCount: number;
  worstMultiplier: number;
  weakMembers: MemberMultiplierRow[];
  immuneMembers: MemberMultiplierRow[];
  memberMultipliers: MemberMultiplierRow[];
};

export type DefensiveTypeAnalysis = {
  byAttackType: DefensiveTypeAnalysisRow[];
  topWeaknesses: DefensiveTypeAnalysisRow[];
  topStrengths: DefensiveTypeAnalysisRow[];
  stackedWeaknesses: DefensiveTypeAnalysisRow[];
  criticalWeaknesses: DefensiveTypeAnalysisRow[];
};

export type OffensiveCoverageRow = {
  opponentType: string;
  bestMultiplier: number;
  effectiveMemberCount: number; // members that can hit with >=2x
  neutralMemberCount: number;
  resistedMemberCount: number;
  noDamageMemberCount: number;
  coverageScore: number;
  memberBestMultipliers: MemberMultiplierRow[];
};

export type OffensiveTypeAnalysis = {
  byOpponentType: OffensiveCoverageRow[];
  topCovered: OffensiveCoverageRow[];
  topUncovered: OffensiveCoverageRow[];
  coverageGaps: OffensiveCoverageRow[];
};

export async function analyzeDefensiveTypes(
  team: NormalizedPokemon[]
): Promise<DefensiveTypeAnalysis> {
  if (team.length === 0) {
    return {
      byAttackType: [],
      topWeaknesses: [],
      topStrengths: [],
      stackedWeaknesses: [],
      criticalWeaknesses: [],
    };
  }

  const types = await fetchAllTypes();

  const rows: DefensiveTypeAnalysisRow[] = [];
  for (const attackType of types) {
    const multipliers = await Promise.all(
      team.map(async (p) => ({
        pokemonId: p.id,
        pokemonName: p.name,
        multiplier: await getTypeMultiplier(attackType, p.types),
      }))
    );

    const weakMembers = multipliers.filter((m) => m.multiplier > 1);
    const immuneMembers = multipliers.filter((m) => m.multiplier === 0);
    const weakCount = weakMembers.length;
    const doubleWeakCount = multipliers.filter((m) => m.multiplier === 2).length;
    const quadWeakCount = multipliers.filter((m) => m.multiplier >= 4).length;
    const resistCount = multipliers.filter((m) => m.multiplier > 0 && m.multiplier < 1).length;
    const doubleResistCount = multipliers.filter((m) => m.multiplier <= 0.25 && m.multiplier > 0).length;
    const immuneCount = immuneMembers.length;
    const worstMultiplier = Math.max(...multipliers.map((m) => m.multiplier), 1);
    const averageMultiplier =
      multipliers.reduce((a, b) => a + b.multiplier, 0) / multipliers.length;

    rows.push({
      attackType,
      averageMultiplier,
      weakCount,
      doubleWeakCount,
      quadWeakCount,
      resistCount,
      doubleResistCount,
      immuneCount,
      worstMultiplier,
      weakMembers,
      immuneMembers,
      memberMultipliers: multipliers,
    });
  }

  const topWeaknesses = [...rows]
    .sort(
      (a, b) =>
        b.quadWeakCount - a.quadWeakCount ||
        b.weakCount - a.weakCount ||
        b.averageMultiplier - a.averageMultiplier
    )
    .slice(0, 6);

  const topStrengths = [...rows]
    .sort(
      (a, b) =>
        a.averageMultiplier - b.averageMultiplier ||
        b.immuneCount - a.immuneCount ||
        b.resistCount - a.resistCount
    )
    .slice(0, 6);

  const stackedWeaknesses = rows.filter((row) => row.weakCount >= 2);
  const criticalWeaknesses = rows.filter((row) => row.quadWeakCount > 0);

  return {
    byAttackType: rows,
    topWeaknesses,
    topStrengths,
    stackedWeaknesses,
    criticalWeaknesses,
  };
}

export async function analyzeOffensiveTypes(
  team: NormalizedPokemon[]
): Promise<OffensiveTypeAnalysis> {
  if (team.length === 0) {
    return {
      byOpponentType: [],
      topCovered: [],
      topUncovered: [],
      coverageGaps: [],
    };
  }

  const types = await fetchAllTypes();

  const rows: OffensiveCoverageRow[] = [];
  for (const opponentType of types) {
    // We approximate “attack coverage” using each team member's own types as possible attack types.
    // For a member with multiple types, we assume their best STAB-type match is used.
    const memberBestMultipliers: MemberMultiplierRow[] = [];
    for (const member of team) {
      const attackMultipliers = await Promise.all(
        member.types.map((attackType) => getTypeMultiplier(attackType, [opponentType]))
      );
      memberBestMultipliers.push({
        pokemonId: member.id,
        pokemonName: member.name,
        multiplier: Math.max(...attackMultipliers, 1),
      });
    }

    const bestMultiplier = Math.max(...memberBestMultipliers.map((m) => m.multiplier), 1);
    const effectiveMemberCount = memberBestMultipliers.filter((m) => m.multiplier >= 2).length;
    const neutralMemberCount = memberBestMultipliers.filter((m) => m.multiplier === 1).length;
    const resistedMemberCount = memberBestMultipliers.filter(
      (m) => m.multiplier > 0 && m.multiplier < 1
    ).length;
    const noDamageMemberCount = memberBestMultipliers.filter((m) => m.multiplier === 0).length;
    const coverageScore =
      effectiveMemberCount * 2 + neutralMemberCount - resistedMemberCount - noDamageMemberCount * 2;

    rows.push({
      opponentType,
      bestMultiplier,
      effectiveMemberCount,
      neutralMemberCount,
      resistedMemberCount,
      noDamageMemberCount,
      coverageScore,
      memberBestMultipliers,
    });
  }

  const topCovered = [...rows]
    .sort(
      (a, b) =>
        b.coverageScore - a.coverageScore ||
        b.bestMultiplier - a.bestMultiplier ||
        b.effectiveMemberCount - a.effectiveMemberCount
    )
    .slice(0, 6);

  const topUncovered = [...rows]
    .sort(
      (a, b) =>
        a.coverageScore - b.coverageScore ||
        a.bestMultiplier - b.bestMultiplier ||
        a.effectiveMemberCount - b.effectiveMemberCount
    )
    .slice(0, 6);

  const coverageGaps = rows.filter((row) => row.bestMultiplier < 2 || row.coverageScore <= 0);

  return {
    byOpponentType: rows,
    topCovered,
    topUncovered,
    coverageGaps,
  };
}

