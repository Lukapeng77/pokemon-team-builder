import { useMemo, useState } from 'react';
import type { DefensiveTypeAnalysis, OffensiveTypeAnalysis } from '../lib/typeAnalysis';

type TypeCoveragePanelProps = {
  defensive: DefensiveTypeAnalysis | null;
  offensive: OffensiveTypeAnalysis | null;
};

function typeLabel(t: string) {
  return t.charAt(0).toUpperCase() + t.slice(1);
}

function multiplierClass(multiplier: number) {
  if (multiplier === 0) return 'heatCell heatCell--immune';
  if (multiplier >= 4) return 'heatCell heatCell--quadWeak';
  if (multiplier > 1) return 'heatCell heatCell--weak';
  if (multiplier <= 0.25 && multiplier > 0) return 'heatCell heatCell--doubleResist';
  if (multiplier > 0 && multiplier < 1) return 'heatCell heatCell--resist';
  return 'heatCell heatCell--neutral';
}

export default function TypeCoveragePanel({ defensive, offensive }: TypeCoveragePanelProps) {
  const [mode, setMode] = useState<'defensive' | 'offensive'>('defensive');

  const defensiveRows = defensive?.topWeaknesses ?? [];
  const defensiveMatrixRows = useMemo(
    () =>
      defensive?.byAttackType
        ?.slice()
        .sort(
          (a, b) =>
            b.quadWeakCount - a.quadWeakCount ||
            b.weakCount - a.weakCount ||
            a.attackType.localeCompare(b.attackType)
        ) ?? [],
    [defensive]
  );

  const offensiveCovered = offensive?.topCovered ?? [];
  const offensiveUncovered = offensive?.topUncovered ?? [];

  return (
    <div className="panel">
      <div className="panel__header">
        <h2>Type Coverage</h2>
        <div className="muted">Defensive weaknesses + offensive matchups, based on type interactions.</div>
      </div>

      <div className="tabRow">
        <button
          type="button"
          className={`tabBtn ${mode === 'defensive' ? 'tabBtn--active' : ''}`}
          onClick={() => setMode('defensive')}
        >
          Defensive view
        </button>
        <button
          type="button"
          className={`tabBtn ${mode === 'offensive' ? 'tabBtn--active' : ''}`}
          onClick={() => setMode('offensive')}
        >
          Offensive view
        </button>
      </div>

      {mode === 'defensive' ? (
        <>
          <div className="subSectionTitle">Defensive heatmap</div>
          {defensiveMatrixRows.length === 0 ? (
            <div className="empty">Select a team to analyze defensive weaknesses.</div>
          ) : (
            <div className="heatmapWrap">
              <table className="matrixTable">
                <thead>
                  <tr>
                    <th>Attack type</th>
                    {defensiveMatrixRows[0]?.memberMultipliers.map((member) => (
                      <th key={`head-${member.pokemonId}`}>{typeLabel(member.pokemonName)}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {defensiveMatrixRows.map((row) => (
                    <tr key={row.attackType}>
                      <td className="matrixTable__label">{typeLabel(row.attackType)}</td>
                      {row.memberMultipliers.map((member) => (
                        <td key={`${row.attackType}-${member.pokemonId}`}>
                          <span className={multiplierClass(member.multiplier)}>{member.multiplier}x</span>
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          <div className="subSectionTitle">Most dangerous incoming types</div>
          {defensiveRows.length > 0 ? (
            <table className="table">
              <thead>
                <tr>
                  <th>Attack type</th>
                  <th>Weak members</th>
                  <th>2x</th>
                  <th>4x</th>
                  <th>Immune</th>
                  <th>Most exposed members</th>
                </tr>
              </thead>
              <tbody>
                {defensiveRows.map((r) => (
                  <tr key={r.attackType}>
                    <td>{typeLabel(r.attackType)}</td>
                    <td>{r.weakCount}</td>
                    <td>{r.doubleWeakCount}</td>
                    <td>{r.quadWeakCount}</td>
                    <td>{r.immuneCount}</td>
                    <td>{r.weakMembers.slice(0, 3).map((member) => typeLabel(member.pokemonName)).join(', ') || '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : null}

          <div className="callout callout--note">
            Heatmap colors show how safely each team member takes incoming attacks: green for resistances, red for
            weaknesses, and darker red for severe 4x weaknesses.
          </div>
        </>
      ) : (
        <>
          <div className="subSectionTitle">Best offensive coverage</div>
          {offensiveCovered.length > 0 ? (
            <table className="table table--tight">
              <thead>
                <tr>
                  <th>Opponent type</th>
                  <th>Best multiplier</th>
                  <th>2x hitters</th>
                  <th>Neutral</th>
                  <th>Coverage score</th>
                </tr>
              </thead>
              <tbody>
                {offensiveCovered.map((r) => (
                  <tr key={`cov-${r.opponentType}`}>
                    <td>{typeLabel(r.opponentType)}</td>
                    <td>{r.bestMultiplier}x</td>
                    <td>{r.effectiveMemberCount}</td>
                    <td>{r.neutralMemberCount}</td>
                    <td>{r.coverageScore}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : null}

          <div className="subSectionTitle">Coverage gaps</div>
          {offensiveUncovered.length > 0 ? (
            <table className="table table--tight">
              <thead>
                <tr>
                  <th>Opponent type</th>
                  <th>2x hitters</th>
                  <th>Resisted</th>
                  <th>No damage</th>
                  <th>Weak pressure members</th>
                </tr>
              </thead>
              <tbody>
                {offensiveUncovered.map((r) => (
                  <tr key={`uncov-${r.opponentType}`}>
                    <td>{typeLabel(r.opponentType)}</td>
                    <td>{r.effectiveMemberCount}</td>
                    <td>{r.resistedMemberCount}</td>
                    <td>{r.noDamageMemberCount}</td>
                    <td>
                      {r.memberBestMultipliers
                        .filter((member) => member.multiplier <= 1)
                        .slice(0, 3)
                        .map((member) => typeLabel(member.pokemonName))
                        .join(', ') || '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : null}

          <div className="callout callout--note">
            Offensive coverage is estimated from team typings rather than movesets, so use it as a directional signal,
            not a perfect battle simulator.
          </div>
        </>
      )}
    </div>
  );
}

