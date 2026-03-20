# Pokémon Team Builder

## Overview
This project is a frontend-only React application (Vite + TypeScript) that implements the **Option 1 Pokémon Team Builder** using the specified **PokéAPI**.

It lets users:
- Search/select Pokémon from PokéAPI and build a team of up to 6.
- View each team member’s name, types, base stats, and abilities.
- Get team insights: defensive weaknesses/resistances, offensive type coverage, and stat/role summaries.
- Inspect a defensive heatmap, summary insight chips, and a radar chart for team stat balance.
- Receive simple, explainable recommendations based on those insights.

## Architecture
The app is organized by feature so the data-fetching, team state, analysis logic, and presentation layers stay separated and easy to reason about.

- `src/App.tsx`
  - Acts as the orchestration layer for the whole experience.
  - Handles the main UI layout, tab switching, loading/error states, and the analysis pipeline that runs whenever the team changes.
  - Coordinates the flow: fetch Pokémon -> update team state -> run defensive/offensive/role analysis -> generate recommendations -> render the selected insight panel.
- `src/features/pokemon/api/pokeApi.ts`
  - Encapsulates all PokéAPI access and normalization.
  - Converts raw API payloads into a stable `NormalizedPokemon` model used everywhere else in the app.
  - Caches Pokémon records, caches type damage relations, filters type analysis to the 18 standard battle types, and exposes `getTypeMultiplier()` for reusable matchup math.
- `src/features/team/state/teamStore.ts`
  - Provides a lightweight local team store using `useReducer`.
  - Enforces the maximum team size of 6, prevents duplicate additions, and exposes helper values such as `remainingSlots` and `maxTeamSize`.
- `src/features/team/components/*`
  - Contains the team-building UI, including Pokémon search and the current team panel.
  - Keeps team interaction concerns separate from the analysis and recommendation logic.
- `src/features/analysis/lib/typeAnalysis.ts`
  - Computes defensive and offensive type insights from the normalized team data.
  - Defensive analysis evaluates every incoming attack type against each team member, then derives top weaknesses, top strengths, stacked weaknesses, and critical 4x weaknesses.
  - Offensive analysis evaluates how well the team can pressure each opponent type by using each member's own type(s) as a simple attacking proxy, then derives covered matchups, uncovered matchups, and a team-level coverage score.
- `src/features/analysis/lib/roleAnalysis.ts`
  - Computes role labels from base-stat heuristics rather than competitive movesets or abilities.
  - Classifies members into physical attacker, special attacker, defender, speedster, or mixed.
  - Also calculates team stat averages, HP-based physical/special bulk averages, and speed distribution so the UI can summarize overall team shape.
- `src/features/analysis/components/*`
  - Renders the analysis outputs in multiple focused views.
  - `InsightsSummaryPanel.tsx` surfaces the highest-level issues and quick headline metrics.
  - `TypeCoveragePanel.tsx` shows a defensive heatmap plus offensive coverage tables.
  - `RoleCoveragePanel.tsx` visualizes stat balance with a radar chart and role/speed summaries.
- `src/features/recommendations/lib/recommendations.ts`
  - Converts analysis outputs into short, explainable recommendations.
  - Prioritizes stacked defensive weaknesses, missing defensive/speed roles, and offensive coverage gaps.
  - Uses real PokéAPI type relations to suggest plausible counter-types instead of hard-coded advice.
- `src/features/recommendations/components/RecommendationsPanel.tsx`
  - Presents the recommendation list in a simple, readable panel without hiding the reasoning behind each suggestion.
- `src/features/analysis/lib/*.test.ts` and `src/features/pokemon/api/pokeApi.test.ts`
  - Keep the most logic-heavy parts testable in isolation.
  - Focus on pure or near-pure analysis behavior instead of end-to-end browser automation.

## Approach
This project was built as a frontend-only assessment solution with an emphasis on clarity, explainability, and reasonable scope for a short implementation window.

### 1. Keep the data model small and stable
- Raw PokéAPI responses contain much more data than the app needs.
- The first step is to normalize each Pokémon into a smaller `NormalizedPokemon` shape containing only the fields used by the UI and analysis logic: identity, image, types, abilities, and base stats.
- This reduces coupling to the external API and makes downstream logic easier to test.

### 2. Separate team building from team analysis
- Team management is handled independently from analysis logic.
- The store is responsible only for user-facing constraints such as duplicates and the 6-member limit.
- Analytical work is triggered after the team changes, which keeps the state flow predictable and avoids mixing UI concerns with business logic.

### 3. Use deterministic heuristics instead of opaque scoring
- The analysis is intentionally rule-based and easy to explain in an interview or README.
- Defensive analysis uses true type-effectiveness multiplication, including dual-type interactions such as 4x weaknesses and immunities.
- Offensive coverage uses a documented approximation: each Pokémon's own type(s) stand in for possible attacking types.
- Role analysis uses base-stat thresholds and averages rather than competitive assumptions about movesets, EVs, items, or battle format.

### 4. Prefer useful insight over perfect simulation
- The goal is not to reproduce a full competitive battle engine.
- Instead, the app highlights practical team-building signals:
  - where weaknesses are stacked across multiple members
  - where the team lacks super-effective pressure
  - whether the team appears light on bulk or speed
- This keeps the output understandable for users while still being grounded in real type data from PokéAPI.

### 5. Surface the same analysis at different levels of detail
- The app does not only compute insights; it presents them in layers.
- The Summary view gives quick takeaways.
- The Type Coverage view gives the most detailed matchup data through tables and a heatmap.
- The Role Balance view gives higher-level stat and role composition context.
- The Recommendations view translates those signals into action-oriented suggestions.

### 6. Optimize for responsiveness in a small client app
- Frequently reused API results are cached in memory so repeated lookups do not re-fetch the same Pokémon or type relations.
- Defensive and offensive analysis run in parallel, while heavier visual content is split behind a lazy-loaded role panel.
- This keeps the app responsive without introducing extra infrastructure or backend complexity.

### 7. Accept explicit trade-offs for assessment scope
- No moveset, ability-effect, item, or battle-simulation modeling is included.
- Recommendations are heuristic, not machine-learned or meta-driven.
- These trade-offs were intentional so the solution stays robust, explainable, and feasible within a short technical-assessment timeframe.

## Setup Instructions
1. Install dependencies:
   - `npm install`
2. Run the app:
   - `npm run dev`
   - Open the local URL shown in the terminal (typically `http://localhost:5173`)
3. Build (optional):
   - `npm run build`

## Testing Instructions
Unit tests are lightweight and focus on pure logic (no network calls).
- Run tests:
  - `npm run test`

## Assumptions / Challenges
- Offensive “type coverage” is approximated using each Pokémon’s **types** as a proxy for attack types (no moveset modeling).
- Matchups use PokéAPI **type damage relations** and multiply effectiveness across dual types.
- Only the 18 standard battle types are included in analysis outputs, excluding PokéAPI extras like `unknown` and `shadow`.
- Pokémon search autocomplete loads the first `1000` Pokémon names from `GET /pokemon?limit=1000` for fast client-side filtering.
- The app shows explicit loading/error states while computing insights.

## API References
- PokéAPI docs: https://pokeapi.co/docs/v2
- Endpoints used:
  - `GET /pokemon/{idOrName}`
  - `GET /pokemon?limit=1000`
  - `GET /type`
  - `GET /type/{typeName}`
