/**
 * Definiciones de tipos para Control de Asistencia Inteligente IA.
 */

export type DateFormatOption = "DD/MM/YYYY" | "YYYY-MM-DD" | "MM/DD/YYYY";

export interface AttendanceConfig {
  horaOficialIngreso: string; // HH:mm ej. "08:00"
  horaOficialSalida: string;  // HH:mm ej. "17:00"
  toleranciaLlegadaMin: number; // minutos ej. 10
  toleranciaSalidaMin: number;  // minutos ej. 5
  formatoFecha: DateFormatOption;
  umbralDuplicidadMin: number; // minutos para marcaciones consecutivas duplicadas ej. 5
}

export interface RawFileValidation {
  fileName: string;
  fileSizeBytes: number;
  fileType: "TXT" | "CSV" | "XLSX" | "XLS" | "EJEMPLO";
  detectedDelimiter?: string;
  headersOriginal: string[];
  columnMapping: {
    documento: string | null;
    nombre: string | null;
    fecha: string | null;
    hora: string | null;
    tipoMovimiento: string | null;
    isCombinedDateTime?: boolean;
  };
  missingColumns: string[];
  duplicateRowsCount: number;
  invalidDateTimeCount: number;
  isValidStructure: boolean;
  warnings: string[];
}

export type CleaningReasonCode =
  | "FILA_VACIA"
  | "SIN_IDENTIFICACION"
  | "SIN_FECHA_HORA"
  | "DATO_NULO"
  | "FORMATO_FECHA_INVALIDO"
  | "FORMATO_HORA_INVALIDO"
  | "DUPLICADO_EXACTO";

export interface CleaningLogEntry {
  id: string;
  rowNumber: number;
  reasonCode: CleaningReasonCode;
  reasonLabel: string;
  rawPreview: string;
}

export interface CleaningStats {
  originalCount: number;
  removedCount: number;
  validCount: number;
  emptyRowsRemoved: number;
  missingIdRemoved: number;
  missingDateTimeRemoved: number;
  nullValuesRemoved: number;
  invalidFormatRemoved: number;
  exactDuplicatesRemoved: number;
}

export interface ValidPunchRecord {
  id: string;
  rowNumber: number;
  documento: string;
  nombre: string;
  fechaIso: string; // YYYY-MM-DD para ordenamiento exacto
  fechaDisplay: string; // formateada según configuración
  hora: string; // HH:mm
  horaCompleta: string; // HH:mm:ss
  minutosDelDia: number;
  tipoMovimiento: string;
}

export type DailyStatus =
  | "A tiempo"
  | "Ingreso tardío"
  | "Salida anticipada"
  | "Tardanza y salida anticipada"
  | "Sin salida"
  | "Sin ingreso";

export interface DailyConsolidatedRecord {
  id: string;
  documento: string;
  nombre: string;
  fechaIso: string;
  fechaDisplay: string;
  horaIngreso: string | null;
  horaSalida: string | null;
  ingresoMin: number | null;
  salidaMin: number | null;
  horasLaboradasMin: number | null;
  horasLaboradasTexto: string;
  totalMarcaciones: number;
  esTardanza: boolean;
  minutosTardanza: number;
  esSalidaAnticipada: boolean;
  minutosSalidaAnticipada: number;
  esIncompleto: boolean;
  tipoIncompleto: "Sin salida" | "Sin ingreso" | null;
  tieneDuplicidad: boolean;
  estado: DailyStatus;
}

export type AlertCategory =
  | "TARDANZA"
  | "SALIDA_ANTICIPADA"
  | "INCOMPLETO"
  | "DUPLICIDAD";

export type AlertSeverity = "alta" | "media" | "baja";

export interface SmartAlert {
  id: string;
  categoria: AlertCategory;
  categoriaLabel: string;
  severidad: AlertSeverity;
  documento: string;
  nombre: string;
  fechaIso: string;
  fechaDisplay: string;
  horaReferencia: string;
  detalle: string;
  minutosDesviacion?: number;
}

export interface EmployeeSummary {
  documento: string;
  nombre: string;
  diasTrabajados: number;
  diasCompletos: number;
  diasIncompletos: number;
  totalMarcaciones: number;
  horasLaboradasMin: number;
  horasLaboradasTexto: string;
  promedioIngreso: string;
  promedioSalida: string;
  promedioIngresoMin: number | null;
  promedioSalidaMin: number | null;
  tardanzas: number;
  salidasAnticipadas: number;
  duplicidades: number;
  tasaPuntualidad: number; // %
}

export interface DailyChartPoint {
  fechaIso: string;
  fechaDisplay: string;
  fechaCorta: string;
  ingresos: number;
  salidas: number;
  incompletos: number;
  tardanzas: number;
  horasTotales: number;
  asistenciaPct: number;
}

export interface ExecutiveKpis {
  totalEmpleados: number;
  totalRegistrosProcesados: number;
  totalDiasTrabajados: number;
  promedioIngreso: string;
  promedioSalida: string;
  personasConIncompletos: number;
  totalHorasLaboradasTexto: string;
  tasaPuntualidadGlobal: number;
  rangoFechas: {
    inicio: string;
    fin: string;
  };
}

export interface ProcessedDataset {
  validation: RawFileValidation;
  cleaningStats: CleaningStats;
  cleaningLogs: CleaningLogEntry[];
  validRecords: ValidPunchRecord[];
  consolidatedDaily: DailyConsolidatedRecord[];
  employeeSummaries: EmployeeSummary[];
  alerts: SmartAlert[];
  dailyChartSeries: DailyChartPoint[];
  kpis: ExecutiveKpis;
}

export interface AiAnalysisResult {
  resumenEjecutivo: string;
  empleadosPuntuales: string;
  empleadosMasHoras: string;
  diasMenorAsistencia: string;
  comportamientosAtipicos: string;
  tendenciasHorarias: string;
  recomendaciones: string[];
}

export type AppSection =
  | "dashboard"
  | "upload"
  | "cleaning"
  | "preview"
  | "consolidated"
  | "alerts"
  | "ai"
  | "export"
  | "settings";
