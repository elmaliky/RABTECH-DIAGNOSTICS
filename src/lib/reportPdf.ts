import { jsPDF } from 'jspdf';
import type { LabOrder, SiteSettings } from '../types/models';
import { formatDate } from './api';

export function downloadLabReportPdf(order: LabOrder, settings: SiteSettings): void {
  const doc = new jsPDF({ unit: 'pt', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const margin = 44;
  let y = 48;

  // Header bar
  doc.setFillColor(11, 37, 69); // #0B2545
  doc.rect(0, 0, pageWidth, 88, 'F');

  doc.setFillColor(13, 148, 136); // #0D9488 accent strip
  doc.rect(0, 88, pageWidth, 3, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(17);
  doc.text(settings.businessName.toUpperCase(), margin, 42);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(203, 213, 225);
  doc.text(settings.tagline, margin, 60);
  doc.text(settings.contact.email, margin, 74);

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.text('LABORATORY REPORT', pageWidth - margin, 44, { align: 'right' });
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.text(`Ref: ${order.orderNumber}`, pageWidth - margin, 60, { align: 'right' });
  doc.text(`Status: ${order.status.toUpperCase()}`, pageWidth - margin, 74, { align: 'right' });

  y = 118;

  // Demonstration notice if applicable
  if (order.isDemoRecord) {
    doc.setFillColor(240, 253, 250);
    doc.setDrawColor(153, 246, 228);
    doc.rect(margin, y, pageWidth - margin * 2, 24, 'FD');
    doc.setTextColor(15, 118, 110);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.text(
      'DEMONSTRATION RECORD — Sample formatted diagnostic report for preview purposes only.',
      margin + 10,
      y + 15
    );
    y += 38;
  }

  // Patient & Specimen grid
  doc.setDrawColor(226, 232, 240);
  doc.setFillColor(248, 250, 252);
  doc.rect(margin, y, pageWidth - margin * 2, 86, 'FD');

  const colLeft = margin + 14;
  const colRight = pageWidth / 2 + 10;

  doc.setFontSize(8);
  doc.setTextColor(100, 116, 139);
  doc.setFont('helvetica', 'bold');
  doc.text('PATIENT INFORMATION', colLeft, y + 18);
  doc.text('SPECIMEN & REPORT DETAILS', colRight, y + 18);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(15, 23, 42);
  doc.text(`Name: ${order.patientName}`, colLeft, y + 36);
  doc.text(`Patient ID: ${order.patientCode}`, colLeft, y + 51);
  doc.text(`Gender / DOB: ${order.patientGender || '—'} / ${order.patientDob || '—'}`, colLeft, y + 66);

  doc.text(`Department: ${order.departmentName}`, colRight, y + 36);
  doc.text(`Specimen: ${order.specimenType} (${order.specimenId})`, colRight, y + 51);
  doc.text(`Collected: ${formatDate(order.collectionDate)}  |  Reported: ${formatDate(order.reportDate)}`, colRight, y + 66);

  y += 110;

  // Results Table Header
  doc.setFillColor(241, 245, 249);
  doc.rect(margin, y, pageWidth - margin * 2, 24, 'F');
  doc.setTextColor(51, 65, 85);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.text('INVESTIGATION', margin + 10, y + 15);
  doc.text('RESULT', margin + 215, y + 15);
  doc.text('UNIT', margin + 290, y + 15);
  doc.text('REFERENCE INTERVAL', margin + 350, y + 15);
  doc.text('FLAG', pageWidth - margin - 10, y + 15, { align: 'right' });

  y += 24;

  // Results rows
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.2);
  for (const item of order.items) {
    if (y > 710) {
      doc.addPage();
      y = 50;
    }
    doc.setTextColor(15, 23, 42);
    doc.setFont('helvetica', 'bold');
    doc.text(item.testName.slice(0, 36), margin + 10, y + 18);
    doc.setFont('helvetica', 'normal');
    doc.text(item.value || 'Pending', margin + 215, y + 18);
    doc.setTextColor(71, 85, 105);
    doc.text(item.unit || '—', margin + 290, y + 18);
    doc.text((item.referenceInterval || '—').slice(0, 26), margin + 350, y + 18);

    const flagUpper = item.flag.toUpperCase();
    if (item.flag === 'high' || item.flag === 'abnormal') {
      doc.setTextColor(185, 28, 28);
    } else if (item.flag === 'low') {
      doc.setTextColor(180, 83, 9);
    } else {
      doc.setTextColor(15, 118, 110);
    }
    doc.setFont('helvetica', 'bold');
    doc.text(flagUpper, pageWidth - margin - 10, y + 18, { align: 'right' });

    y += 26;
    if (item.comment) {
      doc.setFont('helvetica', 'italic');
      doc.setFontSize(8);
      doc.setTextColor(100, 116, 139);
      doc.text(`Note: ${item.comment}`, margin + 14, y + 4);
      y += 14;
      doc.setFontSize(9.2);
    }
    doc.setDrawColor(226, 232, 240);
    doc.line(margin, y, pageWidth - margin, y);
  }

  y += 24;

  // Clinical Comments
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(11, 37, 69);
  doc.text('LABORATORY COMMENTS', margin, y);
  y += 14;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.2);
  doc.setTextColor(51, 65, 85);
  const commentText =
    order.overallComments || 'Please consult your requesting physician for full clinical interpretation.';
  const wrapped = doc.splitTextToSize(commentText, pageWidth - margin * 2);
  doc.text(wrapped, margin, y);
  y += wrapped.length * 14 + 28;

  // Authorisation block
  doc.setDrawColor(203, 213, 225);
  doc.line(margin, y, pageWidth - margin, y);
  y += 20;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(15, 23, 42);
  doc.text(`Authorised By: ${order.authorisedBy || 'Pending Authorisation'}`, margin, y);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(71, 85, 105);
  doc.text(
    `Designation: ${order.authorisedDesignation || '—'}`,
    margin,
    y + 15
  );
  doc.text(`Authorised Date: ${formatDate(order.authorisedAt)}`, margin, y + 30);

  doc.setFont('helvetica', 'bold');
  doc.setTextColor(15, 118, 110);
  const statusLabel = order.status === 'released' ? 'VERIFIED & RELEASED' : order.status.toUpperCase();
  doc.text(statusLabel, pageWidth - margin, y + 10, { align: 'right' });

  // Footer
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(100, 116, 139);
  doc.text(
    `Confidential medical record issued by ${settings.businessName}. ${settings.contact.address}`,
    pageWidth / 2,
    doc.internal.pageSize.getHeight() - 30,
    { align: 'center', maxWidth: pageWidth - margin * 2 }
  );

  doc.save(`${order.orderNumber}-${order.patientCode}.pdf`);
}
