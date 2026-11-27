/**
 * Generadores de conjuntos de datos de ejemplo realistas con estructura de 4 columnas:
 * "Fecha y Hora", "Entrada y Salida", "Documento", "Nombre", más descarga de plantillas en CSV, TXT y XLSX.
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
 * Genera el conjunto de datos de ejemplo principal con 4 columnas:
 * Fecha y Hora | Entrada y Salida | Documento | Nombre
 */
export function buildSampleRawTable(): ParsedRawTable {
  const headers = ["Fecha y Hora", "Entrada y Salida", "Documento", "Nombre"];
  const rows: Record<string, unknown>[] = [];
  let seed = 17;

  BUSINESS_DATES.forEach((fecha, dayIdx) => {
    EMPLOYEES.forEach((emp, empIdx) => {
      seed++;
      const r = pseudoRandom(seed);

      // Simular menor asistencia en jornadas puntuales
      if ((dayIdx === 4 || dayIdx === 9) && r < 0.22) {
        return;
      }
      if (r < 0.05) {
        return;
      }

      const jitterIn = Math.round((pseudoRandom(seed + 101) - 0.5) * 14);
      const jitterOut = Math.round((pseudoRandom(seed + 202) - 0.5) * 18);

      const inMin = 7 * 60 + 55 + emp.tendenciaMin + jitterIn;
      const outMin = 17 * 60 + 5 + emp.salidaDesvMin + jitterOut;

      // Caso sin ingreso: solo marcación de salida
      if (empIdx === 2 && dayIdx === 8) {
        rows.push({
          "Fecha y Hora": `${fecha} ${minToTime(outMin, 19)}`,
          "Entrada y Salida": "Salida",
          Documento: emp.documento,
          Nombre: emp.nombre,
        });
        return;
      }

      // Primera marcación (Entrada)
      rows.push({
        "Fecha y Hora": `${fecha} ${minToTime(inMin, (seed * 7) % 59)}`,
        "Entrada y Salida": "Entrada",
        Documento: emp.documento,
        Nombre: emp.nombre,
      });

      // Duplicidad consecutiva biométrica intencional en ~6% de casos
      if (r > 0.91) {
        rows.push({
          "Fecha y Hora": `${fecha} ${minToTime(inMin + 2, 14)}`,
          "Entrada y Salida": "Entrada",
          Documento: emp.documento,
          Nombre: emp.nombre,
        });
      }

      // Marcaciones intermedias (salida y regreso de almuerzo) en ~40% de registros
      if (r > 0.35 && r < 0.78) {
        rows.push({
          "Fecha y Hora": `${fecha} ${minToTime(12 * 60 + 30 + (empIdx % 15), 10)}`,
          "Entrada y Salida": "Salida",
          Documento: emp.documento,
          Nombre: emp.nombre,
        });
        rows.push({
          "Fecha y Hora": `${fecha} ${minToTime(13 * 60 + 25 + (empIdx % 12), 42)}`,
          "Entrada y Salida": "Entrada",
          Documento: emp.documento,
          Nombre: emp.nombre,
        });
      }

      // Caso sin salida: solo queda marcación de entrada
      if (
        (empIdx === 4 && dayIdx === 3) ||
        (empIdx === 12 && dayIdx === 7) ||
        (empIdx === 8 && dayIdx === 10)
      ) {
        return;
      }

      // Última marcación (Salida)
      rows.push({
        "Fecha y Hora": `${fecha} ${minToTime(outMin, (seed * 13) % 59)}`,
        "Entrada y Salida": "Salida",
        Documento: emp.documento,
        Nombre: emp.nombre,
      });
    });
  });

  // Insertar registros sucios realistas de 4 columnas para validar Módulo 2 (Limpieza de Datos)
  const dirtyRows: Array<{ index: number; row: Record<string, unknown> }> = [
    { index: 4, row: {} }, // Fila vacía
    {
      index: 12,
      row: {
        "Fecha y Hora": "02/11/2026 08:02:00",
        "Entrada y Salida": "Entrada",
        Documento: "",
        Nombre: "Sin Documento",
      },
    },
    {
      index: 25,
      row: {
        "Fecha y Hora": "03/11/2026 07:58:00",
        "Entrada y Salida": "Entrada",
        Documento: "null",
        Nombre: "Registro Nulo",
      },
    },
    {
      index: 38,
      row: {
        "Fecha y Hora": "",
        "Entrada y Salida": "Entrada",
        Documento: "1014289101",
        Nombre: "Juan Carlos Pérez",
      },
    },
    {
      index: 51,
      row: {
        "Fecha y Hora": "31/02/2026 08:00:00",
        "Entrada y Salida": "Entrada",
        Documento: "1020456712",
        Nombre: "María Fernanda Gómez",
      },
    },
    {
      index: 67,
      row: {
        "Fecha y Hora": "04/11/2026 25:99",
        "Entrada y Salida": "Salida",
        Documento: "79845123",
        Nombre: "Carlos Andrés Rodríguez",
      },
    },
    {
      index: 88,
      row: {
        "Fecha y Hora": "05/11/2026",
        "Entrada y Salida": "Salida",
        Documento: "1032487654",
        Nombre: "Laura Valentina Martínez",
      },
    }, // Sin hora
    {
      index: 110,
      row: { "Fecha y Hora": "", "Entrada y Salida": "", Documento: "", Nombre: "" },
    },
    { index: 145, row: { ...rows[10] } }, // Duplicado exacto
    { index: 190, row: { ...rows[22] } }, // Duplicado exacto
  ];

  dirtyRows.reverse().forEach(({ index, row }) => {
    rows.splice(Math.min(index, rows.length), 0, row);
  });

  return {
    fileName: "marcaciones_4_columnas_nov_2026.csv",
    fileSizeBytes: rows.length * 60,
    fileType: "EJEMPLO",
    detectedDelimiter: ",",
    headers,
    rows,
  };
}

/**
 * Genera un volumen alto de 3,200+ marcaciones con 4 columnas para validar rendimiento.
 */
export function buildStressTestRawTable(targetRows = 3200): ParsedRawTable {
  const headers = ["Fecha y Hora", "Entrada y Salida", "Documento", "Nombre"];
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
        "Fecha y Hora": `${fecha} ${minToTime(inMin, (e * 5) % 59)}`,
        "Entrada y Salida": "Entrada",
        Documento: doc,
        Nombre: nombre,
      });

      if (r > 0.04) {
        rows.push({
          "Fecha y Hora": `${fecha} ${minToTime(outMin, (d * 7) % 59)}`,
          "Entrada y Salida": "Salida",
          Documento: doc,
          Nombre: nombre,
        });
      }
    }
  }

  for (let k = 0; k < 25; k++) {
    rows.push(
      k % 2 === 0
        ? {}
        : {
            "Fecha y Hora": "10/11/2026 08:00:00",
            "Entrada y Salida": "Entrada",
            Documento: "",
            Nombre: "Sin ID",
          }
    );
  }

  return {
    fileName: `lote_masivo_4col_${rows.length}_registros.csv`,
    fileSizeBytes: rows.length * 58,
    fileType: "EJEMPLO",
    detectedDelimiter: ",",
    headers,
    rows,
  };
}

/**
 * Descarga un archivo de ejemplo real de 4 columnas
 * (Fecha y Hora, Entrada y Salida, Documento, Nombre) en CSV, TXT o XLSX.
 */
export function downloadSampleTemplate(format: "csv" | "txt" | "xlsx") {
  const sample = buildSampleRawTable();

  if (format === "xlsx") {
    const ws = XLSX.utils.json_to_sheet(sample.rows, { header: sample.headers });
    ws["!cols"] = [{ wch: 22 }, { wch: 18 }, { wch: 15 }, { wch: 28 }];
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Marcaciones");
    XLSX.writeFile(wb, "plantilla_4_columnas_ejemplo.xlsx");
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
  a.download = `plantilla_4_columnas_ejemplo.${format}`;
  a.click();
  URL.revokeObjectURL(url);
}
