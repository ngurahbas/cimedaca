<script lang="ts">
	let { onFileSelect }: { onFileSelect: (event: CustomEvent<{ file: File }>) => void } = $props();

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
<button
	onclick={handleClick}
	class="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium rounded-lg transition-colors"
>
	<svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
		<path stroke-linecap="round" stroke-linejoin="round" stroke-width={2} d="M12 4v16m8-8H4" />
	</svg>
	Open PDF
</button>
