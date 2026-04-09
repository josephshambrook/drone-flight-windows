<script lang="ts">
	import { onMount } from 'svelte';
	import Map from '$lib/components/Map.svelte';
	import Timeline from '$lib/components/Timeline.svelte';
	import HourDetail from '$lib/components/HourDetail.svelte';
	import Settings from '$lib/components/Settings.svelte';
	import AirspaceWarning from '$lib/components/AirspaceWarning.svelte';
	import { locationStore } from '$lib/stores/location';
	import { settingsStore } from '$lib/stores/settings';
	import type { Location, ForecastResponse, AirspaceResponse, HourScore } from '$lib/types';
	import { scoreHour, findBestWindow, formatHour } from '$lib/scoring/calculator';

	let mapComponent: Map;
	let pin: Location | null = $locationStore;
	let placeName = pin?.placeName ?? '';

	// Bottom sheet state
	let sheetExpanded = false;

	// Forecast state
	let forecast: ForecastResponse | null = null;
	let forecastLoading = false;
	let forecastError: string | null = null;
	let selectedHour: number | null = null;

	// Airspace state
	let airspace: AirspaceResponse | null = null;
	let airspaceLoading = false;

	// Settings
	let settingsOpen = false;

	// Manual coord input
	let coordInput = '';
	let coordError = '';

	// Geolocation
	let geoLoading = false;

	// Offline cache key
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

			// Re-apply current settings client-side for immediate feedback
			data.scores = data.scores.map((s) =>
				scoreHour(s.weather, location.lat, location.lng, $settingsStore)
			);
			data.bestWindow = findBestWindow(data.scores);

			forecast = data;
			saveOfflineCache(data);
			sheetExpanded = true;
		} catch (e) {
			forecastError = e instanceof Error ? e.message : 'Failed to load forecast';
			// Try offline cache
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
			if (res.ok) {
				airspace = await res.json() as AirspaceResponse;
			}
		} catch {
			// Silently fail - airspace is advisory
		} finally {
			airspaceLoading = false;
		}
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

		// Fetch place name, forecast, and airspace concurrently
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
		const trimmed = input.trim();
		// Try "lat, lng" format
		const match = trimmed.match(/^(-?\d+(?:\.\d+)?)[,\s]+(-?\d+(?:\.\d+)?)$/);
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

	// Re-score when settings change
	$: if (forecast && pin && $settingsStore) {
		forecast.scores = forecast.scores.map((s) =>
			scoreHour(s.weather, pin!.lat, pin!.lng, $settingsStore)
		);
		forecast.bestWindow = findBestWindow(forecast.scores);
	}

	onMount(() => {
		// Load offline cache on mount
		const cached = loadOfflineCache();
		if (cached && !pin) {
			forecast = cached;
		}
	});
</script>

<div class="relative h-full flex flex-col">
	<!-- Map (full screen background) -->
	<div class="absolute inset-0">
		<Map
			bind:this={mapComponent}
			{pin}
			airspaceZones={airspace?.zones ?? []}
			on:pinSet={onPinSet}
		/>
	</div>

	<!-- Top controls overlay -->
	<div class="relative z-10 p-3 flex flex-col gap-2 pointer-events-none">
		<!-- Coord input + controls row -->
		<div class="flex gap-2 pointer-events-auto">
			<!-- Coordinate input -->
			<div class="flex-1 flex gap-1">
				<input
					type="text"
					bind:value={coordInput}
					placeholder="Lat, Lng — or tap the map"
					class="flex-1 bg-slate-900/90 backdrop-blur border border-slate-700 rounded-lg px-3 py-2 text-sm text-white placeholder-slate-500 focus:outline-none focus:ring-1 focus:ring-sky-500"
					on:keydown={(e) => e.key === 'Enter' && submitCoords()}
				/>
				{#if coordInput}
					<button class="btn-primary py-2 px-3 text-xs" on:click={submitCoords}>Go</button>
				{/if}
			</div>

			<!-- Geolocation -->
			<button
				class="bg-slate-900/90 backdrop-blur border border-slate-700 rounded-lg p-2 text-slate-400 hover:text-white hover:bg-slate-800 transition-colors flex-shrink-0"
				on:click={useMyLocation}
				disabled={geoLoading}
				title="Use my location"
				aria-label="Use my location"
			>
				{#if geoLoading}
					<svg class="w-5 h-5 animate-spin" fill="none" viewBox="0 0 24 24">
						<circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"/>
						<path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/>
					</svg>
				{:else}
					<svg class="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.5">
						<path stroke-linecap="round" stroke-linejoin="round" d="M15 10.5a3 3 0 11-6 0 3 3 0 016 0z" />
						<path stroke-linecap="round" stroke-linejoin="round" d="M19.5 10.5c0 7.142-7.5 11.25-7.5 11.25S4.5 17.642 4.5 10.5a7.5 7.5 0 1115 0z" />
					</svg>
				{/if}
			</button>

			<!-- Settings -->
			<button
				class="bg-slate-900/90 backdrop-blur border border-slate-700 rounded-lg p-2 text-slate-400 hover:text-white hover:bg-slate-800 transition-colors flex-shrink-0"
				on:click={() => (settingsOpen = true)}
				title="Scoring settings"
				aria-label="Open settings"
			>
				<svg class="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.5">
					<path stroke-linecap="round" stroke-linejoin="round" d="M10.343 3.94c.09-.542.56-.94 1.11-.94h1.093c.55 0 1.02.398 1.11.94l.149.894c.07.424.384.764.78.93.398.164.855.142 1.205-.108l.737-.527a1.125 1.125 0 011.45.12l.773.774c.39.389.44 1.002.12 1.45l-.527.737c-.25.35-.272.806-.107 1.204.165.397.505.71.93.78l.893.15c.543.09.94.56.94 1.109v1.094c0 .55-.397 1.02-.94 1.11l-.893.149c-.425.07-.765.383-.93.78-.165.398-.143.854.107 1.204l.527.738c.32.447.269 1.06-.12 1.45l-.774.773a1.125 1.125 0 01-1.449.12l-.738-.527c-.35-.25-.806-.272-1.203-.107-.397.165-.71.505-.781.929l-.149.894c-.09.542-.56.94-1.11.94h-1.094c-.55 0-1.019-.398-1.11-.94l-.148-.894c-.071-.424-.384-.764-.781-.93-.398-.164-.854-.142-1.204.108l-.738.527c-.447.32-1.06.269-1.45-.12l-.773-.774a1.125 1.125 0 01-.12-1.45l.527-.737c.25-.35.273-.806.108-1.204-.165-.397-.505-.71-.93-.78l-.894-.15c-.542-.09-.94-.56-.94-1.109v-1.094c0-.55.398-1.02.94-1.11l.894-.149c.424-.07.765-.383.93-.78.165-.398.143-.854-.107-1.204l-.527-.738a1.125 1.125 0 01.12-1.45l.773-.773a1.125 1.125 0 011.45-.12l.737.527c.35.25.807.272 1.204.107.397-.165.71-.505.78-.929l.15-.894z" />
					<path stroke-linecap="round" stroke-linejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
				</svg>
			</button>
		</div>

		{#if coordError}
			<p class="text-xs text-red-400 bg-slate-900/90 backdrop-blur rounded-lg px-3 py-2 pointer-events-auto">
				{coordError}
			</p>
		{/if}
	</div>

	<!-- Bottom sheet -->
	<div
		class="relative z-10 mt-auto bg-slate-900/95 backdrop-blur-md border-t border-slate-800 rounded-t-2xl transition-all duration-300 pointer-events-auto
			{sheetExpanded ? 'max-h-[70vh]' : 'max-h-40'}"
	>
		<!-- Drag handle / expand toggle -->
		<button
			class="w-full pt-3 pb-2 flex flex-col items-center gap-1"
			on:click={() => (sheetExpanded = !sheetExpanded)}
			aria-label="{sheetExpanded ? 'Collapse' : 'Expand'} panel"
		>
			<div class="drag-handle"></div>
		</button>

		<div class="px-4 pb-4 overflow-y-auto" style="max-height: calc(70vh - 2.5rem)">
			{#if !pin}
				<!-- Empty state -->
				<div class="text-center py-6 space-y-2">
					<svg class="w-8 h-8 text-slate-600 mx-auto" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1">
						<path stroke-linecap="round" stroke-linejoin="round" d="M15 10.5a3 3 0 11-6 0 3 3 0 016 0z" />
						<path stroke-linecap="round" stroke-linejoin="round" d="M19.5 10.5c0 7.142-7.5 11.25-7.5 11.25S4.5 17.642 4.5 10.5a7.5 7.5 0 1115 0z" />
					</svg>
					<p class="text-sm text-slate-400">Tap the map to select a location</p>
					<p class="text-xs text-slate-600">or use the "Use my location" button above</p>
				</div>
			{:else}
				<div class="space-y-4">
					<!-- Location header -->
					<div class="flex items-start justify-between gap-3">
						<div class="min-w-0">
							<h2 class="text-sm font-semibold text-white truncate">
								{placeName || 'Selected location'}
							</h2>
							<p class="text-xs text-slate-500 font-mono">
								{pin.lat.toFixed(5)}, {pin.lng.toFixed(5)}
							</p>
						</div>
						{#if forecastLoading}
							<svg class="w-4 h-4 text-sky-400 animate-spin flex-shrink-0 mt-1" fill="none" viewBox="0 0 24 24">
								<circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"/>
								<path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/>
							</svg>
						{/if}
					</div>

					<!-- Airspace warning -->
					<AirspaceWarning {airspace} loading={airspaceLoading} />

					{#if forecastError}
						<div class="rounded-lg bg-amber-950/50 border border-amber-800 p-3 text-xs text-amber-400">
							{forecastError}
						</div>
					{/if}

					{#if forecast}
						<!-- Best window summary card -->
						{#if forecast.bestWindow}
							<div class="card p-4 flex items-center gap-4">
								<div class="w-10 h-10 rounded-full bg-green-500/20 flex items-center justify-center flex-shrink-0">
									<svg class="w-5 h-5 text-green-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
										<path stroke-linecap="round" stroke-linejoin="round" d="M2.25 15a4.5 4.5 0 004.5 4.5H18a3.75 3.75 0 001.332-7.257 3 3 0 00-3.758-3.848 5.25 5.25 0 00-10.233 2.33A4.502 4.502 0 002.25 15z" />
									</svg>
								</div>
								<div class="flex-1 min-w-0">
									<p class="text-xs text-slate-400">Best time to fly today</p>
									<p class="text-sm font-bold text-white">
										{formatHour(forecast.bestWindow.startHour)}–{formatHour(forecast.bestWindow.endHour + 1)}
									</p>
								</div>
								<div class="text-right flex-shrink-0">
									<div class="text-2xl font-black text-green-400">{forecast.bestWindow.score}</div>
									<div class="text-xs text-slate-500">score</div>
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
							<div class="card p-4">
								<HourDetail hour={selectedHourData} />
							</div>
						{/if}

						<!-- Generated at -->
						<p class="text-xs text-slate-600 text-center pb-2">
							Forecast generated {new Date(forecast.generatedAt).toLocaleTimeString()}
						</p>
					{:else if forecastLoading}
						<div class="space-y-2">
							{#each Array(3) as _}
								<div class="h-10 bg-slate-800 rounded-lg animate-pulse"></div>
							{/each}
						</div>
					{/if}
				</div>
			{/if}
		</div>
	</div>
</div>

<!-- Settings drawer -->
<Settings bind:open={settingsOpen} />
