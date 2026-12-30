import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import type { AuditReport } from '../types/audit';

function escapeCsvCell(value: string | number | boolean | null | undefined): string {
  const str = String(value ?? '');
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function triggerDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function safeFileSlug(hostname: string): string {
  return hostname.replace(/[^a-z0-9\-]/gi, '-').toLowerCase() || 'website';
}

export function exportKeywordsCsv(report: AuditReport): void {
  const headers = [
    'Keyword',
    'Category',
    'Group',
    'Search Intent',
    'Estimated Monthly Volume',
    'Keyword Difficulty',
    'Relevance Score',
    'Suggested Target Page',
    'Priority',
    'Data Source',
  ];

  const rows = report.keywords.map((k) => [
    k.keyword,
    k.category,
    k.group,
    k.intent,
    k.estimatedMonthlyVolume,
    k.keywordDifficulty,
    k.relevanceScore,
    k.suggestedTargetPage,
    k.priority,
    k.dataSource,
  ]);

  const csv = [
    headers.map(escapeCsvCell).join(','),
    ...rows.map((r) => r.map(escapeCsvCell).join(',')),
  ].join('\r\n');

  const slug = safeFileSlug(report.crawledPage.hostname);
  triggerDownload(new Blob([csv], { type: 'text/csv;charset=utf-8;' }), `marketmind-keywords-${slug}.csv`);
}

export function exportTechnicalChecksCsv(report: AuditReport): void {
  const headers = [
    'Category',
    'Check',
    'Status',
    'Priority',
    'Evidence Type',
    'Observed Value',
    'Explanation',
    'Importance',
    'Recommended Solution',
  ];

  const rows = report.technicalChecks.map((c) => [
    c.category,
    c.title,
    c.status,
    c.priority,
    c.evidenceType,
    c.observedValue,
    c.explanation,
    c.importance,
    c.recommendation,
  ]);

  const csv = [
    headers.map(escapeCsvCell).join(','),
    ...rows.map((r) => r.map(escapeCsvCell).join(',')),
  ].join('\r\n');

  const slug = safeFileSlug(report.crawledPage.hostname);
  triggerDownload(new Blob([csv], { type: 'text/csv;charset=utf-8;' }), `marketmind-technical-seo-${slug}.csv`);
}

export function exportFullAuditPdf(report: AuditReport): void {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'pt', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 42;
  const contentWidth = pageWidth - margin * 2;

  const NAVY: [number, number, number] = [17, 24, 39];
  const PURPLE: [number, number, number] = [109, 93, 251];
  const BLUE: [number, number, number] = [59, 130, 246];
  const MUTED: [number, number, number] = [100, 116, 139];
  const GREEN: [number, number, number] = [22, 163, 74];
  const AMBER: [number, number, number] = [217, 119, 6];
  const RED: [number, number, number] = [220, 38, 38];

  const auditDate = new Date(report.auditedAt).toLocaleString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });

  const addSectionTitle = (y: number, num: string, title: string, subtitle?: string): number => {
    let cursor = y;
    if (cursor > pageHeight - 130) {
      doc.addPage();
      cursor = margin + 16;
    }
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    doc.setTextColor(...PURPLE);
    doc.text(num, margin, cursor);
    cursor += 16;
    doc.setFontSize(16);
    doc.setTextColor(...NAVY);
    doc.text(title, margin, cursor);
    cursor += 10;
    doc.setDrawColor(226, 232, 240);
    doc.setLineWidth(1);
    doc.line(margin, cursor, pageWidth - margin, cursor);
    cursor += 14;
    if (subtitle) {
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(9.5);
      doc.setTextColor(...MUTED);
      const lines = doc.splitTextToSize(subtitle, contentWidth);
      doc.text(lines, margin, cursor);
      cursor += lines.length * 13 + 8;
    }
    return cursor;
  };

  // === COVER PAGE ===
  doc.setFillColor(...NAVY);
  doc.rect(0, 0, pageWidth, pageHeight * 0.48, 'F');

  // Subtle accent bar at top
  doc.setFillColor(...PURPLE);
  doc.rect(0, 0, pageWidth, 8, 'F');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.setTextColor(255, 255, 255);
  doc.text('MARKETMIND AI', margin, 68);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.setTextColor(199, 210, 254);
  doc.text('Smarter Insights. Better Rankings. Stronger Digital Presence.', margin, 86);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(30);
  doc.setTextColor(255, 255, 255);
  doc.text('Digital Marketing', margin, 178);
  doc.text('Audit Report', margin, 214);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(11);
  doc.setTextColor(203, 213, 225);
  doc.text('Comprehensive SEO, Technical, Content & AI Search Assessment', margin, 248);

  // Target URL block
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(148, 163, 184);
  doc.text('AUDITED WEBSITE', margin, 310);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(14);
  doc.setTextColor(255, 255, 255);
  const urlLines = doc.splitTextToSize(report.normalizedUrl, contentWidth);
  doc.text(urlLines, margin, 329);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(148, 163, 184);
  doc.text(`Audit Date: ${auditDate}`, margin, 366);

  // Overall Health Score highlight card on light half of cover
  const cardY = pageHeight * 0.48 + 44;
  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(226, 232, 240);
  doc.roundedRect(margin, cardY, contentWidth, 126, 8, 8, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(...MUTED);
  doc.text('OVERALL WEBSITE HEALTH SCORE', margin + 24, cardY + 30);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(48);
  const overallColor = report.scores.overall >= 75 ? GREEN : report.scores.overall >= 50 ? AMBER : RED;
  doc.setTextColor(...overallColor);
  doc.text(`${report.scores.overall}`, margin + 24, cardY + 86);

  doc.setFontSize(18);
  doc.setTextColor(...MUTED);
  doc.text('/ 100', margin + 94, cardY + 86);

  // Mini category scores on right side of cover card
  const miniMetrics = [
    { label: 'SEO Score', value: report.scores.seo },
    { label: 'Technical SEO', value: report.scores.technical },
    { label: 'Content Quality', value: report.scores.content },
    { label: 'AI Search Readiness', value: report.scores.aiSearch },
  ];
  const barStartX = margin + 210;
  miniMetrics.forEach((m, i) => {
    const rowY = cardY + 28 + i * 24;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9.5);
    doc.setTextColor(...NAVY);
    doc.text(m.label, barStartX, rowY);
    doc.setFont('helvetica', 'bold');
    doc.text(`${m.value}/100`, pageWidth - margin - 24, rowY, { align: 'right' });

    const trackX = barStartX + 108;
    const trackW = pageWidth - margin - 24 - 44 - trackX;
    doc.setFillColor(226, 232, 240);
    doc.roundedRect(trackX, rowY - 7, trackW, 6, 3, 3, 'F');
    doc.setFillColor(...(m.value >= 75 ? GREEN : m.value >= 50 ? AMBER : RED));
    doc.roundedRect(trackX, rowY - 7, Math.max(4, (trackW * m.value) / 100), 6, 3, 3, 'F');
  });

  // Methodology honesty block at bottom of cover
  const methodY = cardY + 158;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(...NAVY);
  doc.text('Evidence & Data Integrity Notice', margin, methodY);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(...MUTED);
  const integrityText =
    'This report separates Verified findings (direct HTTP/HTML crawl results), Inferred insights (AI analysis of retrieved content), and Unavailable checks (metrics requiring third-party APIs such as Core Web Vitals field data, live search volumes, or backlink indices). No traffic, backlink counts, or ranking guarantees are fabricated.';
  doc.text(doc.splitTextToSize(integrityText, contentWidth), margin, methodY + 16);

  // Key Crawl Snapshot strip
  const snapY = methodY + 74;
  const passedCount = report.technicalChecks.filter((c) => c.status === 'Passed').length;
  const warningCount = report.technicalChecks.filter((c) => c.status === 'Warning').length;
  const failedCount = report.technicalChecks.filter((c) => c.status === 'Failed').length;
  const notTestedCount = report.technicalChecks.filter((c) => c.status === 'Not Tested').length;

  autoTable(doc, {
    startY: snapY,
    margin: { left: margin, right: margin },
    head: [['Passed Checks', 'Warnings', 'Critical Issues', 'Not Tested', 'Words Crawled', 'Response Time']],
    body: [[
      String(passedCount),
      String(warningCount),
      String(failedCount),
      String(notTestedCount),
      report.crawledPage.wordCount.toLocaleString(),
      `${report.crawledPage.responseTimeMs} ms`,
    ]],
    theme: 'grid',
    headStyles: { fillColor: NAVY, textColor: 255, fontSize: 8.5, halign: 'center' },
    bodyStyles: { fontSize: 11, fontStyle: 'bold', halign: 'center', textColor: NAVY },
  });

  // === PAGE 2: EXECUTIVE SUMMARY & SCORE BREAKDOWN ===
  doc.addPage();
  let y = addSectionTitle(margin + 16, 'SECTION 01', 'Executive Summary & Scoring Breakdown');

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.setTextColor(...NAVY);
  const execLines = doc.splitTextToSize(report.executiveSummary, contentWidth);
  doc.text(execLines, margin, y);
  y += execLines.length * 14 + 18;

  // Vector bar chart of scores
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.setTextColor(...NAVY);
  doc.text('Score Comparison by Discipline', margin, y);
  y += 14;

  const chartItems = [
    { label: 'Overall Health', score: report.scores.overall, color: NAVY },
    { label: 'SEO Score', score: report.scores.seo, color: PURPLE },
    { label: 'On-Page SEO', score: report.scores.onPage, color: BLUE },
    { label: 'Technical SEO', score: report.scores.technical, color: [14, 165, 233] as [number, number, number] },
    { label: 'Content Quality', score: report.scores.content, color: GREEN },
    { label: 'AI Search (GEO)', score: report.scores.aiSearch, color: PURPLE },
  ];

  chartItems.forEach((item) => {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.setTextColor(...NAVY);
    doc.text(item.label, margin, y + 9);
    const trackX = margin + 108;
    const trackW = contentWidth - 150;
    doc.setFillColor(241, 245, 249);
    doc.roundedRect(trackX, y, trackW, 12, 3, 3, 'F');
    doc.setFillColor(...item.color);
    doc.roundedRect(trackX, y, Math.max(4, (trackW * item.score) / 100), 12, 3, 3, 'F');
    doc.setFont('helvetica', 'bold');
    doc.text(`${item.score}`, pageWidth - margin, y + 9, { align: 'right' });
    y += 22;
  });

  y += 14;
  autoTable(doc, {
    startY: y,
    margin: { left: margin, right: margin },
    head: [['Category', 'Score', 'Weight', 'Scoring Basis']],
    body: report.scores.breakdown.map((b) => [
      b.label,
      b.weightPercent === 0 ? 'N/A' : `${b.score}/100`,
      b.weightPercent === 0 ? 'Excluded' : `${b.weightPercent}%`,
      b.note,
    ]),
    theme: 'striped',
    headStyles: { fillColor: NAVY, textColor: 255, fontSize: 8.5 },
    bodyStyles: { fontSize: 8.5, textColor: NAVY },
    columnStyles: { 0: { cellWidth: 110, fontStyle: 'bold' }, 1: { cellWidth: 52, halign: 'center' }, 2: { cellWidth: 58, halign: 'center' } },
  });

  y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 26;

  // === SECTION 02: SEO AUDIT FINDINGS ===
  y = addSectionTitle(y, 'SECTION 02', 'SEO Audit Findings', report.seoAudit.summary);
  const allSeoFindings = [
    ...report.seoAudit.onPage,
    ...report.seoAudit.offPage,
    ...report.seoAudit.performance,
  ];
  autoTable(doc, {
    startY: y,
    margin: { left: margin, right: margin },
    head: [['Area', 'Factor', 'Status', 'Evidence', 'Finding & Recommendation']],
    body: allSeoFindings.map((f) => [
      f.section.replace(' SEO', ''),
      f.title,
      f.status,
      f.evidenceType,
      `${f.finding} ${f.recommendation}`,
    ]),
    theme: 'grid',
    headStyles: { fillColor: NAVY, textColor: 255, fontSize: 8 },
    bodyStyles: { fontSize: 7.8, textColor: NAVY },
    columnStyles: {
      0: { cellWidth: 62 },
      1: { cellWidth: 96, fontStyle: 'bold' },
      2: { cellWidth: 54, halign: 'center' },
      3: { cellWidth: 58, halign: 'center' },
    },
  });

  // === SECTION 03: KEYWORD RESEARCH ===
  doc.addPage();
  y = addSectionTitle(
    margin + 16,
    'SECTION 03',
    'Keyword Opportunities',
    'All keyword search volume and difficulty labels below are AI estimates inferred from crawled content because no live paid keyword API is connected.',
  );

  if (report.keywords.length > 0) {
    autoTable(doc, {
      startY: y,
      margin: { left: margin, right: margin },
      head: [['Keyword', 'Category', 'Group', 'Intent', 'Est. Volume', 'Rel.', 'Priority']],
      body: report.keywords.map((k) => [
        k.keyword,
        k.category,
        k.group,
        k.intent,
        k.estimatedMonthlyVolume,
        `${k.relevanceScore}%`,
        k.priority,
      ]),
      theme: 'striped',
      headStyles: { fillColor: NAVY, textColor: 255, fontSize: 8 },
      bodyStyles: { fontSize: 7.8, textColor: NAVY },
      columnStyles: {
        0: { cellWidth: 120, fontStyle: 'bold' },
        5: { cellWidth: 34, halign: 'center' },
        6: { cellWidth: 44, halign: 'center' },
      },
    });
    y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 24;
  } else {
    doc.setFont('helvetica', 'italic');
    doc.setFontSize(9.5);
    doc.setTextColor(...MUTED);
    doc.text('Keyword recommendations were unavailable for this audit run.', margin, y);
    y += 24;
  }

  // === SECTION 04: CONTENT AUDIT & BLOG IDEAS ===
  y = addSectionTitle(y, 'SECTION 04', 'Content Audit & Recommendations', report.contentAudit.qualitySummary);
  if (report.contentAudit.blogTopicIdeas.length > 0) {
    autoTable(doc, {
      startY: y,
      margin: { left: margin, right: margin },
      head: [['Suggested Blog Topic', 'Target Keyword', 'Intent', 'Priority']],
      body: report.contentAudit.blogTopicIdeas.map((b) => [
        `${b.title}\n${b.angle}`,
        b.targetKeyword,
        b.intent,
        b.priority,
      ]),
      theme: 'grid',
      headStyles: { fillColor: NAVY, textColor: 255, fontSize: 8 },
      bodyStyles: { fontSize: 7.8, textColor: NAVY },
      columnStyles: { 0: { cellWidth: 250 }, 3: { cellWidth: 46, halign: 'center' } },
    });
    y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 20;
  }

  // === SECTION 05: TECHNICAL SEO CHECKLIST ===
  doc.addPage();
  y = addSectionTitle(margin + 16, 'SECTION 05', 'Technical SEO Checklist');
  autoTable(doc, {
    startY: y,
    margin: { left: margin, right: margin },
    head: [['Category', 'Check', 'Status', 'Priority', 'Observed', 'Recommendation']],
    body: report.technicalChecks.map((c) => [
      c.category,
      c.title,
      c.status,
      c.priority,
      c.observedValue,
      c.recommendation,
    ]),
    theme: 'striped',
    headStyles: { fillColor: NAVY, textColor: 255, fontSize: 7.8 },
    bodyStyles: { fontSize: 7.4, textColor: NAVY },
    columnStyles: {
      0: { cellWidth: 74 },
      1: { cellWidth: 88, fontStyle: 'bold' },
      2: { cellWidth: 50, halign: 'center' },
      3: { cellWidth: 42, halign: 'center' },
      4: { cellWidth: 96 },
    },
  });

  // === SECTION 06: AI SEARCH OPTIMIZATION (GEO / AEO) ===
  doc.addPage();
  y = addSectionTitle(
    margin + 16,
    'SECTION 06',
    'AI Search Optimization (GEO & AEO)',
    report.aiSearch.limitationsNote,
  );
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(...NAVY);
  const aiLines = doc.splitTextToSize(report.aiSearch.readinessSummary, contentWidth);
  doc.text(aiLines, margin, y);
  y += aiLines.length * 13 + 14;

  if (report.aiSearch.conversationalQueries.length > 0) {
    autoTable(doc, {
      startY: y,
      margin: { left: margin, right: margin },
      head: [['#', 'Target Conversational Query for AI Search Engines']],
      body: report.aiSearch.conversationalQueries.map((q, idx) => [String(idx + 1), q]),
      theme: 'striped',
      headStyles: { fillColor: PURPLE, textColor: 255, fontSize: 8.5 },
      bodyStyles: { fontSize: 8.5, textColor: NAVY },
      columnStyles: { 0: { cellWidth: 28, halign: 'center' } },
    });
    y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 18;
  }

  if (report.aiSearch.faqSuggestions.length > 0) {
    autoTable(doc, {
      startY: y,
      margin: { left: margin, right: margin },
      head: [['Suggested FAQ Question', 'Concise Answer Direction']],
      body: report.aiSearch.faqSuggestions.map((f) => [f.question, f.answerDraft]),
      theme: 'grid',
      headStyles: { fillColor: NAVY, textColor: 255, fontSize: 8 },
      bodyStyles: { fontSize: 8, textColor: NAVY },
      columnStyles: { 0: { cellWidth: 185, fontStyle: 'bold' } },
    });
    y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 20;
  }

  // === SECTION 07: COMPETITOR COMPARISON (IF AVAILABLE) ===
  if (report.competitors.length > 0) {
    y = addSectionTitle(
      y,
      'SECTION 07',
      'Competitor Comparison',
      report.competitorOpportunitySummary || 'Side-by-side comparison using only directly crawled HTML and technical signals.',
    );
    autoTable(doc, {
      startY: y,
      margin: { left: margin, right: margin },
      head: [['Website', 'Words', 'H1 / H2', 'Schema', 'HTTPS', 'Sitemap', 'Missing Alt']],
      body: [
        [
          `${report.crawledPage.hostname} (You)`,
          String(report.crawledPage.wordCount),
          `${report.crawledPage.h1Count} / ${report.crawledPage.h2Count}`,
          report.crawledPage.hasSchema ? 'Yes' : 'No',
          report.crawledPage.httpsEnabled ? 'Yes' : 'No',
          report.crawledPage.sitemapFound ? 'Yes' : 'No',
          String(report.crawledPage.imagesMissingAlt),
        ],
        ...report.competitors.map((c) => [
          c.hostname,
          c.reachable ? String(c.wordCount) : 'Unreachable',
          c.reachable ? `${c.h1Count} / ${c.h2Count}` : '—',
          c.reachable ? (c.hasSchema ? 'Yes' : 'No') : '—',
          c.reachable ? (c.httpsEnabled ? 'Yes' : 'No') : '—',
          c.reachable ? (c.sitemapFound ? 'Yes' : 'No') : '—',
          c.reachable ? String(c.imagesMissingAlt) : '—',
        ]),
      ],
      theme: 'grid',
      headStyles: { fillColor: NAVY, textColor: 255, fontSize: 8 },
      bodyStyles: { fontSize: 8, textColor: NAVY },
    });
    y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 20;
  }

  // === SECTION 08: PRIORITY ACTION PLAN ===
  doc.addPage();
  y = addSectionTitle(
    margin + 16,
    report.competitors.length > 0 ? 'SECTION 08' : 'SECTION 07',
    'Priority Action Plan',
    'Sequenced recommendations grouped into High, Medium, and Low priority based on impact to crawling, indexing, visibility, and conversion readiness.',
  );

  autoTable(doc, {
    startY: y,
    margin: { left: margin, right: margin },
    head: [['Priority', 'Area', 'Problem Identified', 'How to Fix It', 'Expected Benefit', 'Difficulty']],
    body: report.actionPlan.map((a) => [
      a.priority,
      a.area,
      a.problem,
      a.howToFix,
      a.expectedBenefit,
      a.difficulty,
    ]),
    theme: 'striped',
    headStyles: { fillColor: NAVY, textColor: 255, fontSize: 8 },
    bodyStyles: { fontSize: 7.7, textColor: NAVY },
    columnStyles: {
      0: { cellWidth: 46, fontStyle: 'bold', halign: 'center' },
      1: { cellWidth: 68 },
      5: { cellWidth: 48, halign: 'center' },
    },
  });

  // Running footer with page numbers on pages 2+
  const totalPages = doc.getNumberOfPages();
  for (let p = 2; p <= totalPages; p++) {
    doc.setPage(p);
    doc.setDrawColor(226, 232, 240);
    doc.line(margin, pageHeight - 32, pageWidth - margin, pageHeight - 32);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(...MUTED);
    doc.text(`MarketMind AI Audit · ${report.crawledPage.hostname}`, margin, pageHeight - 19);
    doc.text(`Page ${p} of ${totalPages}`, pageWidth - margin, pageHeight - 19, { align: 'right' });
  }

  const slug = safeFileSlug(report.crawledPage.hostname);
  doc.save(`marketmind-audit-report-${slug}.pdf`);
}
