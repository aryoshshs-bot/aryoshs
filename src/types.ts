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
  panelTag?: string; // Target panel tag
  adultPrice?: number;
  childPrice?: number;
  currency?: string;
}

export interface User {
  id: string;
  email: string;
  role: 'admin' | 'public';
}

export interface Panel {
  id: string;
  title: string;
  text: string;
  color: string;
  iconUrl?: string;
  isActive: boolean;
  tag: string;
}

export interface AppSettings {
  showAnnouncement: boolean;
  announcementText: string;
  announcementTitle: string;
  announcementColor?: string;
  announcementIconUrl?: string;
  panels?: Panel[];
}
