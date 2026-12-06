"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import SandboxIframe from "@/components/SandboxIframe";
import VideoPlayer from "@/components/VideoPlayer";
import { AVAILABLE_THEMES } from "@/config/themes";

// Helper function to fetch active theme labels
const getLabels = (layoutId) => {
  const theme = AVAILABLE_THEMES.find((t) => t.id === layoutId);
  return theme?.labels || AVAILABLE_THEMES[1].labels; // Fallback to classic
};

// --- CONSTANTS ---
const AVAILABLE_MODELS = [
  { id: "openrouter/free", name: "GLM 5.2 (OpenRouter)" },
  { id: "deepseek/deepseek-v4-flash", name: "DeepSeek v4 Flash" },
  { id: "google/gemini-2.5-flash", name: "Gemini 2.5 Flash" },
];

const DEFAULT_TAB_NAME = "New Timeline";
const GREETING_LOOKUP = ["hi", "hello", "hey", "how are you", "yo", "greetings"];

// --- ARCHITECTURAL DEFINITION: The "Worth Worthy" Rule Matrix ---
const isChatWorthSaving = (session) => {
  if (!session) return false;
  
  // IF IT HAS MESSAGES, ALWAYS SAVE IT. 
  // The previous greeting-deletion logic was destroying active sessions from the UI.
  if (session.messages && session.messages.length > 0) {
    return true;
  }

  return false;
};

let idCounter = 0;
const generateId = () => `${Date.now()}-${idCounter++}`;

const createNewTab = (name = DEFAULT_TAB_NAME) => ({
  id: generateId(),
  tabName: name,
  activeModel: AVAILABLE_MODELS[0].id,
  customPrompt: "",
  tabIsLoading: false,
  messages: [],
});

const createNewSession = () => ({
  sessionId: generateId(),
  title: "New Timeline",
  activeModel: AVAILABLE_MODELS[0].id,
  messages: [],
  createdAt: new Date().toISOString(),
  isPinned: false,
  sessionIsLoading: false,
});

// --- ICONS ---
const IconMasterAI = () => (
  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9.813 15.904L9 18.75l-.813-2.846a4.5 4.5 0 00-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 003.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 003.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 00-3.09 3.09zM18.259 8.715L18 9.75l-.259-1.035a3.375 3.375 0 00-2.455-2.456L14.25 6l1.036-.259a3.375 3.375 0 002.455-2.456L18 2.25l.259 1.035a3.375 3.375 0 002.455 2.456L21.75 6l-1.036.259a3.375 3.375 0 00-2.455 2.456z" />
  </svg>
);
const IconNexus = () => (
  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M6.429 9.75L2.25 12l4.179 2.25m0-4.5l5.571 3 5.571-3m-11.142 0L2.25 7.5 12 2.25l9.75 5.25-4.179 2.25m0 0L12 12.75 6.429 9.75m11.142 0l4.179 2.25-9.75 5.25-9.75-5.25 4.179-2.25" />
  </svg>
);
const IconSynapse = () => (
  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M3.75 13.5l10.5-11.25L12 10.5h8.25L9.75 21.75 12 13.5H3.75z" />
  </svg>
);
const IconPlus = () => (
  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.5v15m7.5-7.5h-15" />
  </svg>
);
const IconSettings = () => (
  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path 
      strokeLinecap="round" 
      strokeLinejoin="round" 
      strokeWidth={1.75} 
      d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" 
    />
    <path 
      strokeLinecap="round" 
      strokeLinejoin="round" 
      strokeWidth={1.75} 
      d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" 
    />
  </svg>
);
const IconUser = () => (
  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M17.982 18.725A7.488 7.488 0 0012 15.75a7.488 7.488 0 00-5.982 2.975m11.963 0a9 9 0 10-11.963 0m11.963 0A8.966 8.966 0 0112 21a8.966 8.966 0 01-5.982-2.275M15 9.75a3 3 0 11-6 0 3 3 0 016 0z" />
  </svg>
);
const IconX = () => (
  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
  </svg>
);
const IconChevronDown = () => (
  <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
  </svg>
);
const IconRefresh = () => (
  <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16.023 9.348h4.992v-.001M2.985 19.644v-4.992m0 0h4.992m-4.993 0l3.181 3.183a8.25 8.25 0 0013.803-3.7M4.031 9.865a8.25 8.25 0 0113.803-3.7l3.181 3.182" />
  </svg>
);
const IconDots = () => (
  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2}>
    <circle cx="12" cy="5" r="1" fill="currentColor" />
    <circle cx="12" cy="12" r="1" fill="currentColor" />
    <circle cx="12" cy="19" r="1" fill="currentColor" />
  </svg>
);
const IconPin = () => (
  <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a7 7 0 10-14 0v2M12 15v3" />
  </svg>
);
const IconEdit = () => (
  <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16.862 4.487l1.687-1.688a1.875 1.875 0 112.652 2.652L10.582 16.07a4.5 4.5 0 01-1.897 1.13L6 18l.8-2.685a4.5 4.5 0 011.13-1.897l8.932-8.931zm0 0L19.5 7.125M18 14v4.75A2.25 2.25 0 0115.75 21H5.25A2.25 2.25 0 013 18.75V8.25A2.25 2.25 0 015.25 6H10" />
  </svg>
);
const IconDelete = () => (
  <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h14" />
  </svg>
);
const IconArchive = () => (
  <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3.75 9.776c.112-.017.227-.026.344-.026h15.812c.117 0 .232.009.344.026m0 0a17.152 17.152 0 013.812 1.066c.382.422.608.99.608 1.59v7.356c0 .6-.226 1.168-.608 1.59a17.152 17.152 0 01-3.812 1.066m0 0V9.776m0 0a17.152 17.152 0 01-3.812-1.066 17.152 17.152 0 00-3.812-1.066m0 0h15.812" />
  </svg>
);
const IconPaperclip = () => (
  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={1.5}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M18.375 12.739l-7.693 7.693a4.5 4.5 0 01-6.364-6.364l10.94-10.94A3 3 0 1119.5 7.372L8.552 18.32m.009-.01l-.01.01m5.699-9.941l-7.81 7.81a1.5 1.5 0 002.112 2.13" />
  </svg>
);
const IconMic = () => (
  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={1.5}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M12 18.75a6 6 0 006-6v-1.5m-6 7.5a6 6 0 01-6-6v-1.5m6 7.5v3.75m-3.75 0h7.5M12 15.75a3 3 0 01-3-3V4.5a3 3 0 116 0v8.25a3 3 0 01-3 3z" />
  </svg>
);
const IconMicActive = () => (
  <svg className="w-5 h-5 animate-pulse" fill="currentColor" viewBox="0 0 24 24">
    <path d="M12 14c1.66 0 3-1.34 3-3V5c0-1.66-1.34-3-3-3S9 3.34 9 5v6c0 1.66 1.34 3 3 3z" />
    <path d="M17 11c0 2.76-2.24 5-5 5s-5-2.24-5-5H5c0 3.53 2.61 6.43 6 6.92V21h2v-3.08c3.39-.49 6-3.39 6-6.92h-2z" />
  </svg>
);
const IconTrashX = () => (
  <svg className="w-4 h-4 text-red-400" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
  </svg>
);
const IconVolume = () => (
  <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={1.5}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M19.114 5.636a9 9 0 010 12.728M16.463 8.288a5.25 5.25 0 010 7.424M6.75 8.25l4.72-4.72a.75.75 0 011.28.53v15.88a.75.75 0 01-1.28.53l-4.72-4.72H4.51c-.88 0-1.704-.507-1.938-1.354A9.01 9.01 0 012.25 12c0-.83.112-1.633.322-2.396C2.806 8.757 3.63 8.25 4.51 8.25h2.24z" />
  </svg>
);

// --- MARKDOWN RENDERING LAYERS ---
const markdownComponents = {
  p: ({ node, ...props }) => <div className="mb-3 last:mb-0 text-zinc-200 leading-relaxed break-words" {...props} />,
  ol: ({ node, ...props }) => <ol className="list-decimal pl-5 mb-3 space-y-1.5 text-zinc-200" {...props} />,
  ul: ({ node, ...props }) => <ul className="list-disc pl-5 mb-3 space-y-1.5 text-zinc-200" {...props} />,
  li: ({ node, ...props }) => <li className="text-zinc-200 break-words" {...props} />,
  h1: ({ node, ...props }) => <h1 className="text-xl font-bold text-white mt-5 mb-2.5 border-b border-[var(--border-subtle)] pb-1" {...props} />,
  h2: ({ node, ...props }) => <h2 className="text-lg font-semibold text-zinc-100 mt-4 mb-2" {...props} />,
  h3: ({ node, ...props }) => <h3 className="text-base font-medium text-zinc-200 mt-3 mb-1.5" {...props} />,
  strong: ({ node, ...props }) => <strong className="font-bold text-[var(--text-highlight,#06b6d4)]" {...props} />,
  
  // Custom Media Router for Images and Videos
  img: ({ src, alt, ...props }) => {
    const isVideo = alt === "video_asset" || src?.endsWith(".mp4") || src?.includes("video");

    if (isVideo) {
      return <VideoPlayer src={src} />;
    }

    return (
      <img
        src={src}
        alt={alt || "Generated Visual"}
        className="max-w-full rounded-lg my-2 shadow-md border border-[var(--border-subtle)]"
        {...props}
      />
    );
  },

  code: ({ node, inline, className, children, ...props }) => {
    const match = /language-(\w+)/.exec(className || "");
    const codeString = String(children).replace(/\n$/, "");
    const isHtml = match && match[1].toLowerCase() === "html";

    const [isCodeModalOpen, setIsCodeModalOpen] = useState(false);

    if (!inline && match) {
      return (
        <div className="my-4 space-y-2 max-w-full">
          {/* Live Sandbox for HTML Widgets */}
          {isHtml && (
            <SandboxIframe 
              htmlContent={codeString} 
              title="Live Widget" 
            />
          )}

          {/* Source Code Modal Button */}
          <div className="flex items-center gap-2 pt-0.5">
            <button
              onClick={() => setIsCodeModalOpen(true)}
              className="text-xs font-mono text-zinc-300 hover:text-[var(--text-highlight,#06b6d4)] bg-[var(--bg-card)] border border-[var(--border-subtle)] px-3 py-1.5 rounded-lg transition-all shadow-md flex items-center gap-1.5 active:scale-95 cursor-pointer"
            >
              <svg className="w-3.5 h-3.5 text-[var(--accent-color,#06b6d4)]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 20l4-16m4 4l4 4-4 4M6 16l-4-4 4-4" />
              </svg>
              Show Source Code
            </button>

            {/* Source Code Inspection Modal */}
            {isCodeModalOpen && (
              <div 
                className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md p-4"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="bg-zinc-900 border border-zinc-700 rounded-2xl w-full max-w-4xl max-h-[85vh] flex flex-col shadow-2xl overflow-hidden">
                  <div className="flex items-center justify-between px-6 py-4 border-b border-zinc-800 bg-zinc-950 shrink-0 select-none">
                    <div className="flex items-center gap-2">
                      <span className="w-2.5 h-2.5 rounded-full bg-cyan-400"></span>
                      <h3 className="text-sm font-mono font-bold text-zinc-200 uppercase tracking-wider">
                        Source Code 
                      </h3>
                    </div>
                    <div className="flex items-center gap-3">
                      <button
                        onClick={async () => {
                          try {
                            await navigator.clipboard.writeText(codeString);
                          } catch {
                            const t = document.createElement("textarea");
                            t.value = codeString;
                            document.body.appendChild(t);
                            t.select();
                            document.execCommand("copy");
                            document.body.removeChild(t);
                          }
                        }}
                        className="px-3 py-1.5 bg-cyan-600 hover:bg-cyan-500 text-white rounded-lg text-xs font-mono font-medium transition-all"
                      >
                        Copy Code
                      </button>
                      <button
                        onClick={() => setIsCodeModalOpen(false)}
                        className="text-zinc-400 hover:text-white p-1 rounded-lg hover:bg-zinc-800 transition-colors"
                      >
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                        </svg>
                      </button>
                    </div>
                  </div>

                  <div className="flex-1 p-6 overflow-auto bg-zinc-950 text-left">
                    <pre className="font-mono text-xs leading-relaxed text-zinc-300">
                      <code>{codeString}</code>
                    </pre>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      );
    }
    return (
      <code className="bg-[var(--code-bg)] border border-[var(--code-border)] rounded px-1.5 py-0.5 text-xs font-mono text-[var(--code-text)] break-words whitespace-normal inline-block max-w-full" {...props}>
        {children}
      </code>
    );
  },
};

// --- STREAM STATE CONTAINER HOOK ---
function useStreamEngine(initialState, storageKey, activeIdKey) {
  const [state, setState] = useState(initialState);
  const isInitialMount = useRef(true);
  const abortControllersRef = useRef({});
  const scrollContainerRef = useRef(null);
  const messagesEndRef = useRef(null);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(storageKey);
      const savedId = localStorage.getItem(activeIdKey);
      if (saved) {
        const parsed = JSON.parse(saved);
        let cleanId = null;
        if (savedId) cleanId = JSON.parse(savedId);
        const idExists = parsed.sessions?.some(s => s.sessionId === cleanId) || parsed.tabs?.some(t => t.id === cleanId);
        setState((prev) => ({ 
          ...prev, 
          ...parsed,
          activeId: idExists ? cleanId : null
        })); 
      }
    } catch (e) { console.error("Failed to restore storage:", e); }
  }, [storageKey, activeIdKey]);

  useEffect(() => {
    if (isInitialMount.current) { 
      isInitialMount.current = false; 
      return; 
    }
    try {
      let pureState = JSON.parse(JSON.stringify(state));
      if (pureState.sessions) {
        pureState.sessions = pureState.sessions.filter(isChatWorthSaving).map(s => ({ 
          ...s, sessionIsLoading: false, messages: s.messages.map(m => ({ ...m, media: null, rawVisionContent: null }))
        }));
      }
      if (pureState.tabs) {
        pureState.tabs = pureState.tabs.map(t => ({ 
          ...t, tabIsLoading: false, messages: t.messages.map(m => ({ ...m, media: null, rawVisionContent: null }))
        }));
      }
      localStorage.setItem(storageKey, JSON.stringify(pureState));
      localStorage.setItem(activeIdKey, JSON.stringify(state.activeId));
    } catch (e) { console.error("Failed to commit state to disk:", e); }
  }, [state, storageKey, activeIdKey]);

  const stateRef = useRef(state);
  useEffect(() => { stateRef.current = state; }, [state]);

  const executeStream = useCallback(async (historyToSend, modelToUse, targetId, streamKey, isImageGen = false, imagePayload = null) => {
    let accumulatedText = "";
    let customPromptPayload = "";
    const currentState = stateRef.current;
    
    if (currentState.sessions) {
      customPromptPayload = currentState.sessions.find((s) => s.sessionId === streamKey)?.customPrompt || "";
    } else if (currentState.tabs) {
      customPromptPayload = currentState.tabs.find((t) => t.id === streamKey)?.customPrompt || "";
    }

    try {
      const controller = new AbortController(); 
      abortControllersRef.current[streamKey] = controller;
      
      // NEW UPDATED FETCH CALL:
const res = await fetch("/api/chat", { 
  method: "POST", 
  headers: { "Content-Type": "application/json" }, 
  body: JSON.stringify({ 
      messages: historyToSend, 
      model: modelToUse, 
      customPrompt: customPromptPayload,
      soulCoreConfig: {
        givenName: typeof window !== "undefined" ? (localStorage.getItem("soulCore_name") || "Master AI") : "Master AI",
        persona: typeof window !== "undefined" ? (localStorage.getItem("soulCore_persona") || "") : "",
        outputFormat: typeof window !== "undefined" ? (localStorage.getItem("soulCore_outputFormat") || "") : "",
        isLocked: typeof window !== "undefined" ? (localStorage.getItem("soulCore_isLocked") === "true") : false,
        currentLayout: typeof window !== "undefined" ? (localStorage.getItem("lumi_layout_theme") || "metallic") : "metallic"
      }
    }), 
  signal: controller.signal 
});
      
            // BULLETPROOF READER: Handle both streams and raw text fallbacks
      const contentType = res.headers.get("content-type") || "";
      
      // If backend sends plain text (error or fallback), force it directly into the UI
      if (contentType.includes("text/plain")) {
        const text = await res.text();
        if (text) {
          setState(prev => {
            const updateMsgs = (msgs) => msgs.map(m => m.id === targetId ? { ...m, text } : m);
            if (prev.sessions) return { ...prev, sessions: prev.sessions.map(s => s.messages.some(m => m.id === targetId) ? { ...s, messages: updateMsgs(s.messages) } : s) };
            if (prev.tabs) return { ...prev, tabs: prev.tabs.map(t => t.messages.some(m => m.id === targetId) ? { ...t, messages: updateMsgs(t.messages) } : t) };
            return prev;
          });
        }
        return; 
      }

      if (!res.ok) throw new Error("Stream failure.");
      const reader = res.body.getReader(); 
      const decoder = new TextDecoder(); 
      let buffer = "";
      
           while (true) { 
        const { done, value } = await reader.read(); 
        if (done) break; 
        
        buffer += decoder.decode(value, { stream: true }); 
        const lines = buffer.split("\n"); 
        buffer = lines.pop() || ""; 
        
        for (const line of lines) { 
          const trimmed = line.trim(); 
          if (!trimmed.startsWith("data: ")) continue; 
          const dataStr = trimmed.slice(6).trim(); 
          
          // BULLETPROOF FIX: Skip empty data payloads that break the parser sync
          if (!dataStr || dataStr === "[DONE]") continue; 
          
try { 
            const parsed = JSON.parse(dataStr); 
            
            // 1. Capture dynamic status/stage events from backend tools (RAG, Web search)
            if (parsed.type === "status" && parsed.stage) {
              setState(prev => {
                const updateStatus = (msgs) => msgs.map(m => m.id === targetId ? { ...m, activeStatus: parsed.stage } : m);
                if (prev.sessions) return { ...prev, sessions: prev.sessions.map(s => s.sessionId === streamKey || s.sessionId === prev.activeId ? { ...s, messages: updateStatus(s.messages) } : s) };
                if (prev.tabs) return { ...prev, tabs: prev.tabs.map(t => t.id === streamKey || t.id === prev.activeId ? { ...t, messages: updateStatus(t.messages) } : t) };
                return prev;
              });
              continue;
            }

            // 2. Standard token content parsing
            const chunk = parsed.choices?.[0]?.delta?.content || (typeof parsed.delta === "string" ? parsed.delta : "");
            
            if (chunk) { 
              accumulatedText += chunk; 

              setState(prev => { 
                const updateMsgs = (msgs) => msgs.map(m => {
                  if (m.id !== targetId) return m;
                  if (Array.isArray(m.versions)) {
                    const targetIdx = m.versionIndex ?? (m.versions.length - 1);
                    const updatedVersions = [...m.versions];
                    updatedVersions[targetIdx] = accumulatedText;
                    return { ...m, versions: updatedVersions, text: accumulatedText, activeStatus: null };
                  }
                  return { ...m, text: accumulatedText, versions: [accumulatedText], versionIndex: 0, activeStatus: null };
                });

                if (prev.sessions && prev.sessions.length > 0) {
                  return { 
                    ...prev, 
                    sessions: prev.sessions.map(s => {
                      const isTargetSession = s.sessionId === streamKey || s.sessionId === prev.activeId || s.messages.some(m => m.id === targetId);
                      return isTargetSession ? { ...s, messages: updateMsgs(s.messages) } : s;
                    })
                  }; 
                }
                if (prev.tabs && prev.tabs.length > 0) {
                  return { 
                    ...prev, 
                    tabs: prev.tabs.map(t => {
                      const isTargetTab = t.id === streamKey || t.id === prev.activeId || t.messages.some(m => m.id === targetId);
                      return isTargetTab ? { ...t, messages: updateMsgs(t.messages) } : t;
                    })
                  }; 
                }
                return prev; 
              }); 
            }
            
          } catch (e) {} 
        } 
      }
    } catch (error) {
      if (error.name !== "AbortError") { 
        setState(prev => ({
          ...prev,
          sessions: prev.sessions?.map(s => ({
            ...s, messages: s.messages.map(m => m.id === targetId ? { ...m, text: "Error: " + error.message } : m)
          }))
        }));
      }
    } finally { 
      delete abortControllersRef.current[streamKey]; 
      setState(prev => ({
        ...prev,
        sessions: prev.sessions?.map(s => s.sessionId === streamKey ? { ...s, sessionIsLoading: false } : s),
        tabs: prev.tabs?.map(t => t.id === streamKey ? { ...t, tabIsLoading: false } : t)
      })); 
    }
  }, []);

  const stopGenerating = useCallback((id) => { 
    if (abortControllersRef.current[id]) { 
      abortControllersRef.current[id].abort(); 
      delete abortControllersRef.current[id]; 
    } 
    setState(prev => ({
      ...prev,
      sessions: prev.sessions?.map(s => s.sessionId === id ? { 
        ...s, 
        sessionIsLoading: false,
        // Filter out empty AI messages left behind by Abort
        messages: s.messages.filter(m => !(m.sender === "ai" && !m.text))
      } : s),
      tabs: prev.tabs?.map(t => t.id === id ? { 
        ...t, 
        tabIsLoading: false,
        messages: t.messages.filter(m => !(m.sender === "ai" && !m.text))
      } : t)
    })); 
  }, []);

  return { state, setState, scrollContainerRef, messagesEndRef, executeStream, stopGenerating };
}

// --- UTILITY: Compress Image to Base64 ---
const compressImageToBase64 = (file, maxWidth = 1024, quality = 0.7) => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (event) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        let width = img.width;
        let height = img.height;

        if (width > maxWidth) {
          height = (maxWidth / width) * height;
          width = maxWidth;
        }

        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, width, height);
        
        const dataUrl = canvas.toDataURL('image/jpeg', quality);
        resolve(dataUrl);
      };
      img.onerror = reject;
      img.src = event.target.result;
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
};

// --- MASTER AI PANEL SYSTEM ---
function MasterAICore({ engine, currentLayout, isSidebarOpen }) {
  const labels = getLabels(currentLayout);
  const { state, setState, scrollContainerRef, messagesEndRef, executeStream, stopGenerating } = engine;
  const [inputText, setInputText] = useState("");
  const [editingMessageId, setEditingMessageId] = useState(null);
  const [editedText, setEditedText] = useState("");
  const [showScrollBtn, setShowScrollBtn] = useState(false);
  
  const resendEditedMessage = () => { 
    if (!editedText.trim() || isLoading) return; 
    const editIdx = activeSession.messages.findIndex(m => m.id === editingMessageId); 
    if (editIdx === -1) return; 
    
    const memoryTree = activeSession.messages.slice(0, editIdx).map(m => ({ 
      role: m.sender === "user" ? "user" : "assistant", 
      content: getMessageText(m) 
    })); 
    memoryTree.push({ role: "user", content: editedText.trim() }); 
    
    const uId = generateId(), aId = generateId(); 
    
    setState(prev => ({ 
      ...prev, 
      sessions: prev.sessions.map(s => s.sessionId === state.activeId 
        ? { 
            ...s, 
            sessionIsLoading: true, 
            messages: [
              ...s.messages.slice(0, editIdx), 
              { id: uId, text: editedText.trim(), sender: "user", timestamp: new Date().toISOString() }, 
              { id: aId, text: "", sender: "ai", versions: [""], versionIndex: 0, timestamp: new Date().toISOString() }
            ] 
          } 
        : s
      ) 
    })); 
    
    setEditingMessageId(null); 
    executeStream(memoryTree, activeSession?.activeModel || AVAILABLE_MODELS[0].id, aId, state.activeId); 
  };
// Helper to retrieve active version text and strip raw <think> tags cleanly
  const getMessageText = (msg) => {
    let rawText = "";
    if (Array.isArray(msg.versions) && msg.versions.length > 0) {
      const idx = msg.versionIndex ?? (msg.versions.length - 1);
      rawText = msg.versions[idx] || "";
    } else {
      rawText = msg.text || "";
    }

    // Strip completed <think>...</think> blocks and dangling open <think> during stream
    return rawText
      .replace(/<think>[\s\S]*?<\/think>/gi, "")
      .replace(/<think>[\s\S]*/gi, "")
      .trim();
  };

  // Helper to switch active output version
  const switchMessageVersion = (msgId, newIndex) => {
    setState(prev => ({
      ...prev,
      sessions: prev.sessions.map(s => {
        if (s.sessionId !== state.activeId) return s;
        return {
          ...s,
          messages: s.messages.map(m => {
            if (m.id !== msgId) return m;
            return { ...m, versionIndex: newIndex };
          })
        };
      })
    }));
  };
  
  // Multimodal & Voice States
  const [attachedMedia, setAttachedMedia] = useState([]);
  const [mediaError, setMediaError] = useState("");
  const [isRecording, setIsRecording] = useState(false);
  const fileInputRef = useRef(null);
  const recognitionRef = useRef(null);
  const silenceTimerRef = useRef(null);

  const activeSession = state.sessions?.find(s => s.sessionId === state.activeId);
  const isLoading = activeSession?.sessionIsLoading || false;
  const isAtBottomRef = useRef(true);

  const handleScroll = () => {
    const container = scrollContainerRef.current;
    if (!container) return;
    const isBottom = container.scrollHeight - container.scrollTop - container.clientHeight < 120;
    isAtBottomRef.current = isBottom;
    setShowScrollBtn(!isBottom);
  };

  const scrollToBottom = () => {
    if (scrollContainerRef.current) {
      scrollContainerRef.current.scrollTo({
        top: scrollContainerRef.current.scrollHeight,
        behavior: "smooth"
      });
    }
  };

  useEffect(() => {
    if (isAtBottomRef.current && scrollContainerRef.current) {
      scrollContainerRef.current.scrollTop = scrollContainerRef.current.scrollHeight;
    }
  }, [activeSession?.messages, isLoading]);

// Lock scroll position during container width/height shifts (e.g., sidebar toggles)
useEffect(() => {
  const container = scrollContainerRef.current;
  if (!container) return;

  const handleResize = () => {
    if (isAtBottomRef.current) {
      container.scrollTop = container.scrollHeight;
    }
  };

  const observer = new ResizeObserver(() => {
    // Keep scroll anchored smoothly while layout transitions
    requestAnimationFrame(handleResize);
  });

  observer.observe(container);

  return () => {
    observer.disconnect();
  };
}, [scrollContainerRef]);

  // 1. Utility: Copy active chat as Markdown
const handleCopyChatMarkdown = async () => {
  if (!activeSession?.messages || activeSession.messages.length === 0) return;

  const markdownText = activeSession.messages
    .map((msg) => `**${msg.sender === "user" ? "User" : "LUMI AI"}**:\n${msg.text}\n`)
    .join("\n---\n\n");

  try {
    await navigator.clipboard.writeText(markdownText);
    alert("Chat timeline copied to clipboard as Markdown!");
  } catch (err) {
    console.error("Failed to copy chat:", err);
  }
};

// 2. Utility: Export active chat as a downloadable Markdown file
const handleExportChatFile = () => {
  if (!activeSession?.messages || activeSession.messages.length === 0) return;

  const fileData = `# ${activeSession.title || "LUMI AI Chat Timeline"}\nDate: ${new Date().toLocaleDateString()}\n\n` +
    activeSession.messages
      .map((msg) => `### ${msg.sender === "user" ? "User" : "LUMI AI"}\n${msg.text}\n`)
      .join("\n---\n\n");

  const blob = new Blob([fileData], { type: "text/markdown" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `${(activeSession.title || "chat-timeline").toLowerCase().replace(/\s+/g, "-")}.md`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
};

  // --- SAFE MIC SHUTDOWN HANDLER ---
  const stopMicrophone = useCallback(() => {
    if (silenceTimerRef.current) {
      clearTimeout(silenceTimerRef.current);
      silenceTimerRef.current = null;
    }
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch (e) {}
      recognitionRef.current = null;
    }
    setIsRecording(false);
  }, []);

  useEffect(() => {
    return () => {
      stopMicrophone();
    };
  }, [stopMicrophone]);

  const speakText = async (textToSpeak) => {
    if (!textToSpeak) return;
    const cleanText = textToSpeak.replace(/[*_#`~\[\]()]/g, "").trim();

    try {
      const response = await fetch('/api/tts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: cleanText, voice: "Kore" })
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }

      const data = await response.json();

      if (data.success && data.audioUrl) {
        const audio = new Audio(data.audioUrl);
        audio.play().catch(err => {
          console.warn("Autoplay blocked or audio format error:", err);
          const utterance = new SpeechSynthesisUtterance(cleanText);
          window.speechSynthesis.speak(utterance);
        });
      } else {
        const utterance = new SpeechSynthesisUtterance(cleanText);
        window.speechSynthesis.speak(utterance);
      }
    } catch (error) {
      console.warn("Gemini TTS endpoint unavailable (Quota 429), switching to browser voice fallback.");
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(cleanText);
      window.speechSynthesis.speak(utterance);
    }
  };

  useEffect(() => {
    return () => {
      attachedMedia.forEach(m => {
        if (m.preview) URL.revokeObjectURL(m.preview);
      });
    };
  }, [attachedMedia]);

  const handleMediaUpload = async (event) => {
    setMediaError("");
    const files = Array.from(event.target.files);
    const validMedia = [];
    const MAX_IMAGE_SIZE = 5 * 1024 * 1024;
    const MAX_VIDEO_SIZE = 10 * 1024 * 1024;
    const MAX_VIDEO_DURATION = 30;

    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      const isImage = file.type.startsWith('image/');
      const isVideo = file.type.startsWith('video/');
      const isDocument = file.type.startsWith('text/') || 
                         file.name.endsWith('.txt') || 
                         file.name.endsWith('.md') || 
                         file.name.endsWith('.json') || 
                         file.name.endsWith('.csv') ||
                         file.name.endsWith('.pdf');

      // --- RAG DOCUMENT UPLOAD INTERCEPT ---
      if (isDocument) {
        try {
          const textContent = await file.text();
          
          const res = await fetch('/api/rag/upload', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              text: textContent,
              fileName: file.name
            })
          });

          const data = await res.json();
          if (data.success) {
            alert(`Document "${file.name}" indexed successfully into Knowledge Base!`);
          } else {
            setMediaError(`Failed to index "${file.name}": ${data.error}`);
          }
        } catch (err) {
          setMediaError(`Error reading file "${file.name}": ${err.message}`);
        }
        continue;
      }

      if (!isImage && !isVideo && !isDocument) {
        setMediaError("Unsupported file type. Please upload an image, video, or text document.");
        continue;
      }

      if (isImage) {
        if (file.size > MAX_IMAGE_SIZE) {
          setMediaError("Image exceeds the 5MB file size limit.");
          continue;
        }
        try {
          const base64String = await compressImageToBase64(file);
          validMedia.push({
            id: generateId(),
            type: 'image',
            name: file.name,
            base64: base64String,
            preview: URL.createObjectURL(file)
          });
        } catch (err) {
          setMediaError("Failed to process image.");
        }
      }

      if (isVideo) {
        if (file.size > MAX_VIDEO_SIZE) {
          setMediaError("Video exceeds the 10MB file size limit.");
          continue;
        }
        
        const duration = await new Promise((resolve) => {
          const videoElement = document.createElement('video');
          videoElement.preload = 'metadata';
          videoElement.onloadedmetadata = () => {
            window.URL.revokeObjectURL(videoElement.src);
            resolve(videoElement.duration);
          };
          videoElement.src = URL.createObjectURL(file);
        });

        if (duration > MAX_VIDEO_DURATION) {
          setMediaError("Video duration must be under 30 seconds.");
          continue;
        }

        const base64String = await new Promise((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(reader.result);
          reader.onerror = reject;
          reader.readAsDataURL(file);
        });

        validMedia.push({
          id: generateId(),
          type: 'video',
          name: file.name,
          base64: base64String,
          preview: URL.createObjectURL(file)
        });
      }
    }

    setAttachedMedia(prev => [...prev, ...validMedia]);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const removeMedia = (mediaIdToRemove) => {
    const target = attachedMedia.find(m => m.id === mediaIdToRemove);
    if (target?.preview) URL.revokeObjectURL(target.preview);
    setAttachedMedia(prev => prev.filter(m => m.id !== mediaIdToRemove));
    if (mediaError) setMediaError("");
  };

  const toggleRecording = () => {
    if (isRecording) {
      stopMicrophone();
      return;
    }

    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      setMediaError("Speech recognition is not supported in this browser.");
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = 'en-US';

    recognition.onresult = (event) => {
      let finalTranscript = '';
      let interimTranscript = '';

      for (let i = event.resultIndex; i < event.results.length; i++) {
        const transcript = event.results[i][0].transcript;
        if (event.results[i].isFinal) {
          finalTranscript += transcript;
        } else {
          interimTranscript += transcript;
        }
      }

      if (finalTranscript || interimTranscript) {
        setInputText(prev => {
          if (silenceTimerRef.current) {
            clearTimeout(silenceTimerRef.current);
          }

          silenceTimerRef.current = setTimeout(() => {
            stopMicrophone();
            const sendButton = document.getElementById('master-ai-send-btn');
            if (sendButton) sendButton.click();
          }, 5000);

          return finalTranscript ? prev + finalTranscript : prev;
        });
      }
    };

    recognition.onerror = (event) => {
      console.error("Speech recognition error", event.error);
      stopMicrophone();
      if (event.error === 'not-allowed') {
        setMediaError("Microphone access denied.");
      }
    };

    recognition.onend = () => {
      setIsRecording(false);
    };

    recognitionRef.current = recognition;
    recognition.start();
    setIsRecording(true);
  };

  const handleSend = async () => {
    stopMicrophone();

    const trimmedText = inputText.trim();
    const hasMedia = attachedMedia.length > 0;
    
    if ((!trimmedText && !hasMedia) || isLoading) return;

    const promptLower = trimmedText.toLowerCase();

    const imageKeywords = [
      "/imagine", "draw", "generate an image", "generate image", 
      "create an image", "create image", "make an image", "make image", 
      "render an image", "draw a picture", "create a picture", "generate a photo"
    ];

    const isImageGenCommand = imageKeywords.some(keyword => promptLower.startsWith(keyword) || promptLower.includes(keyword));

    let imageGenPrompt = trimmedText;
    if (isImageGenCommand) {
      imageGenPrompt = trimmedText
        .replace(/^\/imagine\s*/i, "")
        .replace(/^(draw|create|generate|make|render)\s+(an?\s+)?(image|picture|photo|illustration)\s+(of\s+)?/i, "")
        .trim();
    }

    const currentAttachedMedia = [...attachedMedia];
    
    setInputText("");
    setAttachedMedia([]);
    setMediaError("");

    currentAttachedMedia.forEach(m => {
      if (m.preview) URL.revokeObjectURL(m.preview);
    });

    let visionContent = null;
    if (hasMedia) {
      visionContent = [];
      if (trimmedText) {
        visionContent.push({ type: "text", text: trimmedText });
      }
      for (const m of currentAttachedMedia) {
        visionContent.push({ type: "image_url", image_url: { url: m.base64 } });
      }
    }

    const userMsg = { 
      id: generateId(), 
      sender: "user", 
      text: trimmedText || "Sent an attachment", 
      timestamp: new Date().toISOString(),
      media: currentAttachedMedia.length > 0 ? currentAttachedMedia.map(m => ({ type: m.type, preview: m.preview })) : null,
      rawVisionContent: hasMedia ? visionContent : null
    };

const aiId = generateId();
    const aiMsg = { 
      id: aiId, 
      sender: "ai", 
      text: "", 
      versions: [""], 
      versionIndex: 0, 
      activeStatus: hasMedia ? "Analyzing attached media..." : "Synthesizing response...",
      timestamp: new Date().toISOString() 
    };

    setState(prev => ({
      ...prev,
      sessions: prev.sessions.map(s => s.sessionId === state.activeId
        ? { ...s, sessionIsLoading: true, messages: [...s.messages, userMsg, aiMsg] }
        : s
      )
    }));

    const agentKeywords = ["agent", "autonomous", "run task", "execute task", "antigravity"];
    const isAgentTask = agentKeywords.some(keyword => promptLower.includes(keyword));

    if (isImageGenCommand) {
      const base64Attachment = currentAttachedMedia.find(m => m.type === 'image')?.base64 || null;

      executeStream(
        [{ role: "user", content: imageGenPrompt }],
        "flux/dall-e-3-studio",
        aiId,
        state.activeId,
        true,
        base64Attachment
      );
    } else if (isAgentTask) {
      (async () => {
        try {
          const res = await fetch("/api/agent", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ prompt: trimmedText })
          });
          const data = await res.json();
          
          const resultText = data.result || data.output_text || data.text || data.message || (typeof data === "string" ? data : JSON.stringify(data, null, 2));

          setState(prev => ({
            ...prev,
            sessions: prev.sessions.map(s => s.sessionId === state.activeId
              ? {
                  ...s,
                  sessionIsLoading: false,
                  messages: s.messages.map(m => m.id === aiId ? { ...m, text: resultText } : m)
                }
              : s
            )
          }));
        } catch (err) {
          setState(prev => ({
            ...prev,
            sessions: prev.sessions.map(s => s.sessionId === state.activeId
              ? {
                  ...s,
                  sessionIsLoading: false,
                  messages: s.messages.map(m => m.id === aiId ? { ...m, text: "Failed to execute agent task." } : m)
                }
              : s
            )
          }));
        }
      })();
    } else {
      const executionStack = (activeSession?.messages || []).map(m => ({
      role: m.sender === "user" ? "user" : "assistant",
      content: m.rawVisionContent || getMessageText(m) 
      }));;

      // Prepend Master Intent Directive
      executionStack.unshift({
        role: "system",
        content: `MASTER INTENT & GENERATIVE UI DIRECTIVE:
1. INFORMATIONAL QUERIES: Respond naturally in concise Markdown text/tables. DO NOT generate code blocks or widgets.
2. EXPLICIT UI WIDGET REQUESTS:
   - Output ONLY a single self-contained \`\`\`html ... \`\`\` code block bundling HTML, CSS (<style>), and JS (<script>).
   
   - DESIGN & STYLING RULES:
     * Theme design is fully dynamic and flexible (dark, light, vibrant, glassmorphism, or styled backgrounds).
     * ALWAYS ensure high text contrast: text color MUST automatically contrast with its card/container background so it is completely readable.

   - DATA FETCHING & POLLING RULES:
     * Any external fetch MUST be routed via internal proxy: fetch('/api/proxy?url=' + encodeURIComponent('...')).
     * Use sequential setTimeout loops (NOT overlapping setInterval) for polling intervals (defaulting to 2000ms–5000ms as requested).
     * ALWAYS validate API responses in JS. If price or volume values equal '00', '0', 'N/A', 'undefined', or contain 'Error', DO NOT render them. Immediately execute: throw new Error('Invalid price data payload');
     * Retain the last valid on-screen price during transient network glitches instead of resetting values to $0.00.`
      });

      executionStack.push({
        role: "user",
        content: hasMedia ? visionContent : (trimmedText || "Sent an attachment")
      });

      executeStream(executionStack, activeSession?.activeModel || AVAILABLE_MODELS[0].id, aiId, activeSession?.sessionId || state.activeId);
    }
  };

  const regenerateResponse = (targetId) => {
    if (isLoading || !activeSession) return;
    const msgIndex = activeSession.messages.findIndex(m => m.id === targetId); 
    if (msgIndex === -1) return;
    
    const targetMsg = activeSession.messages[msgIndex];
    const existingVersions = targetMsg.versions || [targetMsg.text || ""];
    const nextVersionIndex = existingVersions.length;

    const queryTimeline = activeSession.messages.slice(0, msgIndex).map(m => ({ 
      role: m.sender === "user" ? "user" : "assistant", 
      content: m.rawVisionContent || getMessageText(m) 
    }));
    
    setState(prev => ({ 
      ...prev, 
      sessions: prev.sessions.map(s => s.sessionId === state.activeId 
        ? { 
            ...s, 
            sessionIsLoading: true, 
            messages: s.messages.map(m => m.id === targetId ? {
              ...m,
              versions: [...existingVersions, ""],
              versionIndex: nextVersionIndex
            } : m) 
          } 
        : s
      ) 
    })); 
    
    executeStream(queryTimeline, activeSession.activeModel, targetId, state.activeId);
  };

  return (
    <div className="flex-1 flex flex-col h-full bg-[var(--bg-panel,#141416)] transition-colors">
      {/* Floating Top Bar with Gradient Fade Mask & Action Buttons */}
{activeSession?.messages && activeSession.messages.length > 0 && (
  <div className="absolute top-0 left-0 right-0 z-30 h-16 pointer-events-none bg-gradient-to-b from-[var(--bg-panel,#141416)] via-[var(--bg-panel,#141416)]/80 to-transparent flex items-start justify-end px-6 pt-3 select-none">
    <div className="pointer-events-auto flex items-center gap-1.5 bg-[var(--bg-card)]/60 backdrop-blur-md p-1 rounded-xl border border-[var(--border-subtle)] shadow-lg">
      {/* Copy Button */}
      <button
        onClick={handleCopyChatMarkdown}
        title="Copy Chat"
        className="p-1.5 rounded-lg text-zinc-400 hover:text-zinc-100 hover:bg-white/10 transition-all cursor-pointer active:scale-95 tactical-btn"
      >
        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.75} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
        </svg>
      </button>

      {/* Export Button */}
      <button
        onClick={handleExportChatFile}
        title="Export Chat (.md)"
        className="p-1.5 rounded-lg text-zinc-400 hover:text-zinc-100 hover:bg-white/10 transition-all cursor-pointer active:scale-95 tactical-btn"
      >
        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.75} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
        </svg>
      </button>
    </div>
  </div>
)}
      
      {/* Centered Reading Stream */}
      <div className="flex-1 min-w-0 relative overflow-hidden flex flex-col">
        <div 
          ref={scrollContainerRef} 
          onScroll={handleScroll}
          className="flex-1 overflow-y-auto px-4 pt-12 pb-8 space-y-6 flex flex-col items-center [overflow-anchor:none]"
        >
          <div className="w-full max-w-3xl shrink-0 space-y-6">
            {!activeSession || activeSession.messages.length === 0 ? (
              <div className="h-full min-h-[50vh] flex flex-col items-center justify-center text-center space-y-4 my-auto">
                <div className="w-16 h-16 rounded-2xl bg-[var(--bg-accent)]/10 flex items-center justify-center text-zinc-300 border border-[var(--border-subtle)] shadow-lg">
                  <IconMasterAI />
                </div>
                <h2 className="text-3xl font-bold text-zinc-100">LUMI AI</h2>
                <p className="text-zinc-400 max-w-md text-sm leading-relaxed">
                  Global AI orchestration workspace active. Attach media or transmit directives below.
                </p>
              </div>
            ) : (
              (activeSession?.messages || []).map((msg, index) => (
                <div 
  key={msg.id} 
  className={`group flex flex-col ${msg.sender === "user" ? "items-end" : "items-start"} ${
    index === 0 && msg.sender === "ai" ? "animate-in fade-in slide-in-from-bottom-3 duration-300" : ""
  }`}
>
<div className={`max-w-[85%] rounded-2xl text-sm leading-relaxed transition-all ${
  msg.sender === "user" 
    ? "bg-[var(--bg-chat-user,#27272a)] text-zinc-100 border border-[var(--border-subtle)] shadow-sm rounded-br-xs px-5 py-3.5" 
    : !getMessageText(msg)
      ? "bg-transparent border-none px-1 py-1 shadow-none"
      : "bg-[var(--bg-chat-ai,#1c1c20)] border border-[var(--border-subtle)] text-zinc-100 rounded-bl-xs px-5 py-3.5"
}`}>
    {editingMessageId === msg.id ? (
  <div className="flex items-center gap-2 w-full">
    <input 
      autoFocus 
      value={editedText} 
      onChange={e => setEditedText(e.target.value)} 
      onKeyDown={e => { 
        if (e.key === "Enter") resendEditedMessage(); 
        if (e.key === "Escape") setEditingMessageId(null); 
      }}
      className="bg-transparent border-b border-[var(--border-accent)] outline-none flex-1 text-sm text-zinc-100" 
    />
    <button 
      onClick={resendEditedMessage} 
      className="text-xs bg-[var(--bg-accent)] text-[var(--text-accent)] px-2.5 py-1 rounded-md cursor-pointer"
    >
      Resend
    </button>
  </div>
    ) : (
      <div className="w-full text-zinc-100">
        {/* Render User Attachments */}
        {msg.sender === "user" && msg.media && msg.media.length > 0 && (
          <div className="flex flex-wrap gap-2 mb-2">
            {msg.media.map((m, idx) => (
              <div key={idx} className="relative w-20 h-20 rounded-lg overflow-hidden border border-[var(--border-subtle)] shadow-md">
                {m.type === 'video' ? (
                  <video src={m.preview} className="w-full h-full object-cover" autoPlay loop muted />
                ) : (
                  <img src={m.preview} alt="attachment" className="w-full h-full object-cover" />
                )}
              </div>
            ))}
          </div>
        )}

{/* Text Content Rendering */}
        {getMessageText(msg) ? (
          <ReactMarkdown remarkPlugins={[remarkGfm]} components={markdownComponents}>
            {getMessageText(msg)}
          </ReactMarkdown>
        ) : (
          /* Rotating Heartbeat Ring + Live Sequential Status */
          <div className="flex items-center gap-3 py-1 select-none">
            <svg viewBox="0 0 40 40" className="w-7 h-7 text-zinc-400 animate-spin shrink-0" style={{ animationDuration: "5s" }}>
              {/* Dot 1: Top (0 deg) */}
              <circle cx="20" cy="20" r="1.8" fill="currentColor">
                <animateTransform attributeName="transform" type="translate" values="0 0; 0 -13; 0 -8; 0 -14; 0 0" keyTimes="0; 0.3; 0.45; 0.6; 1" dur="1.4s" repeatCount="indefinite" />
                <animate attributeName="opacity" values="0.3; 1; 0.6; 1; 0.3" keyTimes="0; 0.3; 0.45; 0.6; 1" dur="1.4s" repeatCount="indefinite" />
              </circle>

              {/* Dot 2: Top Right (60 deg) */}
              <circle cx="20" cy="20" r="1.8" fill="currentColor">
                <animateTransform attributeName="transform" type="translate" values="0 0; 11.2 -6.5; 6.9 -4; 12.1 -7; 0 0" keyTimes="0; 0.3; 0.45; 0.6; 1" dur="1.4s" repeatCount="indefinite" />
                <animate attributeName="opacity" values="0.3; 1; 0.6; 1; 0.3" keyTimes="0; 0.3; 0.45; 0.6; 1" dur="1.4s" repeatCount="indefinite" />
              </circle>

              {/* Dot 3: Bottom Right (120 deg) */}
              <circle cx="20" cy="20" r="1.8" fill="currentColor">
                <animateTransform attributeName="transform" type="translate" values="0 0; 11.2 6.5; 6.9 4; 12.1 7; 0 0" keyTimes="0; 0.3; 0.45; 0.6; 1" dur="1.4s" repeatCount="indefinite" />
                <animate attributeName="opacity" values="0.3; 1; 0.6; 1; 0.3" keyTimes="0; 0.3; 0.45; 0.6; 1" dur="1.4s" repeatCount="indefinite" />
              </circle>

              {/* Dot 4: Bottom (180 deg) */}
              <circle cx="20" cy="20" r="1.8" fill="currentColor">
                <animateTransform attributeName="transform" type="translate" values="0 0; 0 13; 0 8; 0 14; 0 0" keyTimes="0; 0.3; 0.45; 0.6; 1" dur="1.4s" repeatCount="indefinite" />
                <animate attributeName="opacity" values="0.3; 1; 0.6; 1; 0.3" keyTimes="0; 0.3; 0.45; 0.6; 1" dur="1.4s" repeatCount="indefinite" />
              </circle>

              {/* Dot 5: Bottom Left (240 deg) */}
              <circle cx="20" cy="20" r="1.8" fill="currentColor">
                <animateTransform attributeName="transform" type="translate" values="0 0; -11.2 6.5; -6.9 4; -12.1 7; 0 0" keyTimes="0; 0.3; 0.45; 0.6; 1" dur="1.4s" repeatCount="indefinite" />
                <animate attributeName="opacity" values="0.3; 1; 0.6; 1; 0.3" keyTimes="0; 0.3; 0.45; 0.6; 1" dur="1.4s" repeatCount="indefinite" />
              </circle>

              {/* Dot 6: Top Left (300 deg) */}
              <circle cx="20" cy="20" r="1.8" fill="currentColor">
                <animateTransform attributeName="transform" type="translate" values="0 0; -11.2 -6.5; -6.9 -4; -12.1 -7; 0 0" keyTimes="0; 0.3; 0.45; 0.6; 1" dur="1.4s" repeatCount="indefinite" />
                <animate attributeName="opacity" values="0.3; 1; 0.6; 1; 0.3" keyTimes="0; 0.3; 0.45; 0.6; 1" dur="1.4s" repeatCount="indefinite" />
              </circle>
            </svg>

            {/* Live Changing Process Step */}
            {msg.activeStatus && (
              <span className="text-xs font-mono text-zinc-400 tracking-tight">
                {msg.activeStatus}
              </span>
            )}
          </div>
        )}
      </div>
    )}
  </div>

  {/* Action Bar (Listen / Refresh / Version Switcher / Edit) */}
  <div className="flex items-center gap-1.5 mt-1.5 ml-1 opacity-0 group-hover:opacity-100 transition-all">
    {msg.sender === "ai" && !isLoading && (
      <>
        <button 
          onClick={() => speakText(getMessageText(msg))} 
          className="p-1 text-zinc-500 hover:text-zinc-200 transition-colors cursor-pointer" 
          title="Listen"
        >
          <IconVolume />
        </button>

        <button 
          onClick={() => regenerateResponse(msg.id)} 
          className="p-1 text-zinc-500 hover:text-zinc-200 transition-colors cursor-pointer" 
          title="Refresh"
        >
          <IconRefresh />
        </button>

        {/* COMPACT & SUBTLE VERSION SWITCHER */}
        {Array.isArray(msg.versions) && msg.versions.length > 1 && (
          <div className="flex items-center gap-1 text-[10px] font-mono text-zinc-400 bg-zinc-800/40 px-1.5 py-0.5 rounded border border-zinc-700/40 ml-0.5 select-none leading-none">
            <button 
              disabled={(msg.versionIndex ?? (msg.versions.length - 1)) === 0}
              onClick={() => switchMessageVersion(msg.id, (msg.versionIndex ?? (msg.versions.length - 1)) - 1)}
              className="hover:text-white disabled:opacity-20 disabled:cursor-not-allowed cursor-pointer p-0.5 active:scale-95 transition-all"
              title="Previous Output"
            >
              <svg className="w-2.5 h-2.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M15 19l-7-7 7-7" />
              </svg>
            </button>

            <span className="text-zinc-400 font-normal px-0.5 tracking-tighter">
              {(msg.versionIndex ?? (msg.versions.length - 1)) + 1}/{msg.versions.length}
            </span>

            <button 
              disabled={(msg.versionIndex ?? (msg.versions.length - 1)) === msg.versions.length - 1}
              onClick={() => switchMessageVersion(msg.id, (msg.versionIndex ?? (msg.versions.length - 1)) + 1)}
              className="hover:text-white disabled:opacity-20 disabled:cursor-not-allowed cursor-pointer p-0.5 active:scale-95 transition-all"
              title="Next Output"
            >
              <svg className="w-2.5 h-2.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M9 5l7 7-7 7" />
              </svg>
            </button>
          </div>
        )}
      </>
    )}

    {msg.sender === "user" && !isLoading && (
      <button 
        onClick={() => { setEditingMessageId(msg.id); setEditedText(msg.text); }} 
        className="p-1 text-zinc-500 hover:text-zinc-200 transition-colors cursor-pointer" 
        title="Edit"
      >
        <IconEdit />
      </button>
    )}
  </div>
</div>
              ))
            )}
            <div ref={messagesEndRef} />
          </div>
        </div>

        {/* Floating Scroll to Bottom Arrow Button */}
        {showScrollBtn && (
          <button
            onClick={scrollToBottom}
            className="absolute bottom-4 left-1/2 -translate-x-1/2 z-20 w-8 h-8 rounded-full bg-[var(--bg-chat-user,#27272a)] border border-[var(--border-subtle)] text-zinc-300 shadow-xl flex items-center justify-center hover:scale-110 active:scale-95 transition-all cursor-pointer"
            title="Scroll to bottom"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M19 14l-7 7-7-7" />
            </svg>
          </button>
        )}
      </div>

      {/* Floating Claude-Style Prompt Container */}
      <div className="p-4 bg-transparent max-w-4xl mx-auto w-full shrink-0">
<div className="bg-[var(--bg-chat-ai,#1c1c20)] border border-[var(--border-subtle)] rounded-2xl p-2.5 shadow-2xl transition-all overflow-hidden">
          {mediaError && (
            <div className="mb-3 flex items-center justify-between bg-red-500/10 border border-red-500/30 text-red-400 text-xs font-medium px-4 py-2.5 rounded-lg">
              <span>{mediaError}</span>
              <button onClick={() => setMediaError("")} className="hover:text-red-300 transition-colors">
                <IconX />
              </button>
            </div>
          )}

          {attachedMedia.length > 0 && (
            <div className="mb-3 flex gap-3 flex-wrap p-1">
              {attachedMedia.map((m) => (
                <div key={m.id} className="relative group/thumb w-20 h-20 rounded-xl overflow-hidden border border-[var(--border-subtle)] shadow-lg bg-zinc-800">
                  {m.type === 'video' ? (
                    <video src={m.preview} className="w-full h-full object-cover" muted />
                  ) : (
                    <img src={m.preview} alt="preview" className="w-full h-full object-cover" />
                  )}
                  <div className="absolute inset-0 bg-black/40 opacity-0 group-hover/thumb:opacity-100 transition-opacity flex items-center justify-center">
                    <button 
                      onClick={() => removeMedia(m.id)} 
                      className="p-1 bg-red-600 rounded-full hover:bg-red-500 transition-colors shadow-lg"
                    >
                      <IconTrashX />
                    </button>
                  </div>
                  {m.type === 'video' && (
                    <div className="absolute bottom-1 right-1 bg-black/70 text-white text-[9px] font-mono px-1.5 py-0.5 rounded">
                      VID
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}

<div className="flex items-center gap-1.5 w-full">
  <input type="file" ref={fileInputRef} onChange={handleMediaUpload} accept="image/*,video/*,.txt,.md,.json,.csv,.pdf" className="hidden" multiple />

  <button onClick={() => fileInputRef.current?.click()} disabled={isLoading} className="p-2 text-zinc-400 hover:text-zinc-100 hover:bg-white/5 rounded-xl transition-all disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer shrink-0" title="Attach Media">
    <IconPaperclip />
  </button>

  <input type="text" value={inputText} onChange={e => setInputText(e.target.value)} onKeyDown={e => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); handleSend(); }}} placeholder={isLoading ? "Processing..." : isRecording ? "Listening..." : labels.inputPlaceholder} disabled={isLoading} className={`flex-1 min-w-0 bg-transparent border-none outline-none px-2 py-1.5 text-sm text-zinc-100 placeholder-zinc-500 transition-all disabled:opacity-50 ${isRecording ? 'animate-pulse text-red-400' : ''}`} />

  <button onClick={toggleRecording} disabled={isLoading} className={`p-2 rounded-xl transition-all disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer shrink-0 ${isRecording ? 'text-red-400 bg-red-500/10 border border-red-500/30 hover:bg-red-500/20' : 'text-zinc-400 hover:text-zinc-100 hover:bg-white/5'}`} title={isRecording ? "Stop Recording" : "Start Voice Dictation"}>
    {isRecording ? <IconMicActive /> : <IconMic />}
  </button>

  {isLoading ? (
    <button onClick={() => stopGenerating(state.activeId)} className="bg-red-600 hover:bg-red-500 text-white font-medium px-3.5 py-1.5 rounded-xl text-xs transition-colors cursor-pointer shrink-0">Abort</button>
  ) : (
    <button id="master-ai-send-btn" onClick={handleSend} className="bg-[var(--bg-accent)] text-[var(--text-accent)] hover:bg-[var(--bg-accent-hover)] border border-[var(--border-accent)] font-semibold px-3.5 py-1.5 rounded-xl text-xs transition-all cursor-pointer shrink-0">
      {labels.sendButton}
    </button>
  )}
</div>
        </div>
      </div>
    </div>
  );
}

// --- SANDBOX LAYER CHAT CARD CORE ---
function SandboxCore({ engine, coreName, IconComponent }) {
  const { state, setState, scrollContainerRef, messagesEndRef, executeStream, stopGenerating } = engine;
  const [inputText, setInputText] = useState("");
  const [isModelDropdownOpen, setIsModelDropdownOpen] = useState(false);
  const [editingMessageId, setEditingMessageId] = useState(null);
  const [editedText, setEditedText] = useState("");
  const activeTab = state.tabs?.find(t => t.id === state.activeId);
  const isLoading = activeTab?.tabIsLoading || false;
  const currentActiveTabId = state.activeId;

  const isAtBottomRef = useRef(true);

  const handleScroll = () => {
    const container = scrollContainerRef.current;
    if (!container) return;
    const isBottom = container.scrollHeight - container.scrollTop - container.clientHeight < 120;
    isAtBottomRef.current = isBottom;
  };

  useEffect(() => {
    if (isAtBottomRef.current && scrollContainerRef.current) {
      scrollContainerRef.current.scrollTop = scrollContainerRef.current.scrollHeight;
    }
  }, [activeTab?.messages, isLoading]);

  const changeModel = (id) => { 
    setState(prev => ({ 
      ...prev, 
      tabs: prev.tabs.map(t => t.id === currentActiveTabId ? { ...t, activeModel: id } : t) 
    })); 
    setIsModelDropdownOpen(false); 
  };

  const regenerateResponse = (targetId) => { 
    if (isLoading || !activeTab) return; 
    const msgIndex = activeTab.messages.findIndex(m => m.id === targetId); 
    if (msgIndex === -1) return; 
    const executionHistory = activeTab.messages.slice(0, msgIndex).map(m => ({ role: m.sender === "user" ? "user" : "assistant", content: m.text })); 
    const newAiId = generateId(); 
    
    setState(prev => ({ 
      ...prev, 
      tabs: prev.tabs.map(t => t.id === currentActiveTabId 
        ? { ...t, tabIsLoading: true, messages: [...t.messages.slice(0, msgIndex), { id: newAiId, text: "", sender: "ai" }] } 
        : t
      ) 
    })); 
    
    executeStream(executionHistory, activeTab.activeModel, newAiId, currentActiveTabId); 
  };

  const handleSend = async () => {
    if (!inputText.trim() || isLoading) return;
    const text = inputText.trim();
    setInputText("");

    const userMsg = { id: generateId(), text, sender: "user" };
    const aiId = generateId();
    const aiMsg = { id: aiId, text: "", sender: "ai" };

    setState(prev => ({
      ...prev,
      tabs: prev.tabs.map(t => t.id === currentActiveTabId
        ? { ...t, tabIsLoading: true, messages: [...t.messages, userMsg, aiMsg] }
        : t
      )
    }));

    const routingLogs = [...(activeTab?.messages || []), userMsg].map(m => ({
      role: m.sender === "user" ? "user" : "assistant",
      content: m.text
    }));

    executeStream(routingLogs, activeTab?.activeModel || AVAILABLE_MODELS[0].id, aiId, currentActiveTabId);
  };

  const resendEditedMessage = () => { 
    if (!editedText.trim() || isLoading) return; 
    const editIdx = activeTab.messages.findIndex(m => m.id === editingMessageId); 
    if (editIdx === -1) return; 
    
    const memoryTree = activeTab.messages.slice(0, editIdx).map(m => ({ role: m.sender === "user" ? "user" : "assistant", content: m.text })); 
    memoryTree.push({ role: "user", content: editedText.trim() }); 
    
    const uId = generateId(), aId = generateId(); 
    
    setState(prev => ({ 
      ...prev, 
      tabs: prev.tabs.map(t => t.id === currentActiveTabId 
        ? { ...t, tabIsLoading: true, messages: [...t.messages.slice(0, editIdx), { id: uId, text: editedText.trim(), sender: "user" }, { id: aId, text: "", sender: "ai" }] } 
        : t
      ) 
    })); 
    
    setEditingMessageId(null); 
    executeStream(memoryTree, activeTab.activeModel, aId, currentActiveTabId); 
  };

  return (
    <div className="flex-1 flex flex-col h-full bg-[var(--bg-panel,#141416)] transition-colors">
      <div className="h-12 flex items-center justify-end px-4 border-b border-[var(--border-subtle)] bg-[var(--bg-sidebar,#121418)]/50 shrink-0">
        <div className="relative">
          <button onClick={e => { e.stopPropagation(); setIsModelDropdownOpen(!isModelDropdownOpen); }} className="flex items-center gap-2 h-8 px-3 bg-zinc-800/50 border border-zinc-700 rounded-lg text-xs text-zinc-300 cursor-pointer">
            <div className="w-1.5 h-1.5 rounded-full bg-emerald-400"></div>
            {AVAILABLE_MODELS.find(m => m.id === activeTab?.activeModel)?.name || "Model"}
            <IconChevronDown />
          </button>
          {isModelDropdownOpen && (
            <>
              <div className="fixed inset-0 z-10" onClick={() => setIsModelDropdownOpen(false)} />
              <div className="absolute right-4 top-full mt-2 w-64 bg-zinc-900 border border-zinc-700 rounded-xl shadow-2xl z-50 overflow-hidden flex flex-col p-2 gap-2">
                <div className="text-[10px] font-mono tracking-wider uppercase text-zinc-500 px-2 pt-1 font-semibold">Active AI Core</div>
                <div className="flex flex-col border-b border-zinc-800 pb-2">
                  {AVAILABLE_MODELS.map((model) => (
                    <button key={model.id} onClick={(e) => { e.stopPropagation(); changeModel(model.id); }} className={`w-full text-left px-2 py-1.5 rounded-lg text-xs flex items-center justify-between hover:bg-zinc-800 transition-colors cursor-pointer ${activeTab?.activeModel === model.id ? "text-cyan-400 bg-zinc-800/50" : "text-zinc-400"}`}>
                      <span>{model.name}</span>
                      {activeTab?.activeModel === model.id && (
                        <svg className="w-3.5 h-3.5 text-cyan-400" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" /></svg>
                      )}
                    </button>
                  ))}
                </div>
                <div className="flex flex-col gap-1 px-1 pb-1">
                  <div className="text-[10px] font-mono tracking-wider uppercase text-zinc-500 font-semibold flex items-center justify-between">
                    <span>Custom System Card</span>
                    {activeTab?.customPrompt && <span className="text-[9px] text-emerald-400 lowercase font-normal">Active Custom</span>}
                  </div>
                  <textarea value={activeTab?.customPrompt || ""} onChange={(e) => setState(p => ({ ...p, tabs: p.tabs.map(t => t.id === currentActiveTabId ? { ...t, customPrompt: e.target.value } : t) }))} onClick={(e) => e.stopPropagation()} placeholder="Type customized persona cards here..." className="w-full h-24 bg-zinc-950 border border-zinc-800 rounded-lg p-2 text-[11px] font-mono text-zinc-300 placeholder-zinc-700 outline-none focus:border-cyan-500/30 transition-colors resize-none leading-normal" />
                </div>
              </div>
            </>
          )}
        </div>
      </div>
      <div 
        ref={scrollContainerRef} 
        onScroll={handleScroll}
        className="flex-1 overflow-y-auto p-6 space-y-6 flex flex-col [overflow-anchor:none]"
      >
        {!activeTab || activeTab.messages.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-center space-y-4 my-auto">
            <div className="w-16 h-16 rounded-2xl bg-indigo-500/10 flex items-center justify-center text-indigo-400 border border-[var(--border-subtle)]"><IconComponent /></div>
            <h2 className="text-3xl font-bold text-zinc-200">{activeTab?.tabName || coreName}</h2>
          </div>
        ) : (
          (activeTab?.messages || []).map((msg, index) => (
            <div 
              key={msg.id} 
              className={`group flex flex-col ${msg.sender === "user" ? "items-end" : "items-start"} ${
                index === 0 && msg.sender === "ai" ? "animate-in fade-in slide-in-from-bottom-3 duration-300" : ""
              }`}
            >
              <div className={`max-w-[70%] rounded-2xl px-5 py-3 text-sm leading-relaxed transition-all ${
                msg.sender === "user" 
                  ? "bg-[var(--bg-chat-user,#27272a)] text-zinc-100 border border-[var(--border-subtle)] shadow-md rounded-br-xs" 
                  : "bg-[var(--bg-chat-ai,#1c1c20)] border border-[var(--border-subtle)] text-zinc-100 rounded-bl-xs"
              }`}>
                {editingMessageId === msg.id ? (
                  <div className="flex items-center gap-2 w-full">
                    <input autoFocus value={editedText} onChange={e => setEditedText(e.target.value)} onKeyDown={e => { if (e.key === "Enter") resendEditedMessage(); if (e.key === "Escape") setEditingMessageId(null); }} className="bg-transparent border-b border-[var(--border-accent)] outline-none flex-1 text-sm text-white" />
                    <button onClick={resendEditedMessage} className="text-xs bg-[var(--bg-accent)] text-[var(--text-accent)] px-2 py-0.5 rounded-md cursor-pointer">Resend</button>
                  </div>
                ) : msg.sender === "ai" && isLoading && index === activeTab.messages.length - 1 ? (
                  <div className="flex items-center space-x-3 py-1">
                    <div className="flex items-center space-x-1.5 shrink-0 select-none">
  <div className="w-1.5 h-1.5 bg-zinc-400/50 rounded-full animate-pulse" style={{ animationDuration: "1s", animationDelay: "0ms" }}></div>
  <div className="w-1.5 h-1.5 bg-zinc-400/50 rounded-full animate-pulse" style={{ animationDuration: "1s", animationDelay: "200ms" }}></div>
  <div className="w-1.5 h-1.5 bg-zinc-400/50 rounded-full animate-pulse" style={{ animationDuration: "1s", animationDelay: "400ms" }}></div>
</div>

                    {msg.text && (
                      <span className="text-xs font-mono text-zinc-300 truncate animate-pulse">
                        {msg.text}
                      </span>
                    )}
                  </div>
                ) : msg.sender === "user" ? (
                  <p className="whitespace-pre-wrap">{msg.text}</p>
                ) : (
                  <div className="w-full text-zinc-100"><ReactMarkdown remarkPlugins={[remarkGfm]} components={markdownComponents}>{msg.text}</ReactMarkdown></div>
                )}
              </div>
              <div className="flex items-center gap-2 mt-1.5 ml-1 opacity-0 group-hover:opacity-100 transition-all">
                {msg.sender === "ai" && !isLoading && <button onClick={() => regenerateResponse(msg.id)} className="p-1 text-zinc-500 hover:text-zinc-200 transition-colors cursor-pointer"><IconRefresh /></button>}
                {msg.sender === "user" && editingMessageId !== msg.id && !isLoading && (
                  <button onClick={() => { setEditingMessageId(msg.id); setEditedText(msg.text); }} className="mt-1 p-1 text-zinc-500 hover:text-zinc-200 transition-all cursor-pointer"><IconEdit /></button>
                )}
              </div>
            </div>
          ))
        )}

        <div ref={messagesEndRef} />
      </div>

      <div className="p-4 bg-transparent max-w-4xl mx-auto w-full shrink-0">
        <div className="bg-[var(--bg-chat-ai,#1c1c20)] border border-[var(--border-subtle)] rounded-2xl p-3 shadow-2xl flex items-center gap-3">
          <input type="text" value={inputText} onChange={e => setInputText(e.target.value)} onKeyDown={e => { if (e.key === "Enter") handleSend(); }} placeholder={isLoading ? "Halt generation..." : "Type parameters..."} disabled={isLoading} className="flex-1 bg-transparent border-none outline-none px-2 py-2 text-sm text-zinc-100 placeholder-zinc-500" />
          {isLoading ? (
            <button onClick={() => stopGenerating(state.activeId)} className="bg-red-600 text-white px-4 py-2 rounded-xl text-xs font-medium cursor-pointer">Abort</button>
          ) : (
            <button onClick={handleSend} className="bg-[var(--bg-accent)] text-[var(--text-accent)] border border-[var(--border-accent)] px-3.5 py-1.5 rounded-xl text-xs font-semibold cursor-pointer shrink-0">
  Send
</button>
          )}
        </div>
      </div>
    </div>
  );
}   

// --- SOUL CORE SETTINGS HOOK ---
function useSoulCoreSettings() {
  const [givenName, setGivenName] = useState(() => {
    if (typeof window !== "undefined") {
      return localStorage.getItem("soulCore_name") || "Master AI";
    }
    return "Master AI";
  });

  const [persona, setPersona] = useState(() => {
    if (typeof window !== "undefined") {
      return localStorage.getItem("soulCore_persona") || "";
    }
    return "";
  });

  const [outputFormat, setOutputFormat] = useState(() => {
    if (typeof window !== "undefined") {
      return localStorage.getItem("soulCore_outputFormat") || "";
    }
    return "";
  });

  const [isLocked, setIsLocked] = useState(() => {
    if (typeof window !== "undefined") {
      return localStorage.getItem("soulCore_isLocked") === "true";
    }
    return false;
  });

  useEffect(() => {
    if (typeof window !== "undefined") {
      localStorage.setItem("soulCore_name", givenName);
      localStorage.setItem("soulCore_persona", persona);
      localStorage.setItem("soulCore_outputFormat", outputFormat);
      localStorage.setItem("soulCore_isLocked", isLocked ? "true" : "false");
    }
  }, [givenName, persona, outputFormat, isLocked]);

  return {
    givenName, setGivenName,
    persona, setPersona,
    outputFormat, setOutputFormat,
    isLocked, setIsLocked
  };
}

// --- SYSTEM SETTINGS CORE PANEL ---
function SettingsCore({ onReturn, currentLayout, onSelectLayout }) {
  const [activeTab, setActiveTab] = useState("persona");

  const {
    givenName, setGivenName,
    persona, setPersona,
    outputFormat, setOutputFormat,
    isLocked, setIsLocked
  } = useSoulCoreSettings();

  return (
    <div className="fixed inset-0 z-50 flex flex-col h-screen w-screen bg-[var(--bg-app-root,#0b0c0e)] text-zinc-100 font-sans transition-colors">
      {/* Header Bar */}
      <div className="h-14 flex items-center justify-between px-6 border-b border-[var(--border-subtle)] bg-[var(--bg-sidebar,#121418)] shrink-0">
        <div className="flex items-center gap-3">
          <button
            onClick={onReturn}
            className="flex items-center gap-2 px-3 py-1.5 text-xs font-medium text-zinc-400 hover:text-white bg-[var(--bg-card)] hover:bg-white/10 border border-[var(--border-subtle)] rounded-lg transition-all cursor-pointer"
            title="Return to Workspace"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
            </svg>
            Return
          </button>
          <div className="h-4 w-px bg-[var(--border-subtle)]" />
          <h1 className="text-sm font-semibold text-zinc-300">System Configuration</h1>
        </div>
        <div className="text-xs font-mono text-zinc-500">v3.0-multimodal</div>
      </div>

      {/* Main Settings Body */}
      <div className="flex-1 flex overflow-hidden">
        {/* Settings Categories Sidebar */}
        <aside className="w-64 border-r border-[var(--border-subtle)] bg-[var(--bg-sidebar,#121418)] p-4 space-y-1 shrink-0">
          <div className="text-[10px] font-mono uppercase tracking-wider text-zinc-500 px-3 pb-2 font-semibold">
            Preferences
          </div>
          <button
            onClick={() => setActiveTab("persona")}
            className={`w-full text-left px-3 py-2.5 rounded-lg text-xs font-medium flex items-center gap-2.5 transition-colors cursor-pointer ${
              activeTab === "persona" 
                ? "bg-[var(--bg-card)] text-zinc-100 border border-[var(--border-accent)]" 
                : "text-zinc-400 hover:bg-white/5 hover:text-zinc-200"
            }`}
          >
            <span>✨</span> Persona & Authority
          </button>

          <button
            onClick={() => setActiveTab("appearance")}
            className={`w-full text-left px-3 py-2.5 rounded-lg text-xs font-medium flex items-center gap-2.5 transition-colors cursor-pointer ${
              activeTab === "appearance" 
                ? "bg-[var(--bg-card)] text-zinc-100 border border-[var(--border-accent)]" 
                : "text-zinc-400 hover:bg-white/5 hover:text-zinc-200"
            }`}
          >
            <span>🎨</span> Appearance & Themes
          </button>

          <button
            onClick={() => setActiveTab("models")}
            className={`w-full text-left px-3 py-2.5 rounded-lg text-xs font-medium flex items-center gap-2.5 transition-colors cursor-pointer ${
              activeTab === "models" 
                ? "bg-[var(--bg-card)] text-zinc-100 border border-[var(--border-accent)]" 
                : "text-zinc-400 hover:bg-white/5 hover:text-zinc-200"
            }`}
          >
            <span>🤖</span> Model Defaults
          </button>

          <button
            onClick={() => setActiveTab("voice")}
            className={`w-full text-left px-3 py-2.5 rounded-lg text-xs font-medium flex items-center gap-2.5 transition-colors cursor-pointer ${
              activeTab === "voice" 
                ? "bg-[var(--bg-card)] text-zinc-100 border border-[var(--border-accent)]" 
                : "text-zinc-400 hover:bg-white/5 hover:text-zinc-200"
            }`}
          >
            <span>🎙️</span> Voice & Audio
          </button>

          <button
            onClick={() => setActiveTab("storage")}
            className={`w-full text-left px-3 py-2.5 rounded-lg text-xs font-medium flex items-center gap-2.5 transition-colors cursor-pointer ${
              activeTab === "storage" 
                ? "bg-[var(--bg-card)] text-zinc-100 border border-[var(--border-accent)]" 
                : "text-zinc-400 hover:bg-white/5 hover:text-zinc-200"
            }`}
          >
            <span>💾</span> Data & Memory
          </button>
        </aside>

        {/* Content Area */}
        <main className="flex-1 p-8 overflow-y-auto bg-[var(--bg-panel,#141416)]">
          <div className="max-w-2xl space-y-8">
            {/* 1. PERSONA & AUTHORITY PANEL */}
            {activeTab === "persona" && (
              <div className="space-y-6">
                <div>
                  <h2 className="text-lg font-bold text-white">Soul Core Persona & Identity</h2>
                  <p className="text-xs text-zinc-500 mt-1">Configure global AI personality, custom name, and output depth across all chats.</p>
                </div>

                <div className="space-y-4">
                  {/* Given Name */}
                  <div>
                    <label className="block text-xs font-semibold text-zinc-300 mb-1.5">Soul Core Given Name</label>
                    <input
                      type="text"
                      value={givenName}
                      onChange={(e) => setGivenName(e.target.value)}
                      placeholder="e.g., Jarvis, Lumi, Nexus Core"
                      className="w-full p-2.5 rounded-xl bg-zinc-900 border border-zinc-800 text-xs text-zinc-100 placeholder-zinc-600 outline-none focus:border-cyan-500/50 transition-colors"
                    />
                  </div>

                  {/* Persona & Role */}
                  <div>
                    <label className="block text-xs font-semibold text-zinc-300 mb-1.5">Master AI Persona & Role</label>
                    <textarea
                      value={persona}
                      onChange={(e) => setPersona(e.target.value)}
                      placeholder="e.g., You are a witty senior software architect with sharp technical accuracy."
                      rows={3}
                      className="w-full p-2.5 rounded-xl bg-zinc-900 border border-zinc-800 text-xs text-zinc-100 placeholder-zinc-600 outline-none focus:border-cyan-500/50 transition-colors resize-none leading-relaxed"
                    />
                  </div>

                  {/* Output Format */}
                  <div>
                    <label className="block text-xs font-semibold text-zinc-300 mb-1.5">Output Format & Depth</label>
                    <textarea
                      value={outputFormat}
                      onChange={(e) => setOutputFormat(e.target.value)}
                      placeholder="e.g., Keep answers direct, prioritize clean code, use bullet points, and eliminate intro fluff."
                      rows={2}
                      className="w-full p-2.5 rounded-xl bg-zinc-900 border border-zinc-800 text-xs text-zinc-100 placeholder-zinc-600 outline-none focus:border-cyan-500/50 transition-colors resize-none leading-relaxed"
                    />
                  </div>

                  {/* Permanent Lock Checkbox */}
                  <div className="flex items-start space-x-3 pt-3 border-t border-zinc-800/80">
                    <input
                      type="checkbox"
                      id="lockPersona"
                      checked={isLocked}
                      onChange={(e) => setIsLocked(e.target.checked)}
                      className="mt-0.5 h-4 w-4 accent-cyan-500 rounded cursor-pointer shrink-0"
                    />
                    <label htmlFor="lockPersona" className="text-xs text-zinc-300 leading-tight cursor-pointer">
                      <span className="font-semibold block text-zinc-100 mb-0.5">Make these settings permanent</span>
                      When checked, Soul Core's global identity settings cannot be overwritten by chat prompts. Any persona changes requested via chat will be limited to that single conversation thread.
                    </label>
                  </div>
                </div>
              </div>
            )}
            {/* 1. APPEARANCE & THEMES */}
            {activeTab === "appearance" && (
              <div className="space-y-6">
                <div>
                  <h2 className="text-lg font-bold text-white">Appearance & Themes</h2>
                  <p className="text-xs text-zinc-500 mt-1">Select your primary workspace layout layer.</p>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  {AVAILABLE_THEMES.map((theme) => (
                    <div
                      key={theme.id}
                      onClick={() => onSelectLayout(theme.id)}
                      className={`p-4 rounded-xl border cursor-pointer transition-all ${
                        currentLayout === theme.id
                          ? "bg-[var(--bg-card)] border-[var(--border-accent)]"
                          : "bg-[var(--bg-sidebar,#121418)]/40 border-[var(--border-subtle)] hover:border-zinc-700"
                      }`}
                    >
                      <div className="flex items-center justify-between mb-2">
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-bold text-zinc-200">{theme.name}</span>
                          <span className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-zinc-800 text-zinc-400 border border-[var(--border-subtle)]">
                            {theme.badge}
                          </span>
                        </div>
                        {currentLayout === theme.id && (
                          <span className="text-xs text-[var(--text-highlight,#06b6d4)] font-bold">Active</span>
                        )}
                      </div>
                      <p className="text-[11px] text-zinc-500 leading-relaxed">
                        {theme.description}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* 2. MODEL DEFAULTS */}
            {activeTab === "models" && (
              <div className="space-y-4">
                <h2 className="text-lg font-bold text-white">Model Defaults</h2>
                <p className="text-xs text-zinc-500">Configure system instructions and startup model routing.</p>
                <div className="p-4 rounded-xl bg-[var(--bg-sidebar,#121418)] border border-[var(--border-subtle)] text-xs text-zinc-400">
                  ⚡ Ready to configure default models.
                </div>
              </div>
            )}

            {/* 3. VOICE & AUDIO */}
            {activeTab === "voice" && (
              <div className="space-y-4">
                <h2 className="text-lg font-bold text-white">Voice & Dictation</h2>
                <p className="text-xs text-zinc-500">Configure speech-to-text silence timeouts and TTS audio playback.</p>
                <div className="p-4 rounded-xl bg-[var(--bg-sidebar,#121418)] border border-[var(--border-subtle)] text-xs text-zinc-400">
                  🎙️ Voice dictation timer currently set to 5.0s auto-cutoff.
                </div>
              </div>
            )}

            {/* 4. DATA & MEMORY */}
            {activeTab === "storage" && (
              <div className="space-y-4">
                <h2 className="text-lg font-bold text-white">Data & Memory</h2>
                <p className="text-xs text-zinc-500">Manage saved local timeline history and storage caches.</p>
                <div className="p-4 rounded-xl bg-[var(--bg-sidebar,#121418)] border border-[var(--border-subtle)] text-xs text-zinc-400">
                  💾 Storage usage: localStorage cache active.
                </div>
              </div>
            )}
          </div>
        </main>
      </div>
    </div>
  );
}

// --- MAIN APP SHELL FRAMEWORK ---
export default function Home() {
  const [currentLayout, setCurrentLayout] = useState("metallic");
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [showToast, setShowToast] = useState(false);
  const handledActionMsgIdsRef = useRef(new Set());
  const labels = getLabels(currentLayout);

  // 1. Create a reference to track the sidebar element
  const sidebarRef = useRef(null);

  // 2. Click outside listener to automatically close sidebar
  useEffect(() => {
    function handleClickOutside(event) {
      if (
        isSidebarOpen &&
        sidebarRef.current &&
        !sidebarRef.current.contains(event.target)
      ) {
        setIsSidebarOpen(false);
      }
    }

    // Attach listener when sidebar is open
    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [isSidebarOpen]);

  useEffect(() => {
    const savedLayout = localStorage.getItem("lumi_layout_theme");
    if (savedLayout) {
      setCurrentLayout(savedLayout);
    }
  }, []);

  // ... rest of your Home state and handler logic ...

  const handleSelectLayout = (layoutKey) => {
    setCurrentLayout(layoutKey);
    localStorage.setItem("lumi_layout_theme", layoutKey);
  };

  const [activeCore, setActiveCore] = useState("master-ai");
  const [showHistory, setShowHistory] = useState(false);
  const [editingTabId, setEditingTabId] = useState(null);
  const [editText, setEditText] = useState("");
  const [isHydrated, setIsHydrated] = useState(false);
  
  const [openMenuId, setOpenMenuId] = useState(null);
  const [editingTitleId, setEditingTitleId] = useState(null);
  const [titleDraft, setTitleDraft] = useState("");

  const masterEngine = useStreamEngine({ activeId: null, sessions: [], isSessionLoading: false }, "lumi-master-sessions", "lumi-master-active-id");
// --- CHAT ACTION LISTENER USEEFFECT (GUARDED) ---
  useEffect(() => {
    const activeSession = masterEngine.state.sessions?.find(s => s.sessionId === masterEngine.state.activeId);
    // CRUCIAL GUARD: Do not trigger layout or toast dispatches while stream is actively writing tokens
    if (!activeSession?.messages || activeSession.sessionIsLoading) return;

    const lastMsg = activeSession.messages[activeSession.messages.length - 1];
    if (!lastMsg || lastMsg.sender !== "ai" || !lastMsg.text) return;
    if (handledActionMsgIdsRef.current.has(lastMsg.id)) return;

    // 1. Theme Change Action
    if (lastMsg.text.includes("<!-- ACTION:SET_THEME:")) {
      const match = lastMsg.text.match(/<!-- ACTION:SET_THEME:(\w+) -->/);
      if (match && match[1]) {
        handledActionMsgIdsRef.current.add(lastMsg.id);
        if (match[1] !== currentLayout) {
          handleSelectLayout(match[1]);
        }
      }
    }

    // 2. Locked Persona Toast Action
    if (lastMsg.text.includes("<!-- ACTION:SHOW_LOCKED_TOAST -->")) {
      handledActionMsgIdsRef.current.add(lastMsg.id);
      setShowToast(true);
      const timer = setTimeout(() => setShowToast(false), 10000);
      return () => clearTimeout(timer);
    }
  }, [masterEngine.state.sessions, masterEngine.state.activeId, currentLayout]);
  const nexusEngine = useStreamEngine({ activeId: null, tabs: [createNewTab("Timeline Alpha")] }, "lumi-nexus-tabs", "lumi-nexus-active-id");
  const synapseEngine = useStreamEngine({ activeId: null, tabs: [createNewTab("Cascade Alpha")] }, "lumi-synapse-tabs", "lumi-synapse-active-id");

  const engines = { "master-ai": masterEngine, "nexus-workspace": nexusEngine, "synapse-cascade": synapseEngine };
  const currentEngine = engines[activeCore];

  useEffect(() => {
    if (masterEngine.state.sessions !== null) {
      setIsHydrated(true);
    }
  }, [masterEngine.state.sessions]);

useEffect(() => {
  if (!isHydrated) return;
  
  if (activeCore === "master-ai") {
    masterEngine.setState(prev => {
      if (prev.sessions && prev.sessions.length > 0) return prev; // Do nothing if sessions exist
      const defaultSession = createNewSession();
      return { ...prev, sessions: [defaultSession], activeId: defaultSession.sessionId };
    });
  }
}, [activeCore, isHydrated]);

  const handleNewChat = () => {
    if (activeCore === "master-ai") {
      masterEngine.setState(prev => {
        const cleanedSessions = (prev.sessions || []).filter(isChatWorthSaving);
        const newSession = createNewSession();
        
        return { 
          ...prev, 
          sessions: [newSession, ...cleanedSessions], 
          activeId: newSession.sessionId 
        };
      });
    } else {
      const tabName = activeCore === "nexus-workspace" ? "Nexus Tab" : "Cascade Tab";
      if (currentEngine.state.tabs && currentEngine.state.tabs.length < 5) {
        const newTab = createNewTab(tabName);
        currentEngine.setState(prev => ({ ...prev, tabs: [...prev.tabs, newTab], activeId: newTab.id }));
      } else { 
        alert("Maximum limit of 5 tabs reached."); 
      }
    }
  };

  const groupSessionsByDate = (sessions) => {
    const groups = {};
    if (!sessions || !Array.isArray(sessions)) return groups;
    sessions.forEach(s => { 
      if (!s.createdAt) return; 
      const date = new Date(s.createdAt).toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric" }); 
      if (!groups[date]) groups[date] = []; 
      groups[date].push(s); 
    });
    return groups;
  };

  const getSortedSessions = () => {
    const sessions = masterEngine.state.sessions || [];
    return [...sessions].sort((a, b) => {
      if (a.isPinned && !b.isPinned) return -1;
      if (!a.isPinned && b.isPinned) return 1;
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });
  };

  const addTab = () => { 
    if (nexusEngine.state.tabs.length >= 5) { alert("Maximum limit of 5 tabs reached."); return; } 
    const newTab = createNewTab("Nexus Tab");
    nexusEngine.setState(prev => ({ ...prev, tabs: [...prev.tabs, newTab], activeId: newTab.id })); 
  };
  
  const closeTab = (id, e) => { 
    e.stopPropagation(); 
    if (nexusEngine.state.tabs.length <= 1) return; 
    nexusEngine.stopGenerating(id); 
    const updated = nexusEngine.state.tabs.filter(t => t.id !== id); 
    
    if (nexusEngine.state.activeId === id) { 
      const idx = nexusEngine.state.tabs.findIndex(t => t.id === id); 
      nexusEngine.setState(prev => ({ ...prev, tabs: updated, activeId: updated[idx === 0 ? 0 : idx - 1].id })); 
    } else { 
      nexusEngine.setState(prev => ({ ...prev, tabs: updated })); 
    } 
  };

  const handleSafeRename = (sessionId) => {
    const targetSession = masterEngine.state.sessions?.find(s => s.sessionId === sessionId);
    if (targetSession) {
      setTitleDraft(targetSession.title);
      setEditingTitleId(sessionId);
    }
    setOpenMenuId(null);
  };

  const handleSafeDelete = (targetId) => {
    masterEngine.stopGenerating(targetId);
    masterEngine.setState(prev => {
      const updatedSessions = prev.sessions.filter(s => s.sessionId !== targetId);
      let nextActiveId = prev.activeId;
      
      if (prev.activeId === targetId) {
        const targetIndex = prev.sessions.findIndex(s => s.sessionId === targetId);
        if (targetIndex !== -1) {
          const nextValidSession = updatedSessions[targetIndex] || updatedSessions[targetIndex - 1] || updatedSessions[0];
          nextActiveId = nextValidSession ? nextValidSession.sessionId : null;
        } else {
          nextActiveId = updatedSessions.length > 0 ? updatedSessions[0].sessionId : null;
        }
      }
      
      return { ...prev, sessions: updatedSessions, activeId: nextActiveId };
    });
    setOpenMenuId(null);
  };

  const addSynapseTab = () => { 
    if (synapseEngine.state.tabs.length >= 5) { alert("Maximum limit of 5 tabs reached."); return; } 
    const newTab = createNewTab("Cascade Tab");
    synapseEngine.setState(prev => ({ ...prev, tabs: [...prev.tabs, newTab], activeId: newTab.id })); 
  };
  
  const closeSynapseTab = (id, e) => { 
    e.stopPropagation(); 
    if (synapseEngine.state.tabs.length <= 1) return; 
    synapseEngine.stopGenerating(id); 
    const updated = synapseEngine.state.tabs.filter(t => t.id !== id); 
    
    if (synapseEngine.state.activeId === id) { 
      const idx = synapseEngine.state.tabs.findIndex(t => t.id === id); 
      synapseEngine.setState(prev => ({ ...prev, tabs: updated, activeId: updated[idx === 0 ? 0 : idx - 1].id })); 
    } else { 
      synapseEngine.setState(prev => ({ ...prev, tabs: updated })); 
    } 
  };

  const handleNexusRename = (tabId) => {
    const targetTab = nexusEngine.state.tabs?.find(t => t.id === tabId);
    if (targetTab) {
      setEditText(targetTab.tabName);
      setEditingTabId(tabId);
    }
  };

  const handleSynapseRename = (tabId) => {
    const targetTab = synapseEngine.state.tabs?.find(t => t.id === tabId);
    if (targetTab) {
      setEditText(targetTab.tabName);
      setEditingTabId(tabId);
    }
  };

  return (
  <div 
    data-theme={currentLayout}
    className="h-screen w-screen flex bg-[var(--bg-app-root,#0b0c0e)] text-zinc-100 font-sans overflow-hidden transition-colors"
  >
   <aside ref={sidebarRef} className={`h-full bg-[var(--bg-sidebar,#121418)] border-r border-[var(--border-subtle)] flex flex-col shrink-0 overflow-x-hidden transition-all duration-300 ease-in-out z-50 lg:relative fixed top-0 left-0 whitespace-nowrap ${
isSidebarOpen 
  ? "w-[260px] opacity-100 translate-x-0 shadow-2xl lg:shadow-none" 
  : "w-0 lg:w-0 opacity-0 -translate-x-full lg:translate-x-0 border-none pointer-events-none"
}`}>
        <div className="p-4 border-b border-[var(--border-subtle)]">
          <div className="flex items-center justify-between text-zinc-300 mb-4">
  <div className="flex items-center gap-2">
    {currentLayout !== "metallic" && (
      <div className="w-2 h-2 rounded-full bg-[var(--accent-color,#06b6d4)] shadow-[0_0_8px_rgba(34,211,238,0.6)]"></div>
    )}
    <span className="text-sm font-bold tracking-wider">LUMI AI</span>
  </div>

  {/* Hide Sidebar Button */}
  <button
    onClick={() => setIsSidebarOpen(false)}
    title="Hide Sidebar"
    className="p-1 rounded-lg text-zinc-400 hover:text-white hover:bg-white/5 transition-all cursor-pointer"
  >
    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 19l-7-7 7-7m8 14l-7-7 7-7" />
    </svg>
  </button>
</div>
          <button onClick={handleNewChat} className="w-full flex items-center justify-center gap-2 px-4 py-2.5 bg-[var(--bg-accent)] text-[var(--text-accent)] hover:bg-[var(--bg-accent-hover)] border border-[var(--border-accent)] rounded-xl transition-all shadow-md text-sm font-semibold cursor-pointer">
            <IconPlus /> {labels.newChat}
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto overflow-x-hidden p-3 space-y-1">
          <button 
  onClick={() => setActiveCore("master-ai")} 
  className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all cursor-pointer tactical-btn ${
    activeCore === "master-ai" 
      ? "bg-[var(--bg-card)] text-zinc-100 border border-[var(--border-subtle)] nav-active-indicator" 
      : "text-zinc-400 hover:bg-white/5 hover:text-zinc-200"
  }`}
>
  <IconMasterAI /> {labels.coreWorkspace}
</button>
          
          {activeCore === "master-ai" && (
            <div className="ml-4 mt-1 mb-2 flex flex-col border-l border-[var(--border-subtle)] pl-3 space-y-1">
              {getSortedSessions().slice(0, 3).map((s) => {
                const liveSessionInState = masterEngine.state.sessions?.find(item => item.sessionId === s.sessionId) || s;
                
                return (
                  <div key={s.sessionId} className="flex items-center w-full group/item justify-between rounded-md hover:bg-white/5 px-2 py-0.5 relative">
                    {editingTitleId === s.sessionId ? (
                      <input
                        autoFocus
                        value={titleDraft}
                        onChange={(e) => setTitleDraft(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") {
                            if (!titleDraft.trim()) return;
                            masterEngine.setState(prev => ({
                              ...prev,
                              sessions: prev.sessions.map(sess => sess.sessionId === editingTitleId ? { ...sess, title: titleDraft.trim() } : sess)
                            }));
                            setEditingTitleId(null);
                          }
                          if (e.key === "Escape") setEditingTitleId(null);
                        }}
                        onBlur={() => {
                          if (titleDraft.trim()) {
                            masterEngine.setState(prev => ({
                              ...prev,
                              sessions: prev.sessions.map(sess => sess.sessionId === editingTitleId ? { ...sess, title: titleDraft.trim() } : sess)
                            }));
                          }
                          setEditingTitleId(null);
                        }}
                        className="bg-zinc-950 border border-zinc-700 rounded px-2 py-1 text-xs text-zinc-200 outline-none focus:border-indigo-500 w-full"
                      />
                    ) : (
                      <div className="flex-1 min-w-0 flex items-center gap-1">
                        {liveSessionInState.isPinned && <div className="text-indigo-400 shrink-0"><IconPin /></div>}
                        <button
                          onClick={() => masterEngine.setState(prev => ({ ...prev, activeId: s.sessionId }))}
                          className={`flex-1 text-left py-1.5 rounded-md text-xs transition-colors truncate cursor-pointer ${masterEngine.state.activeId === s.sessionId ? "text-zinc-100 font-semibold" : "text-zinc-500 hover:text-zinc-200"}`}
                        >
                          <span className="truncate">{liveSessionInState.title}</span>
                        </button>
                      </div>
                    )}
                    <div className="shrink-0 ml-1">
                      <button
                        onClick={(e) => { e.stopPropagation(); setOpenMenuId(openMenuId === s.sessionId ? null : s.sessionId); }}
                        className="w-6 h-6 flex items-center justify-center text-zinc-500 hover:text-zinc-300 hover:bg-white/10 rounded opacity-0 group-hover/item:opacity-100 transition-all cursor-pointer"
                      >
                        <IconDots />
                      </button>
                      {openMenuId === s.sessionId && (
                        <>
                          <div className="fixed inset-0 z-10" onClick={() => setOpenMenuId(null)} />
                          <div className="absolute right-0 top-full mt-1 w-44 bg-zinc-900 border border-zinc-700 rounded-xl shadow-2xl z-50 p-1.5 space-y-0.5">
                            <button
                              onClick={(e) => { e.stopPropagation(); handleSafeRename(s.sessionId); }}
                              className="w-full text-left px-3 py-2 rounded-lg text-xs flex items-center gap-2 text-zinc-300 hover:bg-zinc-800 transition-colors cursor-pointer"
                            >
                              <IconEdit /> Rename
                            </button>
                            <button
                              onClick={(e) => { e.stopPropagation(); masterEngine.setState(prev => ({ ...prev, sessions: prev.sessions.map(sess => sess.sessionId === s.sessionId ? { ...sess, isPinned: !sess.isPinned } : sess) })); setOpenMenuId(null); }}
                              className="w-full text-left px-3 py-2 rounded-lg text-xs flex items-center gap-2 text-zinc-300 hover:bg-zinc-800 transition-colors cursor-pointer"
                            >
                              <IconPin /> {liveSessionInState.isPinned ? "Unpin" : "Pin"}
                            </button>
                            <button
                              onClick={(e) => { e.stopPropagation(); handleSafeDelete(s.sessionId); }}
                              className="w-full text-left px-3 py-2 rounded-lg text-xs flex items-center gap-2 text-red-400 hover:bg-red-500/20 transition-colors cursor-pointer"
                            >
                              <IconDelete /> Delete
                            </button>
                          </div>
                        </>
                      )}
                    </div>
                  </div>
                );
              })}  
              
              {(masterEngine.state.sessions?.length || 0) > 3 && (
                <button onClick={() => setShowHistory(true)} className="w-full flex items-center gap-2 px-2 py-1.5 rounded-md text-[11px] text-zinc-500 hover:text-zinc-300 hover:bg-white/5 transition-colors cursor-pointer">
                  <IconArchive /> More Timelines
                </button>
              )}
            </div>
          )}

          <div className="pt-2 mt-2 border-t border-[var(--border-subtle)]">
            <button 
  onClick={() => setActiveCore("nexus-workspace")} 
  className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all cursor-pointer tactical-btn ${
    activeCore === "nexus-workspace" 
      ? "bg-[var(--bg-card)] text-zinc-100 border border-[var(--border-subtle)] nav-active-indicator" 
      : "text-zinc-400 hover:bg-white/5 hover:text-zinc-200"
  }`}
>
  <IconNexus /> {labels.nexusWorkspace}
</button>
            
            {activeCore === "nexus-workspace" && (
              <div className="ml-4 mt-1 mb-2 flex flex-col border-l border-[var(--border-subtle)] pl-3 space-y-1">
                {nexusEngine.state.tabs?.map((tab) => (
                  <div key={tab.id} className="group/nexus-tab flex items-center justify-between w-full rounded-md hover:bg-white/5 px-2 py-0.5">
                    {editingTabId === tab.id ? (
                      <input
                        autoFocus
                        value={editText}
                        onChange={e => setEditText(e.target.value)}
                        onKeyDown={e => {
                          if (e.key === "Enter") {
                            if (!editText.trim()) return;
                            nexusEngine.setState(prev => ({
                              ...prev,
                              tabs: prev.tabs.map(t => t.id === editingTabId ? { ...t, tabName: editText.trim() } : t)
                            }));
                            setEditingTabId(null);
                          }
                          if (e.key === "Escape") setEditingTabId(null);
                        }}
                        onBlur={() => {
                          if (editText.trim()) {
                            nexusEngine.setState(prev => ({
                              ...prev,
                              tabs: prev.tabs.map(t => t.id === editingTabId ? { ...t, tabName: editText.trim() } : t)
                            }));
                          }
                          setEditingTabId(null);
                        }}
                        className="bg-zinc-950 border border-zinc-700 rounded px-2 py-1 text-xs text-zinc-200 outline-none focus:border-indigo-500 w-full"
                      />
                    ) : (
                      <button
                        onClick={() => nexusEngine.setState(prev => ({ ...prev, activeId: tab.id }))}
                        className={`flex-1 text-left py-1.5 rounded-md text-xs transition-colors truncate cursor-pointer ${nexusEngine.state.activeId === tab.id ? "text-zinc-100 font-semibold" : "text-zinc-500 hover:text-zinc-200"}`}
                      >
                        <span className="truncate">{tab.tabName}</span>
                      </button>
                    )}
                    <div className="shrink-0 flex items-center gap-0.5 opacity-0 group-hover/nexus-tab:opacity-100 transition-all">
                      {editingTabId !== tab.id && (
                        <>
                          <button onClick={(e) => { e.stopPropagation(); handleNexusRename(tab.id); }} className="w-5 h-5 flex items-center justify-center text-zinc-500 hover:text-zinc-300 rounded cursor-pointer"><IconEdit /></button>
                          <button onClick={(e) => closeTab(tab.id, e)} className="w-5 h-5 flex items-center justify-center text-zinc-500 hover:text-red-400 rounded cursor-pointer"><IconX /></button>
                        </>
                      )}
                    </div>
                  </div>
                ))}
                {nexusEngine.state.tabs && nexusEngine.state.tabs.length < 5 && (
                  <button onClick={addTab} className="w-full flex items-center gap-1.5 px-2 py-1.5 rounded-md text-[11px] text-zinc-500 hover:text-zinc-300 hover:bg-white/5 transition-colors cursor-pointer">
                    <IconPlus /> Add Timeline
                  </button>
                )}
              </div>
            )}
          </div>

          <div className="pt-2 mt-2 border-t border-[var(--border-subtle)]">
            <button 
  onClick={() => setActiveCore("synapse-cascade")} 
  className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all cursor-pointer tactical-btn ${
    activeCore === "synapse-cascade" 
      ? "bg-[var(--bg-card)] text-zinc-100 border border-[var(--border-subtle)] nav-active-indicator" 
      : "text-zinc-400 hover:bg-white/5 hover:text-zinc-200"
  }`}
>
  <IconSynapse /> {labels.synapseCascade}
</button>

            {activeCore === "synapse-cascade" && (
              <div className="ml-4 mt-1 mb-2 flex flex-col border-l border-[var(--border-subtle)] pl-3 space-y-1">
                {synapseEngine.state.tabs?.map((tab) => (
                  <div key={tab.id} className="group/synapse-tab flex items-center justify-between w-full rounded-md hover:bg-white/5 px-2 py-0.5">
                    {editingTabId === tab.id ? (
                      <input
                        autoFocus
                        value={editText}
                        onChange={e => setEditText(e.target.value)}
                        onKeyDown={e => {
                          if (e.key === "Enter") {
                            if (!editText.trim()) return;
                            synapseEngine.setState(prev => ({
                              ...prev,
                              tabs: prev.tabs.map(t => t.id === editingTabId ? { ...t, tabName: editText.trim() } : t)
                            }));
                            setEditingTabId(null);
                          }
                          if (e.key === "Escape") setEditingTabId(null);
                        }}
                        onBlur={() => {
                          if (editText.trim()) {
                            synapseEngine.setState(prev => ({
                              ...prev,
                              tabs: prev.tabs.map(t => t.id === editingTabId ? { ...t, tabName: editText.trim() } : t)
                            }));
                          }
                          setEditingTabId(null);
                        }}
                        className="bg-zinc-950 border border-zinc-700 rounded px-2 py-1 text-xs text-zinc-200 outline-none focus:border-indigo-500 w-full"
                      />
                    ) : (
                      <button
                        onClick={() => synapseEngine.setState(prev => ({ ...prev, activeId: tab.id }))}
                        className={`flex-1 text-left py-1.5 rounded-md text-xs transition-colors truncate cursor-pointer ${synapseEngine.state.activeId === tab.id ? "text-zinc-100 font-semibold" : "text-zinc-500 hover:text-zinc-200"}`}
                      >
                        <span className="truncate">{tab.tabName}</span>
                      </button>
                    )}
                    <div className="shrink-0 flex items-center gap-0.5 opacity-0 group-hover/synapse-tab:opacity-100 transition-all">
                      {editingTabId !== tab.id && (
                        <>
                          <button onClick={(e) => { e.stopPropagation(); handleSynapseRename(tab.id); }} className="w-5 h-5 flex items-center justify-center text-zinc-500 hover:text-zinc-300 rounded cursor-pointer"><IconEdit /></button>
                          <button onClick={(e) => closeSynapseTab(tab.id, e)} className="w-5 h-5 flex items-center justify-center text-zinc-500 hover:text-red-400 rounded cursor-pointer"><IconX /></button>
                        </>
                      )}
                    </div>
                  </div>
                ))}
                {synapseEngine.state.tabs && synapseEngine.state.tabs.length < 5 && (
                  <button onClick={addSynapseTab} className="w-full flex items-center gap-1.5 px-2 py-1.5 rounded-md text-[11px] text-zinc-500 hover:text-zinc-300 hover:bg-white/5 transition-colors cursor-pointer">
                    <IconPlus /> Add Cascade
                  </button>
                )}
              </div>
            )}
          </div>
        </nav>

        {/* Bottom Sidebar: User Profile & System Settings */}
<div className="p-3 mt-auto border-none bg-transparent">
          <div className="flex items-center justify-between">
            {/* User Profile */}
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-8 h-8 rounded-full bg-[var(--bg-card)] border border-[var(--border-subtle)] flex items-center justify-center text-zinc-400 shrink-0">
                <IconUser />
              </div>
              <div className="flex flex-col min-w-0">
                <span className="text-xs font-medium text-zinc-200 truncate">
                  {labels.userLabel}
                </span>
                <span className="text-[10px] text-zinc-500 font-mono truncate">
                  v3.0-multimodal
                </span>
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0 ml-2">
              {/* Quick Theme Switcher Button */}
              <button
  onClick={() => handleSelectLayout(currentLayout === "metallic" ? "classic" : "metallic")}
  title="Toggle Workspace Theme"
  className="px-2.5 py-1.5 rounded-lg bg-[var(--bg-accent)]/20 hover:bg-[var(--bg-accent)]/40 text-zinc-200 border border-[var(--border-subtle)] text-xs font-mono transition-all cursor-pointer tactical-btn active:scale-95"
>
  {currentLayout === "metallic" ? "Metallic" : "Classic"}
</button>

              {/* System Settings Button */}
              <button
                onClick={() => setActiveCore("system-settings")}
                title="System Settings"
                className={`p-2 rounded-lg border transition-all cursor-pointer ${
                  activeCore === "system-settings"
                    ? "bg-[var(--bg-accent)]/20 text-zinc-100 border-[var(--border-accent)]"
                    : "bg-white/5 hover:bg-white/10 text-zinc-400 hover:text-white border-[var(--border-subtle)]"
                }`}
              >
                <IconSettings />
              </button>
            </div>
          </div>
        </div>
      </aside>

      <main className="flex-1 min-w-0 flex flex-col h-full overflow-hidden relative">
        {/* Reopen Sidebar Button (Visible only when sidebar is hidden) */}
        {!isSidebarOpen && (
          <button
            onClick={() => setIsSidebarOpen(true)}
            title="Open Sidebar"
            className="absolute top-3 left-4 z-40 p-2 rounded-xl bg-[var(--bg-card)] text-zinc-400 hover:text-white hover:bg-white/10 border border-[var(--border-subtle)] shadow-lg transition-all cursor-pointer active:scale-95"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 5l7 7-7 7M5 5l7 7-7 7" />
            </svg>
          </button>
        )}
        
        <div className="flex-1 h-full overflow-hidden">
          {activeCore === "master-ai" && (
  <MasterAICore 
    engine={masterEngine} 
    currentLayout={currentLayout} 
    isSidebarOpen={isSidebarOpen} 
  />
)}
          {activeCore === "nexus-workspace" && <SandboxCore engine={nexusEngine} coreName="Nexus Workspace" IconComponent={IconNexus} />}
          {activeCore === "synapse-cascade" && <SandboxCore engine={synapseEngine} coreName="Synapse Cascade" IconComponent={IconSynapse} />}
          {activeCore === "system-settings" && (
            <SettingsCore
              onReturn={() => setActiveCore("master-ai")}
              currentLayout={currentLayout}
              onSelectLayout={handleSelectLayout}
            />
          )}
        </div>
      </main>

      {showHistory && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="bg-zinc-900 border border-zinc-700 rounded-2xl w-full max-w-2xl max-h-[80vh] flex flex-col shadow-2xl">
            <div className="flex items-center justify-between p-6 border-b border-zinc-800 shrink-0">
              <h2 className="text-lg font-bold text-zinc-100">Timeline Archives</h2>
              <button onClick={() => setShowHistory(false)} className="text-zinc-500 hover:text-zinc-200 transition-colors p-1 rounded-lg hover:bg-zinc-800 cursor-pointer">
                <IconX />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-6 space-y-6">
              {Object.entries(groupSessionsByDate(getSortedSessions())).map(([date, sessions]) => (
                <div key={date}>
                  <h3 className="text-xs font-semibold text-zinc-500 uppercase tracking-wider mb-3">{date}</h3>
                  <div className="space-y-2">
                    {sessions.map((s) => {
                      const liveSessionInState = masterEngine.state.sessions?.find(item => item.sessionId === s.sessionId) || s;
                      return (
                        <div 
                          key={s.sessionId} 
                          onClick={() => { masterEngine.setState(prev => ({ ...prev, activeId: s.sessionId })); setShowHistory(false); }} 
                          className={`flex items-center justify-between p-3 rounded-xl cursor-pointer transition-colors border ${masterEngine.state.activeId === s.sessionId ? "bg-zinc-800/50 border-cyan-500/30 text-cyan-400" : "bg-zinc-800/30 border-zinc-800 hover:bg-zinc-800 hover:border-zinc-700 text-zinc-300"}`}
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            {liveSessionInState.isPinned && <div className="text-indigo-400 shrink-0"><IconPin /></div>}
                            <span className="text-sm truncate">{liveSessionInState.title}</span>
                          </div>
                          <div className="flex items-center gap-2 shrink-0 ml-4">
                            <button 
                              onClick={(e) => { e.stopPropagation(); handleSafeDelete(s.sessionId); }} 
                              className="p-1.5 text-zinc-600 hover:text-red-400 hover:bg-red-500/10 rounded-lg transition-colors cursor-pointer"
                            >
                              <IconDelete />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))}
              {getSortedSessions().length === 0 && (
                <div className="text-center text-zinc-600 py-12">
                  <p className="text-sm">No archived timelines found.</p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
      {/* Translucent 10-Second Personality Lock Toast Notification */}
      {showToast && (
        <div className="fixed bottom-6 right-6 z-50 max-w-sm p-4 rounded-2xl bg-zinc-900/80 backdrop-blur-md border border-cyan-500/30 text-zinc-100 shadow-2xl animate-in fade-in slide-in-from-bottom-5 duration-300 flex items-start gap-3">
          <div className="p-2 rounded-xl bg-cyan-500/10 border border-cyan-500/30 text-cyan-400 shrink-0 mt-0.5">
            🔒
          </div>
          <div className="flex-1 min-w-0">
            <h4 className="text-xs font-bold text-white mb-0.5">Personality Lock Active</h4>
            <p className="text-[11px] text-zinc-300 leading-relaxed">
              To permanently update Soul Core's identity, change it through <span className="text-cyan-400 font-medium">Settings → Persona</span>. Current given settings will be limited to this chat thread.
            </p>
          </div>
          <button 
            onClick={() => setShowToast(false)}
            className="text-zinc-500 hover:text-white p-1 rounded-lg transition-colors cursor-pointer shrink-0"
          >
            ✕
          </button>
        </div>
      )}
    </div>
  );
}