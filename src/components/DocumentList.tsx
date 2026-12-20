import { useState } from "react";
import Markdown from "react-markdown";
import {
  CheckCircle2,
  ChevronDown,
  Circle,
  FileText,
  Trash2,
} from "lucide-react";
import type { DocumentItem, DocumentStatus } from "../types/Document";

interface Props {
  docs: DocumentItem[];
  selectedIds: string[];
  onToggle: (id: string) => void;
  onDelete: (doc: DocumentItem) => void;
}

const badge: Record<DocumentStatus, { style: string; label: string }> = {
  READY: { style: "bg-emerald-50 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300", label: "Ready" },
  PROCESSING: { style: "bg-amber-50 dark:bg-amber-950 text-amber-700 dark:text-amber-300", label: "Processing" },
  FAILED: { style: "bg-red-50 dark:bg-red-950/50 text-red-700 dark:text-red-300", label: "Failed" },
};

function formatSize(bytes: number): string {
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

const DocumentList = ({ docs, selectedIds, onToggle, onDelete }: Props) => {
  // Which document's summary is open
  const [openId, setOpenId] = useState<string | null>(null);

  return (
    <section className="rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-4 shadow-sm">
      <div className="mb-3 flex items-center justify-between">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
          Your documents
        </h2>
        {selectedIds.length > 0 && (
          <span className="rounded-full bg-indigo-50 dark:bg-indigo-950 px-2 py-0.5 text-xs font-medium text-indigo-700 dark:text-indigo-300">
            {selectedIds.length} selected
          </span>
        )}
      </div>

      {docs.length === 0 ? (
        <div className="rounded-xl bg-slate-50 dark:bg-slate-800 py-8 text-center">
          <FileText size={28} className="mx-auto text-slate-300 dark:text-slate-600" />
          <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
            No documents uploaded yet.
          </p>
        </div>
      ) : (
        <ul className="space-y-2.5">
          {docs.map((doc) => {
            const status = badge[doc.status];
            const selected = selectedIds.includes(doc.id);
            const open = openId === doc.id && !!doc.summary;

            return (
              <li
                key={doc.id}
                className="animate-fade-in overflow-hidden rounded-xl border border-slate-200 dark:border-slate-700 transition has-[:checked]:border-indigo-500 has-[:checked]:bg-indigo-50/60 dark:has-[:checked]:bg-indigo-950/50 has-[:checked]:ring-1 has-[:checked]:ring-indigo-500"
              >
                <label
                  className={`flex items-center gap-3 p-3 ${
                    doc.status === "READY"
                      ? "cursor-pointer"
                      : "cursor-not-allowed opacity-80"
                  }`}
                >
                  <input
                    type="checkbox"
                    aria-label={`Search in ${doc.name}`}
                    checked={selected}
                    disabled={doc.status !== "READY"}
                    onChange={() => onToggle(doc.id)}
                    className="peer sr-only"
                  />

                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-red-50 dark:bg-red-950/50 text-red-500">
                    <FileText size={20} />
                  </div>

                  <div className="min-w-0 flex-1">
                    <p
                      className="truncate text-sm font-medium text-slate-900 dark:text-slate-100"
                      title={doc.name}
                    >
                      {doc.name}
                    </p>
                    <p className="mt-0.5 flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                      <span
                        className={`rounded-full px-2 py-0.5 font-medium ${status.style}`}
                      >
                        {status.label}
                      </span>
                      <span>{formatSize(doc.sizeBytes)}</span>
                    </p>
                  </div>

                  {selected ? (
                    <CheckCircle2
                      size={20}
                      className="shrink-0 text-indigo-600 dark:text-indigo-400"
                    />
                  ) : (
                    <Circle size={20} className="shrink-0 text-slate-300 dark:text-slate-600" />
                  )}
                </label>

                <div className="flex items-center justify-between border-t border-slate-100 dark:border-slate-800 px-3 py-1.5">
                  {doc.summary ? (
                    <button
                      type="button"
                      onClick={() => setOpenId(open ? null : doc.id)}
                      className="flex items-center gap-1 text-xs font-medium text-indigo-600 dark:text-indigo-400 hover:text-indigo-800 dark:hover:text-indigo-300"
                    >
                      {open ? "Hide summary" : "Show summary"}
                      <ChevronDown
                        size={14}
                        className={`transition ${open ? "rotate-180" : ""}`}
                      />
                    </button>
                  ) : (
                    <span />
                  )}

                  <button
                    type="button"
                    aria-label={`Delete ${doc.name}`}
                    title="Delete"
                    onClick={() => onDelete(doc)}
                    className="rounded-md p-1.5 text-slate-400 dark:text-slate-500 transition hover:bg-red-50 dark:hover:bg-red-950 hover:text-red-600 dark:hover:text-red-400"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>

                {open && (
                  <div className="markdown animate-fade-in border-t border-slate-100 dark:border-slate-800 bg-white/70 dark:bg-slate-900/70 px-4 py-3 text-sm text-slate-700 dark:text-slate-200">
                    <Markdown>{doc.summary ?? ""}</Markdown>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
};

export default DocumentList;
