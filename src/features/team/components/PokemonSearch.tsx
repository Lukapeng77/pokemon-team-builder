import { useEffect, useMemo, useState } from 'react';
import { fetchPokemonList } from '../../pokemon/api/pokeApi';
import LoadingState from '../../../components/LoadingState';
import ErrorState from '../../../components/ErrorState';

type PokemonListItem = { name: string; id: number };

type PokemonSearchProps = {
  disabled?: boolean;
  onPick: (pokemonName: string) => Promise<void>;
  remainingSlots: number;
};

export default function PokemonSearch({ disabled, onPick, remainingSlots }: PokemonSearchProps) {
  const [list, setList] = useState<PokemonListItem[]>([]);
  const [query, setQuery] = useState('');
  const [loadingList, setLoadingList] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let isMounted = true;
    const run = async () => {
      setLoadingList(true);
      setError(null);
      try {
        const items = await fetchPokemonList(1000);
        if (!isMounted) return;
        setList(items);
      } catch (e) {
        if (!isMounted) return;
        setError(e instanceof Error ? e.message : String(e));
      } finally {
        if (!isMounted) return;
        setLoadingList(false);
      }
    };
    run();
    return () => {
      isMounted = false;
    };
  }, []);

  const normalizedQuery = query.trim().toLowerCase();
  const suggestions = useMemo(() => {
    if (normalizedQuery.length === 0) return [];
    return list
      .filter((p) => p.name.includes(normalizedQuery))
      .slice(0, 10)
      .map((p) => p.name);
  }, [list, normalizedQuery]);

  const canInteract = !disabled && remainingSlots > 0;

  return (
    <div className="panel">
      <div className="panel__header">
        <h2>Team Builder</h2>
        <div className="muted">Pick up to 6 Pokémon. {remainingSlots} slot(s) remaining.</div>
      </div>

      {error ? <ErrorState message={error} /> : null}

      {loadingList ? <LoadingState label="Loading Pokémon list..." /> : null}

      <div className="search">
        <label className="srOnly" htmlFor="pokemon-search">
          Search Pokémon by name
        </label>
        <input
          id="pokemon-search"
          className="input"
          placeholder={canInteract ? 'Search by name (e.g. Pikachu)' : 'Team is full'}
          disabled={!canInteract}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />

        {suggestions.length > 0 && canInteract ? (
          <div className="dropdown" role="listbox" aria-label="Pokémon suggestions">
            {suggestions.map((name) => (
              <button
                key={name}
                type="button"
                className="dropdown__item"
                onClick={async () => {
                  setQuery('');
                  await onPick(name);
                }}
              >
                {name}
              </button>
            ))}
          </div>
        ) : null}
      </div>
    </div>
  );
}

