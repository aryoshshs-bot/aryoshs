/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface PDFMetadata {
  id: string;
  title: string;
  url: string;
  thumbnail?: string; // Data URL or external link
  uploadDate: number; // Timestamp
  size?: number; // In bytes
  authorId: string;
  isEidPackage?: boolean;
}

export interface User {
  id: string;
  email: string;
  role: 'admin' | 'public';
}

export interface AppSettings {
  showAnnouncement: boolean;
  announcementText: string;
  announcementTitle: string;
}
