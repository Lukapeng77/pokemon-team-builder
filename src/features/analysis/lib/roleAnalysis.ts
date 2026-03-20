import type { NormalizedPokemon } from '../../pokemon/api/pokeApi';

export type PokemonRoleKey = 'physicalAttacker' | 'specialAttacker' | 'defender' | 'speedster' | 'mixed';

export type PokemonRoleRow = {
  pokemonName: string;
  role: PokemonRoleKey;
  primaryStat: string; // e.g. "attack", "specialAttack", "defense", ...
  physicalBulk: number;
  specialBulk: number;
};

export type RoleAnalysisResult = {
  byPokemon: PokemonRoleRow[];
  counts: {
    physicalAttacker: number;
    specialAttacker: number;
    defender: number;
    speedster: number;
    mixed: number;
  };
  speedDistribution: {
    slowCount: number;
    mediumCount: number;
    fastCount: number;
    min: number;
    max: number;
    avg: number;
  };
  statAverages: {
    hp: number;
    attack: number;
    defense: number;
    specialAttack: number;
    specialDefense: number;
    speed: number;
  };
  bulkAverages: {
    physicalBulk: number;
    specialBulk: number;
  };
};

function avg(nums: number[]) {
  if (nums.length === 0) return 0;
  return nums.reduce((a, b) => a + b, 0) / nums.length;
}

function physicalBulk(hp: number, defense: number) {
  return hp * defense;
}

function specialBulk(hp: number, specialDefense: number) {
  return hp * specialDefense;
}

export function analyzeRoles(team: NormalizedPokemon[]): RoleAnalysisResult {
  const zeroResult: RoleAnalysisResult = {
    byPokemon: [],
    counts: {
      physicalAttacker: 0,
      specialAttacker: 0,
      defender: 0,
      speedster: 0,
      mixed: 0,
    },
    speedDistribution: { slowCount: 0, mediumCount: 0, fastCount: 0, min: 0, max: 0, avg: 0 },
    statAverages: {
      hp: 0,
      attack: 0,
      defense: 0,
      specialAttack: 0,
      specialDefense: 0,
      speed: 0,
    },
    bulkAverages: {
      physicalBulk: 0,
      specialBulk: 0,
    },
  };

  if (team.length === 0) return zeroResult;

  const hpAvg = avg(team.map((p) => p.stats.hp));
  const aAvg = avg(team.map((p) => p.stats.attack));
  const spAAvg = avg(team.map((p) => p.stats.specialAttack));
  const dAvg = avg(team.map((p) => p.stats.defense));
  const spDAvg = avg(team.map((p) => p.stats.specialDefense));
  const speedAvg = avg(team.map((p) => p.stats.speed));
  const physicalBulkAvg = avg(team.map((p) => physicalBulk(p.stats.hp, p.stats.defense)));
  const specialBulkAvg = avg(team.map((p) => specialBulk(p.stats.hp, p.stats.specialDefense)));

  const speedValues = team.map((p) => p.stats.speed);

  const roleRows: PokemonRoleRow[] = [];
  const counts: RoleAnalysisResult['counts'] = {
    physicalAttacker: 0,
    specialAttacker: 0,
    defender: 0,
    speedster: 0,
    mixed: 0,
  };

  const combatMargin = 15;

  for (const p of team) {
    const hp = p.stats.hp;
    const attack = p.stats.attack;
    const specialAttack = p.stats.specialAttack;
    const defense = p.stats.defense;
    const specialDefense = p.stats.specialDefense;
    const speed = p.stats.speed;
    const physicalBulkValue = physicalBulk(hp, defense);
    const specialBulkValue = specialBulk(hp, specialDefense);

    const attackDelta = attack - specialAttack;
    const bulkDelta = physicalBulkValue - specialBulkValue;

    let role: PokemonRoleKey = 'mixed';
    let primaryStat = '—';

    if ((attack >= 110 || attack >= aAvg + 8) && attackDelta >= combatMargin) {
      role = 'physicalAttacker';
      primaryStat = 'attack';
    } else if ((specialAttack >= 110 || specialAttack >= spAAvg + 8) && -attackDelta >= combatMargin) {
      role = 'specialAttacker';
      primaryStat = 'specialAttack';
    } else if (
      physicalBulkValue >= Math.max(physicalBulkAvg * 1.05, hpAvg * dAvg) ||
      specialBulkValue >= Math.max(specialBulkAvg * 1.05, hpAvg * spDAvg)
    ) {
      // Bulk uses HP together with defenses, which is more informative than defenses alone.
      role = 'defender';
      primaryStat = bulkDelta >= 0 ? 'physicalBulk' : 'specialBulk';
    } else if (speed >= Math.max(105, speedAvg + 5)) {
      role = 'speedster';
      primaryStat = 'speed';
    }

    counts[role] += 1;
    roleRows.push({
      pokemonName: p.name,
      role,
      primaryStat,
      physicalBulk: physicalBulkValue,
      specialBulk: specialBulkValue,
    });
  }

  const slowThreshold = speedAvg * 0.85;
  const fastThreshold = speedAvg * 1.05;
  const slowCount = speedValues.filter((s) => s < slowThreshold).length;
  const mediumCount = speedValues.filter((s) => s >= slowThreshold && s < fastThreshold).length;
  const fastCount = speedValues.filter((s) => s >= fastThreshold).length;

  return {
    byPokemon: roleRows,
    counts,
    speedDistribution: {
      slowCount,
      mediumCount,
      fastCount,
      min: Math.min(...speedValues),
      max: Math.max(...speedValues),
      avg: speedAvg,
    },
    statAverages: {
      hp: hpAvg,
      attack: aAvg,
      defense: dAvg,
      specialAttack: spAAvg,
      specialDefense: spDAvg,
      speed: speedAvg,
    },
    bulkAverages: {
      physicalBulk: physicalBulkAvg,
      specialBulk: specialBulkAvg,
    },
  };
}

