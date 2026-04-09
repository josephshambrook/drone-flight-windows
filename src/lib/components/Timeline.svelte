<script lang="ts">
	import type { HourScore } from '$lib/types';
	import { scoreColour, formatHour } from '$lib/scoring/calculator';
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
		const date = scores[0].time;
		const times = SunCalc.getTimes(date, lat, lng);
		return isNaN(times.sunrise.getTime()) ? null : times.sunrise.getHours();
	}

	function getSunsetHour(): number | null {
		if (!scores.length) return null;
		const date = scores[0].time;
		const times = SunCalc.getTimes(date, lat, lng);
		return isNaN(times.sunset.getTime()) ? null : times.sunset.getHours();
	}

	$: sunriseHour = getSunriseHour();
	$: sunsetHour = getSunsetHour();

	function scoreColourHex(score: number, isNogo: boolean): string {
		if (isNogo || score === 0) return '#374151';
		if (score >= SCORE_THRESHOLDS.good) return '#22c55e';
		if (score >= SCORE_THRESHOLDS.amber) return '#f59e0b';
		return '#ef4444';
	}

	function handleClick(hour: HourScore) {
		selectedHour = hour.hour === selectedHour ? null : hour.hour;
	}

	// Scroll best window into view on load
	$: if (bestWindow && scrollContainer) {
		setTimeout(() => {
			const idx = scores.findIndex((s) => s.hour === bestWindow!.startHour);
			if (idx >= 0) {
				const blockWidth = 52; // approx px
				scrollContainer.scrollLeft = Math.max(0, idx * blockWidth - 80);
			}
		}, 100);
	}
</script>

<div class="space-y-2">
	<!-- Best window summary -->
	{#if bestWindow}
		<div class="flex items-center gap-2 px-1">
			<div class="w-2 h-2 rounded-full bg-green-400 flex-shrink-0"></div>
			<p class="text-xs text-slate-300">
				Best window: <span class="font-semibold text-white">{formatHour(bestWindow.startHour)}–{formatHour(bestWindow.endHour + 1)}</span>
				<span class="text-green-400 ml-1">(Score: {bestWindow.score})</span>
			</p>
		</div>
	{/if}

	<!-- Sunrise/sunset info -->
	{#if sunriseHour !== null || sunsetHour !== null}
		<div class="flex items-center gap-4 px-1 text-xs text-slate-500">
			{#if sunriseHour !== null}
				<span>☀️ Sunrise ~{formatHour(sunriseHour)}</span>
			{/if}
			{#if sunsetHour !== null}
				<span>🌅 Sunset ~{formatHour(sunsetHour)}</span>
			{/if}
		</div>
	{/if}

	<!-- Timeline -->
	<div
		bind:this={scrollContainer}
		class="flex gap-1 overflow-x-auto pb-2 timeline-scroll"
	>
		{#each scores as hourScore (hourScore.hour)}
			{@const isSelected = selectedHour === hourScore.hour}
			{@const isBest = bestWindow && hourScore.hour >= bestWindow.startHour && hourScore.hour <= bestWindow.endHour}
			{@const isSunrise = sunriseHour === hourScore.hour}
			{@const isSunset = sunsetHour === hourScore.hour}
			<button
				class="relative flex-shrink-0 w-12 rounded-lg overflow-hidden transition-all duration-150
					{isSelected ? 'ring-2 ring-white ring-offset-2 ring-offset-slate-900 scale-105' : 'hover:scale-105'}
					{isBest && !isSelected ? 'ring-1 ring-green-400 ring-offset-1 ring-offset-slate-900' : ''}"
				on:click={() => handleClick(hourScore)}
				title="{formatHour(hourScore.hour)} — Score: {hourScore.isNogo ? 'No-go' : hourScore.overallScore}"
			>
				<!-- Colour bar -->
				<div
					class="h-16 w-full flex flex-col items-center justify-center gap-1"
					style="background-color: {scoreColourHex(hourScore.overallScore, hourScore.isNogo)}"
				>
					{#if isSunrise}
						<span class="text-base leading-none">🌅</span>
					{:else if isSunset}
						<span class="text-base leading-none">🌆</span>
					{:else if hourScore.isGoldenHour}
						<span class="text-base leading-none">✨</span>
					{:else if !hourScore.isDaylight && !hourScore.isBlueHour}
						<span class="text-base leading-none">🌙</span>
					{:else}
						<span class="text-sm font-bold text-white {hourScore.isNogo ? 'opacity-50' : ''}">
							{hourScore.isNogo ? '—' : hourScore.overallScore}
						</span>
					{/if}
				</div>

				<!-- Hour label -->
				<div class="bg-slate-900 text-center py-1">
					<span class="text-xs text-slate-400 font-mono">{String(hourScore.hour).padStart(2, '0')}</span>
				</div>

				<!-- Selected indicator -->
				{#if isSelected}
					<div class="absolute bottom-0 left-0 right-0 h-1 bg-white"></div>
				{/if}
			</button>
		{/each}

		{#if scores.length === 0}
			{#each Array(24) as _, i}
				<div class="flex-shrink-0 w-12 rounded-lg overflow-hidden">
					<div class="h-16 bg-slate-800 animate-pulse"></div>
					<div class="bg-slate-900 text-center py-1">
						<span class="text-xs text-slate-600 font-mono">{String(i).padStart(2, '0')}</span>
					</div>
				</div>
			{/each}
		{/if}
	</div>

	<!-- Legend -->
	<div class="flex items-center gap-3 px-1 text-xs text-slate-500">
		<span class="flex items-center gap-1">
			<span class="w-2 h-2 rounded-sm bg-green-500 inline-block"></span>Good (70+)
		</span>
		<span class="flex items-center gap-1">
			<span class="w-2 h-2 rounded-sm bg-amber-500 inline-block"></span>Fair (40–69)
		</span>
		<span class="flex items-center gap-1">
			<span class="w-2 h-2 rounded-sm bg-red-500 inline-block"></span>Poor (&lt;40)
		</span>
		<span class="flex items-center gap-1">
			<span class="w-2 h-2 rounded-sm bg-slate-700 inline-block"></span>No-go
		</span>
	</div>
</div>
