<script lang="ts">
	import '../app.css';
	import Disclaimer from '$lib/components/Disclaimer.svelte';
	import { page } from '$app/stores';

	$: isBeforeYouFly = $page.url.pathname === '/before-you-fly';
</script>

<svelte:head>
	<title>DroneWindow — Best Time to Fly</title>
</svelte:head>

<Disclaimer />

<div class="app-shell">
	<header class="app-nav">
		<a href="/" class="nav-brand">
			<svg class="nav-brand-icon" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.5" aria-hidden="true">
				<path stroke-linecap="round" stroke-linejoin="round" d="M2.25 15a4.5 4.5 0 004.5 4.5H18a3.75 3.75 0 001.332-7.257 3 3 0 00-3.758-3.848 5.25 5.25 0 00-10.233 2.33A4.502 4.502 0 002.25 15z" />
			</svg>
			DroneWindow
		</a>

		<nav class="nav-links">
			<a
				href="/before-you-fly"
				class="nav-link"
				aria-current={isBeforeYouFly ? 'page' : undefined}
			>
				Before You Fly
			</a>
		</nav>
	</header>

	<main class="app-main">
		<slot />
	</main>
</div>

<style>
	.app-shell {
		display: flex;
		flex-direction: column;
		height: 100%;
		background-color: var(--surface-base);
		color: var(--text-primary);
	}

	.app-nav {
		flex-shrink: 0;
		height: var(--nav-height);
		display: flex;
		align-items: center;
		justify-content: space-between;
		padding-inline: var(--space-4);
		background-color: var(--surface-raised);
		border-bottom: 1px solid var(--border-subtle);
		z-index: var(--z-above);
	}

	.nav-brand {
		display: flex;
		align-items: center;
		gap: var(--space-2);
		font-size: var(--text-sm);
		font-weight: var(--font-semibold);
		color: var(--text-primary);
		transition: color var(--duration-fast);

		&:hover { color: var(--brand-hover); }
	}

	.nav-brand-icon {
		width: 1.25rem;
		height: 1.25rem;
		color: var(--brand);
	}

	.nav-links {
		display: flex;
		align-items: center;
		gap: var(--space-1);
	}

	.nav-link {
		font-size: var(--text-xs);
		padding: var(--space-1-5) var(--space-3);
		border-radius: var(--radius-lg);
		color: var(--text-muted);
		transition:
			color var(--duration-fast),
			background-color var(--duration-fast);

		&:hover {
			color: var(--text-primary);
			background-color: var(--surface-overlay);
		}

		&[aria-current="page"] {
			background-color: var(--brand);
			color: #ffffff;
		}
	}

	.app-main {
		flex: 1;
		overflow: hidden;
	}
</style>
