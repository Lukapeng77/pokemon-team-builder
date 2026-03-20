import type { RecommendationItem } from '../lib/recommendations';

type RecommendationsPanelProps = {
  items: RecommendationItem[];
};

export default function RecommendationsPanel({ items }: RecommendationsPanelProps) {
  return (
    <div className="panel">
      <div className="panel__header">
        <h2>Recommendations</h2>
        <div className="muted">Simple, type-based suggestions with clear reasoning.</div>
      </div>

      {items.length === 0 ? (
        <div className="empty">Add Pokémon to generate recommendations.</div>
      ) : (
        <div className="recommendations">
          {items.map((it) => (
            <div key={it.title} className="recommendation">
              <div className="recommendation__title">{it.title}</div>
              <div className="recommendation__detail">{it.detail}</div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

