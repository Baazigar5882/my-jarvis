import { useState, useEffect } from "react";

export function useSoulCoreSettings() {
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

  // Sync updates back to localStorage
  useEffect(() => {
    localStorage.setItem("soulCore_name", givenName);
    localStorage.setItem("soulCore_persona", persona);
    localStorage.setItem("soulCore_outputFormat", outputFormat);
    localStorage.setItem("soulCore_isLocked", isLocked ? "true" : "false");
  }, [givenName, persona, outputFormat, isLocked]);

  return {
    givenName, setGivenName,
    persona, setPersona,
    outputFormat, setOutputFormat,
    isLocked, setIsLocked
  };
}
<div className="space-y-4 p-4 text-white">
  <h3 className="text-lg font-semibold border-b border-gray-700 pb-2">
    ✨ Soul Core Persona & Authority Settings
  </h3>

  {/* 1. Given Name */}
  <div>
    <label className="block text-sm font-medium mb-1">Soul Core Name</label>
    <input
      type="text"
      value={givenName}
      onChange={(e) => setGivenName(e.target.value)}
      placeholder="e.g., Jarvis, Lumi, Nexus Core"
      className="w-full p-2 rounded bg-gray-800 border border-gray-700 text-sm"
    />
  </div>

  {/* 2. Persona Box */}
  <div>
    <label className="block text-sm font-medium mb-1">Master AI Persona & Role</label>
    <textarea
      value={persona}
      onChange={(e) => setPersona(e.target.value)}
      placeholder="e.g., You are an aggressive code reviewer and expert developer."
      rows={3}
      className="w-full p-2 rounded bg-gray-800 border border-gray-700 text-sm"
    />
  </div>

  {/* 3. Output Format Box */}
  <div>
    <label className="block text-sm font-medium mb-1">Output Format & Depth</label>
    <textarea
      value={outputFormat}
      onChange={(e) => setOutputFormat(e.target.value)}
      placeholder="e.g., Keep answers brief, under 100 words, no intro fluff, use clean markdown code blocks."
      rows={2}
      className="w-full p-2 rounded bg-gray-800 border border-gray-700 text-sm"
    />
  </div>

  {/* 4. Lock Checkbox */}
  <div className="flex items-start space-x-2 pt-2 border-t border-gray-800">
    <input
      type="checkbox"
      id="lockPersona"
      checked={isLocked}
      onChange={(e) => setIsLocked(e.target.checked)}
      className="mt-1 h-4 w-4 accent-blue-500 rounded"
    />
    <label htmlFor="lockPersona" className="text-xs text-gray-300 leading-tight">
      <span className="font-semibold block text-white mb-0.5">Make these settings permanent</span>
      When checked, Soul Core's global settings will not be altered by chat commands. Temporary persona changes will only apply to the current chat session.
    </label>
  </div>
</div>