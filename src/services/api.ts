import axios from "axios";
import type { ChatResponse, DocumentItem } from "../types/Document";
import { getSessionId } from "./session";

const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL ?? "http://localhost:8081",
});
// Send the session id with every request so the server knows whose
// documents to show.
api.interceptors.request.use((config) => {
  config.headers.set("X-Session-Id", getSessionId());
  return config;
});

// Turns any error into a short message that is safe to show to the user.
export function errorMessage(error: unknown): string {
  if (axios.isAxiosError(error)) {
    if (error.response) {
      return (
        error.response.data?.message ??
        `Request failed (${error.response.status})`
      );
    }
    return "Cannot reach the server. Is the backend running?";
  }
  return "Unexpected error";
}

export const documentsApi = {
  list: async (): Promise<DocumentItem[]> =>
    (await api.get<DocumentItem[]>("/api/documents")).data,

  upload: async (file: File): Promise<DocumentItem> => {
    const formData = new FormData();
    formData.append("file", file);
    return (await api.post<DocumentItem>("/api/documents/upload", formData))
      .data;
  },

  remove: async (id: string): Promise<void> => {
    await api.delete(`/api/documents/${id}`);
  },

  chat: async (
    question: string,
    documentIds: string[],
  ): Promise<ChatResponse> =>
    (await api.post<ChatResponse>("/api/chat", { question, documentIds }))
      .data,
};

export default api;