<script lang="ts">
	import { settingsStore } from '$lib/stores/settings';
	import type { ScoringSettings, FactorKey } from '$lib/types';
	import { FACTOR_LABELS, FACTOR_UNITS, DEFAULT_SCORING_SETTINGS } from '$lib/scoring/defaults';
	import { createEventDispatcher } from 'svelte';

	export let open = false;

	const dispatch = createEventDispatcher<{ close: void }>();

	// Local copy for editing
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
</script>

{#if open}
	<!-- Backdrop -->
	<div class="fixed inset-0 z-40 bg-black/60" on:click={close} role="presentation"></div>

	<!-- Drawer -->
	<div class="fixed inset-y-0 right-0 z-50 w-full max-w-sm bg-slate-900 border-l border-slate-700 overflow-y-auto animate-slide-up flex flex-col shadow-2xl">
		<div class="flex items-center justify-between p-4 border-b border-slate-800 flex-shrink-0">
			<h2 class="text-base font-bold text-white">Scoring Settings</h2>
			<button class="btn-ghost p-2" on:click={close} aria-label="Close settings">
				<svg class="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
					<path stroke-linecap="round" stroke-linejoin="round" d="M6 18L18 6M6 6l12 12" />
				</svg>
			</button>
		</div>

		<div class="flex-1 overflow-y-auto p-4 space-y-5">
			<!-- Weight total indicator -->
			<div class="card p-3">
				<div class="flex items-center justify-between text-xs mb-2">
					<span class="text-slate-400">Total enabled weight</span>
					<span class="{weightTotal === 100 ? 'text-green-400' : 'text-amber-400'} font-mono font-semibold">
						{weightTotal}%
					</span>
				</div>
				<div class="h-1.5 bg-slate-700 rounded-full overflow-hidden">
					<div
						class="h-full rounded-full transition-all {weightTotal === 100 ? 'bg-green-500' : 'bg-amber-500'}"
						style="width: {Math.min(100, weightTotal)}%"
					></div>
				</div>
				{#if weightTotal !== 100}
					<p class="text-xs text-amber-400 mt-1">
						Weights will be normalised to 100% automatically when scoring.
					</p>
				{/if}
			</div>

			<!-- Factors -->
			{#each factorOrder as key}
				{@const factor = localSettings[key]}
				<div class="space-y-3">
					<div class="flex items-center gap-3">
						<!-- Toggle -->
						<button
							class="relative inline-flex h-5 w-9 flex-shrink-0 rounded-full border-2 border-transparent transition-colors
								{factor.enabled ? 'bg-sky-500' : 'bg-slate-700'}"
							role="switch"
							aria-checked={factor.enabled}
							aria-label="Toggle {FACTOR_LABELS[key]}"
							on:click={() => { factor.enabled = !factor.enabled; localSettings = { ...localSettings }; }}
						>
							<span
								class="inline-block h-4 w-4 rounded-full bg-white shadow transform transition-transform
									{factor.enabled ? 'translate-x-4' : 'translate-x-0'}"
							></span>
						</button>
						<span class="text-sm font-medium text-white">{FACTOR_LABELS[key]}</span>
						<span class="text-xs text-slate-500 ml-auto">{FACTOR_UNITS[key]}</span>
					</div>

					{#if factor.enabled}
						<div class="pl-12 space-y-2">
							<!-- Weight slider -->
							<div class="flex items-center gap-3">
								<label for="weight-{key}" class="text-xs text-slate-400 w-12 flex-shrink-0">Weight</label>
								<input
									id="weight-{key}"
									type="range"
									min="0"
									max="100"
									step="5"
									bind:value={factor.weight}
									on:input={() => { localSettings = { ...localSettings }; }}
									class="flex-1 accent-sky-500"
								/>
								<span class="text-xs font-mono text-slate-300 w-8 text-right">{factor.weight}%</span>
							</div>

							<!-- Thresholds (simple display, not editable for now) -->
							{#if key !== 'goldenHour'}
								<div class="text-xs text-slate-600 space-y-0.5">
									{#if Array.isArray(factor.thresholds.ideal)}
										<p>Ideal: {factor.thresholds.ideal[0]}–{factor.thresholds.ideal[1]}{FACTOR_UNITS[key]}</p>
									{:else}
										<p>Ideal: {factor.thresholds.higherIsBetter ? '>' : '<'}{factor.thresholds.ideal}{FACTOR_UNITS[key]}</p>
									{/if}
								</div>
							{/if}
						</div>
					{/if}
				</div>
				{#if key !== 'goldenHour'}
					<div class="border-t border-slate-800"></div>
				{/if}
			{/each}

			<!-- Forecast range (disabled placeholder) -->
			<div class="card p-4 space-y-2 opacity-60">
				<div class="flex items-center gap-2">
					<span class="text-sm font-medium text-slate-400">Forecast Range</span>
					<span class="text-xs bg-slate-700 text-slate-400 px-2 py-0.5 rounded-full">Coming soon</span>
				</div>
				<input type="range" min="24" max="72" value="24" disabled class="w-full opacity-50 cursor-not-allowed" />
				<p class="text-xs text-slate-500">Currently locked to 24 hours</p>
			</div>
		</div>

		<!-- Actions -->
		<div class="flex gap-3 p-4 border-t border-slate-800 flex-shrink-0">
			<button class="btn-ghost flex-1 py-2" on:click={reset}>Reset defaults</button>
			<button class="btn-primary flex-1 py-2" on:click={save}>Save</button>
		</div>
	</div>
{/if}
