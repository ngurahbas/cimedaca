<script lang="ts">
	import { onMount } from 'svelte';
	import * as pdfjs from 'pdfjs-dist';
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

<div class="flex flex-col h-screen bg-gray-50">
	<!-- Header -->
	<header class="bg-white border-b border-gray-200 px-4 py-3 flex items-center justify-between">
		<div class="flex items-center gap-4">
			<h1 class="text-lg font-semibold text-gray-900">PDF Viewer</h1>
			{#if fileName}
				<span class="text-sm text-gray-500 truncate max-w-xs">{fileName}</span>
			{/if}
		</div>
		{#if pdfDocument}
			<PDFUploader onFileSelect={handleFileSelect} />
		{/if}
	</header>

	<!-- Main Content -->
	<main class="flex-1 flex flex-col overflow-hidden">
		{#if isLoading}
			<div class="flex-1 flex items-center justify-center">
				<div class="text-gray-500">Loading PDF...</div>
			</div>
		{:else if pdfDocument}
			<!-- Toolbar -->
			<div class="bg-white border-b border-gray-200 px-4 py-2 flex items-center justify-center gap-4">
				<button
					onclick={goToPreviousPage}
					disabled={currentPage <= 1}
					class="px-3 py-1 text-sm bg-gray-100 hover:bg-gray-200 disabled:opacity-50 disabled:cursor-not-allowed rounded"
				>
					Previous
				</button>
				<span class="text-sm text-gray-700">
					Page {currentPage} of {totalPages}
				</span>
				<button
					onclick={goToNextPage}
					disabled={currentPage >= totalPages}
					class="px-3 py-1 text-sm bg-gray-100 hover:bg-gray-200 disabled:opacity-50 disabled:cursor-not-allowed rounded"
				>
					Next
				</button>
				<div class="w-px h-6 bg-gray-300 mx-2"></div>
				<button
					onclick={zoomOut}
					disabled={scale <= 0.5}
					class="px-3 py-1 text-sm bg-gray-100 hover:bg-gray-200 disabled:opacity-50 disabled:cursor-not-allowed rounded"
				>
					-
				</button>
				<span class="text-sm text-gray-700 min-w-[60px] text-center">
					{Math.round(scale * 100)}%
				</span>
				<button
					onclick={zoomIn}
					disabled={scale >= 3}
					class="px-3 py-1 text-sm bg-gray-100 hover:bg-gray-200 disabled:opacity-50 disabled:cursor-not-allowed rounded"
				>
					+
				</button>
			</div>

			<!-- PDF Viewport -->
			<div class="flex-1 overflow-auto bg-gray-100 p-4">
				<div class="flex justify-center">
					<PDFPage {pdfDocument} pageNumber={currentPage} {scale} />
				</div>
			</div>
		{:else}
			<div class="flex-1 flex flex-col items-center justify-center">
				<div class="text-gray-400 mb-4">
					<svg xmlns="http://www.w3.org/2000/svg" class="h-16 w-16 mx-auto mb-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
						<path stroke-linecap="round" stroke-linejoin="round" stroke-width={1.5} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
					</svg>
					<p class="text-lg">No PDF loaded</p>
				</div>
				<PDFUploader onFileSelect={handleFileSelect} />
			</div>
		{/if}
	</main>
</div>
