<script lang="ts">
	import type { HourScore, FactorKey } from '$lib/types';
	import { scoreColour, formatHour } from '$lib/scoring/calculator';
	import { FACTOR_LABELS, FACTOR_UNITS } from '$lib/scoring/defaults';

	export let hour: HourScore | null = null;

	function formatValue(key: FactorKey, value: number | string): string {
		if (typeof value === 'string') return value;
		if (key === 'visibility') {
			return value >= 1000 ? `${(value / 1000).toFixed(1)} km` : `${value} m`;
		}
		return `${value}${FACTOR_UNITS[key]}`;
	}

	/** Maps a score to a state string for use as a data-score attribute */
	function scoreState(score: number, isNogo: boolean): 'nogo' | 'good' | 'amber' | 'bad' {
		if (isNogo || score === 0) return 'nogo';
		if (score >= 70) return 'good';
		if (score >= 40) return 'amber';
		return 'bad';
	}

	const orderedFactors: FactorKey[] = [
		'windSpeed', 'windGusts', 'precipitationProbability',
		'visibility', 'cloudCover', 'temperature', 'goldenHour'
	];
</script>

{#if hour}
	<div class="hour-detail">
		<!-- Header -->
		<div class="header">
			<div>
				<h3 class="hour-label">{formatHour(hour.hour)}</h3>
				<p class="period">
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
			<div class="overall-score" data-score={scoreState(hour.overallScore, hour.isNogo)}>
				<span class="value">{hour.isNogo ? 'N/A' : hour.overallScore}</span>
				<span class="sublabel">{hour.isNogo ? 'No-go' : 'Overall score'}</span>
			</div>
		</div>

		<!-- No-go reasons -->
		{#if hour.nogoReasons.length > 0}
			<div class="nogo-reasons">
				<p class="section-label">No-fly reasons</p>
				{#each hour.nogoReasons as reason}
					<p class="reason">
						<svg class="reason-icon" fill="currentColor" viewBox="0 0 20 20" aria-hidden="true">
							<path fill-rule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-8-5a.75.75 0 01.75.75v4.5a.75.75 0 01-1.5 0v-4.5A.75.75 0 0110 5zm0 10a1 1 0 100-2 1 1 0 000 2z" clip-rule="evenodd" />
						</svg>
						{reason}
					</p>
				{/each}
			</div>
		{/if}

		<!-- Factor breakdown -->
		<div class="factors">
			<p class="section-label">Factor breakdown</p>
			{#each orderedFactors as key}
				{#if hour.factors[key]}
					{@const factor = hour.factors[key]!}
					<div class="factor-row">
						<span class="factor-name">{FACTOR_LABELS[key]}</span>
						<div class="bar-track">
							<div
								class="bar-fill {scoreColour(factor.score, factor.isNogo)}"
								style="width: {factor.isNogo ? 100 : factor.score}%"
							></div>
						</div>
						<span class="factor-value" data-nogo={factor.isNogo}>
							{formatValue(key, factor.rawValue)}
						</span>
						<span class="factor-score" data-score={scoreState(factor.score, factor.isNogo)}>
							{factor.isNogo ? '—' : factor.score}
						</span>
					</div>
				{/if}
			{/each}
		</div>

		<!-- Raw weather data -->
		<dl class="card weather-grid">
			<div class="weather-item">
				<dt>Wind</dt>
				<dd>{hour.weather.windSpeed} km/h</dd>
			</div>
			<div class="weather-item">
				<dt>Gusts</dt>
				<dd>{hour.weather.windGusts} km/h</dd>
			</div>
			<div class="weather-item">
				<dt>Rain prob.</dt>
				<dd>{hour.weather.precipitationProbability}%</dd>
			</div>
			<div class="weather-item">
				<dt>Precip.</dt>
				<dd>{hour.weather.precipitation} mm</dd>
			</div>
			<div class="weather-item">
				<dt>Visibility</dt>
				<dd>
					{hour.weather.visibility >= 1000
						? `${(hour.weather.visibility / 1000).toFixed(1)} km`
						: `${hour.weather.visibility} m`}
				</dd>
			</div>
			<div class="weather-item">
				<dt>Cloud</dt>
				<dd>{hour.weather.cloudCover}%</dd>
			</div>
			<div class="weather-item">
				<dt>Temp.</dt>
				<dd>{hour.weather.temperature}°C</dd>
			</div>
		</dl>
	</div>
{:else}
	<p class="empty-state">Select an hour on the timeline to see details</p>
{/if}

<style>
	.hour-detail {
		display: flex;
		flex-direction: column;
		gap: var(--space-4);
		animation: fade-in var(--duration-fast) var(--ease-out);
	}

	/* Header */
	.header {
		display: flex;
		align-items: center;
		justify-content: space-between;
	}

	.hour-label {
		font-size: var(--text-lg);
		font-weight: var(--font-bold);
		color: var(--text-primary);
	}

	.period {
		font-size: var(--text-xs);
		color: var(--text-muted);
	}

	/* Overall score widget */
	.overall-score {
		text-align: right;

		& .value {
			display: block;
			font-size: var(--text-3xl);
			font-weight: var(--font-black);
			line-height: var(--leading-none);
		}

		& .sublabel {
			display: block;
			font-size: var(--text-xs);
			color: var(--text-muted);
			margin-top: var(--space-0-5);
		}

		&[data-score="good"]  .value { color: var(--score-good-text); }
		&[data-score="amber"] .value { color: var(--score-amber-text); }
		&[data-score="bad"]   .value { color: var(--score-bad-text); }
		&[data-score="nogo"]  .value { color: var(--text-faint); }
	}

	/* No-go reasons */
	.nogo-reasons {
		border-radius: var(--radius-lg);
		background-color: color-mix(in srgb, var(--color-red-950) 50%, transparent);
		border: 1px solid var(--color-red-800);
		padding: var(--space-3);
		display: flex;
		flex-direction: column;
		gap: var(--space-1);
	}

	.section-label {
		font-size: var(--text-xs);
		font-weight: var(--font-semibold);
		text-transform: uppercase;
		letter-spacing: var(--tracking-wide);
		color: var(--text-faint);
		margin-bottom: var(--space-0-5);

		.nogo-reasons & {
			color: var(--color-red-400);
		}
	}

	.reason {
		display: flex;
		align-items: center;
		gap: var(--space-2);
		font-size: var(--text-xs);
		color: var(--color-red-300);
	}

	.reason-icon {
		width: 0.75rem;
		height: 0.75rem;
		flex-shrink: 0;
	}

	/* Factor breakdown */
	.factors {
		display: flex;
		flex-direction: column;
		gap: var(--space-2);
	}

	.factor-row {
		display: flex;
		align-items: center;
		gap: var(--space-3);
	}

	.factor-name {
		width: 7rem;
		flex-shrink: 0;
		font-size: var(--text-xs);
		color: var(--text-tertiary);
	}

	.bar-track {
		flex: 1;
		height: 0.5rem;
		background-color: var(--surface-sunken);
		border-radius: var(--radius-full);
		overflow: hidden;
	}

	.bar-fill {
		height: 100%;
		border-radius: var(--radius-full);
		transition: width var(--duration-slow) var(--ease-out);
	}

	.factor-value {
		width: 5rem;
		text-align: right;
		flex-shrink: 0;
		font-size: var(--text-xs);
		font-family: var(--font-mono);
		color: var(--text-secondary);

		&[data-nogo="true"] { color: var(--color-red-400); }
	}

	.factor-score {
		width: 3rem;
		text-align: right;
		flex-shrink: 0;
		font-size: var(--text-xs);

		&[data-score="good"]  { color: var(--score-good-text); }
		&[data-score="amber"] { color: var(--score-amber-text); }
		&[data-score="bad"]   { color: var(--score-bad-text); }
		&[data-score="nogo"]  { color: var(--text-faint); }
	}

	/* Weather grid */
	.weather-grid {
		padding: var(--space-3);
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: var(--space-2) var(--space-4);
		container-type: inline-size;
	}

	@container (max-width: 17rem) {
		.weather-grid {
			grid-template-columns: 1fr;
		}
	}

	.weather-item {
		display: flex;
		gap: var(--space-2);
		font-size: var(--text-xs);

		& dt { color: var(--text-faint); }
		& dd { font-family: var(--font-mono); color: var(--text-secondary); }
	}

	/* Empty state */
	.empty-state {
		text-align: center;
		color: var(--text-muted);
		padding-block: var(--space-8);
		font-size: var(--text-sm);
	}
</style>
