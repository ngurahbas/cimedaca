<script lang="ts">
	import { onMount, onDestroy } from 'svelte';
	import type { PDFDocumentProxy } from 'pdfjs-dist';

	let { 
		pdfDocument,
		currentPage,
		onPageSelect
	}: { 
		pdfDocument: PDFDocumentProxy;
		currentPage: number;
		onPageSelect: (pageNumber: number) => void;
	} = $props();

	interface ThumbnailItem {
		pageNumber: number;
		url: string | null;
		rendering: boolean;
	}

	let thumbnails: ThumbnailItem[] = $state([]);
	let containerRef: HTMLDivElement;
	let visibleRange = $state({ start: 1, end: 10 });
	const thumbnailScale = 0.2; // Small scale for thumbnails

	// Initialize thumbnails array
	$effect(() => {
		if (pdfDocument) {
			const totalPages = pdfDocument.numPages;
			thumbnails = Array.from({ length: totalPages }, (_, i) => ({
				pageNumber: i + 1,
				url: null,
				rendering: false
			}));
		}
	});

	// Render visible thumbnails
	async function renderThumbnail(pageNumber: number) {
		const index = pageNumber - 1;
		if (index < 0 || index >= thumbnails.length) return;
		if (thumbnails[index].url || thumbnails[index].rendering) return;

		thumbnails[index].rendering = true;

		try {
			const page = await pdfDocument.getPage(pageNumber);
			const viewport = page.getViewport({ scale: thumbnailScale });

			const canvas = document.createElement('canvas');
			canvas.width = viewport.width;
			canvas.height = viewport.height;
			const ctx = canvas.getContext('2d');
			
			if (ctx) {
				await page.render({
					canvasContext: ctx,
					viewport: viewport,
					canvas: canvas
				}).promise;
				
				thumbnails[index].url = canvas.toDataURL();
			}
		} catch (error) {
			console.error(`Error rendering thumbnail for page ${pageNumber}:`, error);
		} finally {
			thumbnails[index].rendering = false;
		}
	}

	// Update visible range based on scroll
	function updateVisibleRange() {
		if (!containerRef) return;
		
		const containerRect = containerRef.getBoundingClientRect();
		const thumbnailHeight = 120; // Approximate height of thumbnail + padding
		const scrollTop = containerRef.scrollTop;
		const containerHeight = containerRect.height;
		
		const startPage = Math.max(1, Math.floor(scrollTop / thumbnailHeight) - 2);
		const endPage = Math.min(
			thumbnails.length,
			Math.ceil((scrollTop + containerHeight) / thumbnailHeight) + 2
		);
		
		visibleRange = { start: startPage, end: endPage };
	}

	// Watch for scroll and render visible thumbnails
	function handleScroll() {
		updateVisibleRange();
	}

	// Render thumbnails when visible range changes
	$effect(() => {
		if (pdfDocument && thumbnails.length > 0) {
			for (let i = visibleRange.start; i <= visibleRange.end; i++) {
				renderThumbnail(i);
			}
		}
	});

	onMount(() => {
		updateVisibleRange();
	});

	function handlePageClick(pageNumber: number) {
		onPageSelect(pageNumber);
	}
</script>

<div 
	bind:this={containerRef}
	onscroll={handleScroll}
	class="h-full overflow-auto p-2 space-y-2"
>
	{#each thumbnails as thumbnail (thumbnail.pageNumber)}
		<button
			onclick={() => handlePageClick(thumbnail.pageNumber)}
			class="w-full p-2 rounded-lg border border-transparent transition-all
				{currentPage === thumbnail.pageNumber 
					? 'bg-primary/10 border-primary/30' 
					: 'hover:bg-muted hover:border-border'}
			"
			data-testid="thumbnail-page-{thumbnail.pageNumber}"
		>
			<div class="aspect-[3/4] bg-muted rounded flex items-center justify-center overflow-hidden">
				{#if thumbnail.url}
					<img 
						src={thumbnail.url} 
						alt="Page {thumbnail.pageNumber}"
						class="w-full h-full object-contain"
					/>
				{:else}
					<div class="text-xs text-muted-foreground">
						{#if thumbnail.rendering}
							Loading...
						{:else}
							Page {thumbnail.pageNumber}
						{/if}
					</div>
				{/if}
			</div>
			<div class="text-center text-xs text-muted-foreground mt-1">
				{thumbnail.pageNumber}
			</div>
		</button>
	{/each}
</div>
