<script lang="ts">
	import { onMount } from 'svelte';
	import * as pdfjs from 'pdfjs-dist';
	import { Button } from '$lib/components/ui/button';
	import { ChevronLeft, ChevronRight, ZoomIn, ZoomOut, FileText } from 'lucide-svelte';
	import PDFUploader from './PDFUploader.svelte';
	import PDFPage from './PDFPage.svelte';

	// Configure PDF.js worker
	let pdfDocument: pdfjs.PDFDocumentProxy | null = $state(null);
	let currentPage = $state(1);
	let totalPages = $state(0);
	let scale = $state(1.5);
	let fileName = $state('');
	let isLoading = $state(false);

	onMount(() => {
		// Worker is configured via import
		pdfjs.GlobalWorkerOptions.workerSrc = new URL(
			'pdfjs-dist/build/pdf.worker.min.mjs',
			import.meta.url
		).toString();
	});

	async function handleFileSelect(event: CustomEvent<{ file: File }>) {
		const { file } = event.detail;
		fileName = file.name;
		isLoading = true;

		try {
			const arrayBuffer = await file.arrayBuffer();
			pdfDocument = await pdfjs.getDocument({ data: arrayBuffer }).promise;
			totalPages = pdfDocument.numPages;
			currentPage = 1;
		} catch (error) {
			console.error('Error loading PDF:', error);
			alert('Failed to load PDF. Please try again.');
		} finally {
			isLoading = false;
		}
	}

	function goToPreviousPage() {
		if (currentPage > 1) {
			currentPage--;
		}
	}

	function goToNextPage() {
		if (currentPage < totalPages) {
			currentPage++;
		}
	}

	function zoomIn() {
		scale = Math.min(scale + 0.25, 3);
	}

	function zoomOut() {
		scale = Math.max(scale - 0.25, 0.5);
	}
</script>

<div class="flex flex-col h-screen bg-background">
	<!-- Header -->
	<header class="bg-background border-b border-border px-4 py-3 flex items-center justify-between">
		<div class="flex items-center gap-4">
			<h1 class="text-lg font-semibold text-foreground">PDF Viewer</h1>
			{#if fileName}
				<span class="text-sm text-muted-foreground truncate max-w-xs">{fileName}</span>
			{/if}
		</div>
		{#if pdfDocument}
			<PDFUploader onFileSelect={handleFileSelect} variant="outline" size="sm" />
		{/if}
	</header>

	<!-- Main Content -->
	<main class="flex-1 flex flex-col overflow-hidden">
		{#if isLoading}
			<div class="flex-1 flex items-center justify-center">
				<div class="text-muted-foreground">Loading PDF...</div>
			</div>
		{:else if pdfDocument}
			<!-- Toolbar -->
			<div class="bg-background border-b border-border px-4 py-2 flex items-center justify-center gap-2">
				<Button
					onclick={goToPreviousPage}
					disabled={currentPage <= 1}
					variant="secondary"
					size="sm"
				>
					<ChevronLeft class="h-4 w-4" />
					Previous
				</Button>
				<span class="text-sm text-foreground min-w-[100px] text-center">
					Page {currentPage} of {totalPages}
				</span>
				<Button
					onclick={goToNextPage}
					disabled={currentPage >= totalPages}
					variant="secondary"
					size="sm"
				>
					Next
					<ChevronRight class="h-4 w-4" />
				</Button>
				<div class="w-px h-6 bg-border mx-2"></div>
				<Button
					onclick={zoomOut}
					disabled={scale <= 0.5}
					variant="ghost"
					size="icon"
				>
					<ZoomOut class="h-4 w-4" />
				</Button>
				<span class="text-sm text-foreground min-w-[50px] text-center">
					{Math.round(scale * 100)}%
				</span>
				<Button
					onclick={zoomIn}
					disabled={scale >= 3}
					variant="ghost"
					size="icon"
				>
					<ZoomIn class="h-4 w-4" />
				</Button>
			</div>

			<!-- PDF Viewport -->
			<div class="flex-1 overflow-auto bg-muted p-4">
				<div class="flex justify-center">
					<PDFPage {pdfDocument} pageNumber={currentPage} {scale} />
				</div>
			</div>
		{:else}
			<div class="flex-1 flex flex-col items-center justify-center">
				<div class="text-muted-foreground mb-4">
					<FileText class="h-16 w-16 mx-auto mb-4 opacity-50" />
					<p class="text-lg">No PDF loaded</p>
				</div>
				<PDFUploader onFileSelect={handleFileSelect} variant="default" size="default" />
			</div>
		{/if}
	</main>
</div>
