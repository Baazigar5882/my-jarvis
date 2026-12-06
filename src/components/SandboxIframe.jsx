"use client";

import { useMemo, useState, useEffect } from "react";

const COMMENTARY_STEPS = [
  "Initializing workspace context...",
  "Writing semantic HTML markup...",
  "Applying responsive CSS styles...",
  "Binding JavaScript event handlers...",
  "Finalizing sandbox container..."
];

export default function SandboxIframe({
  htmlContent = "",
  title = "Live Widget",
  isStreaming: externalStreaming,
}) {
  const [currentHtml, setCurrentHtml] = useState(htmlContent);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [commentaryIndex, setCommentaryIndex] = useState(0);

  // Auto-detect if code is still streaming if external prop isn't passed
  // Checks if the HTML content string is missing or actively receiving chunks
  const isCodeComplete = useMemo(() => {
    if (!htmlContent) return false;
    // If external control is provided, prioritize it
    if (typeof externalStreaming === "boolean") return !externalStreaming;
    // Otherwise, check if closing code block or complete html structure exists
    return htmlContent.includes("</html>") || htmlContent.trim().endsWith("```");
  }, [htmlContent, externalStreaming]);

  const isGenerating = !isCodeComplete;

  useEffect(() => {
    setCurrentHtml(htmlContent);
  }, [htmlContent]);

  // Cycle through commentary messages while code is being written
  useEffect(() => {
    if (!isGenerating) return;
    const interval = setInterval(() => {
      setCommentaryIndex((prev) => (prev + 1) % COMMENTARY_STEPS.length);
    }, 1500);
    return () => clearInterval(interval);
  }, [isGenerating]);

  // Lock body scrolling when modal is open
  useEffect(() => {
    if (isModalOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "unset";
    }
    return () => {
      document.body.style.overflow = "unset";
    };
  }, [isModalOpen]);

  const srcDoc = useMemo(() => {
    if (!currentHtml) return "";

    return `
      <!DOCTYPE html>
      <html lang="en">
      <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <script>
          window.onerror = function(msg, url, line) {
            window.parent.postMessage({ type: 'IFRAME_FATAL_ERROR', message: msg + ' (Line ' + line + ')' }, '*');
            return false;
          };
        </script>
        <style>
          * { box-sizing: border-box; margin: 0; padding: 0; }
          html, body {
            width: 100%;
            height: 100%;
            background-color: #18181b;
            color: #f4f4f5;
            font-family: ui-sans-serif, system-ui, -apple-system, sans-serif;
            overflow: auto;
            display: flex;
            flex-direction: column;
            align-items: center;
            justify-content: center;
            padding: 16px;
          }
          body > * { max-width: 100%; box-sizing: border-box; }
        </style>
      </head>
      <body>
        ${currentHtml}
      </body>
      </html>
    `;
  }, [currentHtml]);

  return (
    <>
      {/* Compact Status & Interactive Launcher Card */}
      <div 
        onClick={() => {
          if (!isGenerating) {
            setIsModalOpen(true);
          }
        }}
        className={`bg-[var(--bg-card,#18181b)] border rounded-2xl overflow-hidden shadow-2xl w-full flex flex-col relative my-3 transition-all duration-200 select-none ${
          isGenerating
            ? "border-[var(--border-subtle)] cursor-default opacity-90 pointer-events-none" 
            : "border-[var(--border-subtle)] hover:border-[var(--border-accent,#06b6d4)] cursor-pointer group"
        }`}
      >
        {/* Header Bar */}
        <div className="w-full flex items-center justify-between px-4 py-2.5 bg-zinc-900/60 text-[11px] font-mono text-zinc-400 border-b border-[var(--border-subtle)]">
          <span className="flex items-center gap-2 font-semibold text-zinc-200 uppercase tracking-wider">
            <span className={`w-2 h-2 rounded-full ${isGenerating ? "bg-amber-400 animate-ping" : "bg-emerald-400 animate-pulse"}`}></span>
            {title}
          </span>

          <div className="flex items-center gap-2">
            <span className="text-[10px] text-zinc-400 bg-white/5 px-2 py-0.5 rounded border border-[var(--border-subtle)] font-mono">
              Sandbox
            </span>

            {/* Expand Icon Badge */}
            <div className={`w-6 h-6 flex items-center justify-center rounded-lg border transition-all ${
              isGenerating
                ? "bg-zinc-900 text-zinc-700 border-zinc-800 opacity-30" 
                : "bg-white/5 group-hover:bg-[var(--bg-accent)] group-hover:text-[var(--text-accent)] text-zinc-400 border-[var(--border-subtle)] cursor-pointer"
            }`}>
              <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 8V4m0 0h4M4 4l5 5m11-1V4m0 0h-4m4 0l-5 5M4 16v4m0 0h4m-4 0l5-5m11 5l-5-5m5 5v-4m0 4h-4" />
              </svg>
            </div>
          </div>
        </div>

        {/* Live Progress Bar */}
        <div className="w-full h-1 bg-zinc-900 overflow-hidden relative">
          {isGenerating ? (
            <div className="h-full bg-amber-400/80 animate-pulse w-2/3 transition-all duration-300"></div>
          ) : (
            <div className="h-full bg-emerald-400 w-full transition-all duration-500"></div>
          )}
        </div>

        {/* Card Body - Live Commentary vs Interactive Ready State */}
        <div className="px-4 py-3 bg-[var(--bg-chat-ai,#1c1c20)] flex items-center justify-between gap-2 overflow-hidden">
          {isGenerating ? (
            <div className="flex items-center gap-2.5 text-xs font-mono text-amber-400/90 truncate w-full">
              <div className="w-3.5 h-3.5 border-2 border-amber-400 border-t-transparent rounded-full animate-spin shrink-0"></div>
              <span className="truncate">{COMMENTARY_STEPS[commentaryIndex]}</span>
            </div>
          ) : (
            <div className="flex items-center justify-between w-full">
              <p className="text-xs font-mono text-zinc-300 group-hover:text-zinc-100 transition-colors truncate">
                ⚡ Widget is ready. Click <span className="inline-block px-1.5 py-0.5 text-[10px] bg-white/5 border border-[var(--border-subtle)] rounded text-zinc-200 font-bold">⤢</span> to launch canvas.
              </p>
              <span className="text-xs font-mono text-zinc-300 font-medium opacity-0 group-hover:opacity-100 transition-opacity shrink-0 ml-2">
                Open →
              </span>
            </div>
          )}
        </div>
      </div>

      {/* Pop-up Modal Window */}
      {isModalOpen && !isGenerating && (
        <div 
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md p-4 animate-in fade-in duration-150"
          onClick={() => setIsModalOpen(false)}
        >
          <div 
            className="bg-[var(--bg-app-root,#141416)] border border-[var(--border-subtle)] rounded-2xl w-full max-w-5xl h-[85vh] flex flex-col shadow-2xl overflow-hidden animate-in zoom-in-95 duration-150"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-[var(--border-subtle)] bg-[var(--bg-sidebar,#18181b)] shrink-0 select-none">
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse"></span>
                <h3 className="text-sm font-mono font-bold text-zinc-200 uppercase tracking-wider">
                  {title} (Expanded View)
                </h3>
              </div>
              <button
                onClick={() => setIsModalOpen(false)}
                className="text-zinc-400 hover:text-white p-1 rounded-lg hover:bg-white/10 transition-colors cursor-pointer"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            {/* Modal Body Canvas */}
            <div className="flex-1 w-full h-full bg-zinc-950 relative overflow-hidden p-2">
              <iframe
                srcDoc={srcDoc}
                title={`${title} Modal`}
                sandbox="allow-scripts allow-forms"
                className="w-full h-full border-0 rounded-xl"
              />
            </div>
          </div>
        </div>
      )}
    </>
  );
}