/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * Aplicación principal: Control de Asistencia Inteligente IA.
 * Arquitectura modular tipo software empresarial (Power BI / Microsoft Fabric / SAP Analytics Cloud)
 * con menú lateral, modo claro/oscuro, procesamiento en memoria y análisis con IA.
 */
import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  AlertTriangle,
  BarChart3,
  Clock,
  Download,
  Eraser,
  Eye,
  Menu,
  Moon,
  Settings,
  Sparkles,
  Sun,
  Table2,
  Upload,
  X,
} from "lucide-react";
import type {
  AiAnalysisResult,
  AppSection,
  AttendanceConfig,
} from "./types/attendance";
import {
  DEFAULT_CONFIG,
  parseUploadedFile,
  processAttendanceDataset,
  type ParsedRawTable,
} from "./utils/attendanceEngine";
import { buildSampleRawTable, buildStressTestRawTable } from "./utils/sampleData";
import { DashboardView } from "./components/DashboardView";
import { FileUploadView } from "./components/FileUploadView";
import { DataCleaningView } from "./components/DataCleaningView";
import { PreviewTableView } from "./components/PreviewTableView";
import { ConsolidatedView } from "./components/ConsolidatedView";
import { AlertsView } from "./components/AlertsView";
import { AiAnalysisView } from "./components/AiAnalysisView";
import { ExportView, SettingsView } from "./components/ExportAndSettingsView";

const CONFIG_STORAGE_KEY = "cai_attendance_config_v1";
const THEME_STORAGE_KEY = "cai_theme_v1";

interface NavItem {
  id: AppSection;
  label: string;
  group: string;
  icon: React.ComponentType<{ className?: string }>;
}

const NAV_ITEMS: NavItem[] = [
  { id: "dashboard", label: "Dashboard Ejecutivo", group: "Analítica", icon: BarChart3 },
  { id: "ai", label: "Análisis con IA", group: "Analítica", icon: Sparkles },
  { id: "upload", label: "Carga de Archivos", group: "Ingesta y Calidad", icon: Upload },
  { id: "cleaning", label: "Limpieza de Datos", group: "Ingesta y Calidad", icon: Eraser },
  { id: "preview", label: "Vista Previa (Top 10)", group: "Ingesta y Calidad", icon: Eye },
  { id: "consolidated", label: "Consolidado Diario", group: "Operación", icon: Table2 },
  { id: "alerts", label: "Alertas Inteligentes", group: "Operación", icon: AlertTriangle },
  { id: "export", label: "Exportación", group: "Gestión", icon: Download },
  { id: "settings", label: "Configuración", group: "Gestión", icon: Settings },
];

export default function App() {
  const [activeSection, setActiveSection] = useState<AppSection>("dashboard");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Tema claro/oscuro persistente
  const [isDark, setIsDark] = useState<boolean>(() => {
    try {
      return localStorage.getItem(THEME_STORAGE_KEY) === "dark";
    } catch {
      return false;
    }
  });

  useEffect(() => {
    const root = document.documentElement;
    if (isDark) {
      root.classList.add("dark");
    } else {
      root.classList.remove("dark");
    }
    try {
      localStorage.setItem(THEME_STORAGE_KEY, isDark ? "dark" : "light");
    } catch {
      // ignorar si storage está bloqueado
    }
  }, [isDark]);

  // Configuración parametrizable (Módulo 10)
  const [config, setConfig] = useState<AttendanceConfig>(() => {
    try {
      const saved = localStorage.getItem(CONFIG_STORAGE_KEY);
      if (saved) {
        return { ...DEFAULT_CONFIG, ...JSON.parse(saved) };
      }
    } catch {
      // usar valores por defecto
    }
    return DEFAULT_CONFIG;
  });

  const handleSaveConfig = (next: AttendanceConfig) => {
    setConfig(next);
    setCachedAiAnalysis(null);
    try {
      localStorage.setItem(CONFIG_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignorar
    }
  };

  // Datos cargados (inicia con conjunto de ejemplo realista listo para explorar)
  const [rawTable, setRawTable] = useState<ParsedRawTable>(() => buildSampleRawTable());
  const [isProcessing, setIsProcessing] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [cachedAiAnalysis, setCachedAiAnalysis] = useState<AiAnalysisResult | null>(null);
  const quickFileRef = useRef<HTMLInputElement>(null);

  // Pipeline reactivo: cada cambio en archivo o configuración recalcula todo en tiempo real
  const dataset = useMemo(
    () => processAttendanceDataset(rawTable, config),
    [rawTable, config]
  );

  const handleFileSelected = async (file: File) => {
    setIsProcessing(true);
    setUploadError(null);
    try {
      const parsed = await parseUploadedFile(file);
      setRawTable(parsed);
      setCachedAiAnalysis(null);
      setActiveSection("upload");
    } catch (err: unknown) {
      setUploadError(
        err instanceof Error
          ? err.message
          : "No fue posible leer el archivo seleccionado. Verifica que sea TXT, CSV, XLSX o XLS válido."
      );
      setActiveSection("upload");
    } finally {
      setIsProcessing(false);
    }
  };

  const handleLoadSampleStandard = () => {
    setUploadError(null);
    setRawTable(buildSampleRawTable());
    setCachedAiAnalysis(null);
  };

  const handleLoadSampleMassive = () => {
    setUploadError(null);
    setRawTable(buildStressTestRawTable(3200));
    setCachedAiAnalysis(null);
  };

  const currentNav = NAV_ITEMS.find((n) => n.id === activeSection) ?? NAV_ITEMS[0];
  const groups = ["Analítica", "Ingesta y Calidad", "Operación", "Gestión"];

  const renderSection = () => {
    switch (activeSection) {
      case "dashboard":
        return (
          <DashboardView
            dataset={dataset}
            config={config}
            onNavigate={setActiveSection}
          />
        );
      case "upload":
        return (
          <FileUploadView
            dataset={dataset}
            isProcessing={isProcessing}
            uploadError={uploadError}
            onFileSelected={handleFileSelected}
            onLoadSampleStandard={handleLoadSampleStandard}
            onLoadSampleMassive={handleLoadSampleMassive}
            onNavigate={setActiveSection}
          />
        );
      case "cleaning":
        return <DataCleaningView dataset={dataset} />;
      case "preview":
        return <PreviewTableView dataset={dataset} />;
      case "consolidated":
        return <ConsolidatedView dataset={dataset} />;
      case "alerts":
        return <AlertsView dataset={dataset} config={config} />;
      case "ai":
        return (
          <AiAnalysisView
            dataset={dataset}
            config={config}
            cachedAnalysis={cachedAiAnalysis}
            onAnalysisComplete={setCachedAiAnalysis}
          />
        );
      case "export":
        return <ExportView dataset={dataset} config={config} />;
      case "settings":
        return <SettingsView config={config} onSaveConfig={handleSaveConfig} />;
    }
  };

  return (
    <div className="flex min-h-screen bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      {/* Menú Lateral Desktop */}
      <aside className="hidden w-64 shrink-0 flex-col border-r border-slate-200 bg-white lg:flex dark:border-slate-800 dark:bg-slate-900">
        <div className="flex h-16 items-center gap-2.5 border-b border-slate-200 px-5 dark:border-slate-800">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-600 text-white">
            <Clock className="h-4 w-4" />
          </div>
          <span className="truncate text-sm font-bold tracking-tight text-slate-900 dark:text-white">
            Control Asistencia IA
          </span>
        </div>

        <nav className="flex-1 space-y-5 overflow-y-auto px-3 py-5" aria-label="Módulos">
          {groups.map((group) => (
            <div key={group}>
              <p className="px-3 text-[11px] font-semibold tracking-wide text-slate-400 dark:text-slate-500">
                {group}
              </p>
              <div className="mt-1.5 space-y-0.5">
                {NAV_ITEMS.filter((i) => i.group === group).map((item) => {
                  const Icon = item.icon;
                  const active = activeSection === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setActiveSection(item.id)}
                      className={`flex w-full items-center justify-between gap-2.5 rounded-lg px-3 py-2 text-left text-xs font-medium transition-colors ${
                        active
                          ? "bg-blue-50 text-blue-700 dark:bg-blue-950/50 dark:text-blue-300"
                          : "text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white"
                      }`}
                    >
                      <span className="flex items-center gap-2.5 truncate">
                        <Icon className="h-4 w-4 shrink-0" />
                        <span className="truncate">{item.label}</span>
                      </span>
                      {item.id === "alerts" && dataset.alerts.length > 0 && (
                        <span className="font-mono text-[11px] tabular-nums text-amber-700 dark:text-amber-400">
                          {dataset.alerts.length}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>

        <div className="border-t border-slate-200 p-4 text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
          <p className="truncate font-medium text-slate-700 dark:text-slate-200">
            {dataset.validation.fileName}
          </p>
          <p className="mt-0.5 font-mono text-[11px] tabular-nums">
            {dataset.kpis.totalRegistrosProcesados.toLocaleString("es-CO")} registros ·{" "}
            {dataset.kpis.totalEmpleados} personas
          </p>
        </div>
      </aside>

      {/* Drawer Móvil */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-900/50"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative z-10 flex w-72 flex-col bg-white dark:bg-slate-900">
            <div className="flex h-16 items-center justify-between border-b border-slate-200 px-5 dark:border-slate-800">
              <span className="text-sm font-bold text-slate-900 dark:text-white">
                Control Asistencia IA
              </span>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                aria-label="Cerrar menú"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <nav className="flex-1 space-y-5 overflow-y-auto px-3 py-5">
              {groups.map((group) => (
                <div key={group}>
                  <p className="px-3 text-[11px] font-semibold text-slate-400 dark:text-slate-500">
                    {group}
                  </p>
                  <div className="mt-1.5 space-y-0.5">
                    {NAV_ITEMS.filter((i) => i.group === group).map((item) => {
                      const Icon = item.icon;
                      const active = activeSection === item.id;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => {
                            setActiveSection(item.id);
                            setMobileMenuOpen(false);
                          }}
                          className={`flex w-full items-center justify-between gap-2.5 rounded-lg px-3 py-2.5 text-left text-xs font-medium ${
                            active
                              ? "bg-blue-50 text-blue-700 dark:bg-blue-950/50 dark:text-blue-300"
                              : "text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
                          }`}
                        >
                          <span className="flex items-center gap-2.5">
                            <Icon className="h-4 w-4 shrink-0" />
                            <span>{item.label}</span>
                          </span>
                          {item.id === "alerts" && dataset.alerts.length > 0 && (
                            <span className="font-mono text-[11px] tabular-nums text-amber-700 dark:text-amber-400">
                              {dataset.alerts.length}
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </nav>
          </aside>
        </div>
      )}

      {/* Área principal */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Bar limpio */}
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-slate-200 bg-white/95 px-4 backdrop-blur-sm sm:px-6 dark:border-slate-800 dark:bg-slate-900/95">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 lg:hidden dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
              aria-label="Abrir navegación"
            >
              <Menu className="h-4 w-4" />
            </button>
            <div className="min-w-0 truncate text-sm">
              <span className="hidden text-slate-400 sm:inline dark:text-slate-500">
                {currentNav.group} /{" "}
              </span>
              <span className="font-semibold text-slate-900 dark:text-white">
                {currentNav.label}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => setIsDark((prev) => !prev)}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap shrink-0 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
              aria-label={isDark ? "Cambiar a modo claro" : "Cambiar a modo oscuro"}
            >
              {isDark ? (
                <>
                  <Sun className="h-3.5 w-3.5 text-amber-400" />
                  <span className="hidden sm:inline">Modo claro</span>
                </>
              ) : (
                <>
                  <Moon className="h-3.5 w-3.5 text-slate-600" />
                  <span className="hidden sm:inline">Modo oscuro</span>
                </>
              )}
            </button>

            <input
              ref={quickFileRef}
              type="file"
              accept=".txt,.csv,.xlsx,.xls"
              className="hidden"
              onChange={(e) => {
                if (e.target.files?.[0]) {
                  handleFileSelected(e.target.files[0]);
                }
                e.target.value = "";
              }}
            />

            <button
              type="button"
              onClick={() => quickFileRef.current?.click()}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-blue-600 px-3.5 text-xs font-semibold text-white transition-colors hover:bg-blue-700 whitespace-nowrap shrink-0"
            >
              <Upload className="h-3.5 w-3.5" />
              Cargar archivo
            </button>
          </div>
        </header>

        {/* Contenido principal */}
        <main className="mx-auto w-full max-w-[1440px] flex-1 p-4 sm:p-6">
          {renderSection()}
        </main>
      </div>
    </div>
  );
}
