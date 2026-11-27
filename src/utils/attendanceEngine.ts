/**
 * Motor de procesamiento, validación, limpieza automática y analítica de asistencia.
 * Optimizado para procesar miles de registros en memoria en milisegundos.
 */
import * as XLSX from "xlsx";
import type {
  AttendanceConfig,
  CleaningLogEntry,
  CleaningStats,
  DailyChartPoint,
  DailyConsolidatedRecord,
  DailyStatus,
  DateFormatOption,
  EmployeeSummary,
  ExecutiveKpis,
  ProcessedDataset,
  RawFileValidation,
  SmartAlert,
  ValidPunchRecord,
} from "../types/attendance";

export const DEFAULT_CONFIG: AttendanceConfig = {
  horaOficialIngreso: "08:00",
  horaOficialSalida: "17:00",
  toleranciaLlegadaMin: 10,
  toleranciaSalidaMin: 5,
  formatoFecha: "DD/MM/YYYY",
  umbralDuplicidadMin: 5,
};

const NULL_TOKENS = new Set([
  "",
  "null",
  "nil",
  "none",
  "n/a",
  "na",
  "nan",
  "undefined",
  "-",
  "--",
  "?",
]);

function normalizeHeader(text: string): string {
  return text
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "_");
}

function isNullishValue(val: unknown): boolean {
  if (val === null || val === undefined) return true;
  const s = String(val).trim().toLowerCase();
  return NULL_TOKENS.has(s);
}

/**
 * Convierte "HH:mm" a minutos desde medianoche.
 */
export function timeToMinutes(hhmm: string): number {
  const parts = hhmm.split(":");
  const h = Number(parts[0]) || 0;
  const m = Number(parts[1]) || 0;
  return h * 60 + m;
}

/**
 * Convierte minutos desde medianoche a "HH:mm".
 */
export function minutesToHHMM(minutes: number | null): string {
  if (minutes === null || !Number.isFinite(minutes)) return "--:--";
  const clamped = Math.max(0, Math.round(minutes));
  const h = Math.floor(clamped / 60) % 24;
  const m = clamped % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

/**
 * Formatea duración en minutos como "Xh Ym" o "HH:mm h".
 */
export function formatDuration(minutes: number | null): string {
  if (minutes === null || !Number.isFinite(minutes) || minutes < 0) return "0h 00m";
  const total = Math.round(minutes);
  const h = Math.floor(total / 60);
  const m = total % 60;
  return `${h}h ${String(m).padStart(2, "0")}m`;
}

/**
 * Formatea una fecha ISO (YYYY-MM-DD) según la configuración elegida.
 */
export function formatDateByConfig(isoDate: string, format: DateFormatOption): string {
  const [y, m, d] = isoDate.split("-");
  if (!y || !m || !d) return isoDate;
  if (format === "YYYY-MM-DD") return `${y}-${m}-${d}`;
  if (format === "MM/DD/YYYY") return `${m}/${d}/${y}`;
  return `${d}/${m}/${y}`;
}

function formatShortDate(isoDate: string): string {
  const [, m, d] = isoDate.split("-");
  if (!m || !d) return isoDate;
  return `${d}/${m}`;
}

/**
 * Detecta automáticamente el delimitador de un texto CSV/TXT.
 */
function detectDelimiter(text: string): string {
  const lines = text.split(/\r?\n/).filter((l) => l.trim().length > 0).slice(0, 10);
  const candidates = [",", ";", "\t", "|"];
  let best = ",";
  let bestScore = -1;

  for (const delim of candidates) {
    const counts = lines.map((line) => line.split(delim).length);
    const avg = counts.reduce((a, b) => a + b, 0) / Math.max(1, counts.length);
    const consistent = counts.every((c) => c === counts[0]);
    const score = avg > 1 ? avg * (consistent ? 2 : 1) : 0;
    if (score > bestScore) {
      bestScore = score;
      best = delim;
    }
  }
  return best;
}

/**
 * Parsea una línea CSV respetando comillas.
 */
function parseDelimitedLine(line: string, delimiter: string): string[] {
  if (delimiter !== ",") {
    return line.split(delimiter).map((c) => c.trim().replace(/^"(.*)"$/, "$1"));
  }
  const result: string[] = [];
  let current = "";
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === delimiter && !inQuotes) {
      result.push(current.trim());
      current = "";
    } else {
      current += ch;
    }
  }
  result.push(current.trim());
  return result;
}

/**
 * Parsea fecha desde string o número serial de Excel hacia ISO YYYY-MM-DD.
 */
function parseDateValue(
  raw: unknown,
  preferredFormat: DateFormatOption
): { iso: string | null; extractedTime?: string } {
  if (raw === null || raw === undefined) return { iso: null };

  if (raw instanceof Date && !Number.isNaN(raw.getTime())) {
    const iso = `${raw.getFullYear()}-${String(raw.getMonth() + 1).padStart(2, "0")}-${String(raw.getDate()).padStart(2, "0")}`;
    const extractedTime = `${String(raw.getHours()).padStart(2, "0")}:${String(raw.getMinutes()).padStart(2, "0")}:${String(raw.getSeconds()).padStart(2, "0")}`;
    return { iso, extractedTime };
  }

  // Número serial de Excel (ej. 46327 o 46327.3305)
  if (typeof raw === "number" && Number.isFinite(raw) && raw > 20000 && raw < 80000) {
    const parsed = XLSX.SSF.parse_date_code(raw);
    if (parsed && parsed.y && parsed.m && parsed.d) {
      const iso = `${parsed.y}-${String(parsed.m).padStart(2, "0")}-${String(parsed.d).padStart(2, "0")}`;
      const hasTime = raw % 1 > 0.0001;
      const extractedTime = hasTime
        ? `${String(parsed.H).padStart(2, "0")}:${String(parsed.M).padStart(2, "0")}:${String(parsed.S).padStart(2, "0")}`
        : undefined;
      return { iso, extractedTime };
    }
  }

  const str = String(raw).trim();
  if (isNullishValue(str)) return { iso: null };

  // Detectar si viene fecha y hora juntas: "YYYY-MM-DD HH:mm(:ss)" o "DD/MM/YYYY HH:mm(:ss) [a. m./p. m.]"
  let datePart = str;
  let extractedTime: string | undefined;
  const combinedMatch = str.match(
    /^(.+?)\s+(\d{1,2}:\d{2}(?::\d{2})?(?:\s*[ap]\.?\s*m\.?)?)$/i
  );
  if (combinedMatch) {
    datePart = combinedMatch[1].trim();
    extractedTime = combinedMatch[2].trim();
  } else if (str.includes("T") && /^\d{4}-\d{2}-\d{2}T/.test(str)) {
    const [d, t] = str.split("T");
    datePart = d;
    extractedTime = t.replace(/Z$/, "").slice(0, 8);
  }

  // ISO YYYY-MM-DD o YYYY/MM/DD
  let m = datePart.match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})$/);
  if (m) {
    const year = Number(m[1]);
    const month = Number(m[2]);
    const day = Number(m[3]);
    if (isValidCalendarDate(year, month, day)) {
      return {
        iso: `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`,
        extractedTime,
      };
    }
    return { iso: null };
  }

  // DD/MM/YYYY, DD-MM-YYYY o MM/DD/YYYY
  m = datePart.match(/^(\d{1,2})[-/](\d{1,2})[-/](\d{2,4})$/);
  if (m) {
    const p1 = Number(m[1]);
    const p2 = Number(m[2]);
    let year = Number(m[3]);
    if (year < 100) year += 2000;

    let day: number;
    let month: number;

    if (p1 > 12) {
      day = p1;
      month = p2;
    } else if (p2 > 12) {
      month = p1;
      day = p2;
    } else if (preferredFormat === "MM/DD/YYYY") {
      month = p1;
      day = p2;
    } else {
      day = p1;
      month = p2;
    }

    if (isValidCalendarDate(year, month, day)) {
      return {
        iso: `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`,
        extractedTime,
      };
    }
  }

  return { iso: null };
}

function isValidCalendarDate(year: number, month: number, day: number): boolean {
  if (year < 1990 || year > 2100 || month < 1 || month > 12 || day < 1 || day > 31) {
    return false;
  }
  const dt = new Date(year, month - 1, day);
  return dt.getFullYear() === year && dt.getMonth() === month - 1 && dt.getDate() === day;
}

/**
 * Parsea hora desde string o fracción numérica de Excel hacia HH:mm y HH:mm:ss.
 */
function parseTimeValue(raw: unknown): {
  hhmm: string | null;
  hhmmss: string | null;
  minutes: number;
} {
  if (raw === null || raw === undefined) {
    return { hhmm: null, hhmmss: null, minutes: -1 };
  }

  if (raw instanceof Date && !Number.isNaN(raw.getTime())) {
    const h = raw.getHours();
    const m = raw.getMinutes();
    const s = raw.getSeconds();
    return {
      hhmm: `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`,
      hhmmss: `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`,
      minutes: h * 60 + m,
    };
  }

  // Serial fecha+hora de Excel
  if (typeof raw === "number" && Number.isFinite(raw) && raw > 20000 && raw < 80000) {
    const parsed = XLSX.SSF.parse_date_code(raw);
    if (parsed) {
      return {
        hhmm: `${String(parsed.H).padStart(2, "0")}:${String(parsed.M).padStart(2, "0")}`,
        hhmmss: `${String(parsed.H).padStart(2, "0")}:${String(parsed.M).padStart(2, "0")}:${String(parsed.S).padStart(2, "0")}`,
        minutes: parsed.H * 60 + parsed.M,
      };
    }
  }

  // Fracción decimal de Excel (ej. 0.3305 = 07:56)
  if (typeof raw === "number" && Number.isFinite(raw) && raw >= 0 && raw < 1) {
    const totalSeconds = Math.round(raw * 86400);
    const h = Math.floor(totalSeconds / 3600) % 24;
    const m = Math.floor((totalSeconds % 3600) / 60);
    const s = totalSeconds % 60;
    return {
      hhmm: `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`,
      hhmmss: `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`,
      minutes: h * 60 + m,
    };
  }

  const str = String(raw).trim();
  if (isNullishValue(str)) return { hhmm: null, hhmmss: null, minutes: -1 };

  // Si viene con fecha prefijada, extraer la parte de hora
  const timeMatch = str.match(/(\d{1,2}):(\d{2})(?::(\d{2}))?\s*([ap]\.?\s*m\.?)?/i);
  if (!timeMatch) return { hhmm: null, hhmmss: null, minutes: -1 };

  let h = Number(timeMatch[1]);
  const m = Number(timeMatch[2]);
  const s = timeMatch[3] ? Number(timeMatch[3]) : 0;
  const meridiem = timeMatch[4]?.toLowerCase().replace(/[\s.]/g, "");

  if (meridiem === "pm" && h < 12) h += 12;
  if (meridiem === "am" && h === 12) h = 0;

  if (h < 0 || h > 23 || m < 0 || m > 59 || s < 0 || s > 59) {
    return { hhmm: null, hhmmss: null, minutes: -1 };
  }

  return {
    hhmm: `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`,
    hhmmss: `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`,
    minutes: h * 60 + m,
  };
}

/**
 * Detecta las columnas clave de un archivo a partir de sus encabezados.
 */
function detectColumns(headers: string[]) {
  const normalized = headers.map((h) => ({ raw: h, norm: normalizeHeader(h) }));

  const findMatch = (aliases: string[], excludeRaw: Set<string> = new Set()): string | null => {
    const pool = normalized.filter((h) => !excludeRaw.has(h.raw));
    for (const alias of aliases) {
      const exact = pool.find((h) => h.norm === alias);
      if (exact) return exact.raw;
    }
    for (const alias of aliases) {
      const partial = pool.find((h) => h.norm.includes(alias));
      if (partial) return partial.raw;
    }
    return null;
  };

  const used = new Set<string>();

  const documento = findMatch([
    "documento",
    "identificacion",
    "cedula",
    "dni",
    "nro_doc",
    "num_doc",
    "codigo",
    "id_empleado",
    "employee_id",
    "emp_id",
    "badge",
    "id",
  ]);
  if (documento) used.add(documento);

  const nombre = findMatch(
    [
      "nombre_completo",
      "nombre",
      "empleado",
      "persona",
      "colaborador",
      "trabajador",
      "full_name",
      "name",
      "usuario",
    ],
    used
  );
  if (nombre) used.add(nombre);

  const fecha = findMatch(
    [
      "fecha_y_hora",
      "fechahora",
      "fecha_y_hora_marcacion",
      "fecha_hora",
      "fecha_marcacion",
      "datetime",
      "timestamp",
      "fecha",
      "date",
      "dia",
    ],
    used
  );
  if (fecha) used.add(fecha);

  const hora = findMatch(
    [
      "hora_marcacion",
      "hora",
      "time",
      "hour",
      "marcacion",
    ],
    used
  );
  if (hora) used.add(hora);

  const tipoMovimiento = findMatch(
    [
      "entrada_y_salida",
      "entrada_salida",
      "entrada_o_salida",
      "ingreso_y_salida",
      "ingreso_salida",
      "tipo_movimiento",
      "tipo_de_movimiento",
      "movimiento",
      "tipo",
      "evento",
      "sentido",
      "in_out",
      "e_s",
      "es",
      "entrada",
      "salida",
      "dispositivo",
      "puerta",
    ],
    used
  );

  const isCombinedDateTime = Boolean(fecha && !hora);

  return { documento, nombre, fecha, hora, tipoMovimiento, isCombinedDateTime };
}

export interface ParsedRawTable {
  fileName: string;
  fileSizeBytes: number;
  fileType: "TXT" | "CSV" | "XLSX" | "XLS" | "EJEMPLO";
  detectedDelimiter?: string;
  headers: string[];
  rows: Record<string, unknown>[];
}

/**
 * Lee un archivo cargado (TXT, CSV, XLSX, XLS) y lo transforma en una tabla cruda uniforme.
 */
export async function parseUploadedFile(file: File): Promise<ParsedRawTable> {
  const ext = file.name.split(".").pop()?.toLowerCase() ?? "";
  const buffer = await file.arrayBuffer();

  if (ext === "xlsx" || ext === "xls") {
    const workbook = XLSX.read(buffer, { type: "array" });
    const firstSheetName = workbook.SheetNames[0];
    if (!firstSheetName) {
      throw new Error("El archivo de Excel no contiene hojas con datos.");
    }
    const sheet = workbook.Sheets[firstSheetName];
    const matrix = XLSX.utils.sheet_to_json<unknown[]>(sheet, {
      header: 1,
      defval: "",
      blankrows: true,
    });

    const nonEmptyHeaderIdx = matrix.findIndex(
      (row) => Array.isArray(row) && row.some((c) => !isNullishValue(c))
    );
    if (nonEmptyHeaderIdx === -1) {
      throw new Error("La hoja seleccionada está completamente vacía.");
    }

    const headerRow = (matrix[nonEmptyHeaderIdx] as unknown[]).map((h, i) =>
      String(h ?? "").trim() || `Columna_${i + 1}`
    );

    const rows: Record<string, unknown>[] = [];
    for (let r = nonEmptyHeaderIdx + 1; r < matrix.length; r++) {
      const line = (matrix[r] as unknown[]) ?? [];
      const obj: Record<string, unknown> = {};
      headerRow.forEach((h, idx) => {
        obj[h] = line[idx] ?? "";
      });
      rows.push(obj);
    }

    return {
      fileName: file.name,
      fileSizeBytes: file.size,
      fileType: ext === "xls" ? "XLS" : "XLSX",
      headers: headerRow,
      rows,
    };
  }

  // TXT o CSV
  const decoder = new TextDecoder("utf-8");
  let text = decoder.decode(buffer);
  // Quitar BOM si existe
  if (text.charCodeAt(0) === 0xfeff) {
    text = text.slice(1);
  }

  const allLines = text.split(/\r?\n/);
  const firstNonEmptyIdx = allLines.findIndex((l) => l.trim().length > 0);
  if (firstNonEmptyIdx === -1) {
    throw new Error("El archivo de texto/CSV está vacío.");
  }

  const delimiter = detectDelimiter(allLines.slice(firstNonEmptyIdx).join("\n"));
  const headers = parseDelimitedLine(allLines[firstNonEmptyIdx], delimiter).map(
    (h, idx) => h || `Columna_${idx + 1}`
  );

  const rows: Record<string, unknown>[] = [];
  for (let i = firstNonEmptyIdx + 1; i < allLines.length; i++) {
    const rawLine = allLines[i];
    if (!rawLine || rawLine.trim().length === 0) {
      // Conservar fila vacía para que el Módulo 2 la registre y limpie explícitamente
      rows.push({});
      continue;
    }
    const cols = parseDelimitedLine(rawLine, delimiter);
    const obj: Record<string, unknown> = {};
    headers.forEach((h, idx) => {
      obj[h] = cols[idx] ?? "";
    });
    rows.push(obj);
  }

  return {
    fileName: file.name,
    fileSizeBytes: file.size,
    fileType: ext === "txt" ? "TXT" : "CSV",
    detectedDelimiter: delimiter === "\t" ? "Tabulador (\\t)" : delimiter,
    headers,
    rows,
  };
}

/**
 * Ejecuta el pipeline completo: Validación -> Limpieza -> Consolidado -> Alertas -> KPIs.
 */
export function processAttendanceDataset(
  rawTable: ParsedRawTable,
  config: AttendanceConfig
): ProcessedDataset {
  const mapping = detectColumns(rawTable.headers);
  const missingColumns: string[] = [];

  if (!mapping.documento) missingColumns.push("Identificación / Documento");
  if (!mapping.nombre) missingColumns.push("Nombre (opcional si existe Documento, recomendado)");
  if (!mapping.fecha) missingColumns.push("Fecha");
  if (!mapping.hora && !mapping.fecha) missingColumns.push("Hora");

  const warnings: string[] = [];
  if (!mapping.documento || !mapping.fecha) {
    warnings.push(
      "No se detectaron todas las columnas mínimas obligatorias (Documento y Fecha y Hora / Fecha). Verifica los encabezados del archivo."
    );
  }

  const cleaningLogs: CleaningLogEntry[] = [];
  const cleaningStats: CleaningStats = {
    originalCount: rawTable.rows.length,
    removedCount: 0,
    validCount: 0,
    emptyRowsRemoved: 0,
    missingIdRemoved: 0,
    missingDateTimeRemoved: 0,
    nullValuesRemoved: 0,
    invalidFormatRemoved: 0,
    exactDuplicatesRemoved: 0,
  };

  let duplicateRowsCount = 0;
  let invalidDateTimeCount = 0;
  const seenExactKeys = new Set<string>();
  const validRecords: ValidPunchRecord[] = [];

  rawTable.rows.forEach((row, index) => {
    const rowNumber = index + 2; // considerando fila 1 de encabezados
    const values = Object.values(row);
    const rawPreview = values
      .slice(0, 5)
      .map((v) => (v === null || v === undefined || String(v).trim() === "" ? "∅" : String(v).trim()))
      .join(" | ");

    // 1. Fila completamente vacía
    if (values.length === 0 || values.every((v) => String(v ?? "").trim() === "")) {
      cleaningStats.emptyRowsRemoved++;
      cleaningStats.removedCount++;
      cleaningLogs.push({
        id: `log-${rowNumber}`,
        rowNumber,
        reasonCode: "FILA_VACIA",
        reasonLabel: "Fila completamente vacía",
        rawPreview: "(Fila en blanco)",
      });
      return;
    }

    const rawDoc = mapping.documento ? row[mapping.documento] : "";
    const rawName = mapping.nombre ? row[mapping.nombre] : "";
    const rawDate = mapping.fecha ? row[mapping.fecha] : "";
    const rawTime = mapping.hora ? row[mapping.hora] : "";
    const rawTipo = mapping.tipoMovimiento ? row[mapping.tipoMovimiento] : "";

    // 2. Registro sin identificación
    if (isNullishValue(rawDoc)) {
      const isExplicitNull =
        rawDoc !== "" &&
        rawDoc !== undefined &&
        rawDoc !== null &&
        NULL_TOKENS.has(String(rawDoc).trim().toLowerCase());
      if (isExplicitNull) {
        cleaningStats.nullValuesRemoved++;
      } else {
        cleaningStats.missingIdRemoved++;
      }
      cleaningStats.removedCount++;
      cleaningLogs.push({
        id: `log-${rowNumber}`,
        rowNumber,
        reasonCode: isExplicitNull ? "DATO_NULO" : "SIN_IDENTIFICACION",
        reasonLabel: isExplicitNull
          ? "Identificación con valor nulo"
          : "Registro sin identificación / documento",
        rawPreview,
      });
      return;
    }

    // 3. Validar fecha
    const dateMissing = isNullishValue(rawDate);
    if (dateMissing) {
      cleaningStats.missingDateTimeRemoved++;
      cleaningStats.removedCount++;
      cleaningLogs.push({
        id: `log-${rowNumber}`,
        rowNumber,
        reasonCode: "SIN_FECHA_HORA",
        reasonLabel: "Registro sin fecha",
        rawPreview,
      });
      return;
    }

    const parsedDate = parseDateValue(rawDate, config.formatoFecha);
    if (!parsedDate.iso) {
      invalidDateTimeCount++;
      cleaningStats.invalidFormatRemoved++;
      cleaningStats.removedCount++;
      cleaningLogs.push({
        id: `log-${rowNumber}`,
        rowNumber,
        reasonCode: "FORMATO_FECHA_INVALIDO",
        reasonLabel: `Formato de fecha inválido (${String(rawDate)})`,
        rawPreview,
      });
      return;
    }

    // 4. Validar hora (de columna Hora o extraída de Fecha combinada)
    const timeCandidate = !isNullishValue(rawTime) ? rawTime : parsedDate.extractedTime;
    if (isNullishValue(timeCandidate)) {
      cleaningStats.missingDateTimeRemoved++;
      cleaningStats.removedCount++;
      cleaningLogs.push({
        id: `log-${rowNumber}`,
        rowNumber,
        reasonCode: "SIN_FECHA_HORA",
        reasonLabel: "Registro sin hora de marcación",
        rawPreview,
      });
      return;
    }

    const parsedTime = parseTimeValue(timeCandidate);
    if (!parsedTime.hhmm || !parsedTime.hhmmss || parsedTime.minutes < 0) {
      invalidDateTimeCount++;
      cleaningStats.invalidFormatRemoved++;
      cleaningStats.removedCount++;
      cleaningLogs.push({
        id: `log-${rowNumber}`,
        rowNumber,
        reasonCode: "FORMATO_HORA_INVALIDO",
        reasonLabel: `Formato de hora inválido (${String(timeCandidate)})`,
        rawPreview,
      });
      return;
    }

    // 5. Verificar duplicado exacto (mismo documento + fecha + hora completa)
    const docClean = String(rawDoc).trim();
    const nameClean = !isNullishValue(rawName) ? String(rawName).trim() : `Colaborador ${docClean}`;
    const tipoClean = !isNullishValue(rawTipo) ? String(rawTipo).trim() : "Marcación";

    const exactKey = `${docClean}__${parsedDate.iso}__${parsedTime.hhmmss}`;
    if (seenExactKeys.has(exactKey)) {
      duplicateRowsCount++;
      cleaningStats.exactDuplicatesRemoved++;
      cleaningStats.removedCount++;
      cleaningLogs.push({
        id: `log-${rowNumber}`,
        rowNumber,
        reasonCode: "DUPLICADO_EXACTO",
        reasonLabel: "Registro duplicado exacto (misma persona, fecha y segundo)",
        rawPreview,
      });
      return;
    }
    seenExactKeys.add(exactKey);

    validRecords.push({
      id: `rec-${rowNumber}`,
      rowNumber,
      documento: docClean,
      nombre: nameClean,
      fechaIso: parsedDate.iso,
      fechaDisplay: formatDateByConfig(parsedDate.iso, config.formatoFecha),
      hora: parsedTime.hhmm,
      horaCompleta: parsedTime.hhmmss,
      minutosDelDia: parsedTime.minutes,
      tipoMovimiento: tipoClean,
    });
  });

  cleaningStats.validCount = validRecords.length;

  // Ordenar registros válidos cronológicamente
  validRecords.sort((a, b) => {
    if (a.fechaIso !== b.fechaIso) return a.fechaIso.localeCompare(b.fechaIso);
    if (a.minutosDelDia !== b.minutosDelDia) return a.minutosDelDia - b.minutosDelDia;
    return a.documento.localeCompare(b.documento);
  });

  // Módulo 4 & 5: Agrupar por persona + día -> primer registro ingreso, último registro salida
  const groupMap = new Map<string, ValidPunchRecord[]>();
  const employeeNameMap = new Map<string, string>();

  for (const rec of validRecords) {
    if (!employeeNameMap.has(rec.documento) || rec.nombre !== `Colaborador ${rec.documento}`) {
      employeeNameMap.set(rec.documento, rec.nombre);
    }
    const key = `${rec.documento}__${rec.fechaIso}`;
    const list = groupMap.get(key);
    if (list) {
      list.push(rec);
    } else {
      groupMap.set(key, [rec]);
    }
  }

  const officialInMin = timeToMinutes(config.horaOficialIngreso);
  const officialOutMin = timeToMinutes(config.horaOficialSalida);
  const lateThreshold = officialInMin + config.toleranciaLlegadaMin;
  const earlyThreshold = officialOutMin - config.toleranciaSalidaMin;
  const midpointMin = Math.round((officialInMin + officialOutMin) / 2);

  const consolidatedDaily: DailyConsolidatedRecord[] = [];
  const alerts: SmartAlert[] = [];

  for (const [, punches] of groupMap.entries()) {
    punches.sort((a, b) => a.minutosDelDia - b.minutosDelDia);
    const first = punches[0];
    const last = punches[punches.length - 1];
    const nombre = employeeNameMap.get(first.documento) ?? first.nombre;

    // Detectar duplicidades consecutivas dentro del mismo día (ej. <= umbralDuplicidadMin)
    let tieneDuplicidad = false;
    for (let i = 1; i < punches.length; i++) {
      const diff = punches[i].minutosDelDia - punches[i - 1].minutosDelDia;
      if (diff <= config.umbralDuplicidadMin) {
        tieneDuplicidad = true;
        alerts.push({
          id: `dup-${first.documento}-${first.fechaIso}-${i}`,
          categoria: "DUPLICIDAD",
          categoriaLabel: "Duplicidad consecutiva",
          severidad: "baja",
          documento: first.documento,
          nombre,
          fechaIso: first.fechaIso,
          fechaDisplay: first.fechaDisplay,
          horaReferencia: `${punches[i - 1].hora} → ${punches[i].hora}`,
          detalle: `Marcaciones consecutivas separadas por ${diff} min (umbral ≤ ${config.umbralDuplicidadMin} min).`,
          minutosDesviacion: diff,
        });
      }
    }

    // Regla de marcación única (incompleto)
    const isSinglePunch = punches.length === 1;
    let horaIngreso: string | null = first.hora;
    let horaSalida: string | null = last.hora;
    let ingresoMin: number | null = first.minutosDelDia;
    let salidaMin: number | null = last.minutosDelDia;
    let tipoIncompleto: "Sin salida" | "Sin ingreso" | null = null;

    if (isSinglePunch) {
      const tipoLower = first.tipoMovimiento.trim().toLowerCase();
      const isExplicitExit =
        tipoLower.includes("salida") ||
        tipoLower.includes("out") ||
        tipoLower === "s" ||
        tipoLower === "0";
      const isExplicitEntry =
        tipoLower.includes("entrada") ||
        tipoLower.includes("ingreso") ||
        tipoLower === "in" ||
        tipoLower === "e" ||
        tipoLower === "1";
      const looksLikeExit =
        isExplicitExit || (!isExplicitEntry && first.minutosDelDia >= midpointMin + 90);

      if (looksLikeExit) {
        horaIngreso = null;
        ingresoMin = null;
        horaSalida = first.hora;
        salidaMin = first.minutosDelDia;
        tipoIncompleto = "Sin ingreso";
      } else {
        horaIngreso = first.hora;
        ingresoMin = first.minutosDelDia;
        horaSalida = null;
        salidaMin = null;
        tipoIncompleto = "Sin salida";
      }

      alerts.push({
        id: `inc-${first.documento}-${first.fechaIso}`,
        categoria: "INCOMPLETO",
        categoriaLabel: tipoIncompleto,
        severidad: "alta",
        documento: first.documento,
        nombre,
        fechaIso: first.fechaIso,
        fechaDisplay: first.fechaDisplay,
        horaReferencia: first.hora,
        detalle:
          tipoIncompleto === "Sin salida"
            ? `Solo registró marcación a las ${first.hora}; falta marcación de salida.`
            : `Solo registró marcación de salida a las ${first.hora}; falta marcación de ingreso.`,
      });
    }

    const horasLaboradasMin =
      ingresoMin !== null && salidaMin !== null && salidaMin >= ingresoMin
        ? salidaMin - ingresoMin
        : null;

    const esTardanza = ingresoMin !== null && ingresoMin > lateThreshold;
    const minutosTardanza = esTardanza && ingresoMin !== null ? ingresoMin - officialInMin : 0;

    const cumpleJornada8h = horasLaboradasMin !== null && horasLaboradasMin >= 480;
    const esSalidaAnticipada =
      salidaMin !== null && salidaMin < earlyThreshold && !cumpleJornada8h;
    const minutosSalidaAnticipada =
      esSalidaAnticipada && salidaMin !== null ? officialOutMin - salidaMin : 0;

    if (esTardanza && horaIngreso) {
      alerts.push({
        id: `late-${first.documento}-${first.fechaIso}`,
        categoria: "TARDANZA",
        categoriaLabel: "Ingreso tardío",
        severidad: minutosTardanza >= 30 ? "alta" : "media",
        documento: first.documento,
        nombre,
        fechaIso: first.fechaIso,
        fechaDisplay: first.fechaDisplay,
        horaReferencia: horaIngreso,
        detalle: `Ingresó a las ${horaIngreso} (+${minutosTardanza} min respecto a las ${config.horaOficialIngreso}).`,
        minutosDesviacion: minutosTardanza,
      });
    }

    if (esSalidaAnticipada && horaSalida) {
      alerts.push({
        id: `early-${first.documento}-${first.fechaIso}`,
        categoria: "SALIDA_ANTICIPADA",
        categoriaLabel: "Salida anticipada",
        severidad: minutosSalidaAnticipada >= 30 ? "alta" : "media",
        documento: first.documento,
        nombre,
        fechaIso: first.fechaIso,
        fechaDisplay: first.fechaDisplay,
        horaReferencia: horaSalida,
        detalle: `Salió a las ${horaSalida} (-${minutosSalidaAnticipada} min antes de las ${config.horaOficialSalida}).`,
        minutosDesviacion: minutosSalidaAnticipada,
      });
    }

    let estado: DailyStatus = "A tiempo";
    if (tipoIncompleto === "Sin salida") {
      estado = "Sin salida";
    } else if (tipoIncompleto === "Sin ingreso") {
      estado = "Sin ingreso";
    } else if (esTardanza && esSalidaAnticipada) {
      estado = "Tardanza y salida anticipada";
    } else if (esTardanza) {
      estado = "Ingreso tardío";
    } else if (esSalidaAnticipada) {
      estado = "Salida anticipada";
    }

    consolidatedDaily.push({
      id: `day-${first.documento}-${first.fechaIso}`,
      documento: first.documento,
      nombre,
      fechaIso: first.fechaIso,
      fechaDisplay: first.fechaDisplay,
      horaIngreso,
      horaSalida,
      ingresoMin,
      salidaMin,
      horasLaboradasMin,
      horasLaboradasTexto: formatDuration(horasLaboradasMin),
      totalMarcaciones: punches.length,
      esTardanza,
      minutosTardanza,
      esSalidaAnticipada,
      minutosSalidaAnticipada,
      esIncompleto: isSinglePunch,
      tipoIncompleto,
      tieneDuplicidad,
      estado,
    });
  }

  consolidatedDaily.sort((a, b) => {
    if (a.fechaIso !== b.fechaIso) return b.fechaIso.localeCompare(a.fechaIso);
    return a.nombre.localeCompare(b.nombre);
  });

  alerts.sort((a, b) => {
    if (a.fechaIso !== b.fechaIso) return b.fechaIso.localeCompare(a.fechaIso);
    return a.nombre.localeCompare(b.nombre);
  });

  // Resumen por colaborador
  const empMap = new Map<string, DailyConsolidatedRecord[]>();
  for (const row of consolidatedDaily) {
    const arr = empMap.get(row.documento);
    if (arr) arr.push(row);
    else empMap.set(row.documento, [row]);
  }

  const employeeSummaries: EmployeeSummary[] = [];
  for (const [doc, rows] of empMap.entries()) {
    const ins = rows.map((r) => r.ingresoMin).filter((v): v is number => v !== null);
    const outs = rows.map((r) => r.salidaMin).filter((v): v is number => v !== null);
    const totalHoursMin = rows.reduce((sum, r) => sum + (r.horasLaboradasMin ?? 0), 0);
    const totalMarcaciones = rows.reduce((sum, r) => sum + r.totalMarcaciones, 0);
    const diasIncompletos = rows.filter((r) => r.esIncompleto).length;
    const tardanzas = rows.filter((r) => r.esTardanza).length;
    const salidasAnticipadas = rows.filter((r) => r.esSalidaAnticipada).length;
    const duplicidades = rows.filter((r) => r.tieneDuplicidad).length;

    const avgIn = ins.length > 0 ? Math.round(ins.reduce((a, b) => a + b, 0) / ins.length) : null;
    const avgOut =
      outs.length > 0 ? Math.round(outs.reduce((a, b) => a + b, 0) / outs.length) : null;
    const tasaPuntualidad =
      rows.length > 0
        ? Math.round(((rows.length - tardanzas) / rows.length) * 1000) / 10
        : 100;

    employeeSummaries.push({
      documento: doc,
      nombre: rows[0].nombre,
      diasTrabajados: rows.length,
      diasCompletos: rows.length - diasIncompletos,
      diasIncompletos,
      totalMarcaciones,
      horasLaboradasMin: totalHoursMin,
      horasLaboradasTexto: formatDuration(totalHoursMin),
      promedioIngreso: minutesToHHMM(avgIn),
      promedioSalida: minutesToHHMM(avgOut),
      promedioIngresoMin: avgIn,
      promedioSalidaMin: avgOut,
      tardanzas,
      salidasAnticipadas,
      duplicidades,
      tasaPuntualidad,
    });
  }

  employeeSummaries.sort((a, b) => b.horasLaboradasMin - a.horasLaboradasMin);

  // Serie diaria para gráficos (Módulo 6)
  const dayMap = new Map<string, DailyConsolidatedRecord[]>();
  for (const row of consolidatedDaily) {
    const arr = dayMap.get(row.fechaIso);
    if (arr) arr.push(row);
    else dayMap.set(row.fechaIso, [row]);
  }

  const totalEmpleados = employeeSummaries.length;
  const dailyChartSeries: DailyChartPoint[] = Array.from(dayMap.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([fechaIso, rows]) => {
      const ingresos = rows.filter((r) => r.horaIngreso !== null).length;
      const salidas = rows.filter((r) => r.horaSalida !== null).length;
      const incompletos = rows.filter((r) => r.esIncompleto).length;
      const tardanzas = rows.filter((r) => r.esTardanza).length;
      const horasTotales =
        Math.round((rows.reduce((s, r) => s + (r.horasLaboradasMin ?? 0), 0) / 60) * 10) / 10;
      const asistenciaPct =
        totalEmpleados > 0 ? Math.round((rows.length / totalEmpleados) * 1000) / 10 : 0;

      return {
        fechaIso,
        fechaDisplay: formatDateByConfig(fechaIso, config.formatoFecha),
        fechaCorta: formatShortDate(fechaIso),
        ingresos,
        salidas,
        incompletos,
        tardanzas,
        horasTotales,
        asistenciaPct,
      };
    });

  // KPIs Ejecutivos
  const allIns = consolidatedDaily
    .map((r) => r.ingresoMin)
    .filter((v): v is number => v !== null);
  const allOuts = consolidatedDaily
    .map((r) => r.salidaMin)
    .filter((v): v is number => v !== null);
  const avgInGlobal =
    allIns.length > 0 ? Math.round(allIns.reduce((a, b) => a + b, 0) / allIns.length) : null;
  const avgOutGlobal =
    allOuts.length > 0 ? Math.round(allOuts.reduce((a, b) => a + b, 0) / allOuts.length) : null;

  const totalHorasGlobalMin = consolidatedDaily.reduce(
    (sum, r) => sum + (r.horasLaboradasMin ?? 0),
    0
  );
  const totalTardanzasGlobal = consolidatedDaily.filter((r) => r.esTardanza).length;
  const tasaPuntualidadGlobal =
    consolidatedDaily.length > 0
      ? Math.round(((consolidatedDaily.length - totalTardanzasGlobal) / consolidatedDaily.length) * 1000) / 10
      : 100;

  const sortedDates = dailyChartSeries.map((d) => d.fechaDisplay);
  const kpis: ExecutiveKpis = {
    totalEmpleados,
    totalRegistrosProcesados: validRecords.length,
    totalDiasTrabajados: consolidatedDaily.length,
    promedioIngreso: minutesToHHMM(avgInGlobal),
    promedioSalida: minutesToHHMM(avgOutGlobal),
    personasConIncompletos: employeeSummaries.filter((e) => e.diasIncompletos > 0).length,
    totalHorasLaboradasTexto: formatDuration(totalHorasGlobalMin),
    tasaPuntualidadGlobal,
    rangoFechas: {
      inicio: sortedDates[0] ?? "--",
      fin: sortedDates[sortedDates.length - 1] ?? "--",
    },
  };

  const validation: RawFileValidation = {
    fileName: rawTable.fileName,
    fileSizeBytes: rawTable.fileSizeBytes,
    fileType: rawTable.fileType,
    detectedDelimiter: rawTable.detectedDelimiter,
    headersOriginal: rawTable.headers,
    columnMapping: mapping,
    missingColumns,
    duplicateRowsCount,
    invalidDateTimeCount,
    isValidStructure: Boolean(mapping.documento && mapping.fecha),
    warnings,
  };

  return {
    validation,
    cleaningStats,
    cleaningLogs,
    validRecords,
    consolidatedDaily,
    employeeSummaries,
    alerts,
    dailyChartSeries,
    kpis,
  };
}
