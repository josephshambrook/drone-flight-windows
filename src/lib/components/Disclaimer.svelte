<script lang="ts">
	import { disclaimerStore } from '$lib/stores/settings';

	let accepted = $disclaimerStore;

	function accept() {
		disclaimerStore.accept();
		accepted = true;
	}
</script>

{#if !accepted}
	<div class="backdrop" aria-modal="true" role="dialog" aria-labelledby="disclaimer-title">
		<div class="modal card">
			<div class="modal-header">
				<div class="icon-wrap" aria-hidden="true">
					<svg width="20" height="20" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
						<path stroke-linecap="round" stroke-linejoin="round" d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126zM12 15.75h.007v.008H12v-.008z" />
					</svg>
				</div>
				<h1 id="disclaimer-title">Important Safety Disclaimer</h1>
			</div>

			<div class="modal-body">
				<p>
					<strong>DroneWindow provides advisory information only.</strong>
					It is your legal responsibility to check all applicable restrictions before flying.
				</p>
				<p>This app <strong>does not cover</strong>:</p>
				<ul>
					<li>NOTAMs (Notices to Airmen)</li>
					<li>Temporary flight restrictions</li>
					<li>Local bylaws and byelaws</li>
					<li>Events-based restrictions</li>
					<li>Police or emergency service operations</li>
				</ul>
				<p>
					Always check the <strong>NATS Drone Assist app</strong> and
					<strong>CAA Drone Code</strong> before flying. You must hold a valid
					<strong>Operator ID</strong> and <strong>Flyer ID</strong> to fly legally in the UK.
				</p>
				<p class="warning-text">
					By continuing, you confirm you understand this app is advisory only and accept
					full responsibility for ensuring safe and legal flight operations.
				</p>
			</div>

			<div class="modal-actions">
				<div class="action-buttons">
					<button class="btn-primary" on:click={accept}>
						I understand — continue
					</button>
					<a href="/before-you-fly" class="btn-ghost">
						Learn the rules first
					</a>
				</div>
			</div>
		</div>
	</div>
{/if}

<style>
	.backdrop {
		position: fixed;
		inset: 0;
		z-index: var(--z-modal);
		background-color: color-mix(in srgb, #000 80%, transparent);
		display: flex;
		align-items: center;
		justify-content: center;
		padding: var(--space-4);
		animation: fade-in var(--duration-fast) var(--ease-out);
	}

	.modal {
		max-width: 32rem;
		width: 100%;
		padding: var(--space-6);
		display: flex;
		flex-direction: column;
		gap: var(--space-5);
		box-shadow: var(--shadow-2xl);
	}

	/* Header */
	.modal-header {
		display: flex;
		align-items: center;
		gap: var(--space-3);
	}

	.icon-wrap {
		flex-shrink: 0;
		width: 2.5rem;
		height: 2.5rem;
		border-radius: var(--radius-full);
		background-color: color-mix(in srgb, var(--color-amber-500) 20%, transparent);
		display: flex;
		align-items: center;
		justify-content: center;
		color: var(--color-amber-400);
	}

	h1 {
		font-size: var(--text-xl);
		font-weight: var(--font-bold);
		color: var(--text-primary);
	}

	/* Body */
	.modal-body {
		display: flex;
		flex-direction: column;
		gap: var(--space-3);
		font-size: var(--text-sm);
		color: var(--text-tertiary);
		line-height: var(--leading-relaxed);

		& strong { color: var(--text-primary); }

		& ul {
			list-style: disc;
			list-style-position: inside;
			padding-inline-start: var(--space-2);
			display: flex;
			flex-direction: column;
			gap: var(--space-1);
			color: var(--text-muted);
		}
	}

	.warning-text {
		color: var(--color-amber-400);
		font-weight: var(--font-medium);
	}

	/* Actions — container query for horizontal layout */
	.modal-actions {
		container-type: inline-size;
		container-name: modal-actions;
		padding-top: var(--space-2);
	}

	.action-buttons {
		display: flex;
		flex-direction: column;
		gap: var(--space-3);

		& > * {
			flex: 1;
			padding-block: var(--space-3);
			font-size: var(--text-base);
			text-align: center;
			justify-content: center;
		}
	}

	@container modal-actions (min-width: 28rem) {
		.action-buttons {
			flex-direction: row;
		}
	}
</style>
