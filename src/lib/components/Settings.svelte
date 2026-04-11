<script lang="ts">
	import { settingsStore } from '$lib/stores/settings';
	import type { ScoringSettings, FactorKey } from '$lib/types';
	import { FACTOR_LABELS, FACTOR_UNITS, DEFAULT_SCORING_SETTINGS } from '$lib/scoring/defaults';
	import { createEventDispatcher } from 'svelte';

	export let open = false;

	const dispatch = createEventDispatcher<{ close: void }>();

	let localSettings: ScoringSettings = structuredClone($settingsStore);

	const factorOrder: FactorKey[] = [
		'windSpeed', 'windGusts', 'precipitationProbability',
		'visibility', 'cloudCover', 'temperature', 'goldenHour'
	];

	function close() {
		open = false;
		dispatch('close');
	}

	function save() {
		settingsStore.save(localSettings);
		close();
	}

	function reset() {
		localSettings = structuredClone(DEFAULT_SCORING_SETTINGS);
	}

	function totalWeight(): number {
		return factorOrder.reduce((sum, k) => sum + (localSettings[k].enabled ? localSettings[k].weight : 0), 0);
	}

	$: weightTotal = totalWeight();
	$: weightValid = weightTotal === 100;
</script>

{#if open}
	<div class="backdrop" on:click={close} role="presentation"></div>

	<div class="drawer">
		<div class="drawer-header">
			<h2 class="drawer-title">Scoring Settings</h2>
			<button class="btn-ghost close-btn" on:click={close} aria-label="Close settings">
				<svg width="20" height="20" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2" aria-hidden="true">
					<path stroke-linecap="round" stroke-linejoin="round" d="M6 18L18 6M6 6l12 12" />
				</svg>
			</button>
		</div>

		<div class="drawer-body">
			<!-- Weight total indicator -->
			<div class="card weight-indicator">
				<div class="weight-header">
					<span class="weight-label">Total enabled weight</span>
					<span class="weight-value" data-valid={weightValid}>{weightTotal}%</span>
				</div>
				<div class="weight-track">
					<div class="weight-fill" data-valid={weightValid} style="width: {Math.min(100, weightTotal)}%"></div>
				</div>
				{#if !weightValid}
					<p class="weight-note">Weights are normalised to 100% automatically when scoring.</p>
				{/if}
			</div>

			<!-- Factors -->
			{#each factorOrder as key}
				{@const factor = localSettings[key]}
				<div class="factor-section">
					<div class="factor-header">
						<button
							class="toggle-switch"
							role="switch"
							aria-checked={factor.enabled}
							aria-label="Toggle {FACTOR_LABELS[key]}"
							on:click={() => { factor.enabled = !factor.enabled; localSettings = { ...localSettings }; }}
						>
							<span class="thumb"></span>
						</button>
						<span class="factor-name">{FACTOR_LABELS[key]}</span>
						{#if FACTOR_UNITS[key]}
							<span class="factor-unit">{FACTOR_UNITS[key]}</span>
						{/if}
					</div>

					{#if factor.enabled}
						<div class="factor-controls">
							<div class="weight-row">
								<label for="weight-{key}" class="weight-row-label">Weight</label>
								<input
									id="weight-{key}"
									type="range"
									min="0"
									max="100"
									step="5"
									bind:value={factor.weight}
									on:input={() => { localSettings = { ...localSettings }; }}
								/>
								<span class="weight-row-value">{factor.weight}%</span>
							</div>

							{#if key !== 'goldenHour'}
								<p class="threshold-hint">
									{#if Array.isArray(factor.thresholds.ideal)}
										Ideal: {factor.thresholds.ideal[0]}–{factor.thresholds.ideal[1]}{FACTOR_UNITS[key]}
									{:else}
										Ideal: {factor.thresholds.higherIsBetter ? '>' : '<'}{factor.thresholds.ideal}{FACTOR_UNITS[key]}
									{/if}
								</p>
							{/if}
						</div>
					{/if}
				</div>
				{#if key !== 'goldenHour'}
					<hr class="divider" />
				{/if}
			{/each}

			<!-- Forecast range (disabled placeholder) -->
			<div class="card forecast-placeholder">
				<div class="forecast-label-row">
					<span class="forecast-label">Forecast Range</span>
					<span class="coming-soon">Coming soon</span>
				</div>
				<input type="range" min="24" max="72" value="24" disabled aria-disabled="true" />
				<p class="forecast-note">Currently locked to 24 hours</p>
			</div>
		</div>

		<div class="drawer-footer">
			<button class="btn-ghost" on:click={reset}>Reset defaults</button>
			<button class="btn-primary" on:click={save}>Save</button>
		</div>
	</div>
{/if}

<style>
	.backdrop {
		position: fixed;
		inset: 0;
		z-index: var(--z-overlay);
		background-color: color-mix(in srgb, #000 60%, transparent);
	}

	.drawer {
		position: fixed;
		inset-block: 0;
		inset-inline-end: 0;
		z-index: var(--z-modal);
		width: 100%;
		max-width: 24rem;
		background-color: var(--surface-raised);
		border-inline-start: 1px solid var(--border-default);
		display: flex;
		flex-direction: column;
		box-shadow: var(--shadow-2xl);
		animation: slide-up var(--duration-normal) var(--ease-out);
	}

	.drawer-header {
		display: flex;
		align-items: center;
		justify-content: space-between;
		padding: var(--space-4);
		border-bottom: 1px solid var(--border-subtle);
		flex-shrink: 0;
	}

	.drawer-title {
		font-size: var(--text-base);
		font-weight: var(--font-bold);
		color: var(--text-primary);
	}

	.close-btn {
		padding: var(--space-2);
	}

	.drawer-body {
		flex: 1;
		overflow-y: auto;
		padding: var(--space-4);
		display: flex;
		flex-direction: column;
		gap: var(--space-5);
	}

	/* Weight indicator card */
	.weight-indicator {
		padding: var(--space-3);
	}

	.weight-header {
		display: flex;
		align-items: center;
		justify-content: space-between;
		font-size: var(--text-xs);
		margin-bottom: var(--space-2);
	}

	.weight-label { color: var(--text-muted); }

	.weight-value {
		font-family: var(--font-mono);
		font-weight: var(--font-semibold);
		color: var(--score-amber-text);

		&[data-valid="true"] { color: var(--score-good-text); }
	}

	.weight-track {
		height: 0.375rem;
		background-color: var(--surface-sunken);
		border-radius: var(--radius-full);
		overflow: hidden;
	}

	.weight-fill {
		height: 100%;
		border-radius: var(--radius-full);
		background-color: var(--score-amber);
		transition: width var(--duration-normal) var(--ease-out),
		            background-color var(--duration-fast);

		&[data-valid="true"] { background-color: var(--score-good); }
	}

	.weight-note {
		font-size: var(--text-xs);
		color: var(--score-amber-text);
		margin-top: var(--space-1);
	}

	/* Factor section */
	.factor-section {
		display: flex;
		flex-direction: column;
		gap: var(--space-3);
	}

	.factor-header {
		display: flex;
		align-items: center;
		gap: var(--space-3);
	}

	.factor-name {
		font-size: var(--text-sm);
		font-weight: var(--font-medium);
		color: var(--text-primary);
	}

	.factor-unit {
		font-size: var(--text-xs);
		color: var(--text-faint);
		margin-inline-start: auto;
	}

	/* Toggle switch — state driven by aria-checked */
	.toggle-switch {
		position: relative;
		display: inline-flex;
		align-items: center;
		height: 1.25rem;
		width: 2.25rem;
		flex-shrink: 0;
		border-radius: var(--radius-full);
		border: 2px solid transparent;
		background-color: var(--surface-sunken);
		transition: background-color var(--duration-fast);
		cursor: pointer;
		padding: 0;

		&[aria-checked="true"] {
			background-color: var(--brand);
		}

		& .thumb {
			display: inline-block;
			height: 1rem;
			width: 1rem;
			border-radius: var(--radius-full);
			background-color: #ffffff;
			box-shadow: 0 1px 3px rgb(0 0 0 / 0.3);
			transform: translateX(0);
			transition: transform var(--duration-fast) var(--ease-out);
		}

		&[aria-checked="true"] .thumb {
			transform: translateX(1rem);
		}
	}

	/* Factor controls */
	.factor-controls {
		padding-inline-start: var(--space-12);
		display: flex;
		flex-direction: column;
		gap: var(--space-2);
	}

	.weight-row {
		display: flex;
		align-items: center;
		gap: var(--space-3);
	}

	.weight-row-label {
		font-size: var(--text-xs);
		color: var(--text-muted);
		width: 3rem;
		flex-shrink: 0;
	}

	.weight-row-value {
		font-size: var(--text-xs);
		font-family: var(--font-mono);
		color: var(--text-secondary);
		width: 2rem;
		text-align: right;
		flex-shrink: 0;
	}

	.threshold-hint {
		font-size: var(--text-xs);
		color: var(--text-faint);
	}

	/* Divider */
	.divider {
		border: none;
		border-top: 1px solid var(--border-subtle);
	}

	/* Forecast placeholder */
	.forecast-placeholder {
		padding: var(--space-4);
		display: flex;
		flex-direction: column;
		gap: var(--space-2);
		opacity: 0.6;
	}

	.forecast-label-row {
		display: flex;
		align-items: center;
		gap: var(--space-2);
	}

	.forecast-label {
		font-size: var(--text-sm);
		font-weight: var(--font-medium);
		color: var(--text-muted);
	}

	.coming-soon {
		font-size: var(--text-xs);
		background-color: var(--surface-sunken);
		color: var(--text-muted);
		padding: var(--space-0-5) var(--space-2);
		border-radius: var(--radius-full);
	}

	.forecast-note {
		font-size: var(--text-xs);
		color: var(--text-faint);
	}

	/* Footer */
	.drawer-footer {
		display: flex;
		gap: var(--space-3);
		padding: var(--space-4);
		border-top: 1px solid var(--border-subtle);
		flex-shrink: 0;

		& > button {
			flex: 1;
			padding-block: var(--space-2);
		}
	}
</style>
