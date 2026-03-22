<script lang="ts">
	import { Button } from '$lib/components/ui/button';
	import { FileUp } from 'lucide-svelte';
	
	let { 
		onFileSelect,
		variant = 'default',
		size = 'default'
	}: { 
		onFileSelect: (event: CustomEvent<{ file: File }>) => void;
		variant?: 'default' | 'outline' | 'secondary' | 'ghost';
		size?: 'default' | 'sm' | 'lg' | 'icon';
	} = $props();

	let fileInput: HTMLInputElement;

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
</script>

<input
	bind:this={fileInput}
	type="file"
	accept=".pdf,application/pdf"
	onchange={handleFileChange}
	class="hidden"
/>
<Button onclick={handleClick} {variant} {size}>
	<FileUp class="h-4 w-4" />
	Open PDF
</Button>
