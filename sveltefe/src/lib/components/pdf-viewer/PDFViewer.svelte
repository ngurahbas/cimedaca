<script lang="ts">
	import { onMount } from 'svelte';
	import * as pdfjs from 'pdfjs-dist';
	import { Button } from '$lib/components/ui/button';
	import { ChevronLeft, ChevronRight, ZoomIn, ZoomOut, FileText, Upload, Menu } from 'lucide-svelte';
	import PDFUploader from './PDFUploader.svelte';
	import PDFPage from './PDFPage.svelte';
	import PDFSidebar from './PDFSidebar.svelte';
	import type { PDFDocumentProxy } from 'pdfjs-dist';

	// Configure PDF.js worker
	let pdfDocument: PDFDocumentProxy | null = $state(null);
	let currentPage = $state(1);
	let totalPages = $state(0);
	let scale = $state(1.5);
	let fileName = $state('');
	let isLoading = $state(false);
	let sidebarOpen = $state(true);
	let isMobile = $state(false);
	let isDragging = $state(false);

	onMount(() => {
		// Worker is configured via import
		pdfjs.GlobalWorkerOptions.workerSrc = new URL(
			'pdfjs-dist/build/pdf.worker.min.mjs',
			import.meta.url
		).toString();

		// Check if mobile on mount and window resize
		checkMobile();
		window.addEventListener('resize', checkMobile);
		
		return () => {
			window.removeEventListener('resize', checkMobile);
		};
	});

	function checkMobile() {
		isMobile = window.innerWidth < 768;
		if (isMobile) {
			sidebarOpen = false;
		}
	}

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

	function handlePageSelect(pageNumber: number) {
		currentPage = pageNumber;
		if (isMobile) {
			sidebarOpen = false;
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

	// Drag and drop handlers for the entire viewer
	function handleDragEnter(event: DragEvent) {
		event.preventDefault();
		event.stopPropagation();
		isDragging = true;
	}

	function handleDragLeave(event: DragEvent) {
		event.preventDefault();
		event.stopPropagation();
		// Only set isDragging to false if we're leaving the main container
		const rect = (event.currentTarget as HTMLElement).getBoundingClientRect();
		const x = event.clientX;
		const y = event.clientY;
		if (x < rect.left || x >= rect.right || y < rect.top || y >= rect.bottom) {
			isDragging = false;
		}
	}

	function handleDragOver(event: DragEvent) {
		event.preventDefault();
		event.stopPropagation();
	}

	function handleDrop(event: DragEvent) {
		event.preventDefault();
		event.stopPropagation();
		isDragging = false;

		const files = event.dataTransfer?.files;
		if (files && files.length > 0) {
			const file = files[0];
			if (file.type === 'application/pdf') {
				handleFileSelect(new CustomEvent('fileSelect', { detail: { file } }));
			} else {
				alert('Please drop a PDF file.');
			}
		}
	}
</script>

<!-- svelte-ignore a11y_no_static_element_interactions -->
<div 
	class="flex flex-col h-screen bg-background"
	ondragenter={handleDragEnter}
	ondragleave={handleDragLeave}
	ondragover={handleDragOver}
	ondrop={handleDrop}
>
	<!-- Header -->
	<header class="bg-background border-b border-border px-4 py-3 flex items-center justify-between shrink-0">
		<div class="flex items-center gap-4">
			{#if pdfDocument}
				<Button
					onclick={() => sidebarOpen = !sidebarOpen}
					variant="ghost"
					size="icon"
					title="Toggle sidebar"
				>
					<Menu class="h-4 w-4" />
				</Button>
			{/if}
			<h1 class="text-lg font-semibold text-foreground">PDF Viewer</h1>
			{#if fileName}
				<span class="text-sm text-muted-foreground truncate max-w-xs hidden sm:inline">{fileName}</span>
			{/if}
		</div>
		<PDFUploader onFileSelect={handleFileSelect} variant={pdfDocument ? "outline" : "default"} size={pdfDocument ? "sm" : "default"} />
	</header>

	<!-- Main Content -->
	<main class="flex-1 flex overflow-hidden">
		<!-- Sidebar (only when PDF is loaded) -->
		{#if pdfDocument && sidebarOpen}
			<div class="shrink-0 h-full">
				<PDFSidebar 
					{pdfDocument} 
					{currentPage} 
					onPageSelect={handlePageSelect}
					{scale}
					bind:sidebarOpen
				/>
			</div>
		{/if}

		<!-- Viewer Area -->
		<div class="flex-1 flex flex-col overflow-hidden">
			{#if isLoading}
				<div class="flex-1 flex items-center justify-center">
					<div class="text-muted-foreground">Loading PDF...</div>
				</div>
			{:else if pdfDocument}
				<!-- Toolbar -->
				<div class="bg-background border-b border-border px-4 py-2 flex items-center justify-center gap-2 shrink-0 flex-wrap">
					<Button
						onclick={goToPreviousPage}
						disabled={currentPage <= 1}
						variant="secondary"
						size="sm"
					>
						<ChevronLeft class="h-4 w-4" />
						<span class="hidden sm:inline">Previous</span>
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
						<span class="hidden sm:inline">Next</span>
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
						<p class="text-sm text-muted-foreground mt-2">Drag and drop a PDF file or click Open PDF</p>
					</div>
					<PDFUploader onFileSelect={handleFileSelect} variant="default" size="default" />
				</div>
			{/if}
		</div>
	</main>

	<!-- Drag overlay -->
	{#if isDragging}
		<div 
			class="fixed inset-0 z-50 flex items-center justify-center bg-primary/10 backdrop-blur-sm transition-all"
			data-testid="drag-drop-overlay"
		>
			<div class="bg-background border-2 border-dashed border-primary rounded-xl p-12 flex flex-col items-center gap-4 shadow-lg">
				<div class="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center">
					<Upload class="h-8 w-8 text-primary" />
				</div>
				<div class="text-center">
					<p class="text-lg font-semibold text-foreground">Drop PDF here</p>
					<p class="text-sm text-muted-foreground">Release to open the file</p>
				</div>
			</div>
		</div>
	{/if}
</div>
