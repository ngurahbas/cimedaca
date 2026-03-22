<script lang="ts">
	import { onMount } from 'svelte';
	import { Button } from '$lib/components/ui/button';
	import { ChevronRight, ChevronDown, Bookmark } from 'lucide-svelte';
	import type { PDFDocumentProxy } from 'pdfjs-dist';

	let { 
		pdfDocument,
		onPageSelect
	}: { 
		pdfDocument: PDFDocumentProxy;
		onPageSelect: (pageNumber: number) => void;
	} = $props();

	interface OutlineItem {
		title: string;
		pageNumber: number;
		items: OutlineItem[];
		expanded?: boolean;
	}

	let outline: OutlineItem[] = $state([]);
	let hasOutline = $state(false);

	onMount(async () => {
		if (!pdfDocument) return;
		
		try {
			const pdfOutline = await pdfDocument.getOutline();
			if (pdfOutline && pdfOutline.length > 0) {
				hasOutline = true;
				outline = await processOutlineItems(pdfOutline);
			}
		} catch (error) {
			console.log('No outline available in this PDF');
		}
	});

	async function processOutlineItems(items: any[]): Promise<OutlineItem[]> {
		const result: OutlineItem[] = [];
		
		for (const item of items) {
			let pageNumber = 1;
			
			// Try to get page number from destination
			if (item.dest) {
				try {
					const dest = await pdfDocument.getDestination(item.dest);
					if (dest) {
						const ref = dest[0];
						const page = await pdfDocument.getPageIndex(ref);
						pageNumber = page + 1; // PDF.js uses 0-based indexing
					}
				} catch (e) {
					console.warn('Could not resolve destination:', item.dest);
				}
			}
			
			const outlineItem: OutlineItem = {
				title: item.title || 'Untitled',
				pageNumber,
				items: [],
				expanded: false
			};
			
			// Process nested items recursively
			if (item.items && item.items.length > 0) {
				outlineItem.items = await processOutlineItems(item.items);
			}
			
			result.push(outlineItem);
		}
		
		return result;
	}

	function toggleExpand(item: OutlineItem) {
		item.expanded = !item.expanded;
		outline = [...outline]; // Trigger reactivity
	}

	function handlePageClick(pageNumber: number) {
		onPageSelect(pageNumber);
	}

	function expandAll() {
		function expand(items: OutlineItem[]) {
			items.forEach(item => {
				item.expanded = true;
				if (item.items.length > 0) {
					expand(item.items);
				}
			});
		}
		expand(outline);
		outline = [...outline];
	}

	function collapseAll() {
		function collapse(items: OutlineItem[]) {
			items.forEach(item => {
				item.expanded = false;
				if (item.items.length > 0) {
					collapse(item.items);
				}
			});
		}
		collapse(outline);
		outline = [...outline];
	}
</script>

<div class="h-full flex flex-col">
	<!-- Header -->
	<div class="flex items-center justify-between px-3 py-2 border-b border-border">
		<span class="text-sm font-medium text-foreground">Bookmarks</span>
		{#if outline.length > 0 && outline.some(item => item.items.length > 0)}
			<div class="flex gap-1">
				<Button onclick={expandAll} variant="ghost" size="sm" class="h-6 text-xs">
					Expand
				</Button>
				<Button onclick={collapseAll} variant="ghost" size="sm" class="h-6 text-xs">
					Collapse
				</Button>
			</div>
		{/if}
	</div>

	<!-- Outline list -->
	<div class="flex-1 overflow-auto p-2">
		{#if !hasOutline}
			<div class="flex flex-col items-center justify-center h-full text-muted-foreground">
				<Bookmark class="h-8 w-8 mb-2 opacity-50" />
				<p class="text-sm">No bookmarks available</p>
			</div>
		{:else if outline.length === 0}
			<div class="text-center text-muted-foreground py-8">
				Loading outline...
			</div>
		{:else}
			<ul class="space-y-0.5">
				{#each outline as item (item.title + item.pageNumber)}
					<li>
						<div class="flex items-center group">
							{#if item.items.length > 0}
								<Button
									onclick={() => toggleExpand(item)}
									variant="ghost"
									size="icon"
									class="h-5 w-5 shrink-0"
								>
									{#if item.expanded}
										<ChevronDown class="h-3 w-3" />
									{:else}
										<ChevronRight class="h-3 w-3" />
									{/if}
								</Button>
							{:else}
								<span class="w-5 shrink-0"></span>
							{/if}
							<button
								onclick={() => handlePageClick(item.pageNumber)}
								class="flex-1 text-left text-sm px-2 py-1.5 rounded hover:bg-muted transition-colors truncate"
								title="{item.title} (Page {item.pageNumber})"
							>
								{item.title}
							</button>
						</div>
						
						{#if item.expanded && item.items.length > 0}
							<ul class="ml-4 border-l border-border pl-2 mt-0.5 space-y-0.5">
								{#each item.items as subItem (subItem.title + subItem.pageNumber)}
									<li>
										<div class="flex items-center group">
											{#if subItem.items.length > 0}
												<Button
													onclick={() => toggleExpand(subItem)}
													variant="ghost"
													size="icon"
													class="h-5 w-5 shrink-0"
												>
													{#if subItem.expanded}
														<ChevronDown class="h-3 w-3" />
													{:else}
														<ChevronRight class="h-3 w-3" />
													{/if}
												</Button>
											{:else}
												<span class="w-5 shrink-0"></span>
											{/if}
											<button
												onclick={() => handlePageClick(subItem.pageNumber)}
												class="flex-1 text-left text-sm px-2 py-1.5 rounded hover:bg-muted transition-colors truncate text-muted-foreground hover:text-foreground"
												title="{subItem.title} (Page {subItem.pageNumber})"
											>
												{subItem.title}
											</button>
										</div>
										
										{#if subItem.expanded && subItem.items.length > 0}
											<ul class="ml-4 border-l border-border pl-2 mt-0.5 space-y-0.5">
												{#each subItem.items as subSubItem (subSubItem.title + subSubItem.pageNumber)}
													<li>
														<button
															onclick={() => handlePageClick(subSubItem.pageNumber)}
															class="w-full text-left text-sm px-2 py-1.5 rounded hover:bg-muted transition-colors truncate text-muted-foreground hover:text-foreground ml-5"
															title="{subSubItem.title} (Page {subSubItem.pageNumber})"
														>
															{subSubItem.title}
														</button>
													</li>
												{/each}
											</ul>
										{/if}
									</li>
								{/each}
							</ul>
						{/if}
					</li>
				{/each}
			</ul>
		{/if}
	</div>
</div>
