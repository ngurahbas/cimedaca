import { expect, test } from '@playwright/test';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const pdfPath = join(__dirname, '../../../pdfsamples/attention_is_all_you_need.pdf');

test('PDF drop zone opens and renders PDF', async ({ page }) => {
	await page.goto('/');
	
	// Check that the unified drop zone is visible
	await expect(page.getByTestId('drop-zone')).toBeVisible();
	await expect(page.getByText('Drop PDF here')).toBeVisible();
	await expect(page.getByText('or click to browse')).toBeVisible();
	
	// Click the drop zone to open file picker
	await page.getByTestId('drop-zone').click();
	
	// Upload the PDF file
	await page.getByTestId('file-input').setInputFiles(pdfPath);
	
	// Wait for PDF to load and verify it's displayed
	await expect(page.getByText('attention_is_all_you_need.pdf')).toBeVisible();
	await expect(page.getByText('Page 1 of')).toBeVisible();
	
	// Verify canvas is rendered
	await expect(page.locator('canvas')).toBeVisible();
});

test('PDF page navigation works', async ({ page }) => {
	await page.goto('/');
	
	// Upload PDF via drop zone
	await page.getByTestId('drop-zone').click();
	await page.getByTestId('file-input').setInputFiles(pdfPath);
	
	// Wait for PDF to load
	await expect(page.getByText('Page 1 of')).toBeVisible();
	
	// Get total pages
	const pageText = await page.getByText(/Page \d+ of \d+/).textContent();
	const totalPages = parseInt(pageText?.match(/of (\d+)/)?.[1] || '1');
	
	if (totalPages > 1) {
		// Click Next button
		await page.getByRole('button', { name: 'Next' }).click();
		await expect(page.getByText('Page 2 of')).toBeVisible();
		
		// Click Previous button
		await page.getByRole('button', { name: 'Previous' }).click();
		await expect(page.getByText('Page 1 of')).toBeVisible();
	}
	
	// Previous button should be disabled on first page
	await expect(page.getByRole('button', { name: 'Previous' })).toBeDisabled();
});

test('PDF zoom controls work', async ({ page }) => {
	await page.goto('/');
	
	// Upload PDF via drop zone
	await page.getByTestId('drop-zone').click();
	await page.getByTestId('file-input').setInputFiles(pdfPath);
	
	// Wait for PDF to load
	await expect(page.getByText('Page 1 of')).toBeVisible();
	
	// Initial zoom should be 150%
	await expect(page.getByText('150%')).toBeVisible();
	
	// Get zoom controls by their position - they're the last two icon buttons
	const toolbarButtons = page.locator('div.border-b button');
	const buttonCount = await toolbarButtons.count();
	
	// Find zoom buttons - they're the last two icon buttons
	const zoomOutButton = toolbarButtons.nth(buttonCount - 2);
	const zoomInButton = toolbarButtons.nth(buttonCount - 1);
	
	// Click zoom out button
	await zoomOutButton.click();
	await expect(page.getByText('125%')).toBeVisible();
	
	// Click zoom in button
	await zoomInButton.click();
	await expect(page.getByText('150%')).toBeVisible();
});

test('PDF drag and drop shows overlay', async ({ page }) => {
	await page.goto('/');
	
	// Check that the drop zone is visible
	await expect(page.getByTestId('drop-zone')).toBeVisible();
	
	// Create DataTransfer object for drag simulation
	const dataTransfer = await page.evaluateHandle(() => {
		return new DataTransfer();
	});
	
	// Dispatch dragenter on the main container to show overlay
	await page.dispatchEvent('div.h-screen', 'dragenter', {
		dataTransfer
	});
	
	// Verify the drag-drop overlay appears
	await expect(page.getByTestId('drag-drop-overlay')).toBeVisible();
	await expect(page.getByTestId('drag-drop-overlay').getByText('Drop PDF here')).toBeVisible();
	
	// Hide overlay by dispatching drop event
	await page.dispatchEvent('div.h-screen', 'drop', {
		dataTransfer: await page.evaluateHandle(() => {
			const dt = new DataTransfer();
			return dt;
		})
	});
	
	// Wait for overlay to disappear
	await expect(page.getByTestId('drag-drop-overlay')).not.toBeVisible();
	
	// Test the file upload functionality
	await page.getByTestId('drop-zone').click();
	await page.getByTestId('file-input').setInputFiles(pdfPath);
	
	// Wait for PDF to load
	await expect(page.getByText('Page 1 of')).toBeVisible();
	await expect(page.locator('canvas')).toBeVisible();
});

test('PDF sidebar thumbnails navigation works', async ({ page }) => {
	await page.goto('/');
	
	// Upload PDF via drop zone
	await page.getByTestId('drop-zone').click();
	await page.getByTestId('file-input').setInputFiles(pdfPath);
	
	// Wait for PDF to load and sidebar to be visible
	await expect(page.getByText('Page 1 of')).toBeVisible();
	await expect(page.getByText('Thumbnails')).toBeVisible();
	
	// Get total pages
	const pageText = await page.getByText(/Page \d+ of \d+/).textContent();
	const totalPages = parseInt(pageText?.match(/of (\d+)/)?.[1] || '1');
	
	if (totalPages > 1) {
		// Click on page 2 thumbnail
		await page.getByTestId('thumbnail-page-2').click();
		await expect(page.getByText('Page 2 of')).toBeVisible();
		
		// Click on page 1 thumbnail
		await page.getByTestId('thumbnail-page-1').click();
		await expect(page.getByText('Page 1 of')).toBeVisible();
	}
});

test('PDF sidebar tabs toggle between thumbnails and outline', async ({ page }) => {
	await page.goto('/');
	
	// Upload PDF via drop zone
	await page.getByTestId('drop-zone').click();
	await page.getByTestId('file-input').setInputFiles(pdfPath);
	
	// Wait for PDF to load
	await expect(page.getByText('Page 1 of')).toBeVisible();
	
	// Sidebar should be open by default with Thumbnails tab active
	await expect(page.getByText('Thumbnails')).toBeVisible();
	await expect(page.getByTestId('thumbnail-page-1')).toBeVisible();
	
	// Click on Outline tab
	const outlineButton = page.getByRole('button', { name: 'Outline' });
	await outlineButton.click();
	
	// Check that Outline view is shown
	await expect(page.locator('.w-64 span', { hasText: 'Bookmarks' })).toBeVisible();
	
	// Click back on Thumbnails tab
	await page.getByRole('button', { name: 'Thumbnails' }).click();
	
	// Thumbnails should be visible again
	await expect(page.getByTestId('thumbnail-page-1')).toBeVisible();
});
