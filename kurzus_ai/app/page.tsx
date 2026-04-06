"use client";
import { useState, useCallback } from "react";

export default function KnowledgeBaseUploader() {
  const [isDragging, setIsDragging] = useState(false);
  const [status, setStatus] = useState<string>("");
  const [isLoading, setIsLoading] = useState(false);

  const processFile = async (file: File) => {
    if (!file.name.endsWith(".txt")) {
      setStatus("Kérlek, csak .txt fájlokat tölts fel!");
      return;
    }

    setIsLoading(true);
    setStatus(`Feldolgozás alatt: ${file.name}...`);

    try {
      const text = await file.text();
      const response = await fetch("/api/ingest", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text, fileName: file.name }),
      });

      const data = await response.json();

      if (response.ok) {
        setStatus(
          `✅ Kész! ${file.name} felvágva ${data.chunks} darabra és elmentve.`,
        );
      } else {
        setStatus(`❌ Hiba: ${data.error}`);
      }
    } catch (error) {
      setStatus("❌ Hálózati hiba történt a fájl küldésekor.");
    } finally {
      setIsLoading(false);
    }
  };

  // Drag & Drop eseménykezelők
  const onDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  }, []);

  const onDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  }, []);

  const onDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);

    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      // Ha több fájlt húzol be, sorban feldolgozza őket
      Array.from(e.dataTransfer.files).forEach(processFile);
    }
  }, []);

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-gray-50 p-6">
      <div className="max-w-2xl w-full">
        <h1 className="text-3xl font-bold mb-8 text-center text-gray-800">
          Tudásbázis Feltöltő
        </h1>

        <div
          onDragOver={onDragOver}
          onDragLeave={onDragLeave}
          onDrop={onDrop}
          className={`border-4 border-dashed rounded-2xl p-16 text-center transition-all duration-200 ${
            isDragging
              ? "border-blue-500 bg-blue-50"
              : "border-gray-300 bg-white hover:border-gray-400"
          } ${isLoading ? "opacity-50 pointer-events-none" : ""}`}
        >
          <div className="text-gray-500">
            <svg
              className="mx-auto h-12 w-12 mb-4"
              stroke="currentColor"
              fill="none"
              viewBox="0 0 48 48"
            >
              <path
                d="M28 8H12a4 4 0 00-4 4v20m32-12v8m0 0v8a4 4 0 01-4 4H12a4 4 0 01-4-4v-4m32-4l-3.172-3.172a4 4 0 00-5.656 0L28 28M8 32l9.172-9.172a4 4 0 015.656 0L28 28m0 0l4 4m4-24h8m-4-4v8m-12 4h.02"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
            <p className="text-xl font-medium">Húzd ide a .txt fájlokat</p>
            <p className="mt-2 text-sm">
              vagy kattints ide, ha böngészni szeretnél
            </p>

            {/* Rejtett fájlválasztó kattintáshoz */}
            <input
              type="file"
              accept=".txt"
              multiple
              className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
              onChange={(e) => {
                if (e.target.files)
                  Array.from(e.target.files).forEach(processFile);
              }}
            />
          </div>
        </div>

        {status && (
          <div className="mt-8 p-4 rounded-lg bg-white shadow text-center font-medium text-gray-700">
            {status}
          </div>
        )}
      </div>
    </div>
  );
}
