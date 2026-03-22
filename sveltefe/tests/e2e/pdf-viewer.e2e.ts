import { expect, test } from '@playwright/test';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const pdfPath = join(__dirname, '../../../pdfsamples/attention_is_all_you_need.pdf');

test('PDF file picker opens and renders PDF', async ({ page }) => {
	await page.goto('/');
	
	// Check that the page shows "No PDF loaded" state initially
	await expect(page.getByText('No PDF loaded')).toBeVisible();
	
	// Click the Open PDF button in the main area (first one)
	await page.locator('button:has-text("Open PDF")').first().click();
	
	// Upload the PDF file directly to the first file input (header)
	await page.locator('input[type="file"]').first().setInputFiles(pdfPath);
	
	// Wait for PDF to load and verify it's displayed
	await expect(page.getByText('attention_is_all_you_need.pdf')).toBeVisible();
	await expect(page.getByText('Page 1 of')).toBeVisible();
	
	// Verify canvas is rendered
	await expect(page.locator('canvas')).toBeVisible();
});

test('PDF page navigation works', async ({ page }) => {
	await page.goto('/');
	
	// Upload PDF using the header button
	await page.locator('button:has-text("Open PDF")').first().click();
	await page.locator('input[type="file"]').first().setInputFiles(pdfPath);
	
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
	
	// Upload PDF using the header button
	await page.locator('button:has-text("Open PDF")').first().click();
	await page.locator('input[type="file"]').first().setInputFiles(pdfPath);
	
	// Wait for PDF to load
	await expect(page.getByText('Page 1 of')).toBeVisible();
	
	// Initial zoom should be 150%
	await expect(page.getByText('150%')).toBeVisible();
	
	// Get all buttons in the toolbar (in order): Previous, Next, ZoomOut, ZoomIn
	const allButtons = page.locator('div.border-b button');
	const zoomOutButton = allButtons.nth(2);
	const zoomInButton = allButtons.nth(3);
	
	// Click zoom out button
	await zoomOutButton.click();
	await expect(page.getByText('125%')).toBeVisible();
	
	// Click zoom in button
	await zoomInButton.click();
	await expect(page.getByText('150%')).toBeVisible();
});
