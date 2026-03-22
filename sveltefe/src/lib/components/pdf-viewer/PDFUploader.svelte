<script lang="ts">
	import { Button } from '$lib/components/ui/button';
	import { FileUp, Upload } from 'lucide-svelte';
	
	let { 
		onFileSelect,
		variant = 'default',
		size = 'default',
		enabled = true
	}: { 
		onFileSelect: (event: CustomEvent<{ file: File }>) => void;
		variant?: 'default' | 'outline' | 'secondary' | 'ghost';
		size?: 'default' | 'sm' | 'lg' | 'icon';
		enabled?: boolean;
	} = $props();

	let fileInput: HTMLInputElement;
	let isDragging = $state(false);

	function handleFileChange(event: Event) {
		const target = event.target as HTMLInputElement;
		const file = target.files?.[0];
		
		if (file && file.type === 'application/pdf') {
			onFileSelect(new CustomEvent('fileSelect', { detail: { file } }));
		} else if (file) {
			alert('Please select a PDF file.');
		}
		
		// Reset input so the same file can be selected again
		if (fileInput) {
			fileInput.value = '';
		}
	}

	function handleClick() {
		fileInput?.click();
	}

	function handleDragEnter(event: DragEvent) {
		if (!enabled) return;
		event.preventDefault();
		event.stopPropagation();
		isDragging = true;
	}

	function handleDragLeave(event: DragEvent) {
		if (!enabled) return;
		event.preventDefault();
		event.stopPropagation();
		// Only set isDragging to false if we're leaving the element, not entering a child
		const rect = (event.currentTarget as HTMLElement).getBoundingClientRect();
		const x = event.clientX;
		const y = event.clientY;
		if (x < rect.left || x >= rect.right || y < rect.top || y >= rect.bottom) {
			isDragging = false;
		}
	}

	function handleDragOver(event: DragEvent) {
		if (!enabled) return;
		event.preventDefault();
		event.stopPropagation();
	}

	function handleDrop(event: DragEvent) {
		if (!enabled) return;
		event.preventDefault();
		event.stopPropagation();
		isDragging = false;

		const files = event.dataTransfer?.files;
		if (files && files.length > 0) {
			const file = files[0];
			if (file.type === 'application/pdf') {
				onFileSelect(new CustomEvent('fileSelect', { detail: { file } }));
			} else {
				alert('Please drop a PDF file.');
			}
		}
	}
</script>

<!-- svelte-ignore a11y_no_static_element_interactions -->
<div
	class="relative"
	ondragenter={handleDragEnter}
	ondragleave={handleDragLeave}
	ondragover={handleDragOver}
	ondrop={handleDrop}
>
	<input
		bind:this={fileInput}
		type="file"
		accept=".pdf,application/pdf"
		onchange={handleFileChange}
		class="hidden"
	/>
	<Button onclick={handleClick} {variant} {size} disabled={!enabled}>
		<FileUp class="h-4 w-4" />
		Open PDF
	</Button>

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
