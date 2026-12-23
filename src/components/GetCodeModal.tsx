"use client";

import { useState } from "react";
import { Check, Code2, Copy, Download, X } from "lucide-react";

interface GetCodeModalProps {
  isOpen: boolean;
  onClose: () => void;
  htmlCode: string;
  slug: string;
  destinationName: string;
}

export function GetCodeModal({
  isOpen,
  onClose,
  htmlCode,
  slug,
  destinationName,
}: GetCodeModalProps) {
  const [copied, setCopied] = useState(false);

  if (!isOpen) return null;

  const lineCount = htmlCode.split(/\r?\n/).length;
  const charCount = htmlCode.length;

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(htmlCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      const textarea = document.createElement("textarea");
      textarea.value = htmlCode;
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand("copy");
      document.body.removeChild(textarea);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    }
  }

  function handleDownload() {
    const safeSlug = (slug || "bagpacker-guide").replace(/[^a-z0-9-_]+/gi, "-").toLowerCase();
    const blob = new Blob([htmlCode], { type: "text/html;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${safeSlug}.html`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-2 backdrop-blur-sm sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="getCodeModalTitle"
    >
      <div className="flex max-h-[90vh] w-[95vw] max-w-4xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl sm:w-full">
        {/* Header */}
        <div className="flex shrink-0 items-start justify-between gap-3 border-b border-slate-200 px-4 py-3.5 sm:items-center sm:gap-4 sm:px-6 sm:py-4">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-orange-200 bg-orange-50 text-[#f97316] sm:h-10 sm:w-10">
              <Code2 className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <h2 id="getCodeModalTitle" className="truncate text-sm font-extrabold text-[#0f172a] sm:text-base">
                Copy-Ready HTML / CSS / JS — {destinationName}
              </h2>
              <p className="text-xs text-slate-500">
                All CSS classes, responsive breakpoints, SVG icons, and scripts are self-contained and ready for WordPress Custom HTML / Elementor.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="inline-flex min-h-[40px] min-w-[40px] shrink-0 items-center justify-center rounded-lg p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Meta Bar */}
        <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-slate-100 bg-[#f8fafc] px-4 py-2.5 sm:px-6 sm:py-3">
          <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-slate-600">
            <span className="rounded-full border border-slate-200 bg-white px-2.5 py-1">
              {lineCount.toLocaleString()} lines
            </span>
            <span className="rounded-full border border-slate-200 bg-white px-2.5 py-1">
              {charCount.toLocaleString()} chars
            </span>
            <span className="hidden rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-emerald-700 sm:inline-block">
              WordPress Custom HTML Ready
            </span>
          </div>
        </div>

        {/* Code Preview */}
        <div className="min-h-0 flex-1 overflow-auto bg-slate-950 p-3.5 sm:p-5">
          <pre className="whitespace-pre-wrap break-words font-mono text-[11px] leading-relaxed text-slate-200 sm:text-xs">
            <code>{htmlCode}</code>
          </pre>
        </div>

        {/* Toast confirmation inside modal */}
        {copied && (
          <div className="shrink-0 border-t border-emerald-200 bg-emerald-50 px-4 py-2 text-center text-xs font-bold text-emerald-800 sm:px-6 sm:py-2.5">
            Complete HTML + CSS + JS copied to clipboard — paste directly into a WordPress Custom HTML or Elementor HTML block.
          </div>
        )}

        {/* Persistent Sticky Footer Actions */}
        <div className="flex shrink-0 flex-col-reverse gap-2 border-t border-slate-200 bg-white px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <button
            type="button"
            onClick={onClose}
            className="inline-flex min-h-[40px] w-full items-center justify-center rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-slate-700 transition hover:bg-slate-50 sm:w-auto"
          >
            Close
          </button>

          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <button
              type="button"
              onClick={handleDownload}
              className="inline-flex min-h-[40px] w-full items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-[#0f172a] transition hover:border-orange-300 hover:bg-orange-50/40 sm:w-auto"
            >
              <Download className="h-4 w-4 shrink-0 text-[#f97316]" />
              <span className="truncate">Download {(slug || "guide")}.html</span>
            </button>

            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex min-h-[40px] w-full items-center justify-center gap-1.5 rounded-xl bg-[#f97316] px-4 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-[#ea580c] sm:w-auto"
            >
              {copied ? <Check className="h-4 w-4 shrink-0" /> : <Copy className="h-4 w-4 shrink-0" />}
              <span>{copied ? "Copied Complete Code!" : "Copy Complete Code"}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
