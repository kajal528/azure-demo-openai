import { useEffect, useRef, useState } from "react";
import Markdown from "react-markdown";
import {
    Bot,
    Check,
    ChevronDown,
    Copy,
    FileText,
    MessageSquare,
    RotateCcw,
    SendHorizontal,
    Sparkles,
  } from "lucide-react";
import { documentsApi, errorMessage } from "../services/api";
import type { DocumentItem, Source } from "../types/Document";

interface Props {
  docs: DocumentItem[];
  // Ids of the documents to search. Empty = search all documents.
  selectedIds: string[];
}

interface Message {
  question: string;
  answer?: string;
  sources?: Source[];
  error?: string;
}

const SUGGESTIONS = [
  "Summarize the key points",
  "What are the most important dates or numbers?",
  "List any action items or recommendations",
];

// Several passages from the same file and page become one entry
interface SourceGroup {
    key: string;
    document: string;
    page: number;
    refs: number[];
    snippets: string[];
  }
  
  function groupSources(sources: Source[]): SourceGroup[] {
    const groups = new Map<string, SourceGroup>();
  
    for (const s of sources) {
      const key = `${s.documentId}-${s.page}`;
      const group = groups.get(key);
  
      if (group) {
        group.refs.push(s.ref);
        group.snippets.push(s.snippet);
      } else {
        groups.set(key, {
          key,
          document: s.document,
          page: s.page,
          refs: [s.ref],
          snippets: [s.snippet],
        });
      }
    }
  
    return [...groups.values()];
  }
  
  // "Oct 1, 2026 - A very long file name.pdf" -> "Oct 1, 2026 - A ver….pdf"
  function shortName(name: string, max = 30): string {
    if (name.length <= max) return name;
    return name.slice(0, max - 10) + "…" + name.slice(-9);
  }
  
  // [1, 2, 3, 4, 5] -> "[1, 2 +3]"
  function formatRefs(refs: number[]): string {
    const shown = refs.slice(0, 2).join(", ");
    const extra = refs.length - 2;
    return extra > 0 ? `[${shown} +${extra}]` : `[${shown}]`;
  }
  
  // Collapsed by default: "Sources (2)". Click to list them, click one to read it.
  const SourceList = ({ sources }: { sources: Source[] }) => {
    const groups = groupSources(sources);
    const [listOpen, setListOpen] = useState(false);
    const [openKey, setOpenKey] = useState<string | null>(null);
  
    return (
      <div className="mt-3 border-t border-slate-200 dark:border-slate-700 pt-2">
        <button
          type="button"
          onClick={() => setListOpen((open) => !open)}
          className="flex items-center gap-1.5 text-xs font-medium text-slate-500 dark:text-slate-400 hover:text-indigo-600 dark:hover:text-indigo-300"
        >
          <FileText size={13} />
          Sources ({groups.length})
          <ChevronDown
            size={14}
            className={`transition ${listOpen ? "rotate-180" : ""}`}
          />
        </button>
  
        {listOpen && (
          <div className="mt-2 animate-fade-in">
            <div className="flex flex-wrap gap-1.5">
              {groups.map((g) => {
                const open = openKey === g.key;
                return (
                  <button
                    key={g.key}
                    type="button"
                    title={g.document}
                    onClick={() => setOpenKey(open ? null : g.key)}
                    className={`flex max-w-full items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs transition ${
                      open
                        ? "border-indigo-400 dark:border-indigo-500 bg-indigo-50 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300"
                        : "border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:border-indigo-300 dark:hover:border-indigo-500"
                    }`}
                  >
                    <span className="font-semibold">{formatRefs(g.refs)}</span>
                    <span className="truncate">
                      {shortName(g.document)} · p.{g.page}
                    </span>
                  </button>
                );
              })}
            </div>
  
            {groups.map(
              (g) =>
                openKey === g.key && (
                  <div key={g.key} className="mt-2 animate-fade-in space-y-2">
                    {g.snippets.map((text, i) => (
                      <blockquote
                        key={i}
                        className="rounded-lg border-l-4 border-indigo-300 dark:border-indigo-600 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-600 dark:text-slate-300"
                      >
                        {text}
                      </blockquote>
                    ))}
                  </div>
                ),
            )}
          </div>
        )}
      </div>
    );
  };

const ChatPanel = ({ docs, selectedIds }: Props) => {
  const [question, setQuestion] = useState("");
  const [messages, setMessages] = useState<Message[]>([]);
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState<number | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);

  // Keep the newest message in view
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  const ask = async (override?: string) => {
    const text = (override ?? question).trim();
    if (!text || loading || docs.length === 0) return;

    setQuestion("");
    setLoading(true);
    setMessages((prev) => [...prev, { question: text }]);

    // Update the last message once the server answers
    const finish = (patch: Partial<Message>) =>
      setMessages((prev) =>
        prev.map((m, i) => (i === prev.length - 1 ? { ...m, ...patch } : m)),
      );

    try {
      const response = await documentsApi.chat(text, selectedIds);
      finish({ answer: response.answer, sources: response.sources });
    } catch (error) {
      finish({ error: errorMessage(error) });
    } finally {
      setLoading(false);
    }
  };

  const copy = async (text: string, index: number) => {
    await navigator.clipboard.writeText(text);
    setCopied(index);
    setTimeout(() => setCopied(null), 1500);
  };

  const selectedDocs = docs.filter((d) => selectedIds.includes(d.id));

  return (
    <section className="flex h-full min-h-0 flex-col overflow-hidden rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-sm">
      {/* Header: what is being searched */}
      <header className="flex items-center justify-between gap-3 border-b border-slate-100 dark:border-slate-800 px-5 py-3.5">
        <div className="min-w-0">
          <h2 className="flex items-center gap-2 text-base font-semibold text-slate-900 dark:text-slate-100">
            <MessageSquare size={18} className="text-indigo-500" />
            Chat
          </h2>
          <div className="mt-1.5 flex flex-wrap gap-1.5">
            {selectedDocs.length === 0 ? (
              <span className="rounded-full bg-slate-100 dark:bg-slate-800 px-2.5 py-0.5 text-xs text-slate-600 dark:text-slate-300">
                Searching all documents
              </span>
            ) : (
              selectedDocs.map((d) => (
                <span
                  key={d.id}
                  className="max-w-[12rem] truncate rounded-full bg-indigo-50 dark:bg-indigo-950 px-2.5 py-0.5 text-xs font-medium text-indigo-700 dark:text-indigo-300"
                  title={d.name}
                >
                  {d.name}
                </span>
              ))
            )}
          </div>
        </div>

        {messages.length > 0 && (
          <button
            type="button"
            onClick={() => setMessages([])}
            className="flex shrink-0 items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <RotateCcw size={14} />
            New chat
          </button>
        )}
      </header>

      {/* Messages */}
      <div className="flex-1 space-y-6 overflow-y-auto px-5 py-5">
        {messages.length === 0 && (
          <div className="flex h-full flex-col items-center justify-center text-center">
            <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-500 to-fuchsia-500 text-white shadow-lg shadow-indigo-200">
              <Sparkles size={30} />
            </div>
            <h3 className="mt-4 text-lg font-semibold text-slate-900 dark:text-slate-100">
              {docs.length === 0
                ? "Upload a PDF to get started"
                : "What would you like to know?"}
            </h3>
            <p className="mt-1 max-w-sm text-sm text-slate-500 dark:text-slate-400">
              {docs.length === 0
                ? "Drop one or more PDFs on the left. Then ask questions and get answers with page references."
                : "Answers come only from your documents and show the page they came from."}
            </p>

            {docs.length > 0 && (
              <div className="mt-5 flex max-w-lg flex-wrap justify-center gap-2">
                {SUGGESTIONS.map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => ask(s)}
                    className="rounded-full border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-1.5 text-sm text-slate-700 dark:text-slate-200 shadow-sm transition hover:border-indigo-300 dark:hover:border-indigo-500 hover:bg-indigo-50 dark:hover:bg-indigo-950 hover:text-indigo-700 dark:hover:text-indigo-300"
                  >
                    {s}
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        {messages.map((m, i) => (
          <div key={i} className="animate-fade-in space-y-3">
            {/* User */}
            <div className="flex justify-end">
              <div className="max-w-[85%] whitespace-pre-wrap rounded-2xl rounded-br-md bg-gradient-to-br from-indigo-600 to-violet-600 px-4 py-2.5 text-white shadow-sm">
                {m.question}
              </div>
            </div>

            {/* Assistant */}
            {(m.answer || m.error) && (
              <div className="flex items-start gap-3">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-slate-100 dark:bg-slate-800 text-indigo-600 dark:text-indigo-400">
                  <Bot size={18} />
                </div>

                <div className="min-w-0 max-w-[88%]">
                  {m.error ? (
                    <p className="rounded-2xl rounded-tl-md border border-red-200 dark:border-red-900 bg-red-50 dark:bg-red-950/50 px-4 py-2.5 text-sm text-red-700 dark:text-red-300">
                      {m.error}
                    </p>
                  ) : (
                    <div className="rounded-2xl rounded-tl-md bg-slate-50 dark:bg-slate-800 px-4 py-3 text-slate-800 dark:text-slate-100">
                      <div className="markdown">
                        <Markdown>{m.answer ?? ""}</Markdown>
                      </div>

                      {m.sources && m.sources.length > 0 && (
                        <SourceList sources={m.sources} />
                      )}
                    </div>
                  )}

                  {m.answer && (
                    <button
                      type="button"
                      onClick={() => copy(m.answer ?? "", i)}
                      className="mt-1.5 flex items-center gap-1 text-xs text-slate-400 dark:text-slate-500 hover:text-slate-600 dark:hover:text-slate-300"
                    >
                      {copied === i ? <Check size={13} /> : <Copy size={13} />}
                      {copied === i ? "Copied" : "Copy"}
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>
        ))}

        {/* Typing indicator */}
        {loading && (
          <div className="flex items-center gap-3">
            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-slate-100 dark:bg-slate-800 text-indigo-600 dark:text-indigo-400">
              <Bot size={18} />
            </div>
            <div className="flex gap-1.5 rounded-2xl bg-slate-50 dark:bg-slate-800 px-4 py-3">
              {[0, 150, 300].map((delay) => (
                <span
                  key={delay}
                  className="h-2 w-2 animate-bounce rounded-full bg-slate-400"
                  style={{ animationDelay: `${delay}ms` }}
                />
              ))}
            </div>
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      {/* Input */}
      <footer className="border-t border-slate-100 dark:border-slate-800 p-4">
        <div className="flex items-end gap-2 rounded-2xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 p-2 shadow-sm transition focus-within:border-indigo-400 focus-within:ring-2 focus-within:ring-indigo-100 dark:focus-within:ring-indigo-900">
          <textarea
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            onKeyDown={(e) => {
              // Enter sends, Shift+Enter adds a new line
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                ask();
              }
            }}
            placeholder={
              docs.length === 0
                ? "Upload a document first"
                : "Ask a question about your documents…"
            }
            disabled={docs.length === 0}
            rows={1}
            className="max-h-32 min-h-[2.5rem] flex-1 resize-none bg-transparent px-2 py-2 text-slate-900 dark:text-slate-100 outline-none placeholder:text-slate-400 dark:placeholder:text-slate-500 disabled:cursor-not-allowed"
          />
          <button
            type="button"
            aria-label="Send"
            onClick={() => ask()}
            disabled={!question.trim() || loading || docs.length === 0}
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-600 to-violet-600 text-white shadow transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <SendHorizontal size={18} />
          </button>
        </div>
        <p className="mt-2 text-center text-xs text-slate-400 dark:text-slate-500">
          Enter to send · Shift+Enter for a new line
        </p>
      </footer>
    </section>
  );
};

export default ChatPanel;
