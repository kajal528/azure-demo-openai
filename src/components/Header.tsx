import { FileText, Moon, Sparkles, Sun } from "lucide-react";
import type { Theme } from "../hooks/useTheme";

interface Props {
  count: number;
  max: number;
  theme: Theme;
  onToggleTheme: () => void;
}

const Header = ({ count, max, theme, onToggleTheme }: Props) => {
  const percent = Math.min(100, Math.round((count / max) * 100));

  return (
    <header className="border-b border-slate-200/70 dark:border-slate-800 bg-white/70 dark:bg-slate-900/70 backdrop-blur">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-fuchsia-500 text-white shadow-md shadow-indigo-200">
            <Sparkles size={20} />
          </div>
          <div>
            <h1 className="text-lg font-bold leading-tight text-slate-900 dark:text-slate-100">
            AI Knowledge Assistant
            </h1>
            <p className="hidden text-xs text-slate-500 dark:text-slate-400 sm:block">
              Ask questions across your PDFs
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div className="flex items-center gap-3 rounded-full border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 shadow-sm">
            <FileText size={16} className="text-indigo-500" />
            <div>
              <p className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                {count} / {max} documents
              </p>
              <div className="mt-1 h-1 w-24 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                <div
                  className={`h-full rounded-full transition-all ${
                    percent >= 100 ? "bg-amber-500" : "bg-indigo-500"
                  }`}
                  style={{ width: `${percent}%` }}
                />
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={
              theme === "dark" ? "Switch to light mode" : "Switch to dark mode"
            }
            title={theme === "dark" ? "Light mode" : "Dark mode"}
            className="flex h-10 w-10 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-600 shadow-sm transition hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            {theme === "dark" ? <Sun size={18} /> : <Moon size={18} />}
          </button>
        </div>
      </div>
    </header>
  );
};

export default Header;