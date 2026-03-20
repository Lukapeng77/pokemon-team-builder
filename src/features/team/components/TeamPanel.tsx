import type { NormalizedPokemon } from '../../pokemon/api/pokeApi';

type TeamPanelProps = {
  members: NormalizedPokemon[];
  error: string | null;
  onRemove: (pokemonId: number) => void;
  onClear: () => void;
  maxTeamSize: number;
};

function statLabel(key: keyof NormalizedPokemon['stats']): string {
  switch (key) {
    case 'hp':
      return 'HP';
    case 'attack':
      return 'Atk';
    case 'defense':
      return 'Def';
    case 'specialAttack':
      return 'SpA';
    case 'specialDefense':
      return 'SpD';
    case 'speed':
      return 'Spe';
  }
}

export default function TeamPanel({
  members,
  error,
  onRemove,
  onClear,
  maxTeamSize,
}: TeamPanelProps) {
  return (
    <div className="panel">
      <div className="panel__header">
        <h2>Your Team</h2>
        <div className="muted">
          {members.length}/{maxTeamSize} selected
        </div>
      </div>

      {error ? <div className="callout callout--error">{error}</div> : null}

      {members.length === 0 ? (
        <div className="empty">Add Pokémon above to see stats and insights.</div>
      ) : (
        <>
          <div className="teamGrid">
            {members.map((p) => (
              <div key={p.id} className="pokemonCard">
                <div className="pokemonCard__top">
                  {p.image ? (
                    <img className="pokemonCard__img" src={p.image} alt={p.name} />
                  ) : (
                    <div className="pokemonCard__img pokemonCard__img--placeholder" />
                  )}
                  <div className="pokemonCard__nameRow">
                    <div className="pokemonCard__name">{p.name}</div>
                    <button
                      className="btn btn--ghost"
                      type="button"
                      onClick={() => onRemove(p.id)}
                      aria-label={`Remove ${p.name}`}
                    >
                      Remove
                    </button>
                  </div>
                </div>

                <div className="chips">
                  {p.types.map((t) => (
                    <span key={`${p.id}-${t}`} className="chip">
                      {t}
                    </span>
                  ))}
                </div>

                <div className="pokemonCard__sectionTitle">Base Stats</div>
                <div className="statsGrid">
                  {(Object.keys(p.stats) as (keyof NormalizedPokemon['stats'])[]).map((k) => (
                    <div key={`${p.id}-${k}`} className="statItem">
                      <div className="statLabel">{statLabel(k)}</div>
                      <div className="statValue">{p.stats[k]}</div>
                    </div>
                  ))}
                </div>

                <div className="pokemonCard__sectionTitle">Abilities</div>
                <div className="abilities">
                  {p.abilities.slice(0, 3).map((a) => (
                    <span key={`${p.id}-${a}`} className="ability">
                      {a}
                    </span>
                  ))}
                  {p.abilities.length > 3 ? (
                    <span className="muted">+{p.abilities.length - 3} more</span>
                  ) : null}
                </div>
              </div>
            ))}
          </div>

          <div className="teamActions">
            <button className="btn btn--danger" type="button" onClick={onClear}>
              Clear Team
            </button>
          </div>
        </>
      )}
    </div>
  );
}

