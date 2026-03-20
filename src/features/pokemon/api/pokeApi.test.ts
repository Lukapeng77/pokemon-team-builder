import { describe, expect, it } from 'vitest';
import { STANDARD_POKEMON_TYPES, typeMultiplierFromRelations } from './pokeApi';
import type { TypeRelations } from './pokeApi';

describe('typeMultiplierFromRelations', () => {
  it('maps double/half/no damage types to correct multipliers', () => {
    const relations: TypeRelations = {
      doubleDamageTo: ['grass'],
      halfDamageTo: ['fire'],
      noDamageTo: ['electric'],
    };

    expect(typeMultiplierFromRelations(relations, 'grass')).toBe(2);
    expect(typeMultiplierFromRelations(relations, 'fire')).toBe(0.5);
    expect(typeMultiplierFromRelations(relations, 'electric')).toBe(0);
    expect(typeMultiplierFromRelations(relations, 'ghost')).toBe(1);
  });
});

describe('STANDARD_POKEMON_TYPES', () => {
  it('contains only the 18 standard battle types', () => {
    expect(STANDARD_POKEMON_TYPES).toHaveLength(18);
    expect(STANDARD_POKEMON_TYPES).toContain('fire');
    expect(STANDARD_POKEMON_TYPES).toContain('fairy');
    expect(STANDARD_POKEMON_TYPES).not.toContain('unknown');
    expect(STANDARD_POKEMON_TYPES).not.toContain('shadow');
  });
});

