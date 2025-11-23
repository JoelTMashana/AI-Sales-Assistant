// app/client-portal/page.tsx
"use client";

import { useState } from "react";

type ImportResult = {
  ok: boolean;
  rowCount: number;
  headersFound: string[];
  missingHeaders: string[];
  extraHeaders: string[];
  sampleRow: Record<string, any>;
  insertedCount?: number;
  imported?: boolean;
  error?: string;
};

export default function ClientPortalPage() {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [isValidating, setIsValidating] = useState(false);
  const [isImporting, setIsImporting] = useState(false);
  const [result, setResult] = useState<ImportResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  const status = {
    storeName: "Demo Store",
    lastUploadAt: result?.imported
      ? "Just now"
      : result
      ? "Validated (not imported yet)"
      : "No uploads yet",
    productCount: result?.imported ? result.rowCount : 0,
    lastResult: result
      ? result.imported
        ? `Imported ${result.insertedCount ?? 0} products into catalogue.`
        : result.ok
        ? "CSV looks valid. You can now import it into the catalogue."
        : "CSV parsed, but some headers are missing or extra."
      : "Validate a CSV to check its structure.",
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] || null;
    setSelectedFile(file);
    setResult(null);
    setError(null);
  };

  const callImportApi = async (mode: "validate" | "import") => {
    if (!selectedFile) return;

    const formData = new FormData();
    formData.append("file", selectedFile);
    formData.append("mode", mode);

    const res = await fetch("/api/import", {
      method: "POST",
      body: formData,
    });

    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || "Import failed.");
    }
    return data as ImportResult;
  };

  const handleValidate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedFile) return;

    setIsValidating(true);
    setError(null);
    setResult(null);

    try {
      const data = await callImportApi("validate");
      setResult(data);
    } catch (err: any) {
      console.error(err);
      setError(err.message || "Validation failed.");
    } finally {
      setIsValidating(false);
    }
  };

  const handleImport = async () => {
    if (!selectedFile) return;
    if (!result?.ok) return; // don’t import if headers are wrong

    setIsImporting(true);
    setError(null);

    try {
      const data = await callImportApi("import");
      setResult(data);
    } catch (err: any) {
      console.error(err);
      setError(err.message || "Import failed.");
    } finally {
      setIsImporting(false);
    }
  };

  return (
    <main className="min-h-screen bg-slate-950 text-slate-50">
      <div className="mx-auto max-w-4xl px-4 py-10">
        <header className="mb-10 border-b border-slate-800 pb-6">
          <h1 className="text-2xl font-semibold tracking-tight">
            Client Portal
          </h1>
          <p className="mt-2 text-sm text-slate-400">
            Upload your product CSV, validate it, then import it into the
            assistant&apos;s catalogue.
          </p>
        </header>

        <div className="grid gap-8 md:grid-cols-[2fr,1.3fr]">
          {/* Upload + validate/import */}
          <section className="rounded-2xl border border-slate-800 bg-slate-900/40 p-6 shadow-sm">
            <h2 className="text-lg font-medium">Upload product CSV</h2>
            <p className="mt-1 text-xs text-slate-400">
              Expected columns:
              <br />
              <code className="text-[11px] text-slate-300">
                slug, title, description, gender, category, price, option1_name,
                option1_value, stock, image, url, sku, id
              </code>
            </p>

            <form className="mt-5 space-y-4" onSubmit={handleValidate}>
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-slate-300">
                  Product CSV file
                </label>

                <div className="flex items-center gap-3">
                  <label className="inline-flex cursor-pointer items-center justify-center rounded-lg border border-dashed border-slate-700 bg-slate-900 px-4 py-2 text-xs font-medium text-slate-200 hover:border-indigo-500 hover:bg-slate-900/70">
                    <input
                      type="file"
                      accept=".csv"
                      className="hidden"
                      onChange={handleFileChange}
                    />
                    Choose CSV
                  </label>

                  <span className="truncate text-xs text-slate-400">
                    {selectedFile
                      ? selectedFile.name
                      : "No file selected yet"}
                  </span>
                </div>
              </div>

              {error && (
                <div className="rounded-md bg-red-900/40 px-3 py-2 text-xs text-red-200">
                  {error}
                </div>
              )}

              {result && (
                <div className="space-y-2 rounded-md bg-slate-900/70 px-3 py-2 text-[11px]">
                  <div>
                    <span className="font-semibold">Parsed rows: </span>
                    {result.rowCount}
                  </div>
                  <div>
                    <span className="font-semibold">Missing headers: </span>
                    {result.missingHeaders.length
                      ? result.missingHeaders.join(", ")
                      : "None"}
                  </div>
                  <div>
                    <span className="font-semibold">Extra headers: </span>
                    {result.extraHeaders.length
                      ? result.extraHeaders.join(", ")
                      : "None"}
                  </div>
                  <div className="mt-1">
                    <span className="font-semibold">Sample row:</span>
                    <pre className="mt-1 max-h-40 overflow-auto rounded bg-slate-950/80 p-2 text-[10px]">
                      {JSON.stringify(result.sampleRow, null, 2)}
                    </pre>
                  </div>

                  {result.imported && (
                    <div className="mt-1 rounded bg-emerald-900/40 px-2 py-1 text-[11px] text-emerald-200">
                      Imported {result.insertedCount ?? 0} products
                      into Mongo for this store.
                    </div>
                  )}
                </div>
              )}

              <div className="flex gap-3 pt-2">
                <button
                  type="submit"
                  disabled={!selectedFile || isValidating}
                  className="inline-flex items-center justify-center rounded-lg bg-indigo-500 px-4 py-2 text-sm font-medium text-white transition hover:bg-indigo-400 disabled:cursor-not-allowed disabled:bg-slate-700"
                >
                  {isValidating ? "Validating…" : "Validate CSV"}
                </button>

                <button
                  type="button"
                  onClick={handleImport}
                  disabled={
                    !selectedFile ||
                    !result ||
                    !result.ok ||
                    isImporting ||
                    isValidating
                  }
                  className="inline-flex items-center justify-center rounded-lg bg-emerald-500 px-4 py-2 text-sm font-medium text-white transition hover:bg-emerald-400 disabled:cursor-not-allowed disabled:bg-slate-700"
                >
                  {isImporting ? "Importing…" : "Import into catalogue"}
                </button>
              </div>
            </form>
          </section>

          {/* Status + future test assistant */}
          <aside className="space-y-4">
            <section className="rounded-2xl border border-slate-800 bg-slate-900/40 p-5 text-sm shadow-sm">
              <h3 className="text-sm font-medium">Catalogue status</h3>
              <dl className="mt-4 space-y-3 text-xs">
                <div className="flex justify-between">
                  <dt className="text-slate-400">Store</dt>
                  <dd className="font-medium text-slate-100">
                    {status.storeName}
                  </dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-slate-400">Last upload</dt>
                  <dd className="font-medium text-slate-100">
                    {status.lastUploadAt}
                  </dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-slate-400">Products in catalogue</dt>
                  <dd className="font-medium text-slate-100">
                    {status.productCount}
                  </dd>
                </div>
              </dl>

              <div className="mt-4 rounded-lg bg-slate-900/70 px-3 py-2 text-[11px] text-slate-300">
                {status.lastResult}
              </div>
            </section>

            <section className="rounded-2xl border border-dashed border-slate-800 bg-slate-900/20 p-4 text-xs text-slate-400">
              {/* TODO: Embed assistant widget here, scoped by storeId */}
              Test assistant (coming soon)
              <p className="mt-1">
                After importing to Mongo, this area will let clients chat with
                the assistant using their own catalogue.
              </p>
            </section>
          </aside>
        </div>
      </div>
    </main>
  );
}
