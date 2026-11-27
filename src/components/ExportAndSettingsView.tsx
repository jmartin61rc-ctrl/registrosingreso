/**
 * Módulos 9 y 10: Exportación de reportes (Excel, CSV, PDF)
 * y Configuración parametrizable del horario oficial, tolerancias y formato de fecha.
 */
import React, { useState } from "react";
import {
  CheckCircle2,
  Download,
  FileSpreadsheet,
  FileText,
  RotateCcw,
  Save,
} from "lucide-react";
import type {
  AttendanceConfig,
  DateFormatOption,
  ProcessedDataset,
} from "../types/attendance";
import {
  exportAttendanceReport,
  type ExportFormat,
  type ReportType,
} from "../utils/exporters";
import { DEFAULT_CONFIG } from "../utils/attendanceEngine";

interface ExportViewProps {
  dataset: ProcessedDataset;
  config: AttendanceConfig;
}

export const ExportView: React.FC<ExportViewProps> = ({ dataset, config }) => {
  const [lastExportMsg, setLastExportMsg] = useState<string | null>(null);

  const handleExport = (reportType: ReportType, format: ExportFormat) => {
    exportAttendanceReport(dataset, config, reportType, format);
    const labelMap: Record<ReportType, string> = {
      consolidado: "Reporte Consolidado",
      inconsistencias: "Reporte de Inconsistencias",
      estadistico: "Reporte Estadístico",
    };
    setLastExportMsg(
      `Se descargó el ${labelMap[reportType]} en formato ${format.toUpperCase()}.`
    );
  };

  const reportCards: Array<{
    type: ReportType;
    title: string;
    description: string;
    columns: string;
    rowsCount: number;
  }> = [
    {
      type: "consolidado",
      title: "Reporte Consolidado Diario",
      description:
        "Resumen diario por persona con primera marcación (ingreso), última marcación (salida), horas laboradas y estado.",
      columns: "Documento · Nombre · Fecha · Ingreso · Salida · Horas · Estado",
      rowsCount: dataset.consolidatedDaily.length,
    },
    {
      type: "inconsistencias",
      title: "Reporte de Inconsistencias",
      description:
        "Listado completo de ingresos tardíos, salidas anticipadas, marcaciones incompletas, duplicidades y log de limpieza.",
      columns: "Categoría · Severidad · Documento · Nombre · Fecha · Hora · Detalle",
      rowsCount: dataset.alerts.length,
    },
    {
      type: "estadistico",
      title: "Reporte Estadístico Ejecutivo",
      description:
        "Indicadores globales y desglose por colaborador: días trabajados, horas totales, promedio de ingreso/salida y puntualidad.",
      columns: "Documento · Nombre · Días · Horas · Prom. Ingreso · Prom. Salida · Puntualidad %",
      rowsCount: dataset.employeeSummaries.length,
    },
  ];

  return (
    <div className="space-y-6">
      <section className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
        <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
          Centro de Exportación de Reportes
        </h2>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Descarga reportes listos para auditoría de Talento Humano, Seguridad Física y Dirección en Excel, CSV o PDF.
        </p>

        {lastExportMsg && (
          <div className="mt-4 flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-medium text-emerald-800 dark:border-emerald-900/50 dark:bg-emerald-950/30 dark:text-emerald-300">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>{lastExportMsg}</span>
          </div>
        )}
      </section>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        {reportCards.map((card) => (
          <section
            key={card.type}
            className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900"
          >
            <div>
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                  {card.title}
                </h3>
                <span className="font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400">
                  {card.rowsCount} filas
                </span>
              </div>
              <p className="mt-2 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                {card.description}
              </p>
              <p className="mt-3 border-t border-slate-200 pt-3 font-mono text-[11px] text-slate-500 dark:border-slate-800 dark:text-slate-400">
                {card.columns}
              </p>
            </div>

            <div className="mt-5 grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => handleExport(card.type, "xlsx")}
                className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-2 text-xs font-medium text-white transition-colors hover:bg-emerald-700 whitespace-nowrap"
              >
                <FileSpreadsheet className="h-3.5 w-3.5" />
                Excel
              </button>
              <button
                type="button"
                onClick={() => handleExport(card.type, "csv")}
                className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
              >
                <Download className="h-3.5 w-3.5" />
                CSV
              </button>
              <button
                type="button"
                onClick={() => handleExport(card.type, "pdf")}
                className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-blue-600 px-3 py-2 text-xs font-medium text-white transition-colors hover:bg-blue-700 whitespace-nowrap"
              >
                <FileText className="h-3.5 w-3.5" />
                PDF
              </button>
            </div>
          </section>
        ))}
      </div>
    </div>
  );
};

interface SettingsViewProps {
  config: AttendanceConfig;
  onSaveConfig: (next: AttendanceConfig) => void;
}

export const SettingsView: React.FC<SettingsViewProps> = ({ config, onSaveConfig }) => {
  const [draft, setDraft] = useState<AttendanceConfig>(config);
  const [savedNotice, setSavedNotice] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSaveConfig(draft);
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 3000);
  };

  const handleReset = () => {
    setDraft(DEFAULT_CONFIG);
    onSaveConfig(DEFAULT_CONFIG);
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 3000);
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="max-w-3xl space-y-6 rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900"
    >
      <div className="border-b border-slate-200 pb-4 dark:border-slate-800">
        <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
          Configuración de Reglas Operativas
        </h2>
        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
          Al guardar cambios, todos los KPIs, consolidados diarios y alertas se recalculan en tiempo real.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
        <div>
          <label
            htmlFor="hora-ingreso"
            className="block text-xs font-medium text-slate-700 dark:text-slate-300"
          >
            Hora oficial de ingreso
          </label>
          <input
            id="hora-ingreso"
            type="time"
            required
            value={draft.horaOficialIngreso}
            onChange={(e) => setDraft({ ...draft, horaOficialIngreso: e.target.value })}
            className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 font-mono text-sm text-slate-900 focus:border-blue-600 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
          />
        </div>

        <div>
          <label
            htmlFor="hora-salida"
            className="block text-xs font-medium text-slate-700 dark:text-slate-300"
          >
            Hora oficial de salida
          </label>
          <input
            id="hora-salida"
            type="time"
            required
            value={draft.horaOficialSalida}
            onChange={(e) => setDraft({ ...draft, horaOficialSalida: e.target.value })}
            className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 font-mono text-sm text-slate-900 focus:border-blue-600 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
          />
        </div>

        <div>
          <label
            htmlFor="tol-llegada"
            className="block text-xs font-medium text-slate-700 dark:text-slate-300"
          >
            Tolerancia de llegada (minutos)
          </label>
          <input
            id="tol-llegada"
            type="number"
            min={0}
            max={120}
            required
            value={draft.toleranciaLlegadaMin}
            onChange={(e) =>
              setDraft({ ...draft, toleranciaLlegadaMin: Math.max(0, Number(e.target.value)) })
            }
            className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 font-mono text-sm text-slate-900 focus:border-blue-600 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
          />
        </div>

        <div>
          <label
            htmlFor="tol-salida"
            className="block text-xs font-medium text-slate-700 dark:text-slate-300"
          >
            Tolerancia de salida anticipada (minutos)
          </label>
          <input
            id="tol-salida"
            type="number"
            min={0}
            max={120}
            required
            value={draft.toleranciaSalidaMin}
            onChange={(e) =>
              setDraft({ ...draft, toleranciaSalidaMin: Math.max(0, Number(e.target.value)) })
            }
            className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 font-mono text-sm text-slate-900 focus:border-blue-600 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
          />
        </div>

        <div>
          <label
            htmlFor="formato-fecha"
            className="block text-xs font-medium text-slate-700 dark:text-slate-300"
          >
            Formato de fecha
          </label>
          <select
            id="formato-fecha"
            value={draft.formatoFecha}
            onChange={(e) =>
              setDraft({ ...draft, formatoFecha: e.target.value as DateFormatOption })
            }
            className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 font-mono text-sm text-slate-900 focus:border-blue-600 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
          >
            <option value="DD/MM/YYYY">DD/MM/YYYY (Estándar Latam/ES)</option>
            <option value="YYYY-MM-DD">YYYY-MM-DD (ISO 8601)</option>
            <option value="MM/DD/YYYY">MM/DD/YYYY (US)</option>
          </select>
        </div>

        <div>
          <label
            htmlFor="umbral-duplicidad"
            className="block text-xs font-medium text-slate-700 dark:text-slate-300"
          >
            Umbral de duplicidad consecutiva (minutos)
          </label>
          <input
            id="umbral-duplicidad"
            type="number"
            min={1}
            max={60}
            required
            value={draft.umbralDuplicidadMin}
            onChange={(e) =>
              setDraft({ ...draft, umbralDuplicidadMin: Math.max(1, Number(e.target.value)) })
            }
            className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 font-mono text-sm text-slate-900 focus:border-blue-600 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
          />
        </div>
      </div>

      {savedNotice && (
        <div className="flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-medium text-emerald-800 dark:border-emerald-900/50 dark:bg-emerald-950/30 dark:text-emerald-300">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>Parámetros guardados y métricas recalculadas en tiempo real.</span>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 pt-4 dark:border-slate-800">
        <button
          type="button"
          onClick={handleReset}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          Restablecer valores por defecto
        </button>

        <button
          type="submit"
          className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700"
        >
          <Save className="h-3.5 w-3.5" />
          Guardar y recalcular
        </button>
      </div>
    </form>
  );
};
