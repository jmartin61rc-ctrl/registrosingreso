/**
 * Módulo 1: Carga de Archivos (TXT, CSV, XLSX, XLS) con validaciones automáticas,
 * detección de estructura, columnas faltantes, duplicados, formatos erróneos y plantillas.
 */
import React, { useRef, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Database,
  Download,
  FileSpreadsheet,
  FileText,
  Upload,
} from "lucide-react";
import type { AppSection, ProcessedDataset } from "../types/attendance";
import { downloadSampleTemplate } from "../utils/sampleData";

interface FileUploadViewProps {
  dataset: ProcessedDataset;
  isProcessing: boolean;
  uploadError: string | null;
  onFileSelected: (file: File) => void;
  onLoadSampleStandard: () => void;
  onLoadSampleMassive: () => void;
  onNavigate: (section: AppSection) => void;
}

export const FileUploadView: React.FC<FileUploadViewProps> = ({
  dataset,
  isProcessing,
  uploadError,
  onFileSelected,
  onLoadSampleStandard,
  onLoadSampleMassive,
  onNavigate,
}) => {
  const inputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);

  const { validation, cleaningStats, kpis } = dataset;

  const handleFiles = (files: FileList | null) => {
    if (!files || files.length === 0) return;
    onFileSelected(files[0]);
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    handleFiles(e.dataTransfer.files);
  };

  const formatBytes = (bytes: number) => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  };

  return (
    <div className="space-y-6">
      {/* Zona de carga Drag & Drop */}
      <section className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
              Carga de Archivos de Marcación
            </h2>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              Importa registros crudos en formato TXT, CSV, XLSX o XLS. Optimizado para archivos de 4 columnas
              (<span className="font-mono text-xs text-slate-700 dark:text-slate-300">Fecha y Hora · Entrada y Salida · Documento · Nombre</span>) y compatible con otras estructuras.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onLoadSampleStandard}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap shrink-0 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
            >
              <Database className="h-3.5 w-3.5" />
              Cargar ejemplo (440+ filas)
            </button>
            <button
              type="button"
              onClick={onLoadSampleMassive}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap shrink-0 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
            >
              <Database className="h-3.5 w-3.5" />
              Prueba de volumen (3,200+ filas)
            </button>
          </div>
        </div>

        <div
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={handleDrop}
          onClick={() => inputRef.current?.click()}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") inputRef.current?.click();
          }}
          className={`mt-5 flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed px-6 py-10 text-center transition-colors ${
            isDragging
              ? "border-blue-600 bg-blue-50/60 dark:border-blue-400 dark:bg-blue-950/30"
              : "border-slate-300 bg-slate-50/70 hover:border-blue-500 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800/40 dark:hover:border-blue-400 dark:hover:bg-slate-800/70"
          }`}
        >
          <input
            ref={inputRef}
            type="file"
            accept=".txt,.csv,.xlsx,.xls"
            className="hidden"
            onChange={(e) => {
              handleFiles(e.target.files);
              e.target.value = "";
            }}
          />
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-blue-600/10 text-blue-600 dark:bg-blue-500/15 dark:text-blue-400">
            <Upload className="h-6 w-6" />
          </div>
          <p className="mt-3 text-sm font-semibold text-slate-900 dark:text-white">
            {isProcessing
              ? "Procesando y validando archivo..."
              : "Arrastra tu archivo aquí o haz clic para seleccionar"}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Formatos soportados: TXT (delimitado por coma, punto y coma, tabulador o pipe) · CSV · XLSX · XLS
          </p>
        </div>

        {uploadError && (
          <div className="mt-4 flex items-start gap-2.5 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800 dark:border-red-900/50 dark:bg-red-950/40 dark:text-red-200">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600 dark:text-red-400" />
            <span>{uploadError}</span>
          </div>
        )}

        {/* Descarga de plantillas de ejemplo */}
        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 pt-4 text-xs dark:border-slate-800">
          <span className="text-slate-500 dark:text-slate-400">
            ¿Deseas probar con un archivo en disco? Descarga una plantilla real con marcaciones y novedades:
          </span>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => downloadSampleTemplate("xlsx")}
              className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 px-2.5 py-1.5 font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              <Download className="h-3.5 w-3.5" />
              Plantilla XLSX
            </button>
            <button
              type="button"
              onClick={() => downloadSampleTemplate("csv")}
              className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 px-2.5 py-1.5 font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              <Download className="h-3.5 w-3.5" />
              Plantilla CSV
            </button>
            <button
              type="button"
              onClick={() => downloadSampleTemplate("txt")}
              className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 px-2.5 py-1.5 font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              <Download className="h-3.5 w-3.5" />
              Plantilla TXT
            </button>
          </div>
        </div>
      </section>

      {/* Indicadores inmediatos requeridos por Módulo 1 */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Total registros</p>
          <p className="mt-2 font-mono text-2xl font-semibold tabular-nums text-slate-900 dark:text-white">
            {cleaningStats.originalCount.toLocaleString("es-CO")}
          </p>
          <p className="mt-1 text-xs text-slate-500 tabular-nums dark:text-slate-400">
            {cleaningStats.validCount.toLocaleString("es-CO")} válidos tras depuración
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Total personas</p>
          <p className="mt-2 font-mono text-2xl font-semibold tabular-nums text-slate-900 dark:text-white">
            {kpis.totalEmpleados.toLocaleString("es-CO")}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Documentos únicos identificados
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Rango de fechas encontrado
          </p>
          <p className="mt-2 font-mono text-lg font-semibold tabular-nums text-slate-900 dark:text-white">
            {kpis.rangoFechas.inicio} — {kpis.rangoFechas.fin}
          </p>
          <p className="mt-1 text-xs text-slate-500 tabular-nums dark:text-slate-400">
            {dataset.dailyChartSeries.length} jornadas operativas cubiertas
          </p>
        </div>
      </div>

      {/* Reporte de Validación Estructural Automática */}
      <section className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-col justify-between gap-3 border-b border-slate-200 pb-4 sm:flex-row sm:items-center dark:border-slate-800">
          <div className="flex items-center gap-2.5">
            {validation.fileType === "XLSX" || validation.fileType === "XLS" ? (
              <FileSpreadsheet className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
            ) : (
              <FileText className="h-5 w-5 text-blue-600 dark:text-blue-400" />
            )}
            <div>
              <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                Validación Automática de Estructura
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {validation.fileName} · {validation.fileType} · {formatBytes(validation.fileSizeBytes)}
                {validation.detectedDelimiter ? ` · Delimitador: ${validation.detectedDelimiter}` : ""}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {validation.isValidStructure ? (
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700 dark:text-emerald-400">
                <CheckCircle2 className="h-4 w-4" />
                Estructura válida
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-red-700 dark:text-red-400">
                <AlertCircle className="h-4 w-4" />
                Estructura incompleta
              </span>
            )}
          </div>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-6 lg:grid-cols-2">
          {/* Mapeo de columnas detectado */}
          <div>
            <h4 className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              Columnas detectadas automáticamente
            </h4>
            <div className="mt-3 divide-y divide-slate-200 rounded-lg border border-slate-200 dark:divide-slate-800 dark:border-slate-800">
              {[
                { label: "Documento / Identificación", val: validation.columnMapping.documento, required: true, hint: null },
                { label: "Nombre del colaborador", val: validation.columnMapping.nombre, required: false, hint: null },
                { label: "Fecha / Fecha y Hora", val: validation.columnMapping.fecha, required: true, hint: null },
                {
                  label: "Hora",
                  val: validation.columnMapping.hora,
                  required: false,
                  hint: validation.columnMapping.isCombinedDateTime
                    ? `Extraída de "${validation.columnMapping.fecha}"`
                    : null,
                },
                {
                  label: "Entrada y Salida / Movimiento",
                  val: validation.columnMapping.tipoMovimiento,
                  required: false,
                  hint: "Opcional (inferido en consolidación)",
                },
              ].map((item) => (
                <div key={item.label} className="flex items-center justify-between px-3.5 py-2.5 text-xs">
                  <span className="text-slate-600 dark:text-slate-300">
                    {item.label}
                    {item.required ? " *" : ""}
                  </span>
                  {item.val ? (
                    <span className="font-mono font-medium text-slate-900 dark:text-white">
                      {item.val}
                    </span>
                  ) : item.hint ? (
                    <span className="text-slate-500 dark:text-slate-400">
                      {item.hint}
                    </span>
                  ) : (
                    <span className="text-amber-600 dark:text-amber-400">
                      No detectada
                    </span>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Hallazgos de validación */}
          <div className="space-y-3">
            <h4 className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              Diagnóstico de calidad inicial
            </h4>

            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-lg bg-slate-50 p-3.5 dark:bg-slate-800/60">
                <p className="text-xs text-slate-500 dark:text-slate-400">Registros duplicados exactos</p>
                <p className="mt-1 font-mono text-lg font-semibold tabular-nums text-slate-900 dark:text-white">
                  {validation.duplicateRowsCount}
                </p>
              </div>
              <div className="rounded-lg bg-slate-50 p-3.5 dark:bg-slate-800/60">
                <p className="text-xs text-slate-500 dark:text-slate-400">Fechas / horas inválidas</p>
                <p className="mt-1 font-mono text-lg font-semibold tabular-nums text-slate-900 dark:text-white">
                  {validation.invalidDateTimeCount}
                </p>
              </div>
            </div>

            {validation.missingColumns.length > 0 && (
              <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-200">
                Columnas faltantes o recomendadas:{" "}
                <span className="font-medium">{validation.missingColumns.join(", ")}</span>
              </div>
            )}

            {validation.warnings.map((w, idx) => (
              <div
                key={idx}
                className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-200"
              >
                {w}
              </div>
            ))}

            <div className="flex flex-wrap gap-2 pt-2">
              <button
                type="button"
                onClick={() => onNavigate("cleaning")}
                className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                Ver log de limpieza ({cleaningStats.removedCount})
              </button>
              <button
                type="button"
                onClick={() => onNavigate("preview")}
                className="rounded-lg bg-blue-600 px-3 py-2 text-xs font-medium text-white hover:bg-blue-700"
              >
                Ir a vista previa (Top 10)
              </button>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
