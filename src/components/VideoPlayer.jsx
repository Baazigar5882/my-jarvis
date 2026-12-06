"use client";

import React from "react";

export default function VideoPlayer({ src }) {
  const cleanSrc = src ? src.replace(/\.mp4$/, "") : "";

  return (
    <span className="block relative w-full max-w-[600px] my-3 overflow-hidden rounded-xl border border-white/10 bg-black/40 shadow-lg">
      <video
        src={cleanSrc}
        controls
        autoPlay
        loop
        playsInline
        className="w-full h-auto object-cover rounded-xl block"
      >
        Your browser does not support video playback.
      </video>
    </span>
  );
}