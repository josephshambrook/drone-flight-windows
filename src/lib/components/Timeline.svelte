<script lang="ts">
	import type { HourScore } from '$lib/types';
	import { formatHour } from '$lib/scoring/calculator';
	import { SCORE_THRESHOLDS } from '$lib/scoring/defaults';
	import SunCalc from 'suncalc';

	export let scores: HourScore[] = [];
	export let selectedHour: number | null = null;
	export let bestWindow: { startHour: number; endHour: number; score: number } | null = null;
	export let lat: number = 51.5;
	export let lng: number = -0.1;

	let scrollContainer: HTMLElement;

	function getSunriseHour(): number | null {
		if (!scores.length) return null;
		const times = SunCalc.getTimes(scores[0].time, lat, lng);
		return isNaN(times.sunrise.getTime()) ? null : times.sunrise.getHours();
	}

	function getSunsetHour(): number | null {
		if (!scores.length) return null;
		const times = SunCalc.getTimes(scores[0].time, lat, lng);
		return isNaN(times.sunset.getTime()) ? null : times.sunset.getHours();
	}

	$: sunriseHour = getSunriseHour();
	$: sunsetHour  = getSunsetHour();

	/** Returns a CSS custom property reference so the token is the single source of truth. */
	function scoreColourHex(score: number, isNogo: boolean): string {
		if (isNogo || score === 0) return 'var(--score-nogo)';
		if (score >= SCORE_THRESHOLDS.good)  return 'var(--score-good)';
		if (score >= SCORE_THRESHOLDS.amber) return 'var(--score-amber)';
		return 'var(--score-bad)';
	}

	function handleClick(hour: HourScore) {
		selectedHour = hour.hour === selectedHour ? null : hour.hour;
	}

	$: if (bestWindow && scrollContainer) {
		setTimeout(() => {
			const idx = scores.findIndex((s) => s.hour === bestWindow!.startHour);
			if (idx >= 0) {
				scrollContainer.scrollLeft = Math.max(0, idx * 52 - 80);
			}
		}, 100);
	}
</script>

<div class="timeline-wrapper">
	<!-- Best window summary -->
	{#if bestWindow}
		<div class="best-window">
			<span class="dot" aria-hidden="true"></span>
			<p>
				Best window:
				<span class="time">{formatHour(bestWindow.startHour)}–{formatHour(bestWindow.endHour + 1)}</span>
				<span class="score">(Score: {bestWindow.score})</span>
			</p>
		</div>
	{/if}

	<!-- Sunrise/sunset info -->
	{#if sunriseHour !== null || sunsetHour !== null}
		<div class="sun-info">
			{#if sunriseHour !== null}<span>☀️ Sunrise ~{formatHour(sunriseHour)}</span>{/if}
			{#if sunsetHour !== null}<span>🌅 Sunset ~{formatHour(sunsetHour)}</span>{/if}
		</div>
	{/if}

	<!-- Timeline track -->
	<div bind:this={scrollContainer} class="track timeline-scroll">
		{#each scores as hourScore (hourScore.hour)}
			{@const isSelected = selectedHour === hourScore.hour}
			{@const isBest = bestWindow && hourScore.hour >= bestWindow.startHour && hourScore.hour <= bestWindow.endHour}

			<button
				class="hour-btn"
				data-selected={isSelected}
				data-best={isBest && !isSelected}
				on:click={() => handleClick(hourScore)}
				title="{formatHour(hourScore.hour)} — Score: {hourScore.isNogo ? 'No-go' : hourScore.overallScore}"
			>
				<div class="bar" style="background-color: {scoreColourHex(hourScore.overallScore, hourScore.isNogo)}">
					{#if hourScore.hour === sunriseHour}
						<span class="icon">🌅</span>
					{:else if hourScore.hour === sunsetHour}
						<span class="icon">🌆</span>
					{:else if hourScore.isGoldenHour}
						<span class="icon">✨</span>
					{:else if !hourScore.isDaylight && !hourScore.isBlueHour}
						<span class="icon">🌙</span>
					{:else}
						<span class="score-num" data-nogo={hourScore.isNogo}>
							{hourScore.isNogo ? '—' : hourScore.overallScore}
						</span>
					{/if}
				</div>
				<div class="label">
					<span>{String(hourScore.hour).padStart(2, '0')}</span>
				</div>
				{#if isSelected}
					<div class="selected-bar" aria-hidden="true"></div>
				{/if}
			</button>
		{/each}

		<!-- Skeleton loading blocks -->
		{#if scores.length === 0}
			{#each Array(24) as _, i}
				<div class="hour-skeleton">
					<div class="skeleton-bar"></div>
					<div class="label faint"><span>{String(i).padStart(2, '0')}</span></div>
				</div>
			{/each}
		{/if}
	</div>

	<!-- Legend -->
	<div class="legend">
		<span class="legend-item"><span class="swatch good"></span>Good (70+)</span>
		<span class="legend-item"><span class="swatch amber"></span>Fair (40–69)</span>
		<span class="legend-item"><span class="swatch bad"></span>Poor (&lt;40)</span>
		<span class="legend-item"><span class="swatch nogo"></span>No-go</span>
	</div>
</div>

<style>
	.timeline-wrapper {
		display: flex;
		flex-direction: column;
		gap: var(--space-2);
	}

	/* Best window row */
	.best-window {
		display: flex;
		align-items: center;
		gap: var(--space-2);
		padding-inline: var(--space-1);
		font-size: var(--text-xs);
		color: var(--text-secondary);

		& .dot {
			width: 0.5rem;
			height: 0.5rem;
			border-radius: var(--radius-full);
			background-color: var(--score-good-text);
			flex-shrink: 0;
		}

		& .time  { font-weight: var(--font-semibold); color: var(--text-primary); }
		& .score { color: var(--score-good-text); margin-inline-start: var(--space-1); }
	}

	/* Sun times row */
	.sun-info {
		display: flex;
		align-items: center;
		gap: var(--space-4);
		padding-inline: var(--space-1);
		font-size: var(--text-xs);
		color: var(--text-faint);
	}

	/* Scrollable track */
	.track {
		display: flex;
		gap: var(--space-1);
		overflow-x: auto;
		padding-bottom: var(--space-2);
	}

	/* Hour button */
	.hour-btn {
		position: relative;
		flex-shrink: 0;
		width: var(--timeline-block-w);
		border-radius: var(--radius-lg);
		overflow: hidden;
		transition: transform var(--duration-fast) var(--ease-out);
		padding: 0;

		&:hover { transform: scale(1.05); }

		&[data-selected="true"] {
			outline: 2px solid #ffffff;
			outline-offset: 2px;
			transform: scale(1.05);
		}

		&[data-best="true"] {
			outline: 1px solid var(--score-good-text);
			outline-offset: 1px;
		}
	}

	/* Colour bar — background-color set via inline style */
	.bar {
		height: var(--timeline-bar-h);
		width: 100%;
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		gap: var(--space-1);
	}

	.icon {
		font-size: var(--text-base);
		line-height: var(--leading-none);
	}

	.score-num {
		font-size: var(--text-sm);
		font-weight: var(--font-bold);
		color: #ffffff;

		&[data-nogo="true"] { opacity: 0.5; }
	}

	/* Hour label strip */
	.label {
		background-color: var(--surface-base);
		text-align: center;
		padding-block: var(--space-1);

		& span {
			font-size: var(--text-xs);
			color: var(--text-tertiary);
			font-family: var(--font-mono);
		}
	}

	.label.faint span { color: var(--text-faint); }

	/* Selected indicator line */
	.selected-bar {
		position: absolute;
		bottom: 0;
		left: 0;
		right: 0;
		height: var(--space-1);
		background-color: #ffffff;
	}

	/* Skeleton */
	.hour-skeleton {
		flex-shrink: 0;
		width: var(--timeline-block-w);
		border-radius: var(--radius-lg);
		overflow: hidden;

		& .skeleton-bar {
			height: var(--timeline-bar-h);
			background-color: var(--surface-overlay);
			animation: pulse 2s cubic-bezier(0.4, 0, 0.6, 1) infinite;
		}
	}

	/* Legend */
	.legend {
		display: flex;
		align-items: center;
		gap: var(--space-3);
		padding-inline: var(--space-1);
		font-size: var(--text-xs);
		color: var(--text-faint);
	}

	.legend-item {
		display: flex;
		align-items: center;
		gap: var(--space-1);
	}

	.swatch {
		width: 0.5rem;
		height: 0.5rem;
		border-radius: var(--radius-sm);
		display: inline-block;

		&.good  { background-color: var(--score-good); }
		&.amber { background-color: var(--score-amber); }
		&.bad   { background-color: var(--score-bad); }
		&.nogo  { background-color: var(--surface-sunken); }
	}
</style>
