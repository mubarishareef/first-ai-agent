"use client";

import { useState } from "react";

export default function UploadPage() {
  const [summary, setSummary] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleUpload(e) {
    const file = e.target.files[0];
    if (!file) return;

    const formData = new FormData();
    formData.append("image", file);
    setLoading(true);

    const res = await fetch("/api/summarize", {
      method: "POST",
      body: formData,
    });

    const data = await res.json();
    setSummary(data.summary);
    setLoading(false);
  }

  return (
    <div className="min-h-screen bg-[#0a0a0f] text-gray-200 flex items-center justify-center p-6">
      <div className="max-w-lg w-full bg-gradient-to-br from-[#14141c] to-[#0d0d14] border border-[#1f1f2e] rounded-2xl p-8 shadow-[0_0_20px_rgba(0,255,255,0.15)]">

        <h1 className="text-3xl font-bold mb-6 text-cyan-400 tracking-wide text-center">
          AI Screenshot Summarizer
        </h1>

        <label className="flex flex-col items-center justify-center w-full h-40 border-2 border-dashed border-cyan-600/40 rounded-xl cursor-pointer hover:border-cyan-400 transition duration-300 hover:bg-cyan-400/5">
          <span className="text-sm text-gray-400 mb-2">
            Click to upload your screenshot
          </span>

          <span className="text-cyan-300 font-medium text-sm tracking-wide">
            PNG • JPG • JPEG
          </span>

          <input type="file" className="hidden" accept="image/*" onChange={handleUpload} />
        </label>

        {loading && (
          <p className="mt-4 text-center text-cyan-300 animate-pulse">
            Analyzing screenshot...
          </p>
        )}

        {summary && (
          <div className="mt-6 p-4 rounded-xl bg-[#0e0e16] border border-cyan-700/30 shadow-inner">
            <h2 className="text-lg font-semibold text-cyan-400 mb-2">
              Summary
            </h2>
            <p className="leading-relaxed text-gray-300">
              {summary}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
