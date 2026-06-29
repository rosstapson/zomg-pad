export interface PublicUser {
  id: number;
  email: string;
}

export interface NoteTabDTO {
  id: number;
  userId: number;
  title: string;
  position: number;
  content: string;
  createdAt: string;
  updatedAt: string;
}

export interface TabsListResponse {
  tabs: NoteTabDTO[];
  lastActiveTabId: number | null;
}

export interface UserFileDTO {
  id: number;
  userId: number;
  originalName: string;
  filePath: string;
  mimeType: string;
  byteSize: number;
  createdAt: string;
}

export interface UserFilesListResponse {
  files: UserFileDTO[];
}