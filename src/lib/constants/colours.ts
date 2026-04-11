/**
 * Hex colour values for use in JavaScript contexts where CSS custom properties
 * cannot be resolved (e.g. Leaflet SVG style objects).
 *
 * Keep in sync with the corresponding tokens in src/lib/styles/tokens.css.
 */
export const ZONE_COLOURS = {
	frz:        '#ef4444',  // --color-red-500
	controlled: '#f97316',  // --color-orange-500
	danger:     '#eab308',  // --color-yellow-500
	default:    '#94a3b8',  // --color-slate-400
} as const;

export const SCORE_COLOURS = {
	good:  '#22c55e',  // --color-score-good
	amber: '#f59e0b',  // --color-score-amber
	bad:   '#ef4444',  // --color-score-bad
	nogo:  '#374151',  // --color-score-nogo
} as const;
