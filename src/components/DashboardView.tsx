/**
 * Módulo 6: Dashboard Ejecutivo con KPIs principales, gráficos interactivos
 * y accesos directos a novedades operativas y análisis con IA.
 */
import React from "react";
import {
  AlertTriangle,
  ArrowRight,
  Clock,
  FileCheck2,
  Sparkles,
  UserCheck,
  Users,
} from "lucide-react";
import type { AppSection, AttendanceConfig, ProcessedDataset } from "../types/attendance";
import {
  AttendanceTrendChart,
  DailyEntriesExitsChart,
  DailyHoursChart,
  TopEmployeesChart,
} from "./InteractiveCharts";

interface DashboardViewProps {
  dataset: ProcessedDataset;
  config: AttendanceConfig;
  onNavigate: (section: AppSection) => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  dataset,
  config,
  onNavigate,
}) => {
  const { kpis, dailyChartSeries, employeeSummaries, alerts, cleaningStats, validation } =
    dataset;

  const lateAlerts = alerts.filter((a) => a.categoria === "TARDANZA").length;
  const earlyAlerts = alerts.filter((a) => a.categoria === "SALIDA_ANTICIPADA").length;
  const incompleteAlerts = alerts.filter((a) => a.categoria === "INCOMPLETO").length;
  const dupAlerts = alerts.filter((a) => a.categoria === "DUPLICIDAD").length;

  return (
    <div className="space-y-6">
      {/* Encabezado contextual de lote activo */}
      <div className="flex flex-col justify-between gap-4 rounded-xl border border-slate-200 bg-white p-5 sm:flex-row sm:items-center dark:border-slate-800 dark:bg-slate-900">
        <div>
          <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
            Resumen Ejecutivo de Asistencia
          </h2>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Fuente: <span className="font-medium text-slate-700 dark:text-slate-200">{validation.fileName}</span>
            {" · "}
            Periodo <span className="font-mono tabular-nums">{kpis.rangoFechas.inicio}</span> a{" "}
            <span className="font-mono tabular-nums">{kpis.rangoFechas.fin}</span>
            {" · "}
            Horario oficial{" "}
            <span className="font-mono tabular-nums">
              {config.horaOficialIngreso}–{config.horaOficialSalida}
            </span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => onNavigate("upload")}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap shrink-0 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
          >
            Cargar otro archivo
          </button>
          <button
            type="button"
            onClick={() => onNavigate("ai")}
            className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-3.5 py-2 text-xs font-medium text-white transition-colors hover:bg-blue-700 whitespace-nowrap shrink-0"
          >
            <Sparkles className="h-3.5 w-3.5" />
            Generar análisis con IA
          </button>
        </div>
      </div>

      {/* 6 KPIs Ejecutivos */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
            <span>Total empleados</span>
            <Users className="h-4 w-4 text-blue-600 dark:text-blue-400" />
          </div>
          <p className="mt-2 font-mono text-2xl font-semibold tabular-nums text-slate-900 dark:text-white">
            {kpis.totalEmpleados}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Identificaciones únicas
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
            <span>Registros procesados</span>
            <FileCheck2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
          </div>
          <p className="mt-2 font-mono text-2xl font-semibold tabular-nums text-slate-900 dark:text-white">
            {kpis.totalRegistrosProcesados.toLocaleString("es-CO")}
          </p>
          <p className="mt-1 text-xs text-slate-500 tabular-nums dark:text-slate-400">
            {cleaningStats.removedCount} depurados
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
            <span>Días trabajados</span>
            <UserCheck className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
          </div>
          <p className="mt-2 font-mono text-2xl font-semibold tabular-nums text-slate-900 dark:text-white">
            {kpis.totalDiasTrabajados.toLocaleString("es-CO")}
          </p>
          <p className="mt-1 text-xs text-slate-500 tabular-nums dark:text-slate-400">
            {kpis.totalHorasLaboradasTexto} acumuladas
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
            <span>Promedio de ingreso</span>
            <Clock className="h-4 w-4 text-blue-600 dark:text-blue-400" />
          </div>
          <p className="mt-2 font-mono text-2xl font-semibold tabular-nums text-slate-900 dark:text-white">
            {kpis.promedioIngreso}
          </p>
          <p className="mt-1 text-xs text-slate-500 tabular-nums dark:text-slate-400">
            Puntualidad {kpis.tasaPuntualidadGlobal}%
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
            <span>Promedio de salida</span>
            <Clock className="h-4 w-4 text-teal-600 dark:text-teal-400" />
          </div>
          <p className="mt-2 font-mono text-2xl font-semibold tabular-nums text-slate-900 dark:text-white">
            {kpis.promedioSalida}
          </p>
          <p className="mt-1 text-xs text-slate-500 tabular-nums dark:text-slate-400">
            Meta {config.horaOficialSalida}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
            <span>Marcaciones incompletas</span>
            <AlertTriangle className="h-4 w-4 text-amber-600 dark:text-amber-400" />
          </div>
          <p className="mt-2 font-mono text-2xl font-semibold tabular-nums text-slate-900 dark:text-white">
            {kpis.personasConIncompletos}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Personas con novedad
          </p>
        </div>
      </div>

      {/* Gráficos Interactivos */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        <section className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <div className="mb-4 flex items-center justify-between">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
              Ingresos y salidas por día
            </h3>
            <span className="text-xs text-slate-500 dark:text-slate-400">
              Comparativo diario
            </span>
          </div>
          <DailyEntriesExitsChart data={dailyChartSeries} />
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <div className="mb-4 flex items-center justify-between">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
              Horas laboradas por jornada
            </h3>
            <span className="text-xs text-slate-500 dark:text-slate-400">
              Carga horaria acumulada
            </span>
          </div>
          <DailyHoursChart data={dailyChartSeries} />
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <div className="mb-4 flex items-center justify-between">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
              Tendencia de asistencia
            </h3>
            <span className="text-xs text-slate-500 dark:text-slate-400">
              Cobertura sobre plantilla activa
            </span>
          </div>
          <AttendanceTrendChart data={dailyChartSeries} />
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <div className="mb-4 flex items-center justify-between">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
              Top empleados con más registros
            </h3>
            <button
              type="button"
              onClick={() => onNavigate("consolidated")}
              className="inline-flex items-center gap-1 text-xs font-medium text-blue-600 hover:underline dark:text-blue-400"
            >
              Ver consolidado
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
          <TopEmployeesChart employees={employeeSummaries} />
        </section>
      </div>

      {/* Resumen de Alertas Inteligentes (Módulo 7 Preview) */}
      <section className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-col justify-between gap-3 border-b border-slate-200 pb-4 sm:flex-row sm:items-center dark:border-slate-800">
          <div>
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
              Panorama de alertas operativas
            </h3>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              Desviaciones detectadas automáticamente según el horario oficial parametrizado.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate("alerts")}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-blue-600 hover:underline whitespace-nowrap shrink-0 dark:text-blue-400"
          >
            Explorar todas las alertas ({alerts.length})
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="flex items-center justify-between rounded-lg bg-slate-50 px-4 py-3 dark:bg-slate-800/50">
            <div>
              <p className="text-xs text-slate-500 dark:text-slate-400">Ingresos tardíos</p>
              <p className="mt-1 font-mono text-xl font-semibold tabular-nums text-amber-600 dark:text-amber-400">
                {lateAlerts}
              </p>
            </div>
            <span className="text-xs font-medium text-amber-700 dark:text-amber-300">
              &gt; {config.horaOficialIngreso} (+{config.toleranciaLlegadaMin}m)
            </span>
          </div>

          <div className="flex items-center justify-between rounded-lg bg-slate-50 px-4 py-3 dark:bg-slate-800/50">
            <div>
              <p className="text-xs text-slate-500 dark:text-slate-400">Salidas anticipadas</p>
              <p className="mt-1 font-mono text-xl font-semibold tabular-nums text-amber-600 dark:text-amber-400">
                {earlyAlerts}
              </p>
            </div>
            <span className="text-xs font-medium text-amber-700 dark:text-amber-300">
              &lt; {config.horaOficialSalida} (-{config.toleranciaSalidaMin}m)
            </span>
          </div>

          <div className="flex items-center justify-between rounded-lg bg-slate-50 px-4 py-3 dark:bg-slate-800/50">
            <div>
              <p className="text-xs text-slate-500 dark:text-slate-400">Registros incompletos</p>
              <p className="mt-1 font-mono text-xl font-semibold tabular-nums text-red-600 dark:text-red-400">
                {incompleteAlerts}
              </p>
            </div>
            <span className="text-xs font-medium text-red-700 dark:text-red-300">
              Sin ingreso o salida
            </span>
          </div>

          <div className="flex items-center justify-between rounded-lg bg-slate-50 px-4 py-3 dark:bg-slate-800/50">
            <div>
              <p className="text-xs text-slate-500 dark:text-slate-400">Duplicidades consecutivas</p>
              <p className="mt-1 font-mono text-xl font-semibold tabular-nums text-slate-800 dark:text-slate-200">
                {dupAlerts}
              </p>
            </div>
            <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
              ≤ {config.umbralDuplicidadMin} min
            </span>
          </div>
        </div>
      </section>
    </div>
  );
};
