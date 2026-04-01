# Fruit Survey Dashboard

A professional D3.js dashboard with three coordinated visualizations of survey data.

## Features

- **Bar Chart** - Vote counts with sort by name/votes and top 4 filter
- **Donut Chart** - Percentage distribution of votes
- **Bubble Chart** - Packed circles with fruit emojis, exaggerated sizing for clarity
- **Linked Highlighting** - Hover on any fruit to highlight across all three charts
- **Responsive Design** - Adapts from desktop (1400px) to mobile (480px)
- **Synchronized State** - All charts update together on filter/sort changes

## Architecture

**Single Source of Truth:**
- `getDisplayedData()` - Returns filtered/sorted dataset
- `updateAllCharts()` - Orchestrates all three chart updates

**Three Independent Charts:**
- `updateBarChart(data)` - Horizontal bar with D3 scales & axes
- `updateDonutChart(data)` - Pie slices with percentage labels
- `updateBubbleChart(data)` - D3.pack() layout with emoji icons

**Shared Interactions:**
- Global tooltip (reused by all charts)
- `highlightFruit(name)` / `clearHighlight()` for linked views

## Files

| File | Purpose |
|------|---------|
| `index.html` | Dashboard structure (3 cards) |
| `styles.css` | Responsive layout, card styling |
| `script.js` | D3 visualizations & interactions |

## Run Locally

```bash
cd D3-SWE632
python3 -m http.server 8001
# Open http://localhost:8001 in browser
```

## Data

6 fruits with vote counts (22-42 votes each). Real values shown in tooltips; visualization uses `votes^1.72` exaggeration for clarity.

## Key D3 Concepts

- Enter/Update/Exit pattern (bars respond to filtering)
- Scales & Axes (linear, band scales)
- Pack layout (bubble positioning)
- Transitions (smooth animations on state changes)
- Key functions (match data by fruit name)
