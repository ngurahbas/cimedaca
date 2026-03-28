<script lang="ts">
	import { onDestroy } from 'svelte';
	import type { PDFDocumentProxy, PDFPageProxy } from 'pdfjs-dist';
	import type { TextItem } from 'pdfjs-dist/types/src/display/api';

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
	let container: HTMLDivElement;
	let svgElement: SVGSVGElement;
	let currentRenderTask: { promise: Promise<void>; cancel: () => void } | null = null;
	
	// Text content for SVG rendering
	let textItems: Array<{
		text: string;
		x: number;
		y: number;
		width: number;
		height: number;
		fontSize: number;
		fontFamily: string;
		id: string;
	}> = $state([]);
	
	let pageWidth = $state(0);
	let pageHeight = $state(0);
	
	// Selection state
	let isSelecting = $state(false);
	let selectionStart = $state({ x: 0, y: 0 });
	let selectionRect = $state({ x: 0, y: 0, width: 0, height: 0 });
	let selectedTextItems = $state<Set<string>>(new Set());
	let selectedText = $state('');
	let showCopyNotification = $state(false);

	async function renderPage() {
		if (!canvas || !pdfDocument || !container) return;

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
			
			pageWidth = viewport.width;
			pageHeight = viewport.height;

			canvas.width = viewport.width;
			canvas.height = viewport.height;

			const ctx = canvas.getContext('2d');
			if (!ctx) return;

			// Clear canvas
			ctx.clearRect(0, 0, canvas.width, canvas.height);

			const renderContext = {
				canvasContext: ctx,
				viewport: viewport,
				canvas: canvas
			};

			currentRenderTask = page.render(renderContext);
			await currentRenderTask.promise;
			currentRenderTask = null;
			
			// Get text content for SVG layer
			const textContent = await page.getTextContent();
			
			// Transform text items to viewport coordinates
			textItems = textContent.items.map((item, index) => {
				const textItem = item as TextItem;
				const transform = textItem.transform;
				
				// Use viewport to convert PDF coordinates to viewport coordinates
				// PDF coordinates: (0,0) is bottom-left, viewport: (0,0) is top-left
				const [x, y] = viewport.convertToViewportPoint(transform[4], transform[5]);
				
				// Calculate font size from transform matrix
				const fontSize = Math.abs(transform[3]) * scale;
				
				// Width and height in viewport coordinates
				const width = textItem.width * scale;
				const height = fontSize * 1.2;
				
				return {
					text: textItem.str,
					x,
					y: y - height, // Adjust for text baseline
					width,
					height,
					fontSize,
					fontFamily: textItem.fontName || 'sans-serif',
					id: `text-${pageNumber}-${index}`
				};
			});
			

			
		} catch (error) {
			if (error instanceof Error && error.message?.includes('cancelled')) {
				return;
			}
			console.error('Error rendering page:', error);
		}
	}

	// Track previous props to avoid unnecessary re-renders
	let prevPdfDocument: PDFDocumentProxy | null = null;
	let prevPageNumber = 0;
	let prevScale = 0;
	
	// Reactively render when props change
	$effect(() => {
		if (pdfDocument && pageNumber && scale) {
			// Only render if props actually changed
			if (pdfDocument !== prevPdfDocument || 
			    pageNumber !== prevPageNumber || 
			    scale !== prevScale) {
				prevPdfDocument = pdfDocument;
				prevPageNumber = pageNumber;
				prevScale = scale;
				
				// Clear selection only when changing pages
				if (pageNumber !== prevPageNumber) {
					selectedTextItems.clear();
					selectedText = '';
				}
				renderPage();
			}
		}
	});

	onDestroy(() => {
		if (currentRenderTask) {
			currentRenderTask.cancel();
		}
	});

	// Mouse event handlers for selection
	function handleMouseDown(event: MouseEvent) {
		// Only left mouse button
		if (event.button !== 0) return;
		
		const rect = container.getBoundingClientRect();
		selectionStart = {
			x: event.clientX - rect.left,
			y: event.clientY - rect.top
		};
		isSelecting = true;
		selectedTextItems.clear();
		selectedText = '';
		updateSelectionRect(event.clientX - rect.left, event.clientY - rect.top);
	}

	function handleMouseMove(event: MouseEvent) {
		if (!isSelecting) return;
		
		const rect = container.getBoundingClientRect();
		const currentX = event.clientX - rect.left;
		const currentY = event.clientY - rect.top;
		
		updateSelectionRect(currentX, currentY);
		updateSelectedText();
	}

	function handleMouseUp() {
		if (!isSelecting) return;
		isSelecting = false;
		
		if (selectedText) {
			copyToClipboard();
		}
	}

	function updateSelectionRect(currentX: number, currentY: number) {
		const x = Math.min(selectionStart.x, currentX);
		const y = Math.min(selectionStart.y, currentY);
		const width = Math.abs(currentX - selectionStart.x);
		const height = Math.abs(currentY - selectionStart.y);
		
		selectionRect = { x, y, width, height };
	}

	function updateSelectedText() {
		const newSelectedItems = new Set<string>();
		let selectedTextContent: string[] = [];
		
		// Filter items that are within the selection rectangle
		textItems.forEach(item => {
			if (itemIntersectsSelection(item, selectionRect)) {
				newSelectedItems.add(item.id);
				selectedTextContent.push(item.text);
			}
		});
		
		selectedTextItems = newSelectedItems;
		selectedText = selectedTextContent.join(' ');
	}

	function itemIntersectsSelection(
		item: { x: number; y: number; width: number; height: number },
		selection: { x: number; y: number; width: number; height: number }
	): boolean {
		// Check if the item rectangle intersects with the selection rectangle
		const intersects = !(
			item.x > selection.x + selection.width ||
			item.x + item.width < selection.x ||
			item.y > selection.y + selection.height ||
			item.y + item.height < selection.y
		);
		
		return intersects;
	}



	async function copyToClipboard() {
		if (!selectedText) return;
		
		try {
			await navigator.clipboard.writeText(selectedText);
			showCopyNotification = true;
			setTimeout(() => {
				showCopyNotification = false;
			}, 2000);
		} catch (err) {
			console.error('Failed to copy text:', err);
		}
	}
</script>

<!-- svelte-ignore a11y_no_static_element_interactions -->
<div
	bind:this={container}
	class="relative select-none"
	style="width: {pageWidth}px; height: {pageHeight}px;"
	onmousedown={handleMouseDown}
	onmousemove={handleMouseMove}
	onmouseup={handleMouseUp}
	onmouseleave={handleMouseUp}
>
	<!-- Canvas layer for PDF rendering -->
	<canvas
		bind:this={canvas}
		class="shadow-lg bg-white absolute top-0 left-0"
		style="width: {pageWidth}px; height: {pageHeight}px;"
	></canvas>
	
	<!-- SVG text layer for selection -->
	<svg
		bind:this={svgElement}
		class="absolute top-0 left-0 pointer-events-none"
		width={pageWidth}
		height={pageHeight}
		viewBox="0 0 {pageWidth} {pageHeight}"
	>
		{#each textItems as item (item.id)}
			<text
				x={item.x}
				y={item.y + item.height}
				font-size={item.fontSize}
				font-family={item.fontFamily}
				fill={selectedTextItems.has(item.id) ? 'transparent' : 'transparent'}
				class="svg-text-item"
				data-id={item.id}
			>
				{item.text}
			</text>
		{/each}
	</svg>
	
	<!-- Selection rectangle overlay -->
	{#if isSelecting || selectionRect.width > 0}
		<div
			class="absolute pointer-events-none border-2 border-blue-500 bg-blue-500/20"
			style="
				left: {selectionRect.x}px;
				top: {selectionRect.y}px;
				width: {selectionRect.width}px;
				height: {selectionRect.height}px;
			"
		></div>
	{/if}
	
	<!-- Selected text highlight overlay -->
	<svg
		class="absolute top-0 left-0 pointer-events-none"
		width={pageWidth}
		height={pageHeight}
		viewBox="0 0 {pageWidth} {pageHeight}"
	>
		{#each textItems as item (item.id)}
			{#if selectedTextItems.has(item.id)}
				<rect
					x={item.x}
					y={item.y}
					width={item.width}
					height={item.height}
					fill="rgba(59, 130, 246, 0.3)"
					class="selection-highlight"
				/>
			{/if}
		{/each}
	</svg>
	
	<!-- Copy notification -->
	{#if showCopyNotification}
		<div class="absolute top-4 left-1/2 -translate-x-1/2 bg-green-600 text-white px-4 py-2 rounded-lg shadow-lg text-sm font-medium z-50">
			Copied to clipboard!
		</div>
	{/if}
</div>

<style>
	.svg-text-item {
		user-select: none;
	}
	
	.selection-highlight {
		pointer-events: none;
	}
</style>
