const API_BASE = 'https://pokeapi.co/api/v2';

export const STANDARD_POKEMON_TYPES = [
  'normal',
  'fire',
  'water',
  'electric',
  'grass',
  'ice',
  'fighting',
  'poison',
  'ground',
  'flying',
  'psychic',
  'bug',
  'rock',
  'ghost',
  'dragon',
  'dark',
  'steel',
  'fairy',
] as const;

export type PokemonStatKey =
  | 'hp'
  | 'attack'
  | 'defense'
  | 'specialAttack'
  | 'specialDefense'
  | 'speed';

export type NormalizedPokemon = {
  id: number;
  name: string;
  image: string | null;
  types: string[]; // type names, e.g. ["water","flying"]
  abilities: string[]; // ability names
  stats: Record<PokemonStatKey, number>;
};

type PokemonListItem = {
  name: string;
  id: number;
};

export type TypeRelations = {
  doubleDamageTo: string[];
  halfDamageTo: string[];
  noDamageTo: string[];
};

const pokemonCache = new Map<string, NormalizedPokemon>();
const typeRelationsCache = new Map<string, TypeRelations>();
let allTypesCache: string[] | null = null;

async function pokeFetch<T>(path: string): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`);
  if (!res.ok) {
    const text = await res.text().catch(() => '');
    throw new Error(`PokéAPI request failed: ${res.status} ${res.statusText}. ${text}`.trim());
  }
  return (await res.json()) as T;
}

function statNameToKey(statName: string): PokemonStatKey {
  switch (statName) {
    case 'hp':
      return 'hp';
    case 'attack':
      return 'attack';
    case 'defense':
      return 'defense';
    case 'special-attack':
      return 'specialAttack';
    case 'special-defense':
      return 'specialDefense';
    case 'speed':
      return 'speed';
    default:
      // PokéAPI should only return known keys for base stats.
      throw new Error(`Unknown stat key: ${statName}`);
  }
}

function parseIdFromUrl(url: string): number {
  // Examples:
  // - https://pokeapi.co/api/v2/pokemon/1/
  // - https://pokeapi.co/api/v2/type/1/
  const match = url.match(/\/(\d+)\/?$/);
  if (!match) return 0;
  return Number(match[1]);
}

function normalizePokemon(raw: any): NormalizedPokemon {
  const stats: Partial<Record<PokemonStatKey, number>> = {};
  for (const s of raw.stats ?? []) {
    const key = statNameToKey(s.stat?.name);
    stats[key] = s.base_stat;
  }

  const types = (raw.types ?? []).map((t: any) => t.type?.name).filter(Boolean);
  const abilities = (raw.abilities ?? [])
    .map((a: any) => a.ability?.name)
    .filter(Boolean);

  // Prefer official artwork, but keep a fallback for reliability.
  const image =
    raw?.sprites?.other?.['official-artwork']?.front_default ??
    raw?.sprites?.front_default ??
    raw?.sprites?.other?.home?.front_default ??
    null;

  const id = Number(raw.id ?? 0);
  const name = String(raw.name ?? '');

  return {
    id,
    name,
    image,
    types,
    abilities,
    stats: stats as Record<PokemonStatKey, number>,
  };
}

export async function fetchPokemon(nameOrId: string | number): Promise<NormalizedPokemon> {
  const cacheKey = String(nameOrId).toLowerCase();
  const cached = pokemonCache.get(cacheKey);
  if (cached) return cached;

  const raw = await pokeFetch<any>(`/pokemon/${cacheKey}`);
  const normalized = normalizePokemon(raw);
  pokemonCache.set(cacheKey, normalized);
  return normalized;
}

export async function fetchPokemonList(limit = 1000): Promise<PokemonListItem[]> {
  // We fetch a bounded list to support fast client-side search autocomplete.
  const raw = await pokeFetch<any>(`/pokemon?limit=${encodeURIComponent(String(limit))}`);
  return (raw.results ?? []).map((r: any) => ({
    name: String(r.name),
    id: parseIdFromUrl(String(r.url)),
  }));
}

async function fetchTypeRelations(typeName: string): Promise<TypeRelations> {
  const cacheKey = typeName.toLowerCase();
  const cached = typeRelationsCache.get(cacheKey);
  if (cached) return cached;

  const raw = await pokeFetch<any>(`/type/${encodeURIComponent(cacheKey)}`);
  const rels = raw.damage_relations ?? {};

  const toNames = (arr: any[] | undefined): string[] =>
    (arr ?? []).map((x) => x?.name).filter((n) => typeof n === 'string');

  const normalized: TypeRelations = {
    doubleDamageTo: toNames(rels.double_damage_to),
    halfDamageTo: toNames(rels.half_damage_to),
    noDamageTo: toNames(rels.no_damage_to),
  };

  typeRelationsCache.set(cacheKey, normalized);
  return normalized;
}

export async function fetchAllTypes(): Promise<string[]> {
  if (allTypesCache) return allTypesCache;

  const raw = await pokeFetch<any>(`/type?limit=100`);
  const types = (raw.results ?? [])
    .map((r: any) => String(r.name))
    .filter((name: string) =>
      (STANDARD_POKEMON_TYPES as readonly string[]).includes(name)
    );
  allTypesCache = types;
  return types;
}

export async function getTypeRelations(attackType: string): Promise<TypeRelations> {
  return fetchTypeRelations(attackType);
}

export function typeMultiplierFromRelations(
  relations: TypeRelations,
  defenderType: string
): number {
  const d = defenderType.toLowerCase();
  if (relations.doubleDamageTo.includes(d)) return 2;
  if (relations.halfDamageTo.includes(d)) return 0.5;
  if (relations.noDamageTo.includes(d)) return 0;
  return 1;
}

export async function getTypeMultiplier(
  attackType: string,
  defenderTypes: string[]
): Promise<number> {
  const relations = await fetchTypeRelations(attackType);
  const multipliers = defenderTypes.map((defType) =>
    typeMultiplierFromRelations(relations, defType)
  );

  return multipliers.reduce((acc, x) => acc * x, 1);
}

