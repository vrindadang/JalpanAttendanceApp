import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { AttendanceRecord } from '../types';
import { format, differenceInMinutes, parse } from 'date-fns';

// Helper to convert 24h string "HH:mm" to "hh:mm a"
const convertToAmPm = (time24: string) => {
  if (!time24 || time24 === '--') return '--';
  const [h, m] = time24.split(':');
  const date = new Date();
  date.setHours(parseInt(h, 10));
  date.setMinutes(parseInt(m, 10));
  return format(date, 'hh:mm a');
};

const calculateDuration = (dateStr: string, start: string, end?: string) => {
  if (!start) return '--';
  if (!end) return 'Active';
  
  try {
    // Parse using reference dateStr to handle crossing dates if needed in future logic
    // For now assuming same day or next day if end < start
    let startDate = parse(`${dateStr} ${start}`, 'yyyy-MM-dd HH:mm', new Date());
    let endDate = parse(`${dateStr} ${end}`, 'yyyy-MM-dd HH:mm', new Date());

    if (isNaN(startDate.getTime()) || isNaN(endDate.getTime())) return '--';

    if (endDate < startDate) {
      // Assume it crosses midnight
      endDate = new Date(endDate.getTime() + 24 * 60 * 60 * 1000);
    }
    
    const diffMins = differenceInMinutes(endDate, startDate);
    const hours = Math.floor(diffMins / 60);
    const mins = diffMins % 60;
    return `${hours}h ${mins}m`;
  } catch (e) {
    return '--';
  }
};

export const generatePDF = (date: string, records: AttendanceRecord[]) => {
  const doc = new jsPDF();
  const pageWidth = doc.internal.pageSize.width;

  // --- 0. Header Content ---
  doc.setFontSize(9);
  doc.setTextColor(100);
  doc.setFont("helvetica", "italic");
  doc.text(
    `With the blessings of H.H. Sant Rajinder Singh Ji Maharaj, Jalpan group, presents the report for ${format(new Date(date), 'dd/MM/yyyy')}`,
    14,
    15
  );

  doc.setFont("helvetica", "bold");
  doc.setFontSize(22);
  doc.setTextColor(37, 99, 235); // Brand Blue
  doc.text("SKRM Jalpan Sewa report", 14, 25);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(12);
  doc.setTextColor(80);
  doc.text("Duty Report Summary", 14, 32);

  // Divider Line
  doc.setLineWidth(0.5);
  doc.setDrawColor(200);
  doc.line(14, 35, pageWidth - 14, 35);

  let currentY = 45;

  // --- 1. Duty Overview Table ---
  doc.setFontSize(11);
  doc.setTextColor(0);
  doc.setFont("helvetica", "bold");
  doc.text("1. Duty Overview", 14, currentY);
  currentY += 5;

  const totalSewadars = new Set(records.map(r => r.sewadarId)).size;
  const uniqueLocations = Array.from(new Set(records.map(r => r.counter)));
  const locationsStr = uniqueLocations.join(', ');
  
  // Determine Duty Start/End based on earliest In and latest Out
  const sortedByStart = [...records].sort((a, b) => a.startTime.localeCompare(b.startTime));
  const sortedByEnd = [...records].filter(r => r.endTime).sort((a, b) => (b.endTime || '').localeCompare(a.endTime || ''));
  
  const dutyStartTime = sortedByStart.length > 0 ? convertToAmPm(sortedByStart[0].startTime) : '--';
  const dutyEndTime = sortedByEnd.length > 0 ? convertToAmPm(sortedByEnd[0].endTime!) : (records.length > 0 ? 'Active' : '--');

  autoTable(doc, {
    startY: currentY,
    head: [['Metric', 'Details']],
    body: [
      ['Reporting Group', 'Jalpan Sewa Team'],
      ['Total Sewadars on Duty', totalSewadars.toString()],
      ['Locations Covered', uniqueLocations.length > 3 ? `${uniqueLocations.length} Counters` : locationsStr], // Truncate if too long
      ['Duty Start Timing', `${format(new Date(date), 'dd/MM/yyyy')} ${dutyStartTime}`],
      ['Duty End Timing', `${format(new Date(date), 'dd/MM/yyyy')} ${dutyEndTime}`]
    ],
    theme: 'grid',
    headStyles: { fillColor: [30, 58, 138], textColor: 255, fontStyle: 'bold' }, // Dark Blue header
    styles: { fontSize: 10, cellPadding: 4, lineColor: 200 },
    columnStyles: { 0: { cellWidth: 70, fontStyle: 'bold', fillColor: 250 } }, // Light gray first col
  });

  // Get final Y safely
  const lastTableY = (doc as any).lastAutoTable?.finalY || currentY;
  currentY = lastTableY + 15;

  // --- 2. Sewa Point Deployment (Renumbered) ---
  doc.text("2. Sewa Point Deployment (Manpower Distribution)", 14, currentY);
  currentY += 5;

  const counterStats: Record<string, number> = {};
  records.forEach(r => {
    counterStats[r.counter] = (counterStats[r.counter] || 0) + 1;
  });
  const counterRows = Object.entries(counterStats).map(([cnt, count]) => [cnt, count.toString()]);

  autoTable(doc, {
    startY: currentY,
    head: [['Sewa Point / Spot', 'Number of Sewadars']],
    body: counterRows,
    theme: 'grid',
    headStyles: { fillColor: [16, 185, 129], textColor: 255, fontStyle: 'bold' }, // Green header
    styles: { fontSize: 10, cellPadding: 3 },
    columnStyles: { 1: { halign: 'center' } }
  });

  // --- PAGE BREAK FOR DETAILED LOG ---
  doc.addPage();
  currentY = 20;

  doc.setFont("helvetica", "bold");
  doc.setFontSize(18);
  doc.setTextColor(30, 58, 138);
  doc.text("Detailed Attendance Log", 14, currentY);
  
  doc.setFontSize(10);
  doc.setTextColor(100);
  currentY += 6;
  doc.text(`Session: ${format(new Date(date), 'dd/MM/yyyy')}`, 14, currentY);
  currentY += 5;

  const logRows = records.map((r, index) => [
    (index + 1).toString(),
    r.sewadarName,
    convertToAmPm(r.startTime),
    r.endTime ? convertToAmPm(r.endTime) : 'Active',
    calculateDuration(date, r.startTime, r.endTime),
    'Jalpan Site',
    r.counter,
    'Admin'
  ]);

  autoTable(doc, {
    startY: currentY,
    head: [['#', 'Name', 'In', 'Out', 'Dur', 'Location', 'Spot', 'Verified By']],
    body: logRows,
    theme: 'striped',
    headStyles: { fillColor: [40, 50, 100], textColor: 255, fontStyle: 'bold' }, // Navy header
    styles: { fontSize: 9, cellPadding: 2, valign: 'middle' },
    columnStyles: {
      0: { cellWidth: 10, halign: 'center' },
      4: { cellWidth: 15 },
    },
    alternateRowStyles: { fillColor: [245, 247, 255] }
  });

  doc.save(`SKRM_JalpanSewa_Report_${date}.pdf`);
};

export const shareReport = async (date: string, records: AttendanceRecord[]) => {
  const title = `SKRM Jalpan Sewa Report - ${format(new Date(date), 'dd/MM/yyyy')}`;
  
  const totalSewadars = new Set(records.map(r => r.sewadarId)).size;
  const counters = new Set(records.map(r => r.counter)).size;

  // Construct a text summary
  let text = `*${title}*\n\n`;
  text += `*Duty Overview*\n`;
  text += `Total Sewadars: ${totalSewadars}\n`;
  text += `Active Counters: ${counters}\n\n`;
  
  text += `*Attendance Log*\n`;

  if (records.length === 0) {
    text += "No records found for this date.";
  } else {
    records.forEach(r => {
      text += `• ${r.sewadarName} (${r.counter}): ${convertToAmPm(r.startTime)} - ${r.endTime ? convertToAmPm(r.endTime) : 'Active'}\n`;
    });
  }

  // Use Navigator Share API if available
  if (navigator.share) {
    try {
      await navigator.share({
        title: title,
        text: text,
      });
      console.log('Shared successfully');
    } catch (error) {
      console.log('Error sharing', error);
      // Fallback
      alert("Sharing cancelled or failed.");
    }
  } else {
    // Fallback for desktop/unsupported
    console.log(text);
    alert("Share feature is not supported on this device. Report summary logged to console.");
  }
};