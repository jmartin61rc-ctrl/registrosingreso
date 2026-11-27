/**
 * Gráficos interactivos SVG estilo Power BI / Microsoft Fabric para el Dashboard Ejecutivo.
 * Soportan modo claro/oscuro, tooltips al pasar el cursor y cifras tabulares.
 */
import React, { useState } from "react";
import type { DailyChartPoint, EmployeeSummary } from "../types/attendance";

interface DailyEntriesExitsChartProps {
  data: DailyChartPoint[];
}

export const DailyEntriesExitsChart: React.FC<DailyEntriesExitsChartProps> = ({ data }) => {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  if (data.length === 0) {
    return (
      <div className="flex h-64 items-center justify-center text-sm text-slate-500 dark:text-slate-400">
        No hay datos diarios suficientes para graficar ingresos y salidas.
      </div>
    );
  }

  const slice = data.slice(-16); // mostrar hasta los últimos 16 días para legibilidad óptima
  const maxVal = Math.max(
    1,
    ...slice.map((d) => Math.max(d.ingresos, d.salidas))
  );
  const svgW = 640;
  const svgH = 240;
  const padL = 38;
  const padR = 16;
  const padT = 16;
  const padB = 34;
  const plotW = svgW - padL - padR;
  const plotH = svgH - padT - padB;
  const groupW = plotW / slice.length;
  const barW = Math.max(6, Math.min(18, groupW * 0.34));

  const ticks = [0, Math.round(maxVal * 0.5), maxVal];

  return (
    <div className="relative">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
        <div className="flex items-center gap-4">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-xs bg-blue-600 dark:bg-blue-500" />
            Ingresos por día
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-xs bg-teal-600 dark:bg-teal-400" />
            Salidas por día
          </span>
        </div>
        <span className="tabular-nums">
          Mostrando {slice.length} {slice.length === 1 ? "jornada" : "jornadas"}
        </span>
      </div>

      <div className="relative w-full overflow-x-auto">
        <svg
          viewBox={`0 0 ${svgW} ${svgH}`}
          className="h-60 w-full min-w-[460px] select-none"
          role="img"
          aria-label="Gráfico de ingresos y salidas por día"
        >
          {/* Líneas guía horizontales */}
          {ticks.map((tick, idx) => {
            const y = padT + plotH - (tick / maxVal) * plotH;
            return (
              <g key={idx}>
                <line
                  x1={padL}
                  y1={y}
                  x2={svgW - padR}
                  y2={y}
                  className="stroke-slate-200 dark:stroke-slate-800"
                  strokeDasharray="3 3"
                />
                <text
                  x={padL - 8}
                  y={y + 4}
                  textAnchor="end"
                  className="fill-slate-400 font-mono text-[10px] tabular-nums dark:fill-slate-500"
                >
                  {tick}
                </text>
              </g>
            );
          })}

          {slice.map((point, idx) => {
            const cx = padL + idx * groupW + groupW / 2;
            const hIn = (point.ingresos / maxVal) * plotH;
            const hOut = (point.salidas / maxVal) * plotH;
            const isHover = hoveredIdx === idx;

            return (
              <g
                key={point.fechaIso}
                onMouseEnter={() => setHoveredIdx(idx)}
                onMouseLeave={() => setHoveredIdx(null)}
                className="cursor-pointer"
              >
                {isHover && (
                  <rect
                    x={padL + idx * groupW + 2}
                    y={padT}
                    width={Math.max(4, groupW - 4)}
                    height={plotH}
                    rx={4}
                    className="fill-slate-100 dark:fill-slate-800/60"
                  />
                )}
                <rect
                  x={cx - barW - 1.5}
                  y={padT + plotH - hIn}
                  width={barW}
                  height={Math.max(2, hIn)}
                  rx={2}
                  className="fill-blue-600 transition-opacity dark:fill-blue-500"
                  opacity={hoveredIdx !== null && !isHover ? 0.55 : 1}
                />
                <rect
                  x={cx + 1.5}
                  y={padT + plotH - hOut}
                  width={barW}
                  height={Math.max(2, hOut)}
                  rx={2}
                  className="fill-teal-600 transition-opacity dark:fill-teal-400"
                  opacity={hoveredIdx !== null && !isHover ? 0.55 : 1}
                />
                <text
                  x={cx}
                  y={svgH - 12}
                  textAnchor="middle"
                  className="fill-slate-500 font-mono text-[10px] tabular-nums dark:fill-slate-400"
                >
                  {point.fechaCorta}
                </text>
              </g>
            );
          })}
        </svg>

        {hoveredIdx !== null && slice[hoveredIdx] && (
          <div className="mt-2 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-700 dark:border-slate-800 dark:bg-slate-800/70 dark:text-slate-200">
            <span className="font-medium font-mono tabular-nums">
              {slice[hoveredIdx].fechaDisplay}
            </span>
            <div className="flex flex-wrap items-center gap-4 tabular-nums">
              <span>
                Ingresos: <strong className="font-mono">{slice[hoveredIdx].ingresos}</strong>
              </span>
              <span>
                Salidas: <strong className="font-mono">{slice[hoveredIdx].salidas}</strong>
              </span>
              <span>
                Incompletos: <strong className="font-mono">{slice[hoveredIdx].incompletos}</strong>
              </span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export const DailyHoursChart: React.FC<{ data: DailyChartPoint[] }> = ({ data }) => {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  if (data.length === 0) {
    return (
      <div className="flex h-64 items-center justify-center text-sm text-slate-500 dark:text-slate-400">
        No hay horas laboradas calculadas para mostrar.
      </div>
    );
  }

  const slice = data.slice(-16);
  const maxVal = Math.max(1, ...slice.map((d) => d.horasTotales));
  const avgHours =
    slice.reduce((sum, d) => sum + d.horasTotales, 0) / Math.max(1, slice.length);

  const svgW = 640;
  const svgH = 240;
  const padL = 44;
  const padR = 16;
  const padT = 16;
  const padB = 34;
  const plotW = svgW - padL - padR;
  const plotH = svgH - padT - padB;
  const slotW = plotW / slice.length;
  const barW = Math.max(10, Math.min(28, slotW * 0.56));
  const avgY = padT + plotH - (avgHours / maxVal) * plotH;

  return (
    <div>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
        <div className="flex items-center gap-4">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-xs bg-indigo-600 dark:bg-indigo-400" />
            Horas totales consolidadas
          </span>
          <span className="inline-flex items-center gap-1.5 tabular-nums">
            <span className="h-0.5 w-3 bg-amber-600 dark:bg-amber-400" />
            Promedio diario ({avgHours.toFixed(1)} h)
          </span>
        </div>
      </div>

      <div className="w-full overflow-x-auto">
        <svg
          viewBox={`0 0 ${svgW} ${svgH}`}
          className="h-60 w-full min-w-[460px] select-none"
          role="img"
          aria-label="Gráfico de horas laboradas por día"
        >
          {[0, Math.round(maxVal * 0.5), Math.round(maxVal)].map((tick, idx) => {
            const y = padT + plotH - (tick / maxVal) * plotH;
            return (
              <g key={idx}>
                <line
                  x1={padL}
                  y1={y}
                  x2={svgW - padR}
                  y2={y}
                  className="stroke-slate-200 dark:stroke-slate-800"
                  strokeDasharray="3 3"
                />
                <text
                  x={padL - 8}
                  y={y + 4}
                  textAnchor="end"
                  className="fill-slate-400 font-mono text-[10px] tabular-nums dark:fill-slate-500"
                >
                  {tick}h
                </text>
              </g>
            );
          })}

          {slice.map((point, idx) => {
            const x = padL + idx * slotW + (slotW - barW) / 2;
            const h = (point.horasTotales / maxVal) * plotH;
            const isHover = hoveredIdx === idx;
            return (
              <g
                key={point.fechaIso}
                onMouseEnter={() => setHoveredIdx(idx)}
                onMouseLeave={() => setHoveredIdx(null)}
                className="cursor-pointer"
              >
                <rect
                  x={x}
                  y={padT + plotH - h}
                  width={barW}
                  height={Math.max(2, h)}
                  rx={3}
                  className="fill-indigo-600 transition-opacity dark:fill-indigo-400"
                  opacity={hoveredIdx !== null && !isHover ? 0.5 : 1}
                />
                <text
                  x={x + barW / 2}
                  y={svgH - 12}
                  textAnchor="middle"
                  className="fill-slate-500 font-mono text-[10px] tabular-nums dark:fill-slate-400"
                >
                  {point.fechaCorta}
                </text>
              </g>
            );
          })}

          <line
            x1={padL}
            y1={avgY}
            x2={svgW - padR}
            y2={avgY}
            className="stroke-amber-600 dark:stroke-amber-400"
            strokeWidth={1.5}
            strokeDasharray="5 4"
          />
        </svg>

        {hoveredIdx !== null && slice[hoveredIdx] && (
          <div className="mt-2 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-700 dark:border-slate-800 dark:bg-slate-800/70 dark:text-slate-200">
            <span className="font-medium font-mono tabular-nums">
              {slice[hoveredIdx].fechaDisplay}
            </span>
            <div className="flex items-center gap-4 tabular-nums">
              <span>
                Horas laboradas:{" "}
                <strong className="font-mono">{slice[hoveredIdx].horasTotales} h</strong>
              </span>
              <span>
                Tardanzas: <strong className="font-mono">{slice[hoveredIdx].tardanzas}</strong>
              </span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export const AttendanceTrendChart: React.FC<{ data: DailyChartPoint[] }> = ({ data }) => {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  if (data.length === 0) {
    return (
      <div className="flex h-64 items-center justify-center text-sm text-slate-500 dark:text-slate-400">
        No hay jornadas suficientes para calcular la tendencia de asistencia.
      </div>
    );
  }

  const slice = data.slice(-16);
  const svgW = 640;
  const svgH = 240;
  const padL = 40;
  const padR = 20;
  const padT = 18;
  const padB = 34;
  const plotW = svgW - padL - padR;
  const plotH = svgH - padT - padB;

  const getX = (idx: number) =>
    slice.length === 1 ? padL + plotW / 2 : padL + (idx / (slice.length - 1)) * plotW;
  const getY = (pct: number) => padT + plotH - (Math.min(100, Math.max(0, pct)) / 100) * plotH;

  const linePoints = slice.map((d, idx) => `${getX(idx)},${getY(d.asistenciaPct)}`).join(" ");
  const areaPoints = `${getX(0)},${padT + plotH} ${linePoints} ${getX(slice.length - 1)},${padT + plotH}`;

  return (
    <div>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
        <div className="flex items-center gap-4">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-emerald-600 dark:bg-emerald-400" />
            Cobertura de asistencia diaria (%)
          </span>
        </div>
        <span>Meta operativa: 100%</span>
      </div>

      <div className="w-full overflow-x-auto">
        <svg
          viewBox={`0 0 ${svgW} ${svgH}`}
          className="h-60 w-full min-w-[460px] select-none"
          role="img"
          aria-label="Tendencia de asistencia diaria"
        >
          {[0, 50, 100].map((tick) => {
            const y = getY(tick);
            return (
              <g key={tick}>
                <line
                  x1={padL}
                  y1={y}
                  x2={svgW - padR}
                  y2={y}
                  className="stroke-slate-200 dark:stroke-slate-800"
                  strokeDasharray="3 3"
                />
                <text
                  x={padL - 8}
                  y={y + 4}
                  textAnchor="end"
                  className="fill-slate-400 font-mono text-[10px] tabular-nums dark:fill-slate-500"
                >
                  {tick}%
                </text>
              </g>
            );
          })}

          {slice.length > 1 && (
            <polygon
              points={areaPoints}
              className="fill-emerald-500/12 dark:fill-emerald-400/12"
            />
          )}

          {slice.length > 1 && (
            <polyline
              fill="none"
              points={linePoints}
              strokeWidth={2.5}
              strokeLinecap="round"
              strokeLinejoin="round"
              className="stroke-emerald-600 dark:stroke-emerald-400"
            />
          )}

          {slice.map((point, idx) => {
            const cx = getX(idx);
            const cy = getY(point.asistenciaPct);
            const isHover = hoveredIdx === idx;
            return (
              <g
                key={point.fechaIso}
                onMouseEnter={() => setHoveredIdx(idx)}
                onMouseLeave={() => setHoveredIdx(null)}
                className="cursor-pointer"
              >
                <circle
                  cx={cx}
                  cy={cy}
                  r={isHover ? 5.5 : 3.5}
                  className="fill-emerald-600 stroke-white dark:fill-emerald-400 dark:stroke-slate-900"
                  strokeWidth={2}
                />
                <text
                  x={cx}
                  y={svgH - 12}
                  textAnchor="middle"
                  className="fill-slate-500 font-mono text-[10px] tabular-nums dark:fill-slate-400"
                >
                  {point.fechaCorta}
                </text>
              </g>
            );
          })}
        </svg>

        {hoveredIdx !== null && slice[hoveredIdx] && (
          <div className="mt-2 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-700 dark:border-slate-800 dark:bg-slate-800/70 dark:text-slate-200">
            <span className="font-medium font-mono tabular-nums">
              {slice[hoveredIdx].fechaDisplay}
            </span>
            <div className="flex items-center gap-4 tabular-nums">
              <span>
                Asistencia: <strong className="font-mono">{slice[hoveredIdx].asistenciaPct}%</strong>
              </span>
              <span>
                Personal presente: <strong className="font-mono">{slice[hoveredIdx].ingresos}</strong>
              </span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export const TopEmployeesChart: React.FC<{ employees: EmployeeSummary[] }> = ({ employees }) => {
  const top = [...employees]
    .sort((a, b) => b.totalMarcaciones - a.totalMarcaciones)
    .slice(0, 7);

  if (top.length === 0) {
    return (
      <div className="flex h-64 items-center justify-center text-sm text-slate-500 dark:text-slate-400">
        No hay colaboradores para clasificar.
      </div>
    );
  }

  const maxPunches = Math.max(1, ...top.map((e) => e.totalMarcaciones));

  return (
    <div className="space-y-3">
      {top.map((emp) => {
        const pct = Math.round((emp.totalMarcaciones / maxPunches) * 100);
        return (
          <div key={emp.documento} className="space-y-1">
            <div className="flex items-center justify-between gap-3 text-xs">
              <span className="truncate font-medium text-slate-800 dark:text-slate-200">
                {emp.nombre}
              </span>
              <span className="shrink-0 font-mono tabular-nums text-slate-600 dark:text-slate-300">
                {emp.totalMarcaciones} marcaciones · {emp.horasLaboradasTexto}
              </span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
              <div
                className="h-full rounded-full bg-blue-600 transition-all duration-300 dark:bg-blue-500"
                style={{ width: `${pct}%` }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
};
