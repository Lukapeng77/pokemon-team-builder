import type { DefensiveTypeAnalysis, OffensiveTypeAnalysis } from '../lib/typeAnalysis';
import type { RoleAnalysisResult } from '../lib/roleAnalysis';

type InsightsSummaryPanelProps = {
  defensive: DefensiveTypeAnalysis | null;
  offensive: OffensiveTypeAnalysis | null;
  roles: RoleAnalysisResult | null;
};

function highlightText(label: string, value: string | number) {
  return (
    <div className="insightChip">
      <div className="insightChip__label">{label}</div>
      <div className="insightChip__value">{value}</div>
    </div>
  );
}

export default function InsightsSummaryPanel({
  defensive,
  offensive,
  roles,
}: InsightsSummaryPanelProps) {
  if (!defensive || !offensive || !roles) {
    return (
      <div className="panel">
        <div className="panel__header">
          <h2>Summary Insights</h2>
          <div className="muted">Build a team to surface the most important findings.</div>
        </div>
      </div>
    );
  }

  const biggestWeakness = defensive.topWeaknesses[0];
  const biggestCoverageGap = offensive.topUncovered[0];

  return (
    <div className="panel">
      <div className="panel__header">
        <h2>Summary Insights</h2>
        <div className="muted">Quick takeaways from type analysis, stat balance, and role coverage.</div>
      </div>

      <div className="insightChips">
        {highlightText('Stacked weaknesses', defensive.stackedWeaknesses.length)}
        {highlightText('Critical 4x weaknesses', defensive.criticalWeaknesses.length)}
        {highlightText('Coverage gaps', offensive.coverageGaps.length)}
        {highlightText('Defenders', roles.counts.defender)}
        {highlightText('Fast Pokémon', roles.speedDistribution.fastCount)}
      </div>

      <div className="summaryGrid">
        <div className="summaryCard">
          <div className="summaryCard__title">Biggest defensive issue</div>
          <div className="summaryCard__body">
            {biggestWeakness
              ? `${biggestWeakness.attackType} attacks pressure ${biggestWeakness.weakCount} team member(s), including ${biggestWeakness.quadWeakCount} severe 4x weakness(es).`
              : 'No defensive issues identified yet.'}
          </div>
        </div>

        <div className="summaryCard">
          <div className="summaryCard__title">Weakest offensive matchup</div>
          <div className="summaryCard__body">
            {biggestCoverageGap
              ? `Against ${biggestCoverageGap.opponentType}-type opponents, only ${biggestCoverageGap.effectiveMemberCount} member(s) reach 2x and ${biggestCoverageGap.resistedMemberCount} are resisted.`
              : 'No offensive gap identified yet.'}
          </div>
        </div>

        <div className="summaryCard">
          <div className="summaryCard__title">Team shape</div>
          <div className="summaryCard__body">
            Average stats: HP {Math.round(roles.statAverages.hp)}, Atk {Math.round(roles.statAverages.attack)},
            SpA {Math.round(roles.statAverages.specialAttack)}, Speed {Math.round(roles.statAverages.speed)}.
          </div>
        </div>
      </div>

      <div className="callout callout--note">
        Offensive coverage is approximated from each Pokémon&apos;s own types, not full movesets. This keeps the
        analysis simple and explainable for the assessment.
      </div>
    </div>
  );
}

