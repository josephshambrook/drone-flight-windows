<script lang="ts">
	import { onMount } from 'svelte';
	import Map from '$lib/components/Map.svelte';
	import Timeline from '$lib/components/Timeline.svelte';
	import HourDetail from '$lib/components/HourDetail.svelte';
	import Settings from '$lib/components/Settings.svelte';
	import AirspaceWarning from '$lib/components/AirspaceWarning.svelte';
	import { locationStore } from '$lib/stores/location';
	import { settingsStore } from '$lib/stores/settings';
	import type { Location, ForecastResponse, AirspaceResponse } from '$lib/types';
	import { scoreHour, findBestWindow, formatHour } from '$lib/scoring/calculator';

	let mapComponent: Map;
	let pin: Location | null = $locationStore;
	let placeName = pin?.placeName ?? '';

	let sheetExpanded = false;

	let forecast: ForecastResponse | null = null;
	let forecastLoading = false;
	let forecastError: string | null = null;
	let selectedHour: number | null = null;

	let airspace: AirspaceResponse | null = null;
	let airspaceLoading = false;

	let settingsOpen = false;

	let coordInput = '';
	let coordError = '';
	let geoLoading = false;

	const OFFLINE_CACHE_KEY = 'dronewindow_last_forecast';

	function loadOfflineCache(): ForecastResponse | null {
		try {
			const stored = localStorage.getItem(OFFLINE_CACHE_KEY);
			if (stored) return JSON.parse(stored) as ForecastResponse;
		} catch { /* ignore */ }
		return null;
	}

	function saveOfflineCache(data: ForecastResponse) {
		try {
			localStorage.setItem(OFFLINE_CACHE_KEY, JSON.stringify(data));
		} catch { /* ignore */ }
	}

	async function fetchForecast(location: Location) {
		forecastLoading = true;
		forecastError = null;
		try {
			const res = await fetch(`/api/forecast?lat=${location.lat}&lng=${location.lng}`);
			if (!res.ok) throw new Error(`HTTP ${res.status}`);
			const data = await res.json() as ForecastResponse;

			data.scores = data.scores.map((s) =>
				scoreHour(s.weather, location.lat, location.lng, $settingsStore)
			);
			data.bestWindow = findBestWindow(data.scores);

			forecast = data;
			saveOfflineCache(data);
			sheetExpanded = true;
		} catch (e) {
			forecastError = e instanceof Error ? e.message : 'Failed to load forecast';
			const cached = loadOfflineCache();
			if (cached) {
				forecast = cached;
				forecastError = 'Using cached data (offline)';
			}
		} finally {
			forecastLoading = false;
		}
	}

	async function fetchAirspace(location: Location) {
		airspaceLoading = true;
		try {
			const res = await fetch(`/api/airspace?lat=${location.lat}&lng=${location.lng}&radius=10000`);
			if (res.ok) airspace = await res.json() as AirspaceResponse;
		} catch { /* silently fail */ }
		finally { airspaceLoading = false; }
	}

	async function fetchGeocode(location: Location): Promise<string> {
		try {
			const res = await fetch(`/api/geocode?lat=${location.lat}&lng=${location.lng}`);
			if (res.ok) {
				const data = await res.json() as { placeName: string };
				return data.placeName;
			}
		} catch { /* ignore */ }
		return `${location.lat.toFixed(4)}, ${location.lng.toFixed(4)}`;
	}

	async function onPinSet(event: CustomEvent<{ lat: number; lng: number }>) {
		const { lat, lng } = event.detail;
		placeName = 'Loading…';

		const location: Location = { lat, lng };
		pin = location;
		locationStore.set(location);

		const [name] = await Promise.all([
			fetchGeocode(location),
			fetchForecast(location),
			fetchAirspace(location)
		]);

		placeName = name;
		pin = { ...location, placeName: name };
		locationStore.set(pin);
	}

	function useMyLocation() {
		if (!navigator.geolocation) {
			alert('Geolocation is not supported by your browser.');
			return;
		}
		geoLoading = true;
		navigator.geolocation.getCurrentPosition(
			async (pos) => {
				const { latitude: lat, longitude: lng } = pos.coords;
				geoLoading = false;
				mapComponent?.flyTo({ lat, lng }, 14);
				await onPinSet(new CustomEvent('pinSet', { detail: { lat, lng } }));
			},
			(err) => {
				geoLoading = false;
				alert(`Could not get location: ${err.message}`);
			},
			{ enableHighAccuracy: true, timeout: 10000 }
		);
	}

	function parseCoords(input: string): { lat: number; lng: number } | null {
		const match = input.trim().match(/^(-?\d+(?:\.\d+)?)[,\s]+(-?\d+(?:\.\d+)?)$/);
		if (!match) return null;
		const lat = parseFloat(match[1]);
		const lng = parseFloat(match[2]);
		if (isNaN(lat) || isNaN(lng) || lat < -90 || lat > 90 || lng < -180 || lng > 180) return null;
		return { lat, lng };
	}

	async function submitCoords() {
		const parsed = parseCoords(coordInput);
		if (!parsed) {
			coordError = 'Enter coordinates as "lat, lng" (e.g. 51.5074, -0.1278)';
			return;
		}
		coordError = '';
		coordInput = '';
		mapComponent?.flyTo(parsed, 14);
		await onPinSet(new CustomEvent('pinSet', { detail: parsed }));
	}

	$: selectedHourData = forecast?.scores.find((s) => s.hour === selectedHour) ?? null;

	$: if (forecast && pin && $settingsStore) {
		forecast.scores = forecast.scores.map((s) =>
			scoreHour(s.weather, pin!.lat, pin!.lng, $settingsStore)
		);
		forecast.bestWindow = findBestWindow(forecast.scores);
	}

	onMount(() => {
		const cached = loadOfflineCache();
		if (cached && !pin) forecast = cached;
	});
</script>

<div class="page">
	<!-- Map fills the background -->
	<div class="map-layer">
		<Map
			bind:this={mapComponent}
			{pin}
			airspaceZones={airspace?.zones ?? []}
			on:pinSet={onPinSet}
		/>
	</div>

	<!-- Top controls overlay -->
	<div class="controls-overlay">
		<div class="controls-row">
			<!-- Coordinate input -->
			<div class="coord-wrap">
				<input
					type="text"
					class="coord-input"
					bind:value={coordInput}
					placeholder="Lat, Lng — or tap the map"
					on:keydown={(e) => e.key === 'Enter' && submitCoords()}
				/>
				{#if coordInput}
					<button class="btn-primary go-btn" on:click={submitCoords}>Go</button>
				{/if}
			</div>

			<!-- Geolocation -->
			<button
				class="icon-btn"
				on:click={useMyLocation}
				disabled={geoLoading}
				title="Use my location"
				aria-label="Use my location"
			>
				{#if geoLoading}
					<svg class="spinner" fill="none" viewBox="0 0 24 24" aria-hidden="true">
						<circle cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4" style="opacity:0.25"/>
						<path fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" style="opacity:0.75"/>
					</svg>
				{:else}
					<svg fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.5" aria-hidden="true">
						<path stroke-linecap="round" stroke-linejoin="round" d="M15 10.5a3 3 0 11-6 0 3 3 0 016 0z" />
						<path stroke-linecap="round" stroke-linejoin="round" d="M19.5 10.5c0 7.142-7.5 11.25-7.5 11.25S4.5 17.642 4.5 10.5a7.5 7.5 0 1115 0z" />
					</svg>
				{/if}
			</button>

			<!-- Settings -->
			<button
				class="icon-btn"
				on:click={() => (settingsOpen = true)}
				title="Scoring settings"
				aria-label="Open settings"
			>
				<svg fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.5" aria-hidden="true">
					<path stroke-linecap="round" stroke-linejoin="round" d="M10.343 3.94c.09-.542.56-.94 1.11-.94h1.093c.55 0 1.02.398 1.11.94l.149.894c.07.424.384.764.78.93.398.164.855.142 1.205-.108l.737-.527a1.125 1.125 0 011.45.12l.773.774c.39.389.44 1.002.12 1.45l-.527.737c-.25.35-.272.806-.107 1.204.165.397.505.71.93.78l.893.15c.543.09.94.56.94 1.109v1.094c0 .55-.397 1.02-.94 1.11l-.893.149c-.425.07-.765.383-.93.78-.165.398-.143.854.107 1.204l.527.738c.32.447.269 1.06-.12 1.45l-.774.773a1.125 1.125 0 01-1.449.12l-.738-.527c-.35-.25-.806-.272-1.203-.107-.397.165-.71.505-.781.929l-.149.894c-.09.542-.56.94-1.11.94h-1.094c-.55 0-1.019-.398-1.11-.94l-.148-.894c-.071-.424-.384-.764-.781-.93-.398-.164-.854-.142-1.204.108l-.738.527c-.447.32-1.06.269-1.45-.12l-.773-.774a1.125 1.125 0 01-.12-1.45l.527-.737c.25-.35.273-.806.108-1.204-.165-.397-.505-.71-.93-.78l-.894-.15c-.542-.09-.94-.56-.94-1.109v-1.094c0-.55.398-1.02.94-1.11l.894-.149c.424-.07.765-.383.93-.78.165-.398.143-.854-.107-1.204l-.527-.738a1.125 1.125 0 01.12-1.45l.773-.773a1.125 1.125 0 011.45-.12l.737.527c.35.25.807.272 1.204.107.397-.165.71-.505.78-.929l.15-.894z" />
					<path stroke-linecap="round" stroke-linejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
				</svg>
			</button>
		</div>

		{#if coordError}
			<p class="coord-error">{coordError}</p>
		{/if}
	</div>

	<!-- Bottom sheet -->
	<div class="bottom-sheet" data-expanded={sheetExpanded}>
		<button
			class="sheet-handle-btn"
			on:click={() => (sheetExpanded = !sheetExpanded)}
			aria-label="{sheetExpanded ? 'Collapse' : 'Expand'} panel"
		>
			<div class="drag-handle"></div>
		</button>

		<div class="sheet-body">
			{#if !pin}
				<div class="empty-state">
					<svg class="empty-icon" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1" aria-hidden="true">
						<path stroke-linecap="round" stroke-linejoin="round" d="M15 10.5a3 3 0 11-6 0 3 3 0 016 0z" />
						<path stroke-linecap="round" stroke-linejoin="round" d="M19.5 10.5c0 7.142-7.5 11.25-7.5 11.25S4.5 17.642 4.5 10.5a7.5 7.5 0 1115 0z" />
					</svg>
					<p class="empty-primary">Tap the map to select a location</p>
					<p class="empty-secondary">or use the "Use my location" button above</p>
				</div>
			{:else}
				<div class="content-stack">
					<!-- Location header -->
					<div class="location-header">
						<div class="location-text">
							<h2 class="location-name">{placeName || 'Selected location'}</h2>
							<p class="location-coords">{pin.lat.toFixed(5)}, {pin.lng.toFixed(5)}</p>
						</div>
						{#if forecastLoading}
							<svg class="loading-spinner" fill="none" viewBox="0 0 24 24" aria-label="Loading forecast">
								<circle cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4" style="opacity:0.25"/>
								<path fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" style="opacity:0.75"/>
							</svg>
						{/if}
					</div>

					<!-- Airspace warning -->
					<AirspaceWarning {airspace} loading={airspaceLoading} />

					{#if forecastError}
						<div class="error-banner">{forecastError}</div>
					{/if}

					{#if forecast}
						<!-- Best window card -->
						{#if forecast.bestWindow}
							<div class="card best-window-card">
								<div class="best-window-icon" aria-hidden="true">
									<svg fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
										<path stroke-linecap="round" stroke-linejoin="round" d="M2.25 15a4.5 4.5 0 004.5 4.5H18a3.75 3.75 0 001.332-7.257 3 3 0 00-3.758-3.848 5.25 5.25 0 00-10.233 2.33A4.502 4.502 0 002.25 15z" />
									</svg>
								</div>
								<div class="best-window-text">
									<p class="best-window-label">Best time to fly today</p>
									<p class="best-window-time">
										{formatHour(forecast.bestWindow.startHour)}–{formatHour(forecast.bestWindow.endHour + 1)}
									</p>
								</div>
								<div class="best-window-score">
									<span class="score-value">{forecast.bestWindow.score}</span>
									<span class="score-label">score</span>
								</div>
							</div>
						{/if}

						<!-- Timeline -->
						<Timeline
							scores={forecast.scores}
							bind:selectedHour
							bestWindow={forecast.bestWindow}
							lat={pin.lat}
							lng={pin.lng}
						/>

						<!-- Hour detail -->
						{#if selectedHour !== null}
							<div class="card hour-detail-card">
								<HourDetail hour={selectedHourData} />
							</div>
						{/if}

						<p class="generated-at">
							Forecast generated {new Date(forecast.generatedAt).toLocaleTimeString()}
						</p>
					{:else if forecastLoading}
						<div class="skeleton-stack">
							<div class="skeleton"></div>
							<div class="skeleton"></div>
							<div class="skeleton"></div>
						</div>
					{/if}
				</div>
			{/if}
		</div>
	</div>
</div>

<Settings bind:open={settingsOpen} />

<style>
	/* Page layout — map fills screen, controls and sheet overlay it */
	.page {
		position: relative;
		height: 100%;
		display: flex;
		flex-direction: column;
	}

	.map-layer {
		position: absolute;
		inset: 0;
	}

	/* Top controls */
	.controls-overlay {
		position: relative;
		z-index: var(--z-above);
		padding: var(--space-3);
		display: flex;
		flex-direction: column;
		gap: var(--space-2);
		pointer-events: none;
	}

	.controls-row {
		display: flex;
		gap: var(--space-2);
		pointer-events: auto;
	}

	.coord-wrap {
		flex: 1;
		display: flex;
		gap: var(--space-1);
	}

	.coord-input {
		flex: 1;
		background-color: color-mix(in srgb, var(--surface-raised) 90%, transparent);
		backdrop-filter: blur(8px);
		-webkit-backdrop-filter: blur(8px);
		border: 1px solid var(--border-default);
		border-radius: var(--radius-lg);
		padding: var(--space-2) var(--space-3);
		font-size: var(--text-sm);
		color: var(--text-primary);

		&::placeholder { color: var(--text-faint); }

		&:focus {
			outline: none;
			box-shadow:
				0 0 0 var(--ring-offset) var(--ring-offset-color),
				0 0 0 calc(var(--ring-offset) + var(--ring-width)) var(--brand-focus);
		}
	}

	.go-btn {
		padding: var(--space-2) var(--space-3);
		font-size: var(--text-xs);
	}

	.icon-btn {
		background-color: color-mix(in srgb, var(--surface-raised) 90%, transparent);
		backdrop-filter: blur(8px);
		-webkit-backdrop-filter: blur(8px);
		border: 1px solid var(--border-default);
		border-radius: var(--radius-lg);
		padding: var(--space-2);
		color: var(--text-muted);
		flex-shrink: 0;
		transition: color var(--duration-fast), background-color var(--duration-fast);
		display: flex;
		align-items: center;
		justify-content: center;

		& svg { width: 1.25rem; height: 1.25rem; }

		&:hover {
			color: var(--text-primary);
			background-color: var(--surface-overlay);
		}

		&:disabled { opacity: 0.5; cursor: not-allowed; }
	}

	.spinner {
		width: 1.25rem;
		height: 1.25rem;
		animation: spin 1s linear infinite;
	}

	.coord-error {
		pointer-events: auto;
		font-size: var(--text-xs);
		color: var(--color-red-400);
		background-color: color-mix(in srgb, var(--surface-raised) 90%, transparent);
		backdrop-filter: blur(8px);
		-webkit-backdrop-filter: blur(8px);
		border-radius: var(--radius-lg);
		padding: var(--space-2) var(--space-3);
	}

	/* Bottom sheet */
	.bottom-sheet {
		position: relative;
		z-index: var(--z-above);
		margin-top: auto;
		background-color: var(--sheet-bg);
		backdrop-filter: blur(12px);
		-webkit-backdrop-filter: blur(12px);
		border-top: 1px solid var(--border-subtle);
		border-radius: var(--radius-2xl) var(--radius-2xl) 0 0;
		transition: max-height var(--duration-normal) var(--ease-out);
		pointer-events: auto;
		max-height: var(--sheet-max-collapsed);
		overflow: hidden;

		&[data-expanded="true"] {
			max-height: var(--sheet-max-expanded);
		}
	}

	.sheet-handle-btn {
		width: 100%;
		padding-top: var(--space-3);
		padding-bottom: var(--space-2);
		display: flex;
		flex-direction: column;
		align-items: center;
	}

	.sheet-body {
		padding-inline: var(--space-4);
		padding-bottom: var(--space-4);
		overflow-y: auto;
		max-height: calc(var(--sheet-max-expanded) - 2.5rem);
	}

	/* Empty state */
	.empty-state {
		text-align: center;
		padding-block: var(--space-6);
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: var(--space-2);
	}

	.empty-icon {
		width: 2rem;
		height: 2rem;
		color: var(--text-faint);
	}

	.empty-primary  { font-size: var(--text-sm); color: var(--text-muted); }
	.empty-secondary { font-size: var(--text-xs); color: var(--text-faint); }

	/* Content stack */
	.content-stack {
		display: flex;
		flex-direction: column;
		gap: var(--space-4);
	}

	/* Location header */
	.location-header {
		display: flex;
		align-items: flex-start;
		justify-content: space-between;
		gap: var(--space-3);
	}

	.location-text { min-width: 0; }

	.location-name {
		font-size: var(--text-sm);
		font-weight: var(--font-semibold);
		color: var(--text-primary);
		white-space: nowrap;
		overflow: hidden;
		text-overflow: ellipsis;
	}

	.location-coords {
		font-size: var(--text-xs);
		font-family: var(--font-mono);
		color: var(--text-faint);
		margin-top: var(--space-0-5);
	}

	.loading-spinner {
		width: 1rem;
		height: 1rem;
		color: var(--brand);
		flex-shrink: 0;
		margin-top: var(--space-1);
		animation: spin 1s linear infinite;
	}

	/* Error banner */
	.error-banner {
		border-radius: var(--radius-lg);
		background-color: color-mix(in srgb, var(--color-amber-950, #1c1400) 50%, transparent);
		border: 1px solid color-mix(in srgb, var(--color-amber-500) 50%, transparent);
		padding: var(--space-3);
		font-size: var(--text-xs);
		color: var(--color-amber-400);
	}

	/* Best window card */
	.best-window-card {
		padding: var(--space-4);
		display: flex;
		align-items: center;
		gap: var(--space-4);
	}

	.best-window-icon {
		width: 2.5rem;
		height: 2.5rem;
		border-radius: var(--radius-full);
		background-color: color-mix(in srgb, var(--score-good) 20%, transparent);
		display: flex;
		align-items: center;
		justify-content: center;
		flex-shrink: 0;
		color: var(--score-good-text);

		& svg { width: 1.25rem; height: 1.25rem; }
	}

	.best-window-text { flex: 1; min-width: 0; }

	.best-window-label {
		font-size: var(--text-xs);
		color: var(--text-muted);
	}

	.best-window-time {
		font-size: var(--text-sm);
		font-weight: var(--font-bold);
		color: var(--text-primary);
	}

	.best-window-score {
		text-align: right;
		flex-shrink: 0;
	}

	.score-value {
		display: block;
		font-size: var(--text-2xl);
		font-weight: var(--font-black);
		color: var(--score-good-text);
		line-height: var(--leading-none);
	}

	.score-label {
		display: block;
		font-size: var(--text-xs);
		color: var(--text-faint);
		margin-top: var(--space-0-5);
	}

	/* Hour detail card */
	.hour-detail-card { padding: var(--space-4); }

	/* Generated at */
	.generated-at {
		font-size: var(--text-xs);
		color: var(--text-faint);
		text-align: center;
		padding-bottom: var(--space-2);
	}

	/* Skeleton */
	.skeleton-stack {
		display: flex;
		flex-direction: column;
		gap: var(--space-2);
	}

	.skeleton {
		height: 2.5rem;
		background-color: var(--surface-overlay);
		border-radius: var(--radius-lg);
		animation: pulse 2s cubic-bezier(0.4, 0, 0.6, 1) infinite;
	}
</style>
