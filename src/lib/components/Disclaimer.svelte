<script lang="ts">
	import { disclaimerStore } from '$lib/stores/settings';

	let accepted = $disclaimerStore;

	function accept() {
		disclaimerStore.accept();
		accepted = true;
	}
</script>

{#if !accepted}
	<!-- Backdrop -->
	<div class="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4 animate-fade-in">
		<div class="card max-w-lg w-full p-6 space-y-5 shadow-2xl">
			<div class="flex items-center gap-3">
				<div class="flex-shrink-0 w-10 h-10 rounded-full bg-amber-500/20 flex items-center justify-center">
					<svg class="w-5 h-5 text-amber-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
						<path stroke-linecap="round" stroke-linejoin="round" d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126zM12 15.75h.007v.008H12v-.008z" />
					</svg>
				</div>
				<h1 class="text-xl font-bold text-white">Important Safety Disclaimer</h1>
			</div>

			<div class="space-y-3 text-sm text-slate-300 leading-relaxed">
				<p>
					<strong class="text-white">DroneWindow provides advisory information only.</strong>
					It is your legal responsibility to check all applicable restrictions before flying.
				</p>
				<p>
					This app <strong class="text-white">does not cover</strong>:
				</p>
				<ul class="list-disc list-inside space-y-1 text-slate-400 pl-2">
					<li>NOTAMs (Notices to Airmen)</li>
					<li>Temporary flight restrictions</li>
					<li>Local bylaws and byelaws</li>
					<li>Events-based restrictions</li>
					<li>Police or emergency service operations</li>
				</ul>
				<p>
					Always check the <strong class="text-white">NATS Drone Assist app</strong> and
					<strong class="text-white">CAA Drone Code</strong> before flying.
					You must hold a valid <strong class="text-white">Operator ID</strong> and
					<strong class="text-white">Flyer ID</strong> to fly legally in the UK.
				</p>
				<p class="text-amber-400 font-medium">
					By continuing, you confirm you understand this app is advisory only and accept
					full responsibility for ensuring safe and legal flight operations.
				</p>
			</div>

			<div class="flex flex-col sm:flex-row gap-3 pt-2">
				<button class="btn-primary flex-1 py-3 text-base" on:click={accept}>
					I understand — continue
				</button>
				<a
					href="/before-you-fly"
					class="btn-ghost flex-1 py-3 text-base text-center"
				>
					Learn the rules first
				</a>
			</div>
		</div>
	</div>
{/if}
