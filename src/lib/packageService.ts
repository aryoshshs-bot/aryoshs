import { PDFMetadata } from '../types';

export const packageService = {
  getPackages: async (): Promise<PDFMetadata[]> => {
    const response = await fetch('/api/packages');
    if (!response.ok) throw new Error('Failed to fetch packages');
    return response.json();
  },

  addPackage: async (pkg: PDFMetadata) => {
    const response = await fetch('/api/packages', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(pkg),
    });
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Failed to add package');
    }
    return response.json();
  },

  deletePackage: async (pkg: PDFMetadata) => {
    const response = await fetch(`/api/packages/${pkg.id}`, {
      method: 'DELETE',
    });
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Failed to delete package');
    }
    return response.json();
  },

  // Helper for thumbnails if still needed, but for now we'll assume external links
  uploadThumbnail: async (file: File): Promise<string> => {
    // If the user wants to remove file upload COMPLETELY, we might not even need this.
    // For now, let's keep it as a placeholder or remove it.
    throw new Error('File upload is disabled. Please use an external image link.');
  }
};
