'use client';

import { useState, useEffect } from 'react';
import Navbar from '../components/Navbar';
import { CalendarClock, CalendarRange, ShieldAlert, TrendingUp, AlertTriangle, CheckCircle2, ExternalLink, Copy, ChevronLeft, ChevronRight, Inbox, Send, Image as ImageIcon, Download } from 'lucide-react';
import { SEVERITY_LABELS, STATUS_LABELS } from '@/lib/labels';

export default function DigestPage() {
  const [digestData, setDigestData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [selectedDate, setSelectedDate] = useState('');
  const [mode, setMode] = useState('day'); // 'day' | 'range'
  const [rangeStart, setRangeStart] = useState('');
  const [rangeEnd, setRangeEnd] = useState('');
  const [toast, setToast] = useState(null);
  const [copied, setCopied] = useState(false);
  const [sending, setSending] = useState(false);

  // Get available dates for browsing
  const [availableDates, setAvailableDates] = useState([]);

  useEffect(() => {
    // Fetch all reports to find available dates
    fetch('/api/reports')
      .then(res => res.json())
      .then(data => {
        const dates = [...new Set((data.reports || []).map(r => r.created_at.split(' ')[0]))].sort().reverse();
        setAvailableDates(dates);
        if (dates.length > 0 && !selectedDate) {
          setSelectedDate(dates[0]);
          setRangeStart(dates[dates.length - 1]);
          setRangeEnd(dates[0]);
        }
      });
  }, []);

  useEffect(() => {
    if (mode === 'day') {
      if (!selectedDate) return;
      setLoading(true);
      fetch(`/api/digest?date=${selectedDate}`)
        .then(res => res.json())
        .then(data => { setDigestData(data); setLoading(false); })
        .catch(() => setLoading(false));
    } else {
      if (!rangeStart || !rangeEnd) return;
      setLoading(true);
      fetch(`/api/digest?startDate=${rangeStart}&endDate=${rangeEnd}`)
        .then(res => res.json())
        .then(data => { setDigestData(data); setLoading(false); })
        .catch(() => setLoading(false));
    }
  }, [mode, selectedDate, rangeStart, rangeEnd]);

  function navigateDate(direction) {
    const idx = availableDates.indexOf(selectedDate);
    const newIdx = idx + direction;
    if (newIdx >= 0 && newIdx < availableDates.length) {
      setSelectedDate(availableDates[newIdx]);
    }
  }

  function reportsToCsv(reports) {
    const headers = ['ID', 'Severidad', 'Estado', 'Descripción', 'Plataforma', 'País', 'Analista', 'URL', 'Tiene Imagen', 'Fecha'];
    const escape = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const rows = reports.map(r => [
      r.id,
      SEVERITY_LABELS[r.severity],
      STATUS_LABELS[r.status],
      r.description,
      r.platform || '',
      r.country || '',
      r.analyst_name || '',
      r.url || '',
      r.image_data ? 'Sí' : 'No',
      r.created_at,
    ].map(escape).join(','));
    return [headers.map(escape).join(','), ...rows].join('\n');
  }

  function exportCsv() {
    if (!digestData || digestData.total === 0) return;
    const csv = reportsToCsv(digestData.reports);
    const blob = new Blob(['﻿' + csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    const rangeLabel = digestData.startDate === digestData.endDate ? digestData.startDate : `${digestData.startDate}_a_${digestData.endDate}`;
    a.href = url;
    a.download = `operation-inbox-reportes-${rangeLabel}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  function formatDateDisplay(dateStr) {
    const d = new Date(dateStr + 'T12:00:00');
    return d.toLocaleDateString('es-CO', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' });
  }

  function formatRangeDisplay() {
    if (!digestData) return '';
    return digestData.startDate === digestData.endDate
      ? formatDateDisplay(digestData.startDate)
      : `${formatDateDisplay(digestData.startDate)} — ${formatDateDisplay(digestData.endDate)}`;
  }

  function generatePlainText() {
    if (!digestData || digestData.total === 0) return '';

    let text = `📋 RESUMEN — ${formatRangeDisplay()}\n`;
    text += `${'─'.repeat(50)}\n\n`;
    text += `Total de Reportes: ${digestData.total}\n`;

    const sevOrder = ['critical', 'high', 'medium', 'low'];
    for (const sev of sevOrder) {
      const count = digestData.severityCounts[sev] || 0;
      if (count > 0) text += `  ${SEVERITY_LABELS[sev].toUpperCase()}: ${count}\n`;
    }

    text += `\n${'─'.repeat(50)}\n\n`;

    for (const sev of sevOrder) {
      const reportsForSev = digestData.reports.filter(r => r.severity === sev);
      if (reportsForSev.length === 0) continue;

      const emoji = sev === 'critical' ? '🔴' : sev === 'high' ? '🟠' : sev === 'medium' ? '🟡' : '🟢';
      text += `${emoji} ${SEVERITY_LABELS[sev].toUpperCase()} (${reportsForSev.length})\n\n`;

      for (const r of reportsForSev) {
        text += `  #${r.id} | ${r.platform || 'Desconocida'} | ${r.country || 'Desconocido'}\n`;
        text += `  ${r.description.substring(0, 100)}${r.description.length > 100 ? '...' : ''}\n`;
        text += `  ${r.url ? `URL: ${r.url}` : r.image_data ? 'Evidencia: imagen adjunta' : 'Evidencia: ninguna adjunta'}\n`;
        text += `  Estado: ${STATUS_LABELS[r.status]} | Por: ${r.analyst_name}\n\n`;
      }
    }

    text += `\n${'─'.repeat(50)}\n`;
    text += `Histórico: ${digestData.allTimeStats.total} total | ${digestData.allTimeStats.pending} pendientes\n`;
    text += `Generado: ${new Date().toISOString()}\n`;

    return text;
  }

  async function sendDigest() {
    setSending(true);
    try {
      const params = mode === 'day' ? `date=${selectedDate}` : `startDate=${rangeStart}&endDate=${rangeEnd}`;
      const res = await fetch(`/api/digest/send?${params}`, { method: 'POST' });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'No se pudo enviar el resumen');

      const channelNames = { slack: 'Slack', email: 'email' };
      const sentLabel = data.channelsSent.map(c => channelNames[c]).join(' y ');
      let message = `Resumen enviado por ${sentLabel} (${data.reportsSent} reportes).`;
      if (data.channelsSkipped.length > 0) {
        message += ` (${data.channelsSkipped.map(c => channelNames[c]).join(', ')} no configurado.)`;
      }
      setToast({ message, type: 'success' });
    } catch (error) {
      setToast({ message: error.message, type: 'error' });
    } finally {
      setSending(false);
      setTimeout(() => setToast(null), 5000);
    }
  }

  async function copyDigest() {
    const text = generatePlainText();
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback
      const ta = document.createElement('textarea');
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  }

  const sevOrder = ['critical', 'high', 'medium', 'low'];
  const sevIcons = {
    critical: { icon: ShieldAlert, color: '#E5484D', bg: 'rgba(229,72,77,0.08)' },
    high: { icon: TrendingUp, color: '#B37500', bg: 'rgba(240,162,2,0.08)' },
    medium: { icon: AlertTriangle, color: '#00877D', bg: 'rgba(0,169,157,0.08)' },
    low: { icon: CheckCircle2, color: '#5B5F66', bg: 'rgba(155,160,166,0.08)' },
  };

  return (
    <>
      <Navbar />
      <main style={{ minHeight: '100vh', padding: '32px 24px 80px' }}>
        <div style={{ maxWidth: '900px', margin: '0 auto' }}>
          {/* Header */}
          <div className="animate-fade-in-up" style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            marginBottom: '28px',
            flexWrap: 'wrap',
            gap: '12px',
          }}>
            <div>
              <h1 style={{ fontSize: '1.6rem', fontWeight: 700, marginBottom: '4px' }}>
                Resumen <span className="gradient-text">Diario</span>
              </h1>
              <p style={{ color: 'var(--color-text-secondary)', fontSize: '0.9rem' }}>
                Reportes agrupados por severidad. Los críticos aparecen primero.
              </p>
            </div>
            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
              <button
                onClick={exportCsv}
                className="btn-secondary"
                style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.85rem' }}
                disabled={!digestData || digestData.total === 0}
              >
                <Download size={14} /> Exportar CSV
              </button>
              <button
                onClick={copyDigest}
                className="btn-secondary"
                style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.85rem' }}
                disabled={!digestData || digestData.total === 0}
              >
                <Copy size={14} /> {copied ? '¡Copiado!' : 'Copiar como Texto'}
              </button>
              <button
                onClick={sendDigest}
                className="btn-primary"
                style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.85rem' }}
                disabled={!digestData || digestData.total === 0 || sending}
              >
                <Send size={14} /> {sending ? 'Enviando...' : 'Enviar Ahora'}
              </button>
            </div>
          </div>

          {/* Mode toggle: single day vs. custom range */}
          <div className="animate-fade-in-up animate-delay-1" style={{
            display: 'flex',
            justifyContent: 'center',
            gap: '8px',
            marginBottom: '16px',
          }}>
            <button
              onClick={() => setMode('day')}
              className="btn-secondary"
              style={{
                fontSize: '0.8rem',
                padding: '6px 14px',
                background: mode === 'day' ? 'var(--color-accent-blue)' : 'var(--color-bg-card)',
                color: mode === 'day' ? '#FFFFFF' : 'var(--color-text-primary)',
              }}
            >
              Un día
            </button>
            <button
              onClick={() => setMode('range')}
              className="btn-secondary"
              style={{
                fontSize: '0.8rem',
                padding: '6px 14px',
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                background: mode === 'range' ? 'var(--color-accent-blue)' : 'var(--color-bg-card)',
                color: mode === 'range' ? '#FFFFFF' : 'var(--color-text-primary)',
              }}
            >
              <CalendarRange size={14} /> Rango personalizado
            </button>
          </div>

          {/* Date Navigator */}
          {mode === 'day' ? (
            <div className="animate-fade-in-up animate-delay-1" style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '16px',
              marginBottom: '28px',
            }}>
              <button
                onClick={() => navigateDate(1)}
                className="btn-secondary"
                style={{ padding: '8px 12px' }}
                disabled={availableDates.indexOf(selectedDate) >= availableDates.length - 1}
              >
                <ChevronLeft size={18} />
              </button>
              <div style={{ textAlign: 'center' }}>
                <p style={{ fontSize: '1.1rem', fontWeight: 600 }}>
                  <CalendarClock size={16} style={{ display: 'inline', verticalAlign: 'middle', marginRight: '6px' }} />
                  {selectedDate ? formatDateDisplay(selectedDate) : 'Cargando...'}
                </p>
              </div>
              <button
                onClick={() => navigateDate(-1)}
                className="btn-secondary"
                style={{ padding: '8px 12px' }}
                disabled={availableDates.indexOf(selectedDate) <= 0}
              >
                <ChevronRight size={18} />
              </button>
            </div>
          ) : (
            <div className="animate-fade-in-up animate-delay-1" style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '12px',
              marginBottom: '28px',
              flexWrap: 'wrap',
            }}>
              <div>
                <label className="form-label" style={{ fontSize: '0.7rem' }}>Desde</label>
                <input
                  type="date"
                  className="form-input"
                  value={rangeStart}
                  max={rangeEnd || undefined}
                  onChange={(e) => setRangeStart(e.target.value)}
                  style={{ fontSize: '0.85rem', padding: '8px 12px', width: 'auto' }}
                />
              </div>
              <div>
                <label className="form-label" style={{ fontSize: '0.7rem' }}>Hasta</label>
                <input
                  type="date"
                  className="form-input"
                  value={rangeEnd}
                  min={rangeStart || undefined}
                  onChange={(e) => setRangeEnd(e.target.value)}
                  style={{ fontSize: '0.85rem', padding: '8px 12px', width: 'auto' }}
                />
              </div>
            </div>
          )}

          {loading ? (
            <div style={{ padding: '60px', textAlign: 'center', color: 'var(--color-text-muted)' }}>
              Cargando resumen...
            </div>
          ) : !digestData || digestData.total === 0 ? (
            <div className="glass-card" style={{ padding: '60px', textAlign: 'center' }}>
              <Inbox size={48} color="var(--color-text-muted)" style={{ margin: '0 auto 16px' }} />
              <p style={{ color: 'var(--color-text-muted)', fontSize: '0.95rem' }}>No hay reportes para este rango.</p>
              <p style={{ color: 'var(--color-text-muted)', fontSize: '0.8rem', marginTop: '4px' }}>
                {mode === 'day' ? 'Usa las flechas para explorar otras fechas.' : 'Ajusta las fechas de inicio y fin.'}
              </p>
            </div>
          ) : (
            <>
              {/* Summary Bar */}
              <div className="animate-fade-in-up animate-delay-2" style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(100px, 1fr))',
                gap: '10px',
                marginBottom: '24px',
              }}>
                {sevOrder.map((sev) => {
                  const count = digestData.severityCounts[sev] || 0;
                  const { icon: Icon, color, bg } = sevIcons[sev];
                  return (
                    <div key={sev} className="stat-card" style={{
                      textAlign: 'center',
                      padding: '16px',
                      background: count > 0 ? bg : 'var(--color-bg-card)',
                    }}>
                      <Icon size={18} color={color} style={{ margin: '0 auto 6px' }} />
                      <p style={{ fontSize: '1.5rem', fontWeight: 700, color: count > 0 ? color : 'var(--color-text-muted)' }}>
                        {count}
                      </p>
                      <p style={{ fontSize: '0.7rem', textTransform: 'uppercase', letterSpacing: '0.05em', color: 'var(--color-text-muted)' }}>
                        {SEVERITY_LABELS[sev]}
                      </p>
                    </div>
                  );
                })}
              </div>

              {/* Severity Sections */}
              {sevOrder.map((sev, si) => {
                const reportsForSev = digestData.reports.filter(r => r.severity === sev);
                if (reportsForSev.length === 0) return null;
                const { icon: Icon, color } = sevIcons[sev];

                return (
                  <div key={sev} className={`animate-fade-in-up animate-delay-${Math.min(si + 2, 4)}`} style={{ marginBottom: '24px' }}>
                    <div style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '8px',
                      marginBottom: '12px',
                      paddingBottom: '8px',
                      borderBottom: `2px solid ${color}30`,
                    }}>
                      <Icon size={18} color={color} />
                      <h2 style={{ fontSize: '1rem', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                        {SEVERITY_LABELS[sev]} ({reportsForSev.length})
                      </h2>
                    </div>

                    <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                      {reportsForSev.map((report) => (
                        <div
                          key={report.id}
                          className="glass-card"
                          style={{ padding: '18px', borderLeft: `3px solid ${color}` }}
                        >
                          <div style={{
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'flex-start',
                            gap: '12px',
                            flexWrap: 'wrap',
                          }}>
                            <div style={{ flex: 1, minWidth: '200px' }}>
                              <div style={{ display: 'flex', gap: '8px', alignItems: 'center', marginBottom: '6px', flexWrap: 'wrap' }}>
                                <span style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--color-text-muted)' }}>
                                  #{report.id}
                                </span>
                                {report.platform && (
                                  <span style={{
                                    fontSize: '0.7rem',
                                    padding: '2px 8px',
                                    borderRadius: '6px',
                                    background: 'var(--color-bg-secondary)',
                                    border: '1px solid var(--color-border)',
                                    color: 'var(--color-text-secondary)',
                                  }}>
                                    {report.platform}
                                  </span>
                                )}
                                {report.country && (
                                  <span style={{
                                    fontSize: '0.7rem',
                                    padding: '2px 8px',
                                    borderRadius: '6px',
                                    background: 'var(--color-bg-secondary)',
                                    border: '1px solid var(--color-border)',
                                    color: 'var(--color-text-secondary)',
                                  }}>
                                    {report.country}
                                  </span>
                                )}
                                <span className={`badge status-${report.status}`} style={{ fontSize: '0.65rem', padding: '2px 8px' }}>
                                  {STATUS_LABELS[report.status]}
                                </span>
                              </div>
                              <p style={{ fontSize: '0.9rem', lineHeight: 1.5, marginBottom: '6px' }}>
                                {report.description}
                              </p>
                              {report.url ? (
                                <a
                                  href={report.url}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  style={{
                                    fontSize: '0.75rem',
                                    color: 'var(--color-accent-blue)',
                                    textDecoration: 'none',
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    gap: '4px',
                                  }}
                                >
                                  <ExternalLink size={10} /> {report.url.length > 60 ? report.url.substring(0, 60) + '...' : report.url}
                                </a>
                              ) : report.image_data ? (
                                <a
                                  href={report.image_data}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  style={{
                                    fontSize: '0.75rem',
                                    color: 'var(--color-text-muted)',
                                    textDecoration: 'none',
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    gap: '4px',
                                  }}
                                >
                                  <ImageIcon size={10} /> Ver imagen adjunta
                                </a>
                              ) : (
                                <span style={{ fontSize: '0.75rem', color: 'var(--color-text-muted)' }}>Sin evidencia adjunta</span>
                              )}
                            </div>
                            <div style={{ textAlign: 'right', minWidth: '100px' }}>
                              <p style={{ fontSize: '0.75rem', color: 'var(--color-text-muted)' }}>
                                {report.analyst_name}
                              </p>
                              <p style={{ fontSize: '0.7rem', color: 'var(--color-text-muted)' }}>
                                {report.created_at.split(' ')[1]?.substring(0, 5)}
                              </p>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })}

              {/* Footer stats */}
              <div className="glass-card" style={{
                padding: '18px 24px',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                fontSize: '0.8rem',
                color: 'var(--color-text-muted)',
                flexWrap: 'wrap',
                gap: '8px',
              }}>
                <span>Histórico: {digestData.allTimeStats.total} reportes | {digestData.allTimeStats.pending} pendientes</span>
                <span>Generado: {new Date().toLocaleString('es-CO')}</span>
              </div>
            </>
          )}
        </div>
      </main>
    </>
  );
}
