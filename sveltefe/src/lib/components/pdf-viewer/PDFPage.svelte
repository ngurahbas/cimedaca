<script lang="ts">
	import { onMount, onDestroy } from 'svelte';
	import type { PDFDocumentProxy, PDFPageProxy } from 'pdfjs-dist';

	let {
		pdfDocument,
		pageNumber,
		scale
	}: {
		pdfDocument: PDFDocumentProxy;
		pageNumber: number;
		scale: number;
	} = $props();

	let canvas: HTMLCanvasElement;
	let currentRenderTask: { promise: Promise<void>; cancel: () => void } | null = null;

	async function renderPage() {
		if (!canvas || !pdfDocument) return;

		// Cancel any ongoing render task
		if (currentRenderTask) {
			currentRenderTask.cancel();
			try {
				await currentRenderTask.promise;
			} catch (e) {
				// Ignore cancellation errors
			}
		}

		try {
			const page: PDFPageProxy = await pdfDocument.getPage(pageNumber);
			const viewport = page.getViewport({ scale });

			canvas.width = viewport.width;
			canvas.height = viewport.height;

			const ctx = canvas.getContext('2d');
			if (!ctx) return;

			// Clear canvas
			ctx.clearRect(0, 0, canvas.width, canvas.height);

			const renderContext = {
				canvasContext: ctx,
				viewport: viewport
			};

			currentRenderTask = page.render(renderContext);
			await currentRenderTask.promise;
			currentRenderTask = null;
		} catch (error) {
			// Ignore cancellation errors
			if (error instanceof Error && error.message?.includes('cancelled')) {
				return;
			}
			console.error('Error rendering page:', error);
		}
	}

	// Reactively render when props change
	$effect(() => {
		if (pdfDocument && pageNumber && scale) {
			renderPage();
		}
	});

	onDestroy(() => {
		if (currentRenderTask) {
			currentRenderTask.cancel();
		}
	});
</script>

<canvas
	bind:this={canvas}
	class="shadow-lg bg-white"
	style="max-width: 100%; height: auto;"
></canvas>
