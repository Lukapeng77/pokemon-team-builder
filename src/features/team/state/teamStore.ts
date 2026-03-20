import { useMemo, useReducer } from 'react';
import type { NormalizedPokemon } from '../../pokemon/api/pokeApi';

const MAX_TEAM_SIZE = 6;

type TeamStoreState = {
  members: NormalizedPokemon[];
  error: string | null;
};

type Action =
  | { type: 'add'; pokemon: NormalizedPokemon }
  | { type: 'remove'; pokemonId: number }
  | { type: 'clear' };

function reducer(state: TeamStoreState, action: Action): TeamStoreState {
  switch (action.type) {
    case 'add': {
      if (state.members.some((p) => p.id === action.pokemon.id)) {
        return { ...state, error: null };
      }
      if (state.members.length >= MAX_TEAM_SIZE) {
        return { ...state, error: `Team limit is ${MAX_TEAM_SIZE} Pokémon.` };
      }
      return {
        members: [...state.members, action.pokemon],
        error: null,
      };
    }
    case 'remove': {
      return {
        members: state.members.filter((p) => p.id !== action.pokemonId),
        error: null,
      };
    }
    case 'clear':
      return { members: [], error: null };
    default:
      return state;
  }
}

export function useTeamStore() {
  const [state, dispatch] = useReducer(reducer, { members: [], error: null });

  const canAdd = state.members.length < MAX_TEAM_SIZE;
  const remainingSlots = MAX_TEAM_SIZE - state.members.length;

  const api = useMemo(
    () => ({
      members: state.members,
      error: state.error,
      canAdd,
      remainingSlots,
      addPokemon: (pokemon: NormalizedPokemon) => dispatch({ type: 'add', pokemon }),
      removePokemon: (pokemonId: number) => dispatch({ type: 'remove', pokemonId }),
      clearTeam: () => dispatch({ type: 'clear' }),
      maxTeamSize: MAX_TEAM_SIZE,
    }),
    [canAdd, state.error, state.members]
  );

  return api;
}

