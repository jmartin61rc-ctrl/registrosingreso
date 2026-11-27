/**
 * Módulo 2: Limpieza de Datos.
 * Muestra el resumen cuantitativo (originales, eliminados, válidos),
 * desglose por regla de depuración y el log de limpieza auditable.
 */
import React, { useMemo, useState } from "react";
import { CheckCircle2, Filter, Search, Trash2 } from "lucide-react";
import type { CleaningReasonCode, ProcessedDataset } from "../types/attendance";

interface DataCleaningViewProps {
  dataset: ProcessedDataset;
}

export const DataCleaningView: React.FC<DataCleaningViewProps> = ({ dataset }) => {
  const { cleaningStats, cleaningLogs } = dataset;
  const [reasonFilter, setReasonFilter] = useState<CleaningReasonCode | "ALL">("ALL");
  const [query, setQuery] = useState("");

  const filteredLogs = useMemo(() => {
    const q = query.trim().toLowerCase();
    return cleaningLogs.filter((entry) => {
      if (reasonFilter !== "ALL" && entry.reasonCode !== reasonFilter) return false;
      if (!q) return true;
      return (
        entry.reasonLabel.toLowerCase().includes(q) ||
        entry.rawPreview.toLowerCase().includes(q) ||
        String(entry.rowNumber).includes(q)
      );
    });
  }, [cleaningLogs, reasonFilter, query]);

  const retentionPct =
    cleaningStats.originalCount > 0
      ? ((cleaningStats.validCount / cleaningStats.originalCount) * 100).toFixed(1)
      : "100.0";

  return (
    <div className="space-y-6">
      {/* KPIs de Limpieza */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Registros originales
          </p>
          <p className="mt-2 font-mono text-3xl font-semibold tabular-nums text-slate-900 dark:text-white">
            {cleaningStats.originalCount.toLocaleString("es-CO")}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Filas leídas del archivo de entrada
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between">
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Registros eliminados
            </p>
            <Trash2 className="h-4 w-4 text-red-600 dark:text-red-400" />
          </div>
          <p className="mt-2 font-mono text-3xl font-semibold tabular-nums text-red-600 dark:text-red-400">
            {cleaningStats.removedCount.toLocaleString("es-CO")}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Depurados por reglas automáticas de calidad
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between">
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Registros válidos
            </p>
            <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
          </div>
          <p className="mt-2 font-mono text-3xl font-semibold tabular-nums text-emerald-600 dark:text-emerald-400">
            {cleaningStats.validCount.toLocaleString("es-CO")}
          </p>
          <p className="mt-1 text-xs text-slate-500 tabular-nums dark:text-slate-400">
            Integridad conservada: {retentionPct}%
          </p>
        </div>
      </div>

      {/* Desglose por tipo de regla de limpieza */}
      <section className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
        <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
          Reglas de depuración aplicadas automáticamente
        </h3>
        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          {[
            { label: "Filas vacías", count: cleaningStats.emptyRowsRemoved },
            { label: "Sin identificación", count: cleaningStats.missingIdRemoved },
            { label: "Sin fecha u hora", count: cleaningStats.missingDateTimeRemoved },
            { label: "Datos nulos", count: cleaningStats.nullValuesRemoved },
            { label: "Formato inválido", count: cleaningStats.invalidFormatRemoved },
            { label: "Duplicados exactos", count: cleaningStats.exactDuplicatesRemoved },
          ].map((item) => (
            <div
              key={item.label}
              className="rounded-lg bg-slate-50 px-3.5 py-3 dark:bg-slate-800/60"
            >
              <p className="text-xs text-slate-500 dark:text-slate-400">{item.label}</p>
              <p className="mt-1 font-mono text-xl font-semibold tabular-nums text-slate-900 dark:text-white">
                {item.count}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Log de limpieza */}
      <section className="rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-col justify-between gap-3 border-b border-slate-200 p-5 sm:flex-row sm:items-center dark:border-slate-800">
          <div>
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
              Log de Limpieza ({filteredLogs.length} eventos)
            </h3>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              Trazabilidad fila por fila de los registros excluidos antes del cálculo de asistencia.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Buscar fila o motivo..."
                className="h-9 rounded-lg border border-slate-200 bg-white pr-3 pl-8 text-xs text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
            </div>

            <div className="relative flex items-center">
              <Filter className="pointer-events-none absolute left-2.5 h-3.5 w-3.5 text-slate-400" />
              <select
                value={reasonFilter}
                onChange={(e) => setReasonFilter(e.target.value as CleaningReasonCode | "ALL")}
                className="h-9 rounded-lg border border-slate-200 bg-white pr-3 pl-8 text-xs text-slate-900 focus:border-blue-600 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              >
                <option value="ALL">Todos los motivos</option>
                <option value="FILA_VACIA">Fila vacía</option>
                <option value="SIN_IDENTIFICACION">Sin identificación</option>
                <option value="SIN_FECHA_HORA">Sin fecha u hora</option>
                <option value="DATO_NULO">Dato nulo</option>
                <option value="FORMATO_FECHA_INVALIDO">Fecha inválida</option>
                <option value="FORMATO_HORA_INVALIDO">Hora inválida</option>
                <option value="DUPLICADO_EXACTO">Duplicado exacto</option>
              </select>
            </div>
          </div>
        </div>

        {filteredLogs.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-500 dark:text-slate-400">
            No se encontraron registros eliminados que coincidan con el filtro aplicado.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/80 text-slate-500 dark:border-slate-800 dark:bg-slate-800/40 dark:text-slate-400">
                  <th className="px-4 py-3 font-medium">Fila</th>
                  <th className="px-4 py-3 font-medium">Motivo de exclusión</th>
                  <th className="px-4 py-3 font-medium">Contenido original</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                {filteredLogs.slice(0, 150).map((log) => (
                  <tr
                    key={log.id}
                    className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40"
                  >
                    <td className="px-4 py-2.5 font-mono tabular-nums text-slate-600 dark:text-slate-300">
                      #{log.rowNumber}
                    </td>
                    <td className="px-4 py-2.5 font-medium text-red-700 dark:text-red-400">
                      {log.reasonLabel}
                    </td>
                    <td className="px-4 py-2.5 font-mono text-slate-600 dark:text-slate-400">
                      {log.rawPreview}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
};
