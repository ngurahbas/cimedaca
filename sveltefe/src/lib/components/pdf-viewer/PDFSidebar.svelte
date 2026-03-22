<script lang="ts">
	import { Button } from '$lib/components/ui/button';
	import { LayoutGrid, List, ChevronLeft, ChevronRight } from 'lucide-svelte';
	import PDFThumbnails from './PDFThumbnails.svelte';
	import PDFOutline from './PDFOutline.svelte';
	import type { PDFDocumentProxy } from 'pdfjs-dist';

	let { 
		pdfDocument,
		currentPage,
		onPageSelect,
		scale,
		sidebarOpen = $bindable(true)
	}: { 
		pdfDocument: PDFDocumentProxy;
		currentPage: number;
		onPageSelect: (pageNumber: number) => void;
		scale: number;
		sidebarOpen?: boolean;
	} = $props();

	let activeTab: 'thumbnails' | 'outline' = $state('thumbnails');
</script>

<div class="flex h-full border-r border-border bg-background">
	<!-- Collapsed sidebar (just icons) -->
	{#if !sidebarOpen}
		<div class="w-12 border-r border-border flex flex-col items-center py-2 gap-1">
			<Button
				onclick={() => { activeTab = 'thumbnails'; sidebarOpen = true; }}
				variant="ghost"
				size="icon"
				title="Thumbnails"
			>
				<LayoutGrid class="h-4 w-4" />
			</Button>
			<Button
				onclick={() => { activeTab = 'outline'; sidebarOpen = true; }}
				variant="ghost"
				size="icon"
				title="Outline"
			>
				<List class="h-4 w-4" />
			</Button>
		</div>
	{/if}

	<!-- Expanded sidebar -->
	{#if sidebarOpen}
		<div class="w-64 flex flex-col">
			<!-- Tab header -->
			<div class="flex items-center justify-between border-b border-border px-2 py-2">
				<div class="flex gap-1">
					<Button
						onclick={() => activeTab = 'thumbnails'}
						variant={activeTab === 'thumbnails' ? 'secondary' : 'ghost'}
						size="sm"
						class="gap-1"
					>
						<LayoutGrid class="h-3.5 w-3.5" />
						Thumbnails
					</Button>
					<Button
						onclick={() => activeTab = 'outline'}
						variant={activeTab === 'outline' ? 'secondary' : 'ghost'}
						size="sm"
						class="gap-1"
					>
						<List class="h-3.5 w-3.5" />
						Outline
					</Button>
				</div>
				<Button
					onclick={() => sidebarOpen = false}
					variant="ghost"
					size="icon"
					title="Collapse sidebar"
				>
					<ChevronLeft class="h-4 w-4" />
				</Button>
			</div>

			<!-- Tab content -->
			<div class="flex-1 overflow-auto">
				{#if activeTab === 'thumbnails'}
					<PDFThumbnails 
						{pdfDocument} 
						{currentPage} 
						onPageSelect={onPageSelect}
					/>
				{:else}
					<PDFOutline 
						{pdfDocument} 
						onPageSelect={onPageSelect}
					/>
				{/if}
			</div>
		</div>
	{/if}
</div>

<!-- Toggle button when collapsed -->
{#if !sidebarOpen}
	<Button
		onclick={() => sidebarOpen = true}
		variant="ghost"
		size="icon"
		class="absolute left-12 top-16 z-10"
		title="Expand sidebar"
	>
		<ChevronRight class="h-4 w-4" />
	</Button>
{/if}
