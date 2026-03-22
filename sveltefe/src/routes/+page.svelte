<script lang="ts">
	import { browser } from '$app/environment';
	
	let PDFViewer: any = $state(null);
	
	$effect(() => {
		if (browser) {
			import('$lib/components/pdf-viewer/PDFViewer.svelte').then(module => {
				PDFViewer = module.default;
			});
		}
	});
</script>

{#if PDFViewer}
	<PDFViewer />
{:else}
	<div class="flex items-center justify-center h-screen">
		<div class="text-gray-500">Loading PDF Viewer...</div>
	</div>
{/if}
