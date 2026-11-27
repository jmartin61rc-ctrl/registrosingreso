/**
 * Generadores de conjuntos de datos de ejemplo realistas para pruebas y demostración inmediata,
 * más descarga de plantillas en formatos CSV, TXT y XLSX.
 */
import * as XLSX from "xlsx";
import type { ParsedRawTable } from "./attendanceEngine";

interface EmployeeProfile {
  documento: string;
  nombre: string;
  tendenciaMin: number; // desviación habitual respecto a 07:55
  salidaDesvMin: number; // desviación habitual respecto a 17:05
}

const EMPLOYEES: EmployeeProfile[] = [
  { documento: "1014289101", nombre: "Juan Carlos Pérez", tendenciaMin: -5, salidaDesvMin: 8 },
  { documento: "1020456712", nombre: "María Fernanda Gómez", tendenciaMin: -10, salidaDesvMin: 12 },
  { documento: "79845123", nombre: "Carlos Andrés Rodríguez", tendenciaMin: 14, salidaDesvMin: -6 },
  { documento: "1032487654", nombre: "Laura Valentina Martínez", tendenciaMin: -3, salidaDesvMin: 22 },
  { documento: "80192837", nombre: "Diego Armando Torres", tendenciaMin: 22, salidaDesvMin: -15 },
  { documento: "1018432900", nombre: "Ana Sofía Herrera", tendenciaMin: -8, salidaDesvMin: 5 },
  { documento: "1026589114", nombre: "Julián Esteban Castro", tendenciaMin: 2, salidaDesvMin: 35 },
  { documento: "52987412", nombre: "Claudia Patricia Vargas", tendenciaMin: -12, salidaDesvMin: 4 },
  { documento: "1015983421", nombre: "Sebastián Morales Ruiz", tendenciaMin: 18, salidaDesvMin: -18 },
  { documento: "1030645129", nombre: "Camila Andrea Rojas", tendenciaMin: -4, salidaDesvMin: 15 },
  { documento: "79541289", nombre: "Luis Felipe Mendoza", tendenciaMin: 4, salidaDesvMin: 42 },
  { documento: "1022398451", nombre: "Daniela Carolina Silva", tendenciaMin: -6, salidaDesvMin: 2 },
  { documento: "1019004512", nombre: "Andrés Mauricio López", tendenciaMin: 28, salidaDesvMin: -25 },
  { documento: "52418963", nombre: "Paula Andrea Jiménez", tendenciaMin: -9, salidaDesvMin: 18 },
  { documento: "1013672340", nombre: "Mateo Alejandro Ramírez", tendenciaMin: 1, salidaDesvMin: 10 },
  { documento: "1024789012", nombre: "Valentina Ospina Díaz", tendenciaMin: -2, salidaDesvMin: 28 },
  { documento: "80765432", nombre: "Ricardo Javier Peña", tendenciaMin: 9, salidaDesvMin: -8 },
  { documento: "1031129876", nombre: "Natalia Sofía Navarro", tendenciaMin: -11, salidaDesvMin: 6 },
];

const BUSINESS_DATES = [
  "02/11/2026",
  "03/11/2026",
  "04/11/2026",
  "05/11/2026",
  "06/11/2026",
  "09/11/2026",
  "10/11/2026",
  "11/11/2026",
  "12/11/2026",
  "13/11/2026",
  "16/11/2026",
  "17/11/2026",
];

function minToTime(min: number, sec = 0): string {
  const clamped = Math.max(0, Math.min(1439, Math.round(min)));
  const h = Math.floor(clamped / 60);
  const m = clamped % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:${String(sec).padStart(2, "0")}`;
}

function pseudoRandom(seed: number): number {
  const x = Math.sin(seed * 9301 + 49297) * 233280;
  return x - Math.floor(x);
}

/**
 * Genera el conjunto de datos de ejemplo principal (~440 filas con casos reales de limpieza y alertas).
 */
export function buildSampleRawTable(): ParsedRawTable {
  const headers = ["Documento", "Nombre", "Fecha", "Hora", "Tipo_Movimiento"];
  const rows: Record<string, unknown>[] = [];
  let seed = 17;

  BUSINESS_DATES.forEach((fecha, dayIdx) => {
    EMPLOYEES.forEach((emp, empIdx) => {
      seed++;
      const r = pseudoRandom(seed);

      // Simular menor asistencia los viernes / días específicos (ej. día 4 y día 9)
      if ((dayIdx === 4 || dayIdx === 9) && r < 0.22) {
        return; // Ausencia ese día
      }
      if (r < 0.05) {
        return; // Ausencia puntual
      }

      const jitterIn = Math.round((pseudoRandom(seed + 101) - 0.5) * 14);
      const jitterOut = Math.round((pseudoRandom(seed + 202) - 0.5) * 18);

      const inMin = 7 * 60 + 55 + emp.tendenciaMin + jitterIn;
      const outMin = 17 * 60 + 5 + emp.salidaDesvMin + jitterOut;

      // Marcación de ingreso
      rows.push({
        Documento: emp.documento,
        Nombre: emp.nombre,
        Fecha: fecha,
        Hora: minToTime(inMin, (seed * 7) % 59),
        Tipo_Movimiento: "Ingreso",
      });

      // Duplicidad consecutiva biométrica intencional en ~6% de casos
      if (r > 0.91) {
        rows.push({
          Documento: emp.documento,
          Nombre: emp.nombre,
          Fecha: fecha,
          Hora: minToTime(inMin + 2, 14),
          Tipo_Movimiento: "Ingreso",
        });
      }

      // Marcación intermedia de almuerzo en ~40% de registros
      if (r > 0.35 && r < 0.78) {
        rows.push({
          Documento: emp.documento,
          Nombre: emp.nombre,
          Fecha: fecha,
          Hora: minToTime(12 * 60 + 30 + (empIdx % 15), 10),
          Tipo_Movimiento: "Salida Almuerzo",
        });
        rows.push({
          Documento: emp.documento,
          Nombre: emp.nombre,
          Fecha: fecha,
          Hora: minToTime(13 * 60 + 25 + (empIdx % 12), 42),
          Tipo_Movimiento: "Regreso Almuerzo",
        });
      }

      // Marcación incompleta intencional (sin salida o sin ingreso)
      if ((empIdx === 4 && dayIdx === 3) || (empIdx === 12 && dayIdx === 7) || (empIdx === 8 && dayIdx === 10)) {
        // Solo queda una marcación (sin salida)
        return;
      }

      if (empIdx === 2 && dayIdx === 8) {
        // Caso sin ingreso: reemplazamos la de ingreso previa removiendo y dejando solo salida
        rows.pop();
        rows.push({
          Documento: emp.documento,
          Nombre: emp.nombre,
          Fecha: fecha,
          Hora: minToTime(outMin, 19),
          Tipo_Movimiento: "Salida",
        });
        return;
      }

      // Marcación de salida
      rows.push({
        Documento: emp.documento,
        Nombre: emp.nombre,
        Fecha: fecha,
        Hora: minToTime(outMin, (seed * 13) % 59),
        Tipo_Movimiento: "Salida",
      });
    });
  });

  // Insertar registros sucios/inconsistentes realistas para validar Módulo 2 (Limpieza de Datos)
  const dirtyRows: Array<{ index: number; row: Record<string, unknown> }> = [
    { index: 4, row: {} }, // Fila vacía
    { index: 12, row: { Documento: "", Nombre: "Sin Documento", Fecha: "02/11/2026", Hora: "08:02:00", Tipo_Movimiento: "Ingreso" } },
    { index: 25, row: { Documento: "null", Nombre: "Registro Nulo", Fecha: "03/11/2026", Hora: "07:58:00", Tipo_Movimiento: "Ingreso" } },
    { index: 38, row: { Documento: "1014289101", Nombre: "Juan Carlos Pérez", Fecha: "", Hora: "08:05:00", Tipo_Movimiento: "Ingreso" } },
    { index: 51, row: { Documento: "1020456712", Nombre: "María Fernanda Gómez", Fecha: "31/02/2026", Hora: "08:00:00", Tipo_Movimiento: "Ingreso" } },
    { index: 67, row: { Documento: "79845123", Nombre: "Carlos Andrés Rodríguez", Fecha: "04/11/2026", Hora: "25:99", Tipo_Movimiento: "Salida" } },
    { index: 88, row: { Documento: "1032487654", Nombre: "Laura Valentina Martínez", Fecha: "05/11/2026", Hora: "N/A", Tipo_Movimiento: "Salida" } },
    { index: 110, row: { Documento: "", Nombre: "", Fecha: "", Hora: "", Tipo_Movimiento: "" } },
    { index: 145, row: { ...rows[10] } }, // Duplicado exacto
    { index: 190, row: { ...rows[22] } }, // Duplicado exacto
  ];

  dirtyRows.reverse().forEach(({ index, row }) => {
    rows.splice(Math.min(index, rows.length), 0, row);
  });

  return {
    fileName: "marcaciones_biometrico_nov_2026.csv",
    fileSizeBytes: rows.length * 64,
    fileType: "EJEMPLO",
    detectedDelimiter: ",",
    headers,
    rows,
  };
}

/**
 * Genera un volumen alto de 3,000+ marcaciones para validar rendimiento en tiempo real.
 */
export function buildStressTestRawTable(targetRows = 3200): ParsedRawTable {
  const headers = ["Documento", "Nombre", "Fecha", "Hora", "Tipo_Movimiento"];
  const rows: Record<string, unknown>[] = [];
  const totalStaff = 85;
  const totalDays = 20;

  for (let d = 1; d <= totalDays; d++) {
    const fecha = `${String(d).padStart(2, "0")}/11/2026`;
    for (let e = 1; e <= totalStaff; e++) {
      if (rows.length >= targetRows) break;
      const doc = String(10001000 + e);
      const nombre = `Colaborador Operativo ${String(e).padStart(2, "0")}`;
      const r = pseudoRandom(d * 100 + e);

      const inMin = 7 * 60 + 48 + Math.round(r * 35);
      const outMin = 16 * 60 + 50 + Math.round(pseudoRandom(e * 33 + d) * 35);

      rows.push({
        Documento: doc,
        Nombre: nombre,
        Fecha: fecha,
        Hora: minToTime(inMin, (e * 5) % 59),
        Tipo_Movimiento: "Ingreso",
      });

      if (r > 0.04) {
        rows.push({
          Documento: doc,
          Nombre: nombre,
          Fecha: fecha,
          Hora: minToTime(outMin, (d * 7) % 59),
          Tipo_Movimiento: "Salida",
        });
      }
    }
  }

  // Añadir 25 filas con anomalías para limpieza
  for (let k = 0; k < 25; k++) {
    rows.push(
      k % 2 === 0
        ? {}
        : { Documento: "", Nombre: "Sin ID", Fecha: "10/11/2026", Hora: "08:00:00", Tipo_Movimiento: "Ingreso" }
    );
  }

  return {
    fileName: `lote_masivo_${rows.length}_registros.csv`,
    fileSizeBytes: rows.length * 62,
    fileType: "EJEMPLO",
    detectedDelimiter: ",",
    headers,
    rows,
  };
}

/**
 * Descarga un archivo de ejemplo real en CSV, TXT o XLSX para probar la carga desde disco.
 */
export function downloadSampleTemplate(format: "csv" | "txt" | "xlsx") {
  const sample = buildSampleRawTable();

  if (format === "xlsx") {
    const ws = XLSX.utils.json_to_sheet(sample.rows, { header: sample.headers });
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Marcaciones");
    XLSX.writeFile(wb, "plantilla_marcaciones_ejemplo.xlsx");
    return;
  }

  const sep = format === "txt" ? ";" : ",";
  const lines = [sample.headers.join(sep)];
  for (const row of sample.rows) {
    const cols = sample.headers.map((h) => {
      const val = String(row[h] ?? "");
      return val.includes(sep) ? `"${val}"` : val;
    });
    lines.push(cols.join(sep));
  }

  const blob = new Blob(["\uFEFF" + lines.join("\n")], {
    type: "text/plain;charset=utf-8",
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `plantilla_marcaciones_ejemplo.${format}`;
  a.click();
  URL.revokeObjectURL(url);
}
