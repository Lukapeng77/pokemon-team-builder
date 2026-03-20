import { Suspense, lazy, useEffect, useMemo, useState } from 'react';
import { fetchPokemon } from './features/pokemon/api/pokeApi';
import { useTeamStore } from './features/team/state/teamStore';
import PokemonSearch from './features/team/components/PokemonSearch';
import TeamPanel from './features/team/components/TeamPanel';
import LoadingState from './components/LoadingState';
import ErrorState from './components/ErrorState';
import InsightsSummaryPanel from './features/analysis/components/InsightsSummaryPanel';
import TypeCoveragePanel from './features/analysis/components/TypeCoveragePanel';
import RecommendationsPanel from './features/recommendations/components/RecommendationsPanel';
import { analyzeDefensiveTypes, analyzeOffensiveTypes } from './features/analysis/lib/typeAnalysis';
import { analyzeRoles } from './features/analysis/lib/roleAnalysis';
import { generateRecommendations } from './features/recommendations/lib/recommendations';
import './pokemon-app.css';

const RoleCoveragePanel = lazy(() => import('./features/analysis/components/RoleCoveragePanel'));

function App() {
  const [activeView, setActiveView] = useState<'summary' | 'types' | 'roles' | 'recommendations'>(
    'summary'
  );
  const teamStore = useTeamStore();
  const { members, error: teamError, remainingSlots, maxTeamSize } = teamStore;

  const [addError, setAddError] = useState<string | null>(null);
  const [addBusy, setAddBusy] = useState(false);

  const [analysisBusy, setAnalysisBusy] = useState(false);
  const [analysisError, setAnalysisError] = useState<string | null>(null);

  const [defensiveAnalysis, setDefensiveAnalysis] = useState<
    Awaited<ReturnType<typeof analyzeDefensiveTypes>> | null
  >(null);
  const [offensiveAnalysis, setOffensiveAnalysis] = useState<
    Awaited<ReturnType<typeof analyzeOffensiveTypes>> | null
  >(null);
  const [roleAnalysis, setRoleAnalysis] = useState<ReturnType<typeof analyzeRoles> | null>(null);

  const [recommendations, setRecommendations] = useState<
    Awaited<ReturnType<typeof generateRecommendations>>
  >([]);

  const canAnalyze = members.length > 0;

  const analysisHeader = useMemo(() => {
    if (analysisBusy) return 'Computing team insights...';
    if (!canAnalyze) return 'Build a team to see analysis.';
    return 'Insights based on team type interactions and stat heuristics.';
  }, [analysisBusy, canAnalyze]);

  const handlePick = async (pokemonName: string) => {
    setAddError(null);
    setAddBusy(true);
    try {
      const pokemon = await fetchPokemon(pokemonName);
      teamStore.addPokemon(pokemon);
    } catch (e) {
      setAddError(e instanceof Error ? e.message : String(e));
    } finally {
      setAddBusy(false);
    }
  };

  useEffect(() => {
    let cancelled = false;

    const run = async () => {
      setAnalysisError(null);

      if (!canAnalyze) {
        setDefensiveAnalysis(null);
        setOffensiveAnalysis(null);
        setRoleAnalysis(null);
        setRecommendations([]);
        return;
      }

      setAnalysisBusy(true);
      try {
        const [defensive, offensive] = await Promise.all([
          analyzeDefensiveTypes(members),
          analyzeOffensiveTypes(members),
        ]);

        if (cancelled) return;
        setDefensiveAnalysis(defensive);
        setOffensiveAnalysis(offensive);

        const roles = analyzeRoles(members);
        if (cancelled) return;
        setRoleAnalysis(roles);

        const recs = await generateRecommendations(members, defensive, offensive, roles);
        if (cancelled) return;
        setRecommendations(recs);
      } catch (e) {
        if (cancelled) return;
        setAnalysisError(e instanceof Error ? e.message : String(e));
      } finally {
        if (cancelled) return;
        setAnalysisBusy(false);
      }
    };

    run();
    return () => {
      cancelled = true;
    };
  }, [members, canAnalyze]);

  return (
    <div className="appWrap">
      <div className="topHeader">
        <h1>Pokémon Team Builder</h1>
        <div className="muted">
          Build a team of up to 6 Pokémon and get defensive type matchups, offensive coverage, and role-based stat
          summaries.
        </div>
      </div>

      <div className="mainGrid">
        <div className="leftCol">
          <PokemonSearch disabled={addBusy} remainingSlots={remainingSlots} onPick={handlePick} />

          {addError ? <ErrorState message={addError} /> : null}

          <TeamPanel
            members={members}
            error={teamError}
            onRemove={teamStore.removePokemon}
            onClear={teamStore.clearTeam}
            maxTeamSize={maxTeamSize}
          />
        </div>

        <div className="rightCol">
          <div className="panel">
            <div className="panel__header">
              <div className="insightsTopRow">
                <div className="insightsTopRow__status">
                  {analysisBusy ? <LoadingState label="Updating..." /> : null}
                </div>
              </div>
              <div className="muted">{analysisHeader}</div>
            </div>
            <div className="tabRow">
              <button
                type="button"
                className={`tabBtn ${activeView === 'summary' ? 'tabBtn--active' : ''}`}
                onClick={() => setActiveView('summary')}
              >
                Summary
              </button>
              <button
                type="button"
                className={`tabBtn ${activeView === 'types' ? 'tabBtn--active' : ''}`}
                onClick={() => setActiveView('types')}
              >
                Type coverage
              </button>
              <button
                type="button"
                className={`tabBtn ${activeView === 'roles' ? 'tabBtn--active' : ''}`}
                onClick={() => setActiveView('roles')}
              >
                Role balance
              </button>
              <button
                type="button"
                className={`tabBtn ${activeView === 'recommendations' ? 'tabBtn--active' : ''}`}
                onClick={() => setActiveView('recommendations')}
              >
                Recommendations
              </button>
            </div>
          </div>

          {analysisError ? <ErrorState message={analysisError} /> : null}

          {analysisBusy ? (
            <LoadingState label="Computing team insights..." />
          ) : (
            <div className="analysisGrid">
              {activeView === 'summary' ? (
                <InsightsSummaryPanel
                  defensive={defensiveAnalysis}
                  offensive={offensiveAnalysis}
                  roles={roleAnalysis}
                />
              ) : null}

              {activeView === 'types' ? (
                <TypeCoveragePanel defensive={defensiveAnalysis} offensive={offensiveAnalysis} />
              ) : null}

              {activeView === 'roles' ? (
                <Suspense fallback={<LoadingState label="Loading stat balance chart..." />}>
                  <RoleCoveragePanel roles={roleAnalysis} />
                </Suspense>
              ) : null}

              {activeView === 'recommendations' ? (
                <RecommendationsPanel items={recommendations} />
              ) : null}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default App;
