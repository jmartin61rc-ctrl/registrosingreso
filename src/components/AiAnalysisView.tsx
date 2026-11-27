/**
 * Módulo 8: Análisis con IA.
 * Envía métricas consolidadas reales al endpoint /api/analyze (Google Gemini)
 * para obtener conclusiones ejecutivas, hallazgos y recomendaciones prácticas.
 */
import React, { useState } from "react";
import {
  AlertCircle,
  CalendarClock,
  CheckCircle2,
  Clock,
  Lightbulb,
  Loader2,
  Sparkles,
  TrendingUp,
  UserCheck,
} from "lucide-react";
import type { AiAnalysisResult, AttendanceConfig, ProcessedDataset } from "../types/attendance";

interface AiAnalysisViewProps {
  dataset: ProcessedDataset;
  config: AttendanceConfig;
  cachedAnalysis: AiAnalysisResult | null;
  onAnalysisComplete: (result: AiAnalysisResult) => void;
}

export const AiAnalysisView: React.FC<AiAnalysisViewProps> = ({
  dataset,
  config,
  cachedAnalysis,
  onAnalysisComplete,
}) => {
  const [customPrompt, setCustomPrompt] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const runAnalysis = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const topPuntuales = [...dataset.employeeSummaries]
        .sort((a, b) => b.tasaPuntualidad - a.tasaPuntualidad || b.diasTrabajados - a.diasTrabajados)
        .slice(0, 5)
        .map((e) => ({
          nombre: e.nombre,
          tasaPuntualidadPct: e.tasaPuntualidad,
          promedioIngreso: e.promedioIngreso,
          diasTrabajados: e.diasTrabajados,
          tardanzas: e.tardanzas,
        }));

      const topHoras = [...dataset.employeeSummaries]
        .sort((a, b) => b.horasLaboradasMin - a.horasLaboradasMin)
        .slice(0, 5)
        .map((e) => ({
          nombre: e.nombre,
          horasLaboradas: e.horasLaboradasTexto,
          diasTrabajados: e.diasTrabajados,
          promedioSalida: e.promedioSalida,
        }));

      const conMasIncidencias = [...dataset.employeeSummaries]
        .sort(
          (a, b) =>
            b.tardanzas + b.salidasAnticipadas + b.diasIncompletos -
            (a.tardanzas + a.salidasAnticipadas + a.diasIncompletos)
        )
        .slice(0, 5)
        .map((e) => ({
          nombre: e.nombre,
          tardanzas: e.tardanzas,
          salidasAnticipadas: e.salidasAnticipadas,
          diasIncompletos: e.diasIncompletos,
          duplicidades: e.duplicidades,
        }));

      const summaryPayload = {
        archivo: dataset.validation.fileName,
        configuracionHorario: config,
        kpis: dataset.kpis,
        limpieza: dataset.cleaningStats,
        resumenAlertas: {
          totalAlertas: dataset.alerts.length,
          ingresosTardios: dataset.alerts.filter((a) => a.categoria === "TARDANZA").length,
          salidasAnticipadas: dataset.alerts.filter((a) => a.categoria === "SALIDA_ANTICIPADA").length,
          registrosIncompletos: dataset.alerts.filter((a) => a.categoria === "INCOMPLETO").length,
          duplicidadesConsecutivas: dataset.alerts.filter((a) => a.categoria === "DUPLICIDAD").length,
        },
        topPuntuales,
        topMasHorasLaboradas: topHoras,
        colaboradoresConMasIncidencias: conMasIncidencias,
        tendenciaDiaria: dataset.dailyChartSeries.map((d) => ({
          fecha: d.fechaDisplay,
          asistenciaPct: d.asistenciaPct,
          ingresos: d.ingresos,
          salidas: d.salidas,
          tardanzas: d.tardanzas,
          incompletos: d.incompletos,
          horasTotales: d.horasTotales,
        })),
      };

      const res = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          summary: summaryPayload,
          customPrompt: customPrompt.trim() || undefined,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "No se pudo generar el análisis con IA.");
      }

      onAnalysisComplete(data.analysis as AiAnalysisResult);
    } catch (err: unknown) {
      setError(
        err instanceof Error
          ? err.message
          : "Ocurrió un error al comunicarse con el servicio de análisis IA."
      );
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Panel de solicitud */}
      <section className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
          <div>
            <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
              Asistente Ejecutivo de Analítica con IA
            </h2>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              Genera conclusiones automáticas sobre puntualidad, carga horaria, días de menor asistencia,
              comportamientos atípicos y recomendaciones operativas en lenguaje claro.
            </p>
          </div>
          <button
            type="button"
            disabled={isLoading || dataset.validRecords.length === 0}
            onClick={runAnalysis}
            className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-blue-700 disabled:opacity-50 whitespace-nowrap shrink-0"
          >
            {isLoading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Analizando datos...
              </>
            ) : (
              <>
                <Sparkles className="h-4 w-4" />
                {cachedAnalysis ? "Regenerar análisis con IA" : "Ejecutar análisis inteligente"}
              </>
            )}
          </button>
        </div>

        <div className="mt-4">
          <label
            htmlFor="ai-custom-prompt"
            className="block text-xs font-medium text-slate-700 dark:text-slate-300"
          >
            Pregunta o enfoque específico (opcional)
          </label>
          <input
            id="ai-custom-prompt"
            type="text"
            value={customPrompt}
            onChange={(e) => setCustomPrompt(e.target.value)}
            placeholder="Ej. Prioriza hallazgos de salidas anticipadas y riesgo de rotación o fatiga..."
            className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-white px-3.5 text-xs text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
          />
        </div>

        {error && (
          <div className="mt-4 flex items-start gap-2.5 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-800 dark:border-red-900/50 dark:bg-red-950/40 dark:text-red-200">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600 dark:text-red-400" />
            <span>{error}</span>
          </div>
        )}
      </section>

      {/* Resultados estructurados de la IA */}
      {!cachedAnalysis && !isLoading ? (
        <section className="rounded-xl border border-slate-200 bg-white p-10 text-center dark:border-slate-800 dark:bg-slate-900">
          <Sparkles className="mx-auto h-8 w-8 text-blue-600 dark:text-blue-400" />
          <h3 className="mt-3 text-sm font-semibold text-slate-900 dark:text-white">
            Listo para analizar {dataset.kpis.totalRegistrosProcesados.toLocaleString("es-CO")} marcaciones válidas
          </h3>
          <p className="mx-auto mt-1 max-w-lg text-xs text-slate-500 dark:text-slate-400">
            Haz clic en &ldquo;Ejecutar análisis inteligente&rdquo; para que el modelo evalúe a los{" "}
            {dataset.kpis.totalEmpleados} colaboradores y entregue un diagnóstico ejecutivo completo.
          </p>
        </section>
      ) : null}

      {cachedAnalysis && (
        <div className="space-y-5">
          {/* Resumen Ejecutivo */}
          <section className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
              Resumen Ejecutivo
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-slate-700 dark:text-slate-300">
              {cachedAnalysis.resumenEjecutivo}
            </p>
          </section>

          {/* Hallazgos por dimensión */}
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
            <section className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
              <div className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-white">
                <UserCheck className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                Empleados con mayor puntualidad
              </div>
              <p className="mt-2.5 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                {cachedAnalysis.empleadosPuntuales}
              </p>
            </section>

            <section className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
              <div className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-white">
                <Clock className="h-4 w-4 text-blue-600 dark:text-blue-400" />
                Mayor cantidad de horas trabajadas
              </div>
              <p className="mt-2.5 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                {cachedAnalysis.empleadosMasHoras}
              </p>
            </section>

            <section className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
              <div className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-white">
                <CalendarClock className="h-4 w-4 text-amber-600 dark:text-amber-400" />
                Días con menor asistencia
              </div>
              <p className="mt-2.5 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                {cachedAnalysis.diasMenorAsistencia}
              </p>
            </section>

            <section className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
              <div className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-white">
                <AlertCircle className="h-4 w-4 text-red-600 dark:text-red-400" />
                Comportamientos atípicos detectados
              </div>
              <p className="mt-2.5 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                {cachedAnalysis.comportamientosAtipicos}
              </p>
            </section>
          </div>

          <section className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-white">
              <TrendingUp className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
              Tendencias de ingreso y salida
            </div>
            <p className="mt-2.5 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
              {cachedAnalysis.tendenciasHorarias}
            </p>
          </section>

          {/* Recomendaciones */}
          <section className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-white">
              <Lightbulb className="h-4 w-4 text-amber-600 dark:text-amber-400" />
              Recomendaciones accionables
            </div>
            <ul className="mt-4 space-y-2.5">
              {cachedAnalysis.recomendaciones.map((rec, idx) => (
                <li
                  key={idx}
                  className="flex items-start gap-2.5 text-sm text-slate-700 dark:text-slate-300"
                >
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                  <span>{rec}</span>
                </li>
              ))}
            </ul>
          </section>
        </div>
      )}
    </div>
  );
};
