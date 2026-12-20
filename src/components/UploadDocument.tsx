import { useRef, useState } from "react";
import {
  CheckCircle2,
  CloudUpload,
  Loader2,
  XCircle,
  Lock
} from "lucide-react";
import { documentsApi, errorMessage } from "../services/api";
import type { DocumentItem } from "../types/Document";

interface Props {
  // Called after each file is uploaded
  onUploaded: (doc: DocumentItem) => void;
  // True when the document limit is reached
  disabled: boolean;
}

interface UploadState {
  name: string;
  state: "uploading" | "done" | "error";
  message?: string;
}
const SESSION_MINUTES = Number(import.meta.env.VITE_SESSION_TTL_MINUTES ?? 30);

const UploadDocument = ({ onUploaded, disabled }: Props) => {
  const inputRef = useRef<HTMLInputElement>(null);
  const [results, setResults] = useState<UploadState[]>([]);
  const [busy, setBusy] = useState(false);
  const [dragging, setDragging] = useState(false);

  const locked = busy || disabled;

  // Upload files one after another so each gets its own result
  const upload = async (files: File[]) => {
    if (files.length === 0 || locked) return;

    setBusy(true);
    setResults(files.map((f) => ({ name: f.name, state: "uploading" })));

    for (let i = 0; i < files.length; i++) {
      const update = (next: UploadState) =>
        setResults((prev) => prev.map((r, idx) => (idx === i ? next : r)));

      try {
        const doc = await documentsApi.upload(files[i]);
        if (doc.status === "FAILED") {
          update({
            name: files[i].name,
            state: "error",
            message: "Could not read this PDF (is it a scanned image?)",
          });
        } else {
          update({ name: files[i].name, state: "done" });
        }
        onUploaded(doc);
      } catch (error) {
        update({
          name: files[i].name,
          state: "error",
          message: errorMessage(error),
        });
      }
    }

    if (inputRef.current) inputRef.current.value = "";
    setBusy(false);
  };

  return (
    <section className="rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-4 shadow-sm">
      <div
        onDragOver={(e) => {
          e.preventDefault();
          if (!locked) setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          upload(
            Array.from(e.dataTransfer.files).filter(
              (f) => f.type === "application/pdf" || f.name.endsWith(".pdf"),
            ),
          );
        }}
        onClick={() => !locked && inputRef.current?.click()}
        className={`flex cursor-pointer flex-col items-center rounded-xl border-2 border-dashed px-4 py-7 text-center transition ${
          locked
            ? "cursor-not-allowed border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 opacity-70"
            : dragging
              ? "border-indigo-500 bg-indigo-50 dark:bg-indigo-950"
              : "border-slate-300 dark:border-slate-600 hover:border-indigo-400 hover:bg-indigo-50/50 dark:hover:bg-indigo-950/40"
        }`}
      >
        {busy ? (
          <Loader2 size={30} className="animate-spin text-indigo-500" />
        ) : (
          <CloudUpload size={30} className="text-indigo-500" />
        )}
        <p className="mt-2 text-sm font-semibold text-slate-800 dark:text-slate-100">
          {busy
            ? "Uploading and analysing…"
            : disabled
              ? "Document limit reached"
              : "Drop PDFs here or click to browse"}
        </p>
        <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
          {disabled
            ? "Delete a document to upload another"
            : "PDF files only"}
        </p>

        <input
          ref={inputRef}
          type="file"
          accept="application/pdf,.pdf"
          multiple
          disabled={locked}
          onChange={(e) => upload(Array.from(e.target.files ?? []))}
          className="hidden"
        />
      </div>
      <p className="mt-3 flex items-start gap-1.5 text-xs text-slate-500 dark:text-slate-400">
        <Lock size={12} className="mt-0.5 shrink-0" />
        Private to this browser tab. Documents are deleted after{" "}
        {SESSION_MINUTES} minutes of inactivity.
      </p>

      {results.length > 0 && (
        <ul className="mt-3 space-y-1.5 text-sm">
          {results.map((r, i) => (
            <li key={i} className="flex items-start gap-2 animate-fade-in">
              {r.state === "uploading" && (
                <Loader2
                  size={16}
                  className="mt-0.5 shrink-0 animate-spin text-indigo-500"
                />
              )}
              {r.state === "done" && (
                <CheckCircle2
                  size={16}
                  className="mt-0.5 shrink-0 text-emerald-500"
                />
              )}
              {r.state === "error" && (
                <XCircle size={16} className="mt-0.5 shrink-0 text-red-500" />
              )}
              <span className="min-w-0 break-words text-slate-700 dark:text-slate-200">
                {r.name}
                {r.message && (
                  <span className="block text-xs text-red-600 dark:text-red-400">
                    {r.message}
                  </span>
                )}
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
};

export default UploadDocument;
