<script lang="ts">
	import { onMount, onDestroy } from 'svelte';
	import type { PDFDocumentProxy, PDFPageProxy } from 'pdfjs-dist';
	import { TextLayer } from 'pdfjs-dist';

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
	let textLayerDiv: HTMLDivElement;
	let pageDiv: HTMLDivElement;
	let viewerDiv: HTMLDivElement;
	let currentRenderTask: { promise: Promise<void>; cancel: () => void } | null = null;
	let currentTextLayer: TextLayer | null = null;

	async function renderPage() {
		if (!canvas || !pdfDocument || !textLayerDiv || !pageDiv || !viewerDiv) return;

		// Cancel any ongoing render task
		if (currentRenderTask) {
			currentRenderTask.cancel();
			try {
				await currentRenderTask.promise;
			} catch (e) {
				// Ignore cancellation errors
			}
		}

		// Cancel any ongoing text layer
		if (currentTextLayer) {
			currentTextLayer.cancel();
			currentTextLayer = null;
		}

		try {
			const page: PDFPageProxy = await pdfDocument.getPage(pageNumber);
			const viewport = page.getViewport({ scale });

			// Update scale factor for text layer sizing
			viewerDiv.style.setProperty('--scale-factor', String(scale));

			canvas.width = viewport.width;
			canvas.height = viewport.height;

			const ctx = canvas.getContext('2d');
			if (!ctx) return;

			// Clear canvas
			ctx.clearRect(0, 0, canvas.width, canvas.height);

			currentRenderTask = page.render({
				canvasContext: ctx,
				canvas,
				viewport
			});
			await currentRenderTask.promise;
			currentRenderTask = null;

			// Set page container dimensions to match viewport
			pageDiv.style.width = `${viewport.width}px`;
			pageDiv.style.height = `${viewport.height}px`;

			// Clear previous text layer content
			textLayerDiv.innerHTML = '';

			// Render text layer for text selection
			const textContentSource = await page.getTextContent();
			currentTextLayer = new TextLayer({
				textContentSource,
				container: textLayerDiv,
				viewport
			});
			await currentTextLayer.render();
		} catch (error) {
			// Ignore cancellation errors
			if (error instanceof Error && (error.message?.includes('cancelled') || error.name === 'AbortException')) {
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
		if (currentTextLayer) {
			currentTextLayer.cancel();
		}
	});
</script>

<div class="pdfViewer" bind:this={viewerDiv}>
	<div class="page" bind:this={pageDiv}>
		<div class="canvasWrapper">
			<canvas bind:this={canvas}></canvas>
		</div>
		<div bind:this={textLayerDiv} class="textLayer"></div>
	</div>
</div>
