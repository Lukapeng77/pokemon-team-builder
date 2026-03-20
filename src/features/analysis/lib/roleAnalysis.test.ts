import { describe, expect, it } from 'vitest';
import type { NormalizedPokemon } from '../../pokemon/api/pokeApi';
import { analyzeRoles } from './roleAnalysis';

function makePokemon(params: {
  name: string;
  attack: number;
  specialAttack: number;
  defense: number;
  specialDefense: number;
  speed: number;
  hp: number;
}): NormalizedPokemon {
  return {
    id: Math.floor(Math.random() * 100000),
    name: params.name,
    image: null,
    types: ['normal'],
    abilities: [],
    stats: {
      hp: params.hp,
      attack: params.attack,
      defense: params.defense,
      specialAttack: params.specialAttack,
      specialDefense: params.specialDefense,
      speed: params.speed,
    },
  };
}

describe('analyzeRoles', () => {
  it('classifies physical, special, and defender roles and computes speed buckets', () => {
    const team: NormalizedPokemon[] = [
      makePokemon({
        name: 'PhysicalGuy',
        attack: 120,
        specialAttack: 60,
        defense: 50,
        specialDefense: 40,
        speed: 120,
        hp: 80,
      }),
      makePokemon({
        name: 'SpecialGuy',
        attack: 40,
        specialAttack: 120,
        defense: 40,
        specialDefense: 60,
        speed: 100,
        hp: 75,
      }),
      makePokemon({
        name: 'BulkyGuy',
        attack: 30,
        specialAttack: 30,
        defense: 130,
        specialDefense: 50,
        speed: 50,
        hp: 95,
      }),
    ];

    const res = analyzeRoles(team);

    expect(res.counts.physicalAttacker).toBe(1);
    expect(res.counts.specialAttacker).toBe(1);
    expect(res.counts.defender).toBe(1);
    expect(res.counts.mixed + res.counts.speedster).toBe(0);

    expect(res.speedDistribution.fastCount).toBe(2);
    expect(res.speedDistribution.slowCount).toBe(1);
    expect(res.speedDistribution.mediumCount).toBe(0);

    expect(Math.round(res.statAverages.hp)).toBe(83);
    expect(res.bulkAverages.physicalBulk).toBeGreaterThan(4000);
    expect(res.byPokemon.find((row) => row.pokemonName === 'BulkyGuy')?.physicalBulk).toBe(12350);
  });
});

