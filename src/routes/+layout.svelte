<script lang="ts">
	import '../app.css';
	import Disclaimer from '$lib/components/Disclaimer.svelte';
	import { page } from '$app/stores';

	$: isBeforeYouFly = $page.url.pathname === '/before-you-fly';
</script>

<svelte:head>
	<title>DroneWindow — Best Time to Fly</title>
</svelte:head>

<!-- Disclaimer modal (shown on every page until accepted) -->
<Disclaimer />

<!-- App shell -->
<div class="flex flex-col h-full bg-slate-950 text-white">
	<!-- Nav -->
	<header class="flex-shrink-0 h-12 flex items-center justify-between px-4 bg-slate-900 border-b border-slate-800 z-10">
		<a href="/" class="flex items-center gap-2 text-sm font-semibold text-white hover:text-sky-400 transition-colors">
			<svg class="w-5 h-5 text-sky-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.5">
				<path stroke-linecap="round" stroke-linejoin="round" d="M2.25 15a4.5 4.5 0 004.5 4.5H18a3.75 3.75 0 001.332-7.257 3 3 0 00-3.758-3.848 5.25 5.25 0 00-10.233 2.33A4.502 4.502 0 002.25 15z" />
			</svg>
			DroneWindow
		</a>

		<nav class="flex items-center gap-1">
			<a
				href="/before-you-fly"
				class="text-xs px-3 py-1.5 rounded-lg transition-colors {isBeforeYouFly ? 'bg-sky-600 text-white' : 'text-slate-400 hover:text-white hover:bg-slate-800'}"
			>
				Before You Fly
			</a>
		</nav>
	</header>

	<!-- Page content -->
	<main class="flex-1 overflow-hidden">
		<slot />
	</main>
</div>
