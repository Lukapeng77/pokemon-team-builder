import type { RoleAnalysisResult } from '../lib/roleAnalysis';
import {
  PolarAngleAxis,
  PolarGrid,
  Radar,
  RadarChart,
  ResponsiveContainer,
  Tooltip,
} from 'recharts';

type RoleCoveragePanelProps = {
  roles: RoleAnalysisResult | null;
};

function barWidth(count: number, max: number) {
  if (max <= 0) return 0;
  return Math.round((count / max) * 100);
}

export default function RoleCoveragePanel({ roles }: RoleCoveragePanelProps) {
  if (!roles) {
    return (
      <div className="panel">
        <div className="panel__header">
          <h2>Stat / Role Coverage</h2>
          <div className="muted">Add Pokémon to view coverage summaries.</div>
        </div>
      </div>
    );
  }

  const { counts, speedDistribution } = roles;
  const maxSpeedBucket = Math.max(
    counts.defender,
    counts.physicalAttacker,
    counts.specialAttacker,
    counts.speedster,
    counts.mixed
  );
  const statChartData = [
    { stat: 'HP', value: Math.round(roles.statAverages.hp) },
    { stat: 'Atk', value: Math.round(roles.statAverages.attack) },
    { stat: 'Def', value: Math.round(roles.statAverages.defense) },
    { stat: 'SpA', value: Math.round(roles.statAverages.specialAttack) },
    { stat: 'SpD', value: Math.round(roles.statAverages.specialDefense) },
    { stat: 'Spe', value: Math.round(roles.statAverages.speed) },
  ];

  return (
    <div className="panel">
      <div className="panel__header">
        <h2>Stat / Role Coverage</h2>
        <div className="muted">Role heuristics now include HP-based bulk and a team stat-balance view.</div>
      </div>

      <div className="roleCounts">
        <div className="roleCount">
          <div className="roleCount__label">Physical attackers</div>
          <div className="roleCount__value">{counts.physicalAttacker}</div>
        </div>
        <div className="roleCount">
          <div className="roleCount__label">Special attackers</div>
          <div className="roleCount__value">{counts.specialAttacker}</div>
        </div>
        <div className="roleCount">
          <div className="roleCount__label">Defensive presence</div>
          <div className="roleCount__value">{counts.defender}</div>
        </div>
        <div className="roleCount">
          <div className="roleCount__label">Speedsters</div>
          <div className="roleCount__value">{counts.speedster}</div>
        </div>
        <div className="roleCount">
          <div className="roleCount__label">Mixed</div>
          <div className="roleCount__value">{counts.mixed}</div>
        </div>
      </div>

      <div className="subSectionTitle">Team stat balance</div>
      <div className="chartWrap">
        <ResponsiveContainer width="100%" height={280}>
          <RadarChart data={statChartData}>
            <PolarGrid />
            <PolarAngleAxis dataKey="stat" />
            <Tooltip />
            <Radar
              name="Average base stats"
              dataKey="value"
              stroke="var(--accent)"
              fill="var(--accent)"
              fillOpacity={0.4}
            />
          </RadarChart>
        </ResponsiveContainer>
      </div>

      <div className="subSectionTitle">Speed distribution</div>
      <div className="speedBars">
        {([
          { label: 'Slow', count: speedDistribution.slowCount },
          { label: 'Medium', count: speedDistribution.mediumCount },
          { label: 'Fast', count: speedDistribution.fastCount },
        ] as const).map((b) => (
          <div key={b.label} className="speedBarRow">
            <div className="speedBarRow__label">{b.label}</div>
            <div className="speedBarRow__barWrap">
              <div
                className="speedBarRow__bar"
                style={{ width: `${barWidth(b.count, maxSpeedBucket)}%` }}
                aria-hidden="true"
              />
            </div>
            <div className="speedBarRow__value">{b.count}</div>
          </div>
        ))}
      </div>

      <div className="muted">
        Speed stats: min {speedDistribution.min}, max {speedDistribution.max}, avg{' '}
        {Math.round(speedDistribution.avg)}
      </div>
      <div className="muted">
        Average bulk: {Math.round(roles.bulkAverages.physicalBulk)} physical /{' '}
        {Math.round(roles.bulkAverages.specialBulk)} special
      </div>
    </div>
  );
}

