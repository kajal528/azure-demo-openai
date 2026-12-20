export type DocumentStatus = "PROCESSING" | "READY" | "FAILED";

// One uploaded PDF, as returned by GET /api/documents
export interface DocumentItem {
  id: string;
  name: string;
  sizeBytes: number;
  status: DocumentStatus;
  summary: string | null;
  createdAt: string;
}

// Where part of an answer came from
export interface Source {
  ref: number;
  documentId: string;
  document: string;
  page: number;
  snippet: string;
}

// Response of POST /api/chat
export interface ChatResponse {
  answer: string;
  sources: Source[];
}