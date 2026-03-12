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