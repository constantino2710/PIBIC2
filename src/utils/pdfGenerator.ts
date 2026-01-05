import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import { Analysis } from "@/domain/entities/Analysis";
import { Finding } from "@/domain/entities/Finding";
import { RepairPlan } from "@/domain/entities/RepairPlan";
import { Budget } from "@/domain/entities/Budget";

interface ReportData {
  analysis: Analysis;
  findings: Finding[];
  repairPlans: RepairPlan[];
  budget: Budget | null;
  photoFilename: string;
  projectTitle?: string;
}

const categoryLabels: Record<string, string> = {
  corrosao: "Corrosão",
  fissura: "Fissura/Trinca",
  umidade: "Umidade/Infiltração",
  vegetacao: "Vegetação Parasitária",
  bolor: "Bolor/Mofo",
};

const severityLabels: Record<string, string> = {
  leve: "Leve",
  moderada: "Moderada",
  grave: "Grave",
};

const riskLabels: Record<string, string> = {
  baixo: "Baixo",
  medio: "Médio",
  alto: "Alto",
};

const formatCurrency = (value: number | null): string => {
  if (value === null) return "A definir";
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
  }).format(value);
};

export function generateAnalysisPDF(data: ReportData): void {
  const doc = new jsPDF();
  const pageWidth = doc.internal.pageSize.getWidth();
  let yPos = 20;

  // Header
  doc.setFontSize(20);
  doc.setTextColor(41, 128, 185);
  doc.text("Relatório de Análise de Patologias", pageWidth / 2, yPos, { align: "center" });
  
  yPos += 10;
  doc.setFontSize(10);
  doc.setTextColor(100);
  doc.text("PatologiaIA - Sistema de Apoio à Triagem", pageWidth / 2, yPos, { align: "center" });
  
  yPos += 15;
  doc.setDrawColor(200);
  doc.line(14, yPos, pageWidth - 14, yPos);
  yPos += 10;

  // Project/Photo info
  doc.setFontSize(12);
  doc.setTextColor(0);
  doc.text(`Arquivo: ${data.photoFilename}`, 14, yPos);
  yPos += 6;
  doc.setFontSize(10);
  doc.setTextColor(100);
  doc.text(`Data da Análise: ${new Date(data.analysis.createdAt).toLocaleDateString("pt-BR")}`, 14, yPos);
  yPos += 10;

  // Overall Assessment
  doc.setFillColor(240, 240, 240);
  doc.rect(14, yPos, pageWidth - 28, 20, "F");
  yPos += 7;
  doc.setFontSize(11);
  doc.setTextColor(0);
  doc.text("Avaliação Geral:", 20, yPos);
  yPos += 6;
  doc.setFontSize(10);
  doc.text(`Severidade: ${severityLabels[data.analysis.severityOverall || ""] || "N/A"}`, 20, yPos);
  doc.text(`Risco: ${riskLabels[data.analysis.riskOverall || ""] || "N/A"}`, 100, yPos);
  yPos += 15;

  // Professional Warning
  doc.setFillColor(255, 243, 205);
  doc.rect(14, yPos, pageWidth - 28, 20, "F");
  yPos += 7;
  doc.setFontSize(9);
  doc.setTextColor(133, 100, 4);
  doc.text("⚠ IMPORTANTE: Este relatório é apenas orientativo. Contrate um profissional", 20, yPos);
  yPos += 5;
  doc.text("habilitado (engenheiro ou técnico especializado) para executar qualquer reparo.", 20, yPos);
  yPos += 5;
  doc.text("NÃO tente realizar os reparos sozinho.", 20, yPos);
  yPos += 13;

  // Section 1: O que está acontecendo (Summary + Findings)
  doc.setFontSize(14);
  doc.setTextColor(41, 128, 185);
  doc.text("1. O Que Está Acontecendo", 14, yPos);
  yPos += 8;

  // Summary
  if (data.analysis.summary) {
    doc.setFontSize(10);
    doc.setTextColor(60);
    const summaryLines = doc.splitTextToSize(data.analysis.summary, pageWidth - 28);
    doc.text(summaryLines, 14, yPos);
    yPos += summaryLines.length * 5 + 5;
  }

  // Findings table
  if (data.findings.length > 0) {
    const findingsData = data.findings.map((f) => [
      categoryLabels[f.category] || f.category,
      f.subtype || "-",
      severityLabels[f.severity] || f.severity,
      riskLabels[f.risk] || f.risk,
      f.evidences?.join(", ") || "-",
    ]);

    autoTable(doc, {
      startY: yPos,
      head: [["Patologia", "Subtipo", "Severidade", "Risco", "Evidências"]],
      body: findingsData,
      theme: "striped",
      headStyles: { fillColor: [41, 128, 185] },
      styles: { fontSize: 8 },
      margin: { left: 14, right: 14 },
    });

    yPos = (doc as any).lastAutoTable.finalY + 10;
  }

  // Check if we need a new page
  if (yPos > 250) {
    doc.addPage();
    yPos = 20;
  }

  // Section 2: Como Tratar (Repair Plans)
  doc.setFontSize(14);
  doc.setTextColor(41, 128, 185);
  doc.text("2. Como Tratar", 14, yPos);
  yPos += 8;

  // Professional reminder
  doc.setFontSize(9);
  doc.setTextColor(255, 0, 0);
  doc.text("→ Lembre-se: contrate um profissional habilitado para executar os reparos!", 14, yPos);
  yPos += 8;

  if (data.repairPlans.length > 0) {
    data.repairPlans.forEach((plan, index) => {
      if (yPos > 260) {
        doc.addPage();
        yPos = 20;
      }

      doc.setFontSize(11);
      doc.setTextColor(0);
      doc.text(`${index + 1}. ${categoryLabels[plan.categoryRelated] || plan.categoryRelated}`, 14, yPos);
      yPos += 6;
      
      doc.setFontSize(10);
      doc.setTextColor(60);
      doc.text(`Objetivo: ${plan.objective}`, 18, yPos);
      yPos += 6;

      if (plan.steps && plan.steps.length > 0) {
        doc.setFontSize(9);
        doc.text("Etapas (orientativo):", 18, yPos);
        yPos += 5;
        plan.steps.forEach((step, i) => {
          if (yPos > 275) {
            doc.addPage();
            yPos = 20;
          }
          const stepLines = doc.splitTextToSize(`${i + 1}. ${step}`, pageWidth - 40);
          doc.text(stepLines, 22, yPos);
          yPos += stepLines.length * 4 + 2;
        });
      }

      if (plan.whenToCallPro) {
        doc.setTextColor(255, 100, 0);
        const proLines = doc.splitTextToSize(`→ Quando chamar profissional: ${plan.whenToCallPro}`, pageWidth - 40);
        doc.text(proLines, 18, yPos);
        yPos += proLines.length * 4 + 3;
        doc.setTextColor(60);
      }

      yPos += 5;
    });
  } else {
    doc.setFontSize(10);
    doc.setTextColor(100);
    doc.text("Nenhum plano de reparo disponível.", 14, yPos);
    yPos += 10;
  }

  // Section 3: Materials
  if (yPos > 240) {
    doc.addPage();
    yPos = 20;
  }

  doc.setFontSize(14);
  doc.setTextColor(41, 128, 185);
  doc.text("3. Materiais Necessários", 14, yPos);
  yPos += 8;

  const allMaterials = data.repairPlans
    .filter((p) => p.materials && p.materials.length > 0)
    .flatMap((p) => p.materials || []);

  const uniqueMaterials = [...new Set(allMaterials)];

  if (uniqueMaterials.length > 0) {
    doc.setFontSize(10);
    doc.setTextColor(60);
    uniqueMaterials.forEach((material) => {
      if (yPos > 275) {
        doc.addPage();
        yPos = 20;
      }
      doc.text(`• ${material}`, 18, yPos);
      yPos += 5;
    });
  } else {
    doc.setFontSize(10);
    doc.setTextColor(100);
    doc.text("Nenhum material especificado.", 14, yPos);
  }
  yPos += 10;

  // Section 4: Budget (REQUIRED)
  if (yPos > 200) {
    doc.addPage();
    yPos = 20;
  }

  doc.setFontSize(14);
  doc.setTextColor(41, 128, 185);
  doc.text("4. Orçamento Estimado", 14, yPos);
  yPos += 8;

  if (data.budget && data.budget.items.length > 0) {
    // Assumptions
    if (data.budget.assumptions && data.budget.assumptions.length > 0) {
      doc.setFontSize(9);
      doc.setTextColor(100);
      doc.text("Premissas:", 14, yPos);
      yPos += 5;
      data.budget.assumptions.forEach((assumption) => {
        const lines = doc.splitTextToSize(`• ${assumption}`, pageWidth - 40);
        doc.text(lines, 18, yPos);
        yPos += lines.length * 4 + 2;
      });
      yPos += 3;
    }

    // Budget table
    const budgetData = data.budget.items.map((item) => [
      item.description,
      item.unit,
      item.quantityEstimated.toLocaleString("pt-BR"),
      formatCurrency(item.unitPriceBrl),
      formatCurrency(item.subtotalBrl),
    ]);

    autoTable(doc, {
      startY: yPos,
      head: [["Descrição", "Unidade", "Qtd.", "Preço Unit.", "Subtotal"]],
      body: budgetData,
      theme: "striped",
      headStyles: { fillColor: [41, 128, 185] },
      styles: { fontSize: 8 },
      columnStyles: {
        0: { cellWidth: 70 },
        1: { cellWidth: 20, halign: "center" },
        2: { cellWidth: 20, halign: "right" },
        3: { cellWidth: 30, halign: "right" },
        4: { cellWidth: 30, halign: "right" },
      },
      margin: { left: 14, right: 14 },
    });

    yPos = (doc as any).lastAutoTable.finalY + 5;

    // Total
    doc.setFontSize(12);
    doc.setTextColor(0);
    doc.text(`TOTAL ESTIMADO: ${formatCurrency(data.budget.total)}`, pageWidth - 14, yPos, { align: "right" });
    yPos += 10;
  } else {
    doc.setFontSize(10);
    doc.setTextColor(100);
    doc.text("Orçamento não disponível para esta análise.", 14, yPos);
    yPos += 10;
  }

  // Disclaimer
  if (yPos > 260) {
    doc.addPage();
    yPos = 20;
  }

  doc.setFillColor(245, 245, 245);
  doc.rect(14, yPos, pageWidth - 28, 25, "F");
  yPos += 7;
  doc.setFontSize(8);
  doc.setTextColor(100);
  const disclaimer = "* Este relatório é uma análise preliminar gerada por Inteligência Artificial e serve apenas como apoio à triagem. Os valores e recomendações são estimativas e podem variar conforme condições locais, mão de obra e especificações técnicas. SEMPRE consulte um engenheiro ou profissional habilitado para diagnóstico definitivo e execução de reparos. Não substitui laudo técnico profissional.";
  const disclaimerLines = doc.splitTextToSize(disclaimer, pageWidth - 32);
  doc.text(disclaimerLines, 18, yPos);

  // Footer
  const pageCount = doc.internal.pages.length - 1;
  for (let i = 1; i <= pageCount; i++) {
    doc.setPage(i);
    doc.setFontSize(8);
    doc.setTextColor(150);
    doc.text(
      `PatologiaIA - Página ${i} de ${pageCount}`,
      pageWidth / 2,
      doc.internal.pageSize.getHeight() - 10,
      { align: "center" }
    );
  }

  // Save
  const filename = `relatorio-patologia-${data.photoFilename.replace(/\.[^/.]+$/, "")}-${new Date().toISOString().split("T")[0]}.pdf`;
  doc.save(filename);
}
