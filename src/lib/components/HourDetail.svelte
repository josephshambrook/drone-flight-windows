<script lang="ts">
	import type { HourScore, FactorKey } from '$lib/types';
	import { scoreColour, formatHour } from '$lib/scoring/calculator';
	import { FACTOR_LABELS, FACTOR_UNITS } from '$lib/scoring/defaults';

	export let hour: HourScore | null = null;

	function formatValue(key: FactorKey, value: number | string): string {
		if (typeof value === 'string') return value;
		const unit = FACTOR_UNITS[key];
		if (key === 'visibility') {
			return value >= 1000 ? `${(value / 1000).toFixed(1)} km` : `${value} m`;
		}
		return `${value}${unit}`;
	}

	function scoreLabel(score: number, isNogo: boolean): string {
		if (isNogo) return 'No-go';
		if (score >= 70) return 'Good';
		if (score >= 40) return 'Fair';
		return 'Poor';
	}

	const orderedFactors: FactorKey[] = [
		'windSpeed', 'windGusts', 'precipitationProbability',
		'visibility', 'cloudCover', 'temperature', 'goldenHour'
	];
</script>

{#if hour}
	<div class="space-y-4 animate-fade-in">
		<!-- Header -->
		<div class="flex items-center justify-between">
			<div>
				<h3 class="text-lg font-bold text-white">{formatHour(hour.hour)}</h3>
				<p class="text-xs text-slate-400">
					{#if hour.isGoldenHour}
						Golden hour
					{:else if hour.isBlueHour}
						Blue hour / civil twilight
					{:else if hour.isDaylight}
						Daylight
					{:else}
						Night
					{/if}
				</p>
			</div>
			<div class="text-right">
				<div class="text-3xl font-black {hour.isNogo ? 'text-slate-500' : hour.overallScore >= 70 ? 'text-green-400' : hour.overallScore >= 40 ? 'text-amber-400' : 'text-red-400'}">
					{#if hour.isNogo}
						N/A
					{:else}
						{hour.overallScore}
					{/if}
				</div>
				<div class="text-xs text-slate-400">{hour.isNogo ? 'No-go' : 'Overall score'}</div>
			</div>
		</div>

		<!-- No-go reasons -->
		{#if hour.nogoReasons.length > 0}
			<div class="rounded-lg bg-red-950/50 border border-red-800 p-3 space-y-1">
				<p class="text-xs font-semibold text-red-400 uppercase tracking-wide">No-fly reasons</p>
				{#each hour.nogoReasons as reason}
					<p class="text-xs text-red-300 flex items-center gap-2">
						<svg class="w-3 h-3 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
							<path fill-rule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-8-5a.75.75 0 01.75.75v4.5a.75.75 0 01-1.5 0v-4.5A.75.75 0 0110 5zm0 10a1 1 0 100-2 1 1 0 000 2z" clip-rule="evenodd" />
						</svg>
						{reason}
					</p>
				{/each}
			</div>
		{/if}

		<!-- Factor breakdown -->
		<div class="space-y-2">
			<p class="text-xs font-semibold text-slate-500 uppercase tracking-wide">Factor breakdown</p>
			{#each orderedFactors as key}
				{#if hour.factors[key]}
					{@const factor = hour.factors[key]!}
					<div class="flex items-center gap-3">
						<div class="w-28 flex-shrink-0">
							<p class="text-xs text-slate-400">{FACTOR_LABELS[key]}</p>
						</div>
						<div class="flex-1">
							<div class="h-2 bg-slate-700 rounded-full overflow-hidden">
								<div
									class="h-full rounded-full transition-all duration-500 {scoreColour(factor.score, factor.isNogo)}"
									style="width: {factor.isNogo ? 100 : factor.score}%"
								></div>
							</div>
						</div>
						<div class="w-20 text-right flex-shrink-0">
							<span class="text-xs font-mono {factor.isNogo ? 'text-red-400' : 'text-slate-300'}">
								{formatValue(key, factor.rawValue)}
							</span>
						</div>
						<div class="w-12 text-right flex-shrink-0">
							<span class="text-xs {factor.isNogo ? 'text-red-400' : factor.score >= 70 ? 'text-green-400' : factor.score >= 40 ? 'text-amber-400' : 'text-red-400'}">
								{factor.isNogo ? '—' : factor.score}
							</span>
						</div>
					</div>
				{/if}
			{/each}
		</div>

		<!-- Raw weather data -->
		<div class="card p-3 grid grid-cols-2 gap-x-4 gap-y-2 text-xs">
			<div>
				<span class="text-slate-500">Wind</span>
				<span class="text-slate-200 ml-2 font-mono">{hour.weather.windSpeed} km/h</span>
			</div>
			<div>
				<span class="text-slate-500">Gusts</span>
				<span class="text-slate-200 ml-2 font-mono">{hour.weather.windGusts} km/h</span>
			</div>
			<div>
				<span class="text-slate-500">Rain prob.</span>
				<span class="text-slate-200 ml-2 font-mono">{hour.weather.precipitationProbability}%</span>
			</div>
			<div>
				<span class="text-slate-500">Precip.</span>
				<span class="text-slate-200 ml-2 font-mono">{hour.weather.precipitation} mm</span>
			</div>
			<div>
				<span class="text-slate-500">Visibility</span>
				<span class="text-slate-200 ml-2 font-mono">
					{hour.weather.visibility >= 1000 ? `${(hour.weather.visibility / 1000).toFixed(1)} km` : `${hour.weather.visibility} m`}
				</span>
			</div>
			<div>
				<span class="text-slate-500">Cloud</span>
				<span class="text-slate-200 ml-2 font-mono">{hour.weather.cloudCover}%</span>
			</div>
			<div>
				<span class="text-slate-500">Temp.</span>
				<span class="text-slate-200 ml-2 font-mono">{hour.weather.temperature}°C</span>
			</div>
		</div>
	</div>
{:else}
	<div class="text-center text-slate-500 py-8 text-sm">
		Select an hour on the timeline to see details
	</div>
{/if}
