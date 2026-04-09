import { writable } from 'svelte/store';
import type { Location } from '$lib/types';

const LOCATION_KEY = 'dronewindow_last_location';

function loadLastLocation(): Location | null {
	if (typeof localStorage === 'undefined') return null;
	try {
		const stored = localStorage.getItem(LOCATION_KEY);
		if (stored) return JSON.parse(stored) as Location;
	} catch {
		// ignore
	}
	return null;
}

function createLocationStore() {
	const { subscribe, set } = writable<Location | null>(loadLastLocation());

	return {
		subscribe,
		set(location: Location | null) {
			set(location);
			if (typeof localStorage !== 'undefined') {
				if (location) {
					localStorage.setItem(LOCATION_KEY, JSON.stringify(location));
				} else {
					localStorage.removeItem(LOCATION_KEY);
				}
			}
		},
		clear() {
			set(null);
			if (typeof localStorage !== 'undefined') {
				localStorage.removeItem(LOCATION_KEY);
			}
		}
	};
}

export const locationStore = createLocationStore();
