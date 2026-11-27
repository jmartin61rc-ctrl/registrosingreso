/**
 * Módulo 9: Exportación de reportes en Excel (.xlsx), CSV (.csv) y PDF (.pdf).
 * Soporta Reporte Consolidado, Reporte de Inconsistencias y Reporte Estadístico.
 */
import * as XLSX from "xlsx";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import type { AttendanceConfig, ProcessedDataset } from "../types/attendance";

export type ReportType = "consolidado" | "inconsistencias" | "estadistico";
export type ExportFormat = "xlsx" | "csv" | "pdf";

function downloadCsvFile(headers: string[], rows: (string | number)[][], fileName: string) {
  const escapeCell = (cell: string | number) => {
    const str = String(cell ?? "");
    if (str.includes(",") || str.includes('"') || str.includes("\n")) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };
  const csvContent =
    "\uFEFF" +
    [headers.map(escapeCell).join(","), ...rows.map((r) => r.map(escapeCell).join(","))].join(
      "\n"
    );

  const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  link.click();
  URL.revokeObjectURL(url);
}

export function exportAttendanceReport(
  dataset: ProcessedDataset,
  config: AttendanceConfig,
  reportType: ReportType,
  format: ExportFormat
) {
  const dateStamp = new Date().toISOString().slice(0, 10);

  if (reportType === "consolidado") {
    const headers = [
      "Documento",
      "Nombre",
      "Fecha",
      "Ingreso",
      "Salida",
      "Horas Laboradas",
      "Marcaciones",
      "Estado",
    ];
    const rows = dataset.consolidatedDaily.map((r) => [
      r.documento,
      r.nombre,
      r.fechaDisplay,
      r.horaIngreso ?? "Sin registro",
      r.horaSalida ?? "Sin registro",
      r.horasLaboradasTexto,
      r.totalMarcaciones,
      r.estado,
    ]);

    if (format === "csv") {
      downloadCsvFile(headers, rows, `reporte_consolidado_${dateStamp}.csv`);
      return;
    }

    if (format === "xlsx") {
      const ws = XLSX.utils.aoa_to_sheet([headers, ...rows]);
      ws["!cols"] = [
        { wch: 15 },
        { wch: 28 },
        { wch: 14 },
        { wch: 12 },
        { wch: 12 },
        { wch: 16 },
        { wch: 12 },
        { wch: 26 },
      ];
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, "Consolidado Diario");
      XLSX.writeFile(wb, `reporte_consolidado_${dateStamp}.xlsx`);
      return;
    }

    const doc = new jsPDF({ orientation: "landscape" });
    doc.setFontSize(15);
    doc.text("Control de Asistencia Inteligente IA - Reporte Consolidado Diario", 14, 16);
    doc.setFontSize(9);
    doc.setTextColor(90);
    doc.text(
      `Archivo: ${dataset.validation.fileName} | Periodo: ${dataset.kpis.rangoFechas.inicio} a ${dataset.kpis.rangoFechas.fin} | Horario oficial: ${config.horaOficialIngreso} - ${config.horaOficialSalida}`,
      14,
      23
    );

    autoTable(doc, {
      startY: 28,
      head: [headers],
      body: rows,
      styles: { fontSize: 8, cellPadding: 2.5 },
      headStyles: { fillColor: [15, 108, 189], textColor: 255 },
      alternateRowStyles: { fillColor: [248, 250, 252] },
    });
    doc.save(`reporte_consolidado_${dateStamp}.pdf`);
    return;
  }

  if (reportType === "inconsistencias") {
    const headers = [
      "Categoría",
      "Severidad",
      "Documento",
      "Nombre",
      "Fecha",
      "Hora Referencia",
      "Detalle",
    ];
    const rows = dataset.alerts.map((a) => [
      a.categoriaLabel,
      a.severidad.toUpperCase(),
      a.documento,
      a.nombre,
      a.fechaDisplay,
      a.horaReferencia,
      a.detalle,
    ]);

    if (format === "csv") {
      downloadCsvFile(headers, rows, `reporte_inconsistencias_${dateStamp}.csv`);
      return;
    }

    if (format === "xlsx") {
      const wb = XLSX.utils.book_new();
      const wsAlerts = XLSX.utils.aoa_to_sheet([headers, ...rows]);
      wsAlerts["!cols"] = [
        { wch: 22 },
        { wch: 12 },
        { wch: 15 },
        { wch: 26 },
        { wch: 14 },
        { wch: 16 },
        { wch: 52 },
      ];
      XLSX.utils.book_append_sheet(wb, wsAlerts, "Alertas Operativas");

      const cleanHeaders = ["Fila Original", "Motivo de Limpieza", "Vista Cruda"];
      const cleanRows = dataset.cleaningLogs.map((l) => [
        l.rowNumber,
        l.reasonLabel,
        l.rawPreview,
      ]);
      const wsClean = XLSX.utils.aoa_to_sheet([cleanHeaders, ...cleanRows]);
      wsClean["!cols"] = [{ wch: 14 }, { wch: 36 }, { wch: 48 }];
      XLSX.utils.book_append_sheet(wb, wsClean, "Log de Limpieza");

      XLSX.writeFile(wb, `reporte_inconsistencias_${dateStamp}.xlsx`);
      return;
    }

    const doc = new jsPDF({ orientation: "landscape" });
    doc.setFontSize(15);
    doc.text("Control de Asistencia Inteligente IA - Reporte de Inconsistencias", 14, 16);
    doc.setFontSize(9);
    doc.setTextColor(90);
    doc.text(
      `Alertas detectadas: ${dataset.alerts.length} | Registros eliminados en limpieza: ${dataset.cleaningStats.removedCount} de ${dataset.cleaningStats.originalCount}`,
      14,
      23
    );

    autoTable(doc, {
      startY: 28,
      head: [headers],
      body: rows,
      styles: { fontSize: 8, cellPadding: 2.5 },
      headStyles: { fillColor: [185, 28, 28], textColor: 255 },
      alternateRowStyles: { fillColor: [254, 242, 242] },
    });
    doc.save(`reporte_inconsistencias_${dateStamp}.pdf`);
    return;
  }

  // Reporte Estadístico
  const headers = [
    "Documento",
    "Nombre",
    "Días Trabajados",
    "Días Incompletos",
    "Total Marcaciones",
    "Horas Laboradas",
    "Promedio Ingreso",
    "Promedio Salida",
    "Tardanzas",
    "Salidas Anticipadas",
    "Puntualidad (%)",
  ];
  const rows = dataset.employeeSummaries.map((e) => [
    e.documento,
    e.nombre,
    e.diasTrabajados,
    e.diasIncompletos,
    e.totalMarcaciones,
    e.horasLaboradasTexto,
    e.promedioIngreso,
    e.promedioSalida,
    e.tardanzas,
    e.salidasAnticipadas,
    `${e.tasaPuntualidad}%`,
  ]);

  if (format === "csv") {
    downloadCsvFile(headers, rows, `reporte_estadistico_${dateStamp}.csv`);
    return;
  }

  if (format === "xlsx") {
    const wb = XLSX.utils.book_new();
    const kpiRows = [
      ["Indicador", "Valor"],
      ["Total empleados", dataset.kpis.totalEmpleados],
      ["Total registros procesados", dataset.kpis.totalRegistrosProcesados],
      ["Total días trabajados", dataset.kpis.totalDiasTrabajados],
      ["Total horas laboradas", dataset.kpis.totalHorasLaboradasTexto],
      ["Promedio de ingreso", dataset.kpis.promedioIngreso],
      ["Promedio de salida", dataset.kpis.promedioSalida],
      ["Personas con marcaciones incompletas", dataset.kpis.personasConIncompletos],
      ["Tasa de puntualidad global", `${dataset.kpis.tasaPuntualidadGlobal}%`],
    ];
    const wsKpi = XLSX.utils.aoa_to_sheet(kpiRows);
    wsKpi["!cols"] = [{ wch: 36 }, { wch: 24 }];
    XLSX.utils.book_append_sheet(wb, wsKpi, "KPIs Ejecutivos");

    const wsEmp = XLSX.utils.aoa_to_sheet([headers, ...rows]);
    wsEmp["!cols"] = [
      { wch: 15 },
      { wch: 28 },
      { wch: 14 },
      { wch: 15 },
      { wch: 16 },
      { wch: 16 },
      { wch: 16 },
      { wch: 16 },
      { wch: 12 },
      { wch: 18 },
      { wch: 14 },
    ];
    XLSX.utils.book_append_sheet(wb, wsEmp, "Estadístico por Persona");
    XLSX.writeFile(wb, `reporte_estadistico_${dateStamp}.xlsx`);
    return;
  }

  const doc = new jsPDF({ orientation: "landscape" });
  doc.setFontSize(15);
  doc.text("Control de Asistencia Inteligente IA - Reporte Estadístico", 14, 16);
  doc.setFontSize(9);
  doc.setTextColor(90);
  doc.text(
    `Empleados: ${dataset.kpis.totalEmpleados} | Registros válidos: ${dataset.kpis.totalRegistrosProcesados} | Prom. Ingreso: ${dataset.kpis.promedioIngreso} | Prom. Salida: ${dataset.kpis.promedioSalida} | Puntualidad: ${dataset.kpis.tasaPuntualidadGlobal}%`,
    14,
    23
  );

  autoTable(doc, {
    startY: 28,
    head: [headers],
    body: rows,
    styles: { fontSize: 8, cellPadding: 2.5 },
    headStyles: { fillColor: [15, 23, 42], textColor: 255 },
    alternateRowStyles: { fillColor: [248, 250, 252] },
  });
  doc.save(`reporte_estadistico_${dateStamp}.pdf`);
}
