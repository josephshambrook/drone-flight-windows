import { writable } from 'svelte/store';
import type { ScoringSettings } from '$lib/types';
import { DEFAULT_SCORING_SETTINGS } from '$lib/scoring/defaults';

const SETTINGS_KEY = 'dronewindow_settings';

function loadSettings(): ScoringSettings {
	if (typeof localStorage === 'undefined') return structuredClone(DEFAULT_SCORING_SETTINGS);
	try {
		const stored = localStorage.getItem(SETTINGS_KEY);
		if (stored) {
			const parsed = JSON.parse(stored) as ScoringSettings;
			// Merge with defaults to pick up any new factors
			return { ...DEFAULT_SCORING_SETTINGS, ...parsed };
		}
	} catch {
		// ignore
	}
	return structuredClone(DEFAULT_SCORING_SETTINGS);
}

function createSettingsStore() {
	const { subscribe, set, update } = writable<ScoringSettings>(loadSettings());

	return {
		subscribe,
		update,
		set(value: ScoringSettings) {
			set(value);
			if (typeof localStorage !== 'undefined') {
				localStorage.setItem(SETTINGS_KEY, JSON.stringify(value));
			}
		},
		reset() {
			const defaults = structuredClone(DEFAULT_SCORING_SETTINGS);
			set(defaults);
			if (typeof localStorage !== 'undefined') {
				localStorage.setItem(SETTINGS_KEY, JSON.stringify(defaults));
			}
		},
		save(value: ScoringSettings) {
			set(value);
			if (typeof localStorage !== 'undefined') {
				localStorage.setItem(SETTINGS_KEY, JSON.stringify(value));
			}
		}
	};
}

export const settingsStore = createSettingsStore();

// Disclaimer acceptance
const DISCLAIMER_KEY = 'dronewindow_disclaimer_v1';

function createDisclaimerStore() {
	const accepted = typeof localStorage !== 'undefined'
		? localStorage.getItem(DISCLAIMER_KEY) === 'true'
		: false;

	const { subscribe, set } = writable<boolean>(accepted);

	return {
		subscribe,
		accept() {
			set(true);
			if (typeof localStorage !== 'undefined') {
				localStorage.setItem(DISCLAIMER_KEY, 'true');
			}
		}
	};
}

export const disclaimerStore = createDisclaimerStore();
