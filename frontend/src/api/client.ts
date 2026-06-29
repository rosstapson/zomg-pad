import type { NoteTabDTO, PublicUser, TabsListResponse, UserFilesListResponse } from "@shared/contracts";

type JsonPrimitive = string | number | boolean | null;
type JsonValue = JsonPrimitive | JsonValue[] | { [key: string]: JsonValue };

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? "";

type RequestOptions = Omit<RequestInit, "body"> & {
  body?: JsonValue | FormData;
};

class ApiError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

async function request<TResponse>(path: string, options: RequestOptions = {}): Promise<TResponse> {
  const isFormData = options.body instanceof FormData;

  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    credentials: "include",
    headers: {
      ...(isFormData ? {} : { "Content-Type": "application/json" }),
      ...(options.headers ?? {})
    },
    body: options.body
      ? isFormData
        ? options.body
        : JSON.stringify(options.body)
      : undefined
  });

  if (!response.ok) {
    let errorMessage = "Request failed";

    try {
      const payload = (await response.json()) as { error?: string | { formErrors?: string[] } };

      if (typeof payload.error === "string") {
        errorMessage = payload.error;
      }
    } catch {
      errorMessage = response.statusText || errorMessage;
    }

    throw new ApiError(errorMessage, response.status);
  }

  if (response.status === 204) {
    return undefined as TResponse;
  }

  return (await response.json()) as TResponse;
}

export async function register(email: string, password: string): Promise<{ user: PublicUser }> {
  return request<{ user: PublicUser }>("/api/auth/register", {
    method: "POST",
    body: { email, password }
  });
}

export async function login(email: string, password: string): Promise<{ user: PublicUser }> {
  return request<{ user: PublicUser }>("/api/auth/login", {
    method: "POST",
    body: { email, password }
  });
}

export async function logout(): Promise<void> {
  await request<void>("/api/auth/logout", {
    method: "POST"
  });
}

export async function getCurrentUser(): Promise<{ user: PublicUser }> {
  return request<{ user: PublicUser }>("/api/auth/me", {
    method: "GET"
  });
}

export async function listTabs(): Promise<TabsListResponse> {
  return request<TabsListResponse>("/api/tabs", {
    method: "GET"
  });
}

export async function createTab(title?: string): Promise<{ tab: NoteTabDTO }> {
  return request<{ tab: NoteTabDTO }>("/api/tabs", {
    method: "POST",
    body: title ? { title } : {}
  });
}

export async function renameTab(tabId: number, title: string): Promise<{ tab: NoteTabDTO }> {
  return request<{ tab: NoteTabDTO }>(`/api/tabs/${tabId}`, {
    method: "PATCH",
    body: { title }
  });
}

export async function deleteTab(tabId: number): Promise<void> {
  await request<void>(`/api/tabs/${tabId}`, {
    method: "DELETE"
  });
}

export async function saveTabContent(tabId: number, content: string): Promise<{ tab: NoteTabDTO }> {
  return request<{ tab: NoteTabDTO }>(`/api/tabs/${tabId}/content`, {
    method: "PUT",
    body: { content }
  });
}

export async function reorderTabs(tabIds: number[]): Promise<void> {
  await request<void>("/api/tabs/reorder", {
    method: "PUT",
    body: { tabIds }
  });
}

export async function setLastActiveTab(tabId: number | null): Promise<void> {
  await request<void>("/api/tabs/active", {
    method: "PUT",
    body: { tabId }
  });
}

export async function uploadPastedImage(file: File, tabId: number): Promise<{ url: string }> {
  const formData = new FormData();
  formData.append("image", file);
  formData.append("tabId", String(tabId));

  return request<{ url: string }>("/api/assets/upload", {
    method: "POST",
    body: formData
  });
}

export async function listFiles(): Promise<UserFilesListResponse> {
  return request<UserFilesListResponse>("/api/files", { method: "GET" });
}

export async function uploadFiles(files: File[]): Promise<UserFilesListResponse> {
  const formData = new FormData();
  for (const file of files) {
    formData.append("files", file);
  }
  return request<UserFilesListResponse>("/api/files/upload", {
    method: "POST",
    body: formData
  });
}

export async function deleteFile(fileId: number): Promise<void> {
  await request<void>(`/api/files/${fileId}`, { method: "DELETE" });
}

export { ApiError };