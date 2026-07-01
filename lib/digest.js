// Shared digest query logic — used by GET /api/digest (dashboard view)
// and POST /api/digest/send (Slack/email delivery + cron job) so the two never drift apart.

// Accepts either a single date string ("2026-06-24") for backward compatibility,
// or a { startDate, endDate } range object for the digest page's date-range filter.
function getDigestData(db, dateOrRange) {
  let startDate, endDate;
  if (typeof dateOrRange === 'string' || !dateOrRange) {
    startDate = endDate = dateOrRange || new Date().toISOString().split('T')[0];
  } else {
    startDate = dateOrRange.startDate || new Date().toISOString().split('T')[0];
    endDate = dateOrRange.endDate || startDate;
  }

  // Archived reports are excluded — an archived case is off the coordinator's plate,
  // so it shouldn't keep showing up in the daily digest.
  const reports = db.prepare(`
    SELECT * FROM reports
    WHERE DATE(created_at) BETWEEN @startDate AND @endDate AND archived = 0
    ORDER BY
      CASE severity
        WHEN 'critical' THEN 1
        WHEN 'high' THEN 2
        WHEN 'medium' THEN 3
        WHEN 'low' THEN 4
      END,
      created_at DESC
  `).all({ startDate, endDate });

  const severityCounts = db.prepare(`
    SELECT severity, COUNT(*) as count FROM reports WHERE DATE(created_at) BETWEEN @startDate AND @endDate AND archived = 0 GROUP BY severity
  `).all({ startDate, endDate });

  const statusCounts = db.prepare(`
    SELECT status, COUNT(*) as count FROM reports WHERE DATE(created_at) BETWEEN @startDate AND @endDate AND archived = 0 GROUP BY status
  `).all({ startDate, endDate });

  const total = db.prepare(`
    SELECT COUNT(*) as count FROM reports WHERE DATE(created_at) BETWEEN @startDate AND @endDate AND archived = 0
  `).get({ startDate, endDate });

  const allTimeTotal = db.prepare('SELECT COUNT(*) as count FROM reports WHERE archived = 0').get();
  const allTimePending = db.prepare("SELECT COUNT(*) as count FROM reports WHERE status = 'pending' AND archived = 0").get();

  return {
    date: startDate, // kept for backward compatibility with single-day callers
    startDate,
    endDate,
    total: total.count,
    reports,
    severityCounts: Object.fromEntries(severityCounts.map(s => [s.severity, s.count])),
    statusCounts: Object.fromEntries(statusCounts.map(s => [s.status, s.count])),
    allTimeStats: {
      total: allTimeTotal.count,
      pending: allTimePending.count,
    },
  };
}

function formatDigestText(digestData) {
  const { SEVERITY_LABELS, STATUS_LABELS } = require('./labels');

  const rangeLabel = digestData.startDate === digestData.endDate
    ? digestData.startDate
    : `${digestData.startDate} a ${digestData.endDate}`;

  if (!digestData || digestData.total === 0) {
    return `Sin reportes para ${rangeLabel || 'hoy'}.`;
  }

  const sevOrder = ['critical', 'high', 'medium', 'low'];
  const sevEmoji = { critical: '🔴', high: '🟠', medium: '🟡', low: '🟢' };

  let text = `*Resumen Diario — ${rangeLabel}*\n`;
  text += `Total de reportes: ${digestData.total}\n\n`;

  for (const sev of sevOrder) {
    const reportsForSev = digestData.reports.filter(r => r.severity === sev);
    if (reportsForSev.length === 0) continue;

    text += `${sevEmoji[sev]} *${SEVERITY_LABELS[sev].toUpperCase()}* (${reportsForSev.length})\n`;
    for (const r of reportsForSev) {
      const evidence = r.url ? r.url : (r.image_data ? '[imagen adjunta]' : '[sin evidencia adjunta]');
      text += `  #${r.id} · ${r.platform || 'Plataforma desconocida'} · ${r.country || 'País desconocido'}\n`;
      text += `  ${r.description.substring(0, 140)}${r.description.length > 140 ? '...' : ''}\n`;
      text += `  ${evidence}\n`;
      text += `  Estado: ${STATUS_LABELS[r.status]} · Reportado por: ${r.analyst_name}\n\n`;
    }
  }

  text += `Histórico: ${digestData.allTimeStats.total} total, ${digestData.allTimeStats.pending} pendientes\n`;
  return text;
}

module.exports = { getDigestData, formatDigestText };
