/**
 * Módulo 3: Vista Previa interactiva de los primeros 10 registros válidos
 * (Identificación, Nombre, Fecha, Hora, Tipo de movimiento).
 */
import React, { useMemo, useState } from "react";
import { Search } from "lucide-react";
import type { ProcessedDataset } from "../types/attendance";

interface PreviewTableViewProps {
  dataset: ProcessedDataset;
}

export const PreviewTableView: React.FC<PreviewTableViewProps> = ({ dataset }) => {
  const [search, setSearch] = useState("");
  const [showLimit, setShowLimit] = useState<10 | 50>(10);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = q
      ? dataset.validRecords.filter(
          (r) =>
            r.documento.toLowerCase().includes(q) ||
            r.nombre.toLowerCase().includes(q) ||
            r.tipoMovimiento.toLowerCase().includes(q) ||
            r.fechaDisplay.includes(q)
        )
      : dataset.validRecords;
    return list.slice(0, showLimit);
  }, [dataset.validRecords, search, showLimit]);

  return (
    <section className="rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
      <div className="flex flex-col justify-between gap-3 border-b border-slate-200 p-5 sm:flex-row sm:items-center dark:border-slate-800">
        <div>
          <h2 className="text-base font-semibold text-slate-900 dark:text-white">
            Vista Previa de Registros Limpios
          </h2>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            Mostrando los primeros {showLimit} registros válidos de{" "}
            <span className="font-mono tabular-nums">
              {dataset.validRecords.length.toLocaleString("es-CO")}
            </span>{" "}
            totales ordenados cronológicamente.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filtrar identificación, nombre..."
              className="h-9 rounded-lg border border-slate-200 bg-white pr-3 pl-8 text-xs text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            />
          </div>

          <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-1 dark:bg-slate-800">
            <button
              type="button"
              onClick={() => setShowLimit(10)}
              className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                showLimit === 10
                  ? "bg-white text-slate-900 shadow-xs dark:bg-slate-700 dark:text-white"
                  : "text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
              }`}
            >
              Primeros 10
            </button>
            <button
              type="button"
              onClick={() => setShowLimit(50)}
              className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                showLimit === 50
                  ? "bg-white text-slate-900 shadow-xs dark:bg-slate-700 dark:text-white"
                  : "text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
              }`}
            >
              Primeros 50
            </button>
          </div>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="p-8 text-center text-sm text-slate-500 dark:text-slate-400">
          No hay registros válidos que coincidan con el criterio de búsqueda.
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/80 text-slate-500 dark:border-slate-800 dark:bg-slate-800/40 dark:text-slate-400">
                <th className="px-4 py-3 font-medium">#</th>
                <th className="px-4 py-3 font-medium">Identificación</th>
                <th className="px-4 py-3 font-medium">Nombre</th>
                <th className="px-4 py-3 font-medium">Fecha</th>
                <th className="px-4 py-3 font-medium">Hora</th>
                <th className="px-4 py-3 font-medium">Tipo de movimiento</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
              {filtered.map((rec, idx) => (
                <tr
                  key={rec.id}
                  className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40"
                >
                  <td className="px-4 py-2.5 font-mono tabular-nums text-slate-400">
                    {idx + 1}
                  </td>
                  <td className="px-4 py-2.5 font-mono tabular-nums font-medium text-slate-900 dark:text-slate-100">
                    {rec.documento}
                  </td>
                  <td className="px-4 py-2.5 text-slate-800 dark:text-slate-200">
                    {rec.nombre}
                  </td>
                  <td className="px-4 py-2.5 font-mono tabular-nums text-slate-700 dark:text-slate-300">
                    {rec.fechaDisplay}
                  </td>
                  <td className="px-4 py-2.5 font-mono tabular-nums font-medium text-slate-900 dark:text-white">
                    {rec.horaCompleta}
                  </td>
                  <td className="px-4 py-2.5 text-slate-600 dark:text-slate-300">
                    {rec.tipoMovimiento}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
};
