/**
 * Módulos 4 y 5: Identificación de Ingresos y Salidas + Consolidado Diario.
 * Calcula automáticamente primer registro (ingreso) y último registro (salida) por persona y fecha,
 * horas laboradas, días trabajados y promedios de ingreso/salida.
 */
import React, { useMemo, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Search,
} from "lucide-react";
import type { DailyStatus, ProcessedDataset } from "../types/attendance";

interface ConsolidatedViewProps {
  dataset: ProcessedDataset;
}

const PAGE_SIZE = 25;

export const ConsolidatedView: React.FC<ConsolidatedViewProps> = ({ dataset }) => {
  const { consolidatedDaily, employeeSummaries, kpis } = dataset;
  const [activeTab, setActiveTab] = useState<"diario" | "colaboradores">("diario");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<DailyStatus | "ALL">("ALL");
  const [page, setPage] = useState(1);

  const filteredDaily = useMemo(() => {
    const q = search.trim().toLowerCase();
    return consolidatedDaily.filter((row) => {
      if (statusFilter !== "ALL" && row.estado !== statusFilter) return false;
      if (!q) return true;
      return (
        row.documento.toLowerCase().includes(q) ||
        row.nombre.toLowerCase().includes(q) ||
        row.fechaDisplay.includes(q)
      );
    });
  }, [consolidatedDaily, search, statusFilter]);

  const filteredEmployees = useMemo(() => {
    const q = search.trim().toLowerCase();
    return employeeSummaries.filter((emp) => {
      if (!q) return true;
      return (
        emp.documento.toLowerCase().includes(q) ||
        emp.nombre.toLowerCase().includes(q)
      );
    });
  }, [employeeSummaries, search]);

  const totalPages = Math.max(
    1,
    Math.ceil(
      (activeTab === "diario" ? filteredDaily.length : filteredEmployees.length) /
        PAGE_SIZE
    )
  );
  const currentPage = Math.min(page, totalPages);
  const startIdx = (currentPage - 1) * PAGE_SIZE;

  const renderStatusCell = (estado: DailyStatus) => {
    if (estado === "A tiempo") {
      return (
        <span className="inline-flex items-center gap-1.5 font-medium text-emerald-700 dark:text-emerald-400">
          <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
          A tiempo
        </span>
      );
    }
    if (estado === "Sin salida" || estado === "Sin ingreso") {
      return (
        <span className="inline-flex items-center gap-1.5 font-medium text-red-700 dark:text-red-400">
          <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
          {estado}
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1.5 font-medium text-amber-700 dark:text-amber-400">
        <Clock className="h-3.5 w-3.5 shrink-0" />
        {estado}
      </span>
    );
  };

  return (
    <div className="space-y-6">
      {/* KPIs de Consolidado (Módulo 5) */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Total días trabajados
          </p>
          <p className="mt-2 font-mono text-2xl font-semibold tabular-nums text-slate-900 dark:text-white">
            {kpis.totalDiasTrabajados.toLocaleString("es-CO")}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Jornadas consolidadas persona-día
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Total horas laboradas
          </p>
          <p className="mt-2 font-mono text-2xl font-semibold tabular-nums text-slate-900 dark:text-white">
            {kpis.totalHorasLaboradasTexto}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Suma de jornadas completas
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Promedio de ingreso
          </p>
          <p className="mt-2 font-mono text-2xl font-semibold tabular-nums text-slate-900 dark:text-white">
            {kpis.promedioIngreso}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Primera marcación del día
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Promedio de salida
          </p>
          <p className="mt-2 font-mono text-2xl font-semibold tabular-nums text-slate-900 dark:text-white">
            {kpis.promedioSalida}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Última marcación del día
          </p>
        </div>
      </div>

      {/* Tabla principal */}
      <section className="rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-col justify-between gap-3 border-b border-slate-200 p-5 lg:flex-row lg:items-center dark:border-slate-800">
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-1 dark:bg-slate-800">
              <button
                type="button"
                onClick={() => {
                  setActiveTab("diario");
                  setPage(1);
                }}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  activeTab === "diario"
                    ? "bg-white text-slate-900 shadow-xs dark:bg-slate-700 dark:text-white"
                    : "text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
                }`}
              >
                Consolidado Diario ({consolidatedDaily.length})
              </button>
              <button
                type="button"
                onClick={() => {
                  setActiveTab("colaboradores");
                  setPage(1);
                }}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  activeTab === "colaboradores"
                    ? "bg-white text-slate-900 shadow-xs dark:bg-slate-700 dark:text-white"
                    : "text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
                }`}
              >
                Resumen por Persona ({employeeSummaries.length})
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                placeholder="Buscar documento, nombre o fecha..."
                className="h-9 w-56 rounded-lg border border-slate-200 bg-white pr-3 pl-8 text-xs text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
            </div>

            {activeTab === "diario" && (
              <select
                value={statusFilter}
                onChange={(e) => {
                  setStatusFilter(e.target.value as DailyStatus | "ALL");
                  setPage(1);
                }}
                className="h-9 rounded-lg border border-slate-200 bg-white px-3 text-xs text-slate-900 focus:border-blue-600 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              >
                <option value="ALL">Todos los estados</option>
                <option value="A tiempo">A tiempo</option>
                <option value="Ingreso tardío">Ingreso tardío</option>
                <option value="Salida anticipada">Salida anticipada</option>
                <option value="Tardanza y salida anticipada">Tardanza y salida anticipada</option>
                <option value="Sin salida">Sin salida</option>
                <option value="Sin ingreso">Sin ingreso</option>
              </select>
            )}
          </div>
        </div>

        {activeTab === "diario" ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/80 text-slate-500 dark:border-slate-800 dark:bg-slate-800/40 dark:text-slate-400">
                  <th className="px-4 py-3 font-medium">Documento</th>
                  <th className="px-4 py-3 font-medium">Nombre</th>
                  <th className="px-4 py-3 font-medium">Fecha</th>
                  <th className="px-4 py-3 font-medium">Hora Ingreso</th>
                  <th className="px-4 py-3 font-medium">Hora Salida</th>
                  <th className="px-4 py-3 font-medium text-right">Horas Laboradas</th>
                  <th className="px-4 py-3 font-medium text-right">Marcaciones</th>
                  <th className="px-4 py-3 font-medium">Estado</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                {filteredDaily.slice(startIdx, startIdx + PAGE_SIZE).map((row) => (
                  <tr
                    key={row.id}
                    className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40"
                  >
                    <td className="px-4 py-2.5 font-mono tabular-nums font-medium text-slate-900 dark:text-slate-100">
                      {row.documento}
                    </td>
                    <td className="px-4 py-2.5 text-slate-800 dark:text-slate-200">
                      {row.nombre}
                    </td>
                    <td className="px-4 py-2.5 font-mono tabular-nums text-slate-700 dark:text-slate-300">
                      {row.fechaDisplay}
                    </td>
                    <td className="px-4 py-2.5 font-mono tabular-nums font-medium text-slate-900 dark:text-white">
                      {row.horaIngreso ?? "Sin registro"}
                    </td>
                    <td className="px-4 py-2.5 font-mono tabular-nums font-medium text-slate-900 dark:text-white">
                      {row.horaSalida ?? "Sin registro"}
                    </td>
                    <td className="px-4 py-2.5 text-right font-mono tabular-nums text-slate-700 dark:text-slate-300">
                      {row.horasLaboradasTexto}
                    </td>
                    <td className="px-4 py-2.5 text-right font-mono tabular-nums text-slate-600 dark:text-slate-400">
                      {row.totalMarcaciones}
                    </td>
                    <td className="px-4 py-2.5 whitespace-nowrap">
                      {renderStatusCell(row.estado)}
                    </td>
                  </tr>
                ))}
                {filteredDaily.length === 0 && (
                  <tr>
                    <td colSpan={8} className="px-4 py-8 text-center text-slate-500 dark:text-slate-400">
                      No hay registros consolidados que coincidan con el filtro actual.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/80 text-slate-500 dark:border-slate-800 dark:bg-slate-800/40 dark:text-slate-400">
                  <th className="px-4 py-3 font-medium">Documento</th>
                  <th className="px-4 py-3 font-medium">Nombre</th>
                  <th className="px-4 py-3 font-medium text-right">Días trabajados</th>
                  <th className="px-4 py-3 font-medium text-right">Horas laboradas</th>
                  <th className="px-4 py-3 font-medium">Prom. ingreso</th>
                  <th className="px-4 py-3 font-medium">Prom. salida</th>
                  <th className="px-4 py-3 font-medium text-right">Tardanzas</th>
                  <th className="px-4 py-3 font-medium text-right">Sal. anticipadas</th>
                  <th className="px-4 py-3 font-medium text-right">Incompletos</th>
                  <th className="px-4 py-3 font-medium text-right">Puntualidad</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                {filteredEmployees.slice(startIdx, startIdx + PAGE_SIZE).map((emp) => (
                  <tr
                    key={emp.documento}
                    className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40"
                  >
                    <td className="px-4 py-2.5 font-mono tabular-nums font-medium text-slate-900 dark:text-slate-100">
                      {emp.documento}
                    </td>
                    <td className="px-4 py-2.5 font-medium text-slate-800 dark:text-slate-200">
                      {emp.nombre}
                    </td>
                    <td className="px-4 py-2.5 text-right font-mono tabular-nums text-slate-700 dark:text-slate-300">
                      {emp.diasTrabajados}
                    </td>
                    <td className="px-4 py-2.5 text-right font-mono tabular-nums font-medium text-slate-900 dark:text-white">
                      {emp.horasLaboradasTexto}
                    </td>
                    <td className="px-4 py-2.5 font-mono tabular-nums text-slate-700 dark:text-slate-300">
                      {emp.promedioIngreso}
                    </td>
                    <td className="px-4 py-2.5 font-mono tabular-nums text-slate-700 dark:text-slate-300">
                      {emp.promedioSalida}
                    </td>
                    <td className="px-4 py-2.5 text-right font-mono tabular-nums text-amber-700 dark:text-amber-400">
                      {emp.tardanzas}
                    </td>
                    <td className="px-4 py-2.5 text-right font-mono tabular-nums text-amber-700 dark:text-amber-400">
                      {emp.salidasAnticipadas}
                    </td>
                    <td className="px-4 py-2.5 text-right font-mono tabular-nums text-red-700 dark:text-red-400">
                      {emp.diasIncompletos}
                    </td>
                    <td className="px-4 py-2.5 text-right font-mono tabular-nums font-medium text-slate-900 dark:text-white">
                      {emp.tasaPuntualidad}%
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Paginación */}
        <div className="flex items-center justify-between border-t border-slate-200 px-5 py-3 text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
          <span className="tabular-nums">
            Página {currentPage} de {totalPages}
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={currentPage <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="inline-flex items-center gap-1 rounded-md border border-slate-200 px-2.5 py-1.5 font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
              Anterior
            </button>
            <button
              type="button"
              disabled={currentPage >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="inline-flex items-center gap-1 rounded-md border border-slate-200 px-2.5 py-1.5 font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              Siguiente
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </section>
    </div>
  );
};
