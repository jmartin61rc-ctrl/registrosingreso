/**
 * Módulo 7: Alertas Inteligentes.
 * Identifica automáticamente ingresos tardíos, salidas anticipadas,
 * registros incompletos (sin ingreso o sin salida) y duplicidades consecutivas.
 */
import React, { useMemo, useState } from "react";
import { AlertCircle, AlertTriangle, Clock, Copy, Search } from "lucide-react";
import type { AlertCategory, AttendanceConfig, ProcessedDataset } from "../types/attendance";

interface AlertsViewProps {
  dataset: ProcessedDataset;
  config: AttendanceConfig;
}

export const AlertsView: React.FC<AlertsViewProps> = ({ dataset, config }) => {
  const { alerts } = dataset;
  const [categoryFilter, setCategoryFilter] = useState<AlertCategory | "ALL">("ALL");
  const [search, setSearch] = useState("");

  const counts = useMemo(() => {
    return {
      all: alerts.length,
      tardanza: alerts.filter((a) => a.categoria === "TARDANZA").length,
      salida: alerts.filter((a) => a.categoria === "SALIDA_ANTICIPADA").length,
      incompleto: alerts.filter((a) => a.categoria === "INCOMPLETO").length,
      duplicidad: alerts.filter((a) => a.categoria === "DUPLICIDAD").length,
    };
  }, [alerts]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return alerts.filter((a) => {
      if (categoryFilter !== "ALL" && a.categoria !== categoryFilter) return false;
      if (!q) return true;
      return (
        a.nombre.toLowerCase().includes(q) ||
        a.documento.toLowerCase().includes(q) ||
        a.detalle.toLowerCase().includes(q) ||
        a.fechaDisplay.includes(q)
      );
    });
  }, [alerts, categoryFilter, search]);

  const renderCategoryIcon = (cat: AlertCategory) => {
    switch (cat) {
      case "INCOMPLETO":
        return <AlertCircle className="h-4 w-4 text-red-600 dark:text-red-400" />;
      case "TARDANZA":
      case "SALIDA_ANTICIPADA":
        return <Clock className="h-4 w-4 text-amber-600 dark:text-amber-400" />;
      case "DUPLICIDAD":
        return <Copy className="h-4 w-4 text-blue-600 dark:text-blue-400" />;
    }
  };

  return (
    <div className="space-y-6">
      {/* Tarjetas de conteo por categoría */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <button
          type="button"
          onClick={() => setCategoryFilter("TARDANZA")}
          className={`rounded-xl border p-4 text-left transition-colors ${
            categoryFilter === "TARDANZA"
              ? "border-blue-600 bg-blue-50/40 dark:border-blue-500 dark:bg-blue-950/20"
              : "border-slate-200 bg-white hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:hover:bg-slate-800/60"
          }`}
        >
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>Ingresos tardíos</span>
            <Clock className="h-4 w-4 text-amber-600 dark:text-amber-400" />
          </div>
          <p className="mt-2 font-mono text-2xl font-semibold tabular-nums text-slate-900 dark:text-white">
            {counts.tardanza}
          </p>
          <p className="mt-1 text-xs text-slate-500 tabular-nums dark:text-slate-400">
            Después de {config.horaOficialIngreso} (+{config.toleranciaLlegadaMin}m)
          </p>
        </button>

        <button
          type="button"
          onClick={() => setCategoryFilter("SALIDA_ANTICIPADA")}
          className={`rounded-xl border p-4 text-left transition-colors ${
            categoryFilter === "SALIDA_ANTICIPADA"
              ? "border-blue-600 bg-blue-50/40 dark:border-blue-500 dark:bg-blue-950/20"
              : "border-slate-200 bg-white hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:hover:bg-slate-800/60"
          }`}
        >
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>Salidas anticipadas</span>
            <AlertTriangle className="h-4 w-4 text-amber-600 dark:text-amber-400" />
          </div>
          <p className="mt-2 font-mono text-2xl font-semibold tabular-nums text-slate-900 dark:text-white">
            {counts.salida}
          </p>
          <p className="mt-1 text-xs text-slate-500 tabular-nums dark:text-slate-400">
            Antes de {config.horaOficialSalida} (-{config.toleranciaSalidaMin}m)
          </p>
        </button>

        <button
          type="button"
          onClick={() => setCategoryFilter("INCOMPLETO")}
          className={`rounded-xl border p-4 text-left transition-colors ${
            categoryFilter === "INCOMPLETO"
              ? "border-blue-600 bg-blue-50/40 dark:border-blue-500 dark:bg-blue-950/20"
              : "border-slate-200 bg-white hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:hover:bg-slate-800/60"
          }`}
        >
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>Registros incompletos</span>
            <AlertCircle className="h-4 w-4 text-red-600 dark:text-red-400" />
          </div>
          <p className="mt-2 font-mono text-2xl font-semibold tabular-nums text-slate-900 dark:text-white">
            {counts.incompleto}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Sin ingreso o sin salida
          </p>
        </button>

        <button
          type="button"
          onClick={() => setCategoryFilter("DUPLICIDAD")}
          className={`rounded-xl border p-4 text-left transition-colors ${
            categoryFilter === "DUPLICIDAD"
              ? "border-blue-600 bg-blue-50/40 dark:border-blue-500 dark:bg-blue-950/20"
              : "border-slate-200 bg-white hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:hover:bg-slate-800/60"
          }`}
        >
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>Duplicidades consecutivas</span>
            <Copy className="h-4 w-4 text-blue-600 dark:text-blue-400" />
          </div>
          <p className="mt-2 font-mono text-2xl font-semibold tabular-nums text-slate-900 dark:text-white">
            {counts.duplicidad}
          </p>
          <p className="mt-1 text-xs text-slate-500 tabular-nums dark:text-slate-400">
            Marcaciones ≤ {config.umbralDuplicidadMin} min
          </p>
        </button>
      </div>

      {/* Tabla de alertas */}
      <section className="rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-col justify-between gap-3 border-b border-slate-200 p-5 lg:flex-row lg:items-center dark:border-slate-800">
          <div className="flex flex-wrap items-center gap-1 rounded-lg bg-slate-100 p-1 dark:bg-slate-800">
            {(
              [
                { id: "ALL", label: `Todas (${counts.all})` },
                { id: "TARDANZA", label: "Tardanzas" },
                { id: "SALIDA_ANTICIPADA", label: "Salidas anticipadas" },
                { id: "INCOMPLETO", label: "Incompletos" },
                { id: "DUPLICIDAD", label: "Duplicidades" },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setCategoryFilter(tab.id)}
                className={`rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  categoryFilter === tab.id
                    ? "bg-white text-slate-900 shadow-xs dark:bg-slate-700 dark:text-white"
                    : "text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar colaborador o fecha..."
              className="h-9 w-64 rounded-lg border border-slate-200 bg-white pr-3 pl-8 text-xs text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/80 text-slate-500 dark:border-slate-800 dark:bg-slate-800/40 dark:text-slate-400">
                <th className="px-4 py-3 font-medium">Categoría</th>
                <th className="px-4 py-3 font-medium">Severidad</th>
                <th className="px-4 py-3 font-medium">Documento</th>
                <th className="px-4 py-3 font-medium">Colaborador</th>
                <th className="px-4 py-3 font-medium">Fecha</th>
                <th className="px-4 py-3 font-medium">Hora</th>
                <th className="px-4 py-3 font-medium">Detalle operativo</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
              {filtered.slice(0, 200).map((alert) => (
                <tr
                  key={alert.id}
                  className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40"
                >
                  <td className="px-4 py-2.5 whitespace-nowrap">
                    <span className="inline-flex items-center gap-1.5 font-medium text-slate-900 dark:text-slate-100">
                      {renderCategoryIcon(alert.categoria)}
                      {alert.categoriaLabel}
                    </span>
                  </td>
                  <td className="px-4 py-2.5">
                    <span
                      className={`font-medium capitalize ${
                        alert.severidad === "alta"
                          ? "text-red-700 dark:text-red-400"
                          : alert.severidad === "media"
                          ? "text-amber-700 dark:text-amber-400"
                          : "text-slate-600 dark:text-slate-400"
                      }`}
                    >
                      {alert.severidad}
                    </span>
                  </td>
                  <td className="px-4 py-2.5 font-mono tabular-nums text-slate-700 dark:text-slate-300">
                    {alert.documento}
                  </td>
                  <td className="px-4 py-2.5 text-slate-800 dark:text-slate-200">
                    {alert.nombre}
                  </td>
                  <td className="px-4 py-2.5 font-mono tabular-nums text-slate-700 dark:text-slate-300">
                    {alert.fechaDisplay}
                  </td>
                  <td className="px-4 py-2.5 font-mono tabular-nums font-medium text-slate-900 dark:text-white">
                    {alert.horaReferencia}
                  </td>
                  <td className="px-4 py-2.5 text-slate-600 dark:text-slate-300">
                    {alert.detalle}
                  </td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center text-slate-500 dark:text-slate-400">
                    No se detectaron alertas para el criterio seleccionado.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};
