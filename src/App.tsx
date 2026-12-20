import { useCallback, useEffect, useRef, useState } from "react";
import { documentsApi, errorMessage } from "./services/api";
import UploadDocument from "./components/UploadDocument";
import DocumentList from "./components/DocumentList";
import ChatPanel from "./components/ChatPanel";
import Header from "./components/Header";
import Toast from "./components/Toast";
import type { DocumentItem } from "./types/Document";
import { useTheme } from "./hooks/useTheme";

// Only used for the counter and to disable upload. The backend enforces it.
const MAX_DOCUMENTS = Number(import.meta.env.VITE_MAX_DOCUMENTS ?? 5);
// While the tab is open we ask the server for the list this often. It counts as
// activity, so documents of an open tab are never deleted for inactivity.
const HEARTBEAT_MS = 2 * 60 * 1000;

function App() {
  const [docs, setDocs] = useState<DocumentItem[]>([]);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [error, setError] = useState("");
  const { theme, toggle: toggleTheme } = useTheme();

  // Store a fresh list from the server
  const applyList = useCallback((list: DocumentItem[]) => {
    setDocs(list);
    // Forget selections for documents that no longer exist
    setSelectedIds((prev) => prev.filter((id) => list.some((d) => d.id === id)));
    setError("");
  }, []);

  const refresh = useCallback(async () => {
    try {
      applyList(await documentsApi.list());
    } catch (e) {
      setError(errorMessage(e));
    }
  }, [applyList]);

    // Always holds the latest list (used by the heartbeat below)
    const docsRef = useRef<DocumentItem[]>([]);
    useEffect(() => {
      docsRef.current = docs;
    }, [docs]);
  
    // Keeps the session alive and notices when the server removed our documents
    const checkSession = useCallback(async () => {
      try {
        const list = await documentsApi.list();
        const hadDocs = docsRef.current.length > 0;
        applyList(list);
        if (hadDocs && list.length === 0) {
          setError("Your documents were removed after a period of inactivity.");
        }
      } catch {
        // Ignore short network problems; the next check will try again
      }
    }, [applyList]);
  
    useEffect(() => {
      const timer = setInterval(checkSession, HEARTBEAT_MS);
  
      // Coming back to the tab (e.g. after the laptop slept): check right away
      const onVisible = () => {
        if (document.visibilityState === "visible") checkSession();
      };
      document.addEventListener("visibilitychange", onVisible);
  
      return () => {
        clearInterval(timer);
        document.removeEventListener("visibilitychange", onVisible);
      };
    }, [checkSession]);

  // Load the documents once when the page opens
  useEffect(() => {
    let cancelled = false;

    documentsApi
      .list()
      .then((list) => {
        if (!cancelled) applyList(list);
      })
      .catch((e) => {
        if (!cancelled) setError(errorMessage(e));
      });

    return () => {
      cancelled = true;
    };
  }, [applyList]);

  const toggle = (id: string) =>
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    );

  const handleUploaded = async (doc: DocumentItem) => {
    // Newly uploaded, readable documents are selected automatically
    if (doc.status === "READY") {
      setSelectedIds((prev) => [...prev, doc.id]);
    }
    await refresh();
  };

  const handleDelete = async (doc: DocumentItem) => {
    if (!window.confirm(`Delete "${doc.name}"? This cannot be undone.`)) return;

    try {
      await documentsApi.remove(doc.id);
      await refresh();
    } catch (e) {
      setError(errorMessage(e));
    }
  };

  return (
    <div className="flex min-h-screen flex-col bg-gradient-to-br from-indigo-50 via-white to-fuchsia-50 lg:h-screen dark:from-slate-950 dark:via-slate-900 dark:to-indigo-950">
      <Header
        count={docs.length}
        max={MAX_DOCUMENTS}
        theme={theme}
        onToggleTheme={toggleTheme}
      />

      {error && <Toast message={error} onClose={() => setError("")} />}

      <main className="mx-auto grid w-full max-w-7xl flex-1 gap-5 p-4 sm:p-6 lg:min-h-0 lg:grid-cols-[380px_1fr]">
        <aside className="space-y-5 lg:min-h-0 lg:overflow-y-auto lg:pr-1">
          <UploadDocument
            onUploaded={handleUploaded}
            disabled={docs.length >= MAX_DOCUMENTS}
          />
          <DocumentList
            docs={docs}
            selectedIds={selectedIds}
            onToggle={toggle}
            onDelete={handleDelete}
          />
        </aside>

        <div className="h-[75vh] lg:h-auto lg:min-h-0">
          <ChatPanel docs={docs} selectedIds={selectedIds} />
        </div>
      </main>
    </div>
  );
}

export default App;