<script lang="ts">
	import { onMount, onDestroy, createEventDispatcher } from 'svelte';
	import type { LatLng, AirspaceZone } from '$lib/types';
	import { ZONE_COLOURS } from '$lib/constants/colours';

	export let center: LatLng = { lat: 54.5, lng: -3.0 }; // UK centre
	export let zoom = 6;
	export let pin: LatLng | null = null;
	export let airspaceZones: AirspaceZone[] = [];

	const dispatch = createEventDispatcher<{ pinSet: LatLng }>();

	let mapEl: HTMLElement;
	let map: import('leaflet').Map;
	let marker: import('leaflet').Marker | null = null;
	let airspaceLayers: import('leaflet').Layer[] = [];

	onMount(async () => {
		// Dynamically import leaflet (client-side only)
		const L = (await import('leaflet')).default;

		// Fix default icon paths (Vite/SvelteKit build issue)
		delete (L.Icon.Default.prototype as Record<string, unknown>)._getIconUrl;
		L.Icon.Default.mergeOptions({
			iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
			iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
			shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png'
		});

		map = L.map(mapEl, {
			center: [center.lat, center.lng],
			zoom,
			zoomControl: true,
			attributionControl: true
		});

		// OpenStreetMap tiles
		L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
			attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
			maxZoom: 19
		}).addTo(map);

		// Set pin if provided
		if (pin) {
			setMarker(L, pin);
		}

		// Render airspace if provided
		if (airspaceZones.length > 0) {
			renderAirspace(L, airspaceZones);
		}

		// Click to set pin
		map.on('click', (e: import('leaflet').LeafletMouseEvent) => {
			const latlng: LatLng = { lat: e.latlng.lat, lng: e.latlng.lng };
			setMarker(L, latlng);
			dispatch('pinSet', latlng);
		});

		// If we have a saved pin, fly to it
		if (pin) {
			map.setView([pin.lat, pin.lng], Math.max(zoom, 12));
		}
	});

	onDestroy(() => {
		map?.remove();
	});

	async function setMarker(L: typeof import('leaflet'), latlng: LatLng) {
		if (marker) {
			marker.setLatLng([latlng.lat, latlng.lng]);
		} else {
			marker = L.marker([latlng.lat, latlng.lng], {
				draggable: true
			}).addTo(map);

			marker.on('dragend', () => {
				const pos = marker!.getLatLng();
				dispatch('pinSet', { lat: pos.lat, lng: pos.lng });
			});
		}
	}

	async function renderAirspace(L: typeof import('leaflet'), zones: AirspaceZone[]) {
		// Remove existing layers
		for (const layer of airspaceLayers) {
			map.removeLayer(layer);
		}
		airspaceLayers = [];

		for (const zone of zones) {
			const style = getZoneStyle(zone.type);
			try {
				const layer = L.geoJSON(
					{
						type: 'Feature',
						properties: { name: zone.name, type: zone.type },
						geometry: zone.geometry as GeoJSON.Geometry
					},
					{
						style: () => style,
						onEachFeature: (feature, layer) => {
							layer.bindPopup(`
								<strong>${zone.name}</strong><br/>
								${zone.type.toUpperCase()}<br/>
								${zone.lowerLimit} – ${zone.upperLimit}
							`);
						}
					}
				).addTo(map);
				airspaceLayers.push(layer);
			} catch {
				// Skip invalid geometries
			}
		}
	}

	function getZoneStyle(type: string): import('leaflet').PathOptions {
		// Colours sourced from src/lib/constants/colours.ts — keep in sync with tokens.css
		switch (type) {
			case 'frz':
				return { color: ZONE_COLOURS.frz, weight: 2, fillColor: ZONE_COLOURS.frz, fillOpacity: 0.15 };
			case 'controlled':
				return { color: ZONE_COLOURS.controlled, weight: 1.5, fillColor: ZONE_COLOURS.controlled, fillOpacity: 0.12 };
			case 'danger':
				return { color: ZONE_COLOURS.danger, weight: 1.5, fillColor: ZONE_COLOURS.danger, fillOpacity: 0.1 };
			default:
				return { color: ZONE_COLOURS.default, weight: 1, fillColor: ZONE_COLOURS.default, fillOpacity: 0.1 };
		}
	}

	// Reactive: update pin when prop changes
	$: if (map && pin) {
		import('leaflet').then(({ default: L }) => setMarker(L, pin!));
		map.setView([pin.lat, pin.lng], Math.max(map.getZoom(), 12));
	}

	// Reactive: update airspace layers when zones change
	$: if (map && airspaceZones) {
		import('leaflet').then(({ default: L }) => renderAirspace(L, airspaceZones));
	}

	export function flyTo(latlng: LatLng, zoomLevel = 13) {
		map?.flyTo([latlng.lat, latlng.lng], zoomLevel, { duration: 1.2 });
	}
</script>

<div bind:this={mapEl} class="map-container"></div>

<style>
	.map-container {
		width: 100%;
		height: 100%;
	}
</style>
