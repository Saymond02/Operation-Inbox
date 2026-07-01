'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import Navbar from '../components/Navbar';
import { RefreshCw, Filter, ExternalLink, Clock, CheckCircle2, AlertTriangle, ShieldAlert, Inbox, TrendingUp, Image as ImageIcon, Download, X, Archive, ArchiveRestore, Trash2, Pencil, Save, Sparkles, Link2 } from 'lucide-react';
import { SEVERITY_LABELS, STATUS_LABELS } from '@/lib/labels';

const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

export default function DashboardPage() {
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({ severity: 'all', status: 'all', archived: '0' });
  const [toast, setToast] = useState(null);
  const [selectedReport, setSelectedReport] = useState(null);
  const [editMode, setEditMode] = useState(false);
  const [editForm, setEditForm] = useState(null);
  const fileInputRef = useRef(null);
  const [selectedIds, setSelectedIds] = useState(new Set());
  const [bulkStatus, setBulkStatus] = useState('reviewed');
  const [bulkWorking, setBulkWorking] = useState(false);
  const [aiAnalysis, setAiAnalysis] = useState(null);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState(null);

  const fetchReports = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (filters.severity !== 'all') params.set('severity', filters.severity);
      if (filters.status !== 'all') params.set('status', filters.status);
      params.set('archived', filters.archived === '0' ? '0' : filters.archived === '1' ? '1' : 'all');

      const res = await fetch(`/api/reports?${params}`);
      const data = await res.json();
      setReports(data.reports || []);
      setSelectedIds(new Set());
    } catch (error) {
      console.error('Failed to fetch reports:', error);
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    fetchReports();
  }, [fetchReports]);

  function showToast(message, type = 'success') {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  }

  async function updateStatus(id, newStatus) {
    try {
      const res = await fetch(`/api/reports/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: newStatus }),
      });
      if (res.ok) {
        showToast(`Reporte #${id} marcado como ${STATUS_LABELS[newStatus].toLowerCase()}`);
        setSelectedReport((prev) => (prev && prev.id === id ? { ...prev, status: newStatus } : prev));
        fetchReports();
      }
    } catch (error) {
      console.error('Failed to update status:', error);
    }
  }

  async function toggleArchived(report) {
    try {
      const archived = !report.archived;
      const res = await fetch(`/api/reports/${report.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ archived }),
      });
      if (res.ok) {
        showToast(archived ? `Reporte #${report.id} archivado` : `Reporte #${report.id} restaurado`);
        setSelectedReport(null);
        fetchReports();
      }
    } catch (error) {
      console.error('Failed to toggle archived:', error);
    }
  }

  async function deleteReport(id) {
    if (!window.confirm(`¿Eliminar el reporte #${id} permanentemente? Esta acción no se puede deshacer.`)) return;
    try {
      const res = await fetch(`/api/reports/${id}`, { method: 'DELETE' });
      if (res.ok) {
        showToast(`Reporte #${id} eliminado`);
        setSelectedReport(null);
        fetchReports();
      } else {
        const data = await res.json();
        showToast(data.error || 'No se pudo eliminar', 'error');
      }
    } catch (error) {
      console.error('Failed to delete report:', error);
    }
  }

  function startEdit() {
    setEditForm({
      description: selectedReport.description,
      url: selectedReport.url || '',
      image_data: selectedReport.image_data || null,
      image_mime_type: selectedReport.image_mime_type || null,
    });
    setEditMode(true);
  }

  function handleEditImageChange(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > MAX_IMAGE_BYTES) {
      showToast('La imagen es demasiado grande (máx. 5MB).', 'error');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      setEditForm((prev) => ({ ...prev, image_data: reader.result, image_mime_type: file.type }));
    };
    reader.readAsDataURL(file);
  }

  async function saveEdit() {
    if (!editForm.url && !editForm.image_data) {
      showToast('El reporte necesita una URL o una imagen.', 'error');
      return;
    }
    try {
      const res = await fetch(`/api/reports/${selectedReport.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          description: editForm.description,
          url: editForm.url || null,
          image_data: editForm.image_data,
          image_mime_type: editForm.image_mime_type,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'No se pudo guardar');
      setSelectedReport(data.report);
      setEditMode(false);
      showToast(`Reporte #${selectedReport.id} actualizado`);
      fetchReports();
    } catch (error) {
      showToast(error.message, 'error');
    }
  }

  function toggleSelect(id) {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id); else next.add(id);
      return next;
    });
  }

  function toggleSelectAll() {
    setSelectedIds((prev) => (prev.size === reports.length ? new Set() : new Set(reports.map((r) => r.id))));
  }

  async function bulkUpdateStatus() {
    if (selectedIds.size === 0) return;
    setBulkWorking(true);
    try {
      const ids = [...selectedIds];
      const results = await Promise.all(ids.map((id) =>
        fetch(`/api/reports/${id}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ status: bulkStatus }),
        })
      ));
      const failed = results.filter((r) => !r.ok).length;
      showToast(
        failed > 0
          ? `${ids.length - failed} de ${ids.length} actualizados (${failed} fallaron)`
          : `${ids.length} reportes marcados como ${STATUS_LABELS[bulkStatus].toLowerCase()}`,
        failed > 0 ? 'error' : 'success'
      );
      fetchReports();
    } finally {
      setBulkWorking(false);
    }
  }

  async function bulkArchive() {
    if (selectedIds.size === 0) return;
    setBulkWorking(true);
    try {
      const ids = [...selectedIds];
      const results = await Promise.all(ids.map((id) =>
        fetch(`/api/reports/${id}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ archived: true }),
        })
      ));
      const failed = results.filter((r) => !r.ok).length;
      showToast(failed > 0 ? `${ids.length - failed} de ${ids.length} archivados` : `${ids.length} reportes archivados`);
      fetchReports();
    } finally {
      setBulkWorking(false);
    }
  }

  async function runAiAnalysis() {
    if (!selectedReport) return;
    setAiLoading(true);
    setAiError(null);
    setAiAnalysis(null);
    try {
      const res = await fetch(`/api/reports/${selectedReport.id}/analyze`, { method: 'POST' });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'No se pudo analizar');
      setAiAnalysis(data.analysis);
    } catch (error) {
      setAiError(error.message);
    } finally {
      setAiLoading(false);
    }
  }

  async function openTicketById(id) {
    const inList = reports.find((r) => r.id === id);
    if (inList) {
      openTicket(inList);
      return;
    }
    try {
      const res = await fetch(`/api/reports/${id}`);
      const data = await res.json();
      if (res.ok) openTicket(data.report);
    } catch (error) {
      console.error('Failed to fetch related report:', error);
    }
  }

  function reportsToCsv(list) {
    const headers = ['ID', 'Severidad', 'Estado', 'Descripción', 'Plataforma', 'País', 'Analista', 'URL', 'Tiene Imagen', 'Fecha'];
    const escape = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const rows = list.map(r => [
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
    if (reports.length === 0) return;
    const csv = reportsToCsv(reports);
    const blob = new Blob(['﻿' + csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `operation-inbox-reportes-${new Date().toISOString().split('T')[0]}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  // Stats
  const stats = {
    total: reports.length,
    critical: reports.filter(r => r.severity === 'critical').length,
    high: reports.filter(r => r.severity === 'high').length,
    pending: reports.filter(r => r.status === 'pending').length,
  };

  function formatDate(dateStr) {
    const d = new Date(dateStr + 'Z');
    return d.toLocaleDateString('es-CO', { month: 'short', day: 'numeric' }) + ' · ' +
           d.toLocaleTimeString('es-CO', { hour: '2-digit', minute: '2-digit', hour12: true });
  }

  function truncate(text, max = 80) {
    return text.length > max ? text.substring(0, max) + '...' : text;
  }

  function openTicket(report) {
    setEditMode(false);
    setSelectedReport(report);
    setAiAnalysis(null);
    setAiError(null);
  }

  return (
    <>
      <Navbar />
      <main style={{ minHeight: '100vh', padding: '32px 24px 80px' }}>
        <div style={{ maxWidth: '1200px', margin: '0 auto' }}>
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
                <span className="gradient-text">Dashboard</span>
              </h1>
              <p style={{ color: 'var(--color-text-secondary)', fontSize: '0.9rem' }}>
                Monitorea, filtra y gestiona todos los reportes entrantes.
              </p>
            </div>
            <div style={{ display: 'flex', gap: '8px' }}>
              <button
                onClick={exportCsv}
                className="btn-secondary"
                style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.85rem' }}
                disabled={reports.length === 0}
              >
                <Download size={14} /> Exportar CSV
              </button>
              <button
                onClick={fetchReports}
                className="btn-secondary"
                style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.85rem' }}
              >
                <RefreshCw size={14} /> Actualizar
              </button>
            </div>
          </div>

          {/* Stat Cards */}
          <div className="animate-fade-in-up animate-delay-1" style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
            gap: '12px',
            marginBottom: '24px',
          }}>
            <div className="stat-card">
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
                <Inbox size={16} color="var(--color-accent-blue)" />
                <span style={{ fontSize: '0.7rem', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.08em', color: 'var(--color-text-muted)' }}>Total</span>
              </div>
              <p style={{ fontSize: '1.8rem', fontWeight: 700 }}>{stats.total}</p>
            </div>
            <div className="stat-card">
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
                <ShieldAlert size={16} color="#E5484D" />
                <span style={{ fontSize: '0.7rem', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.08em', color: 'var(--color-text-muted)' }}>Crítico</span>
              </div>
              <p style={{ fontSize: '1.8rem', fontWeight: 700, color: '#E5484D' }}>{stats.critical}</p>
            </div>
            <div className="stat-card">
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
                <TrendingUp size={16} color="#B37500" />
                <span style={{ fontSize: '0.7rem', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.08em', color: 'var(--color-text-muted)' }}>Alto</span>
              </div>
              <p style={{ fontSize: '1.8rem', fontWeight: 700, color: '#B37500' }}>{stats.high}</p>
            </div>
            <div className="stat-card">
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
                <Clock size={16} color="#00877D" />
                <span style={{ fontSize: '0.7rem', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.08em', color: 'var(--color-text-muted)' }}>Pendiente</span>
              </div>
              <p style={{ fontSize: '1.8rem', fontWeight: 700, color: '#00877D' }}>{stats.pending}</p>
            </div>
          </div>

          {/* Filters */}
          <div className="animate-fade-in-up animate-delay-2" style={{
            display: 'flex',
            gap: '12px',
            marginBottom: '20px',
            flexWrap: 'wrap',
            alignItems: 'center',
          }}>
            <Filter size={16} color="var(--color-text-muted)" />
            <select
              className="form-input"
              value={filters.severity}
              onChange={(e) => setFilters({ ...filters, severity: e.target.value })}
              style={{ width: 'auto', fontSize: '0.85rem', padding: '8px 36px 8px 12px' }}
            >
              <option value="all">Todas las Severidades</option>
              <option value="critical">Crítico</option>
              <option value="high">Alto</option>
              <option value="medium">Medio</option>
              <option value="low">Bajo</option>
            </select>
            <select
              className="form-input"
              value={filters.status}
              onChange={(e) => setFilters({ ...filters, status: e.target.value })}
              style={{ width: 'auto', fontSize: '0.85rem', padding: '8px 36px 8px 12px' }}
            >
              <option value="all">Todos los Estados</option>
              <option value="pending">Pendiente</option>
              <option value="reviewed">Revisado</option>
              <option value="escalated">Escalado</option>
              <option value="resolved">Resuelto</option>
            </select>
            <select
              className="form-input"
              value={filters.archived}
              onChange={(e) => setFilters({ ...filters, archived: e.target.value })}
              style={{ width: 'auto', fontSize: '0.85rem', padding: '8px 36px 8px 12px' }}
            >
              <option value="0">Activos</option>
              <option value="1">Archivados</option>
              <option value="all">Todos</option>
            </select>
          </div>

          {/* Bulk action bar */}
          {selectedIds.size > 0 && (
            <div className="animate-fade-in-up glass-card" style={{
              display: 'flex',
              alignItems: 'center',
              gap: '12px',
              padding: '12px 16px',
              marginBottom: '16px',
              flexWrap: 'wrap',
              borderColor: 'var(--color-accent-blue)',
            }}>
              <span style={{ fontSize: '0.85rem', fontWeight: 600 }}>
                {selectedIds.size} seleccionado{selectedIds.size !== 1 ? 's' : ''}
              </span>
              <select
                className="form-input"
                value={bulkStatus}
                onChange={(e) => setBulkStatus(e.target.value)}
                style={{ width: 'auto', fontSize: '0.8rem', padding: '6px 28px 6px 10px' }}
              >
                <option value="pending">Pendiente</option>
                <option value="reviewed">Revisado</option>
                <option value="escalated">Escalado</option>
                <option value="resolved">Resuelto</option>
              </select>
              <button onClick={bulkUpdateStatus} disabled={bulkWorking} className="btn-secondary" style={{ fontSize: '0.8rem' }}>
                Aplicar Estado
              </button>
              <button onClick={bulkArchive} disabled={bulkWorking} className="btn-secondary" style={{ fontSize: '0.8rem', display: 'flex', alignItems: 'center', gap: '6px' }}>
                <Archive size={14} /> Archivar Seleccionados
              </button>
              <button onClick={() => setSelectedIds(new Set())} className="btn-secondary" style={{ fontSize: '0.8rem', marginLeft: 'auto' }}>
                Cancelar selección
              </button>
            </div>
          )}

          {/* Table */}
          <div className="animate-fade-in-up animate-delay-3 glass-card" style={{ overflow: 'hidden' }}>
            {loading ? (
              <div style={{ padding: '60px', textAlign: 'center', color: 'var(--color-text-muted)' }}>
                Cargando reportes...
              </div>
            ) : reports.length === 0 ? (
              <div style={{ padding: '60px', textAlign: 'center' }}>
                <Inbox size={48} color="var(--color-text-muted)" style={{ margin: '0 auto 16px' }} />
                <p style={{ color: 'var(--color-text-muted)', fontSize: '0.95rem' }}>No se encontraron reportes.</p>
                <p style={{ color: 'var(--color-text-muted)', fontSize: '0.8rem' }}>Intenta ajustar tus filtros.</p>
              </div>
            ) : (
              <div style={{ overflowX: 'auto' }}>
                <table className="data-table">
                  <thead>
                    <tr>
                      <th style={{ width: '32px' }}>
                        <input
                          type="checkbox"
                          checked={selectedIds.size > 0 && selectedIds.size === reports.length}
                          onChange={toggleSelectAll}
                        />
                      </th>
                      <th>#</th>
                      <th>Severidad</th>
                      <th>Descripción</th>
                      <th>Plataforma</th>
                      <th>País</th>
                      <th>Analista</th>
                      <th>Fecha</th>
                      <th>Estado</th>
                    </tr>
                  </thead>
                  <tbody>
                    {reports.map((report) => (
                      <tr key={report.id} onClick={() => openTicket(report)} style={{ cursor: 'pointer' }}>
                        <td onClick={(e) => e.stopPropagation()}>
                          <input
                            type="checkbox"
                            checked={selectedIds.has(report.id)}
                            onChange={() => toggleSelect(report.id)}
                          />
                        </td>
                        <td style={{ fontWeight: 600, color: 'var(--color-text-muted)', fontSize: '0.8rem' }}>
                          #{report.id}
                        </td>
                        <td>
                          <span className={`badge badge-${report.severity}`}>
                            {SEVERITY_LABELS[report.severity]}
                          </span>
                        </td>
                        <td style={{ maxWidth: '300px' }}>
                          <p style={{ fontSize: '0.85rem', marginBottom: '4px' }}>{truncate(report.description)}</p>
                          {report.url ? (
                            <span
                              onClick={(e) => { e.stopPropagation(); window.open(report.url, '_blank', 'noopener,noreferrer'); }}
                              style={{
                                fontSize: '0.75rem',
                                color: 'var(--color-accent-blue)',
                                textDecoration: 'none',
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '4px',
                                cursor: 'pointer',
                              }}
                            >
                              <ExternalLink size={10} /> {truncate(report.url, 40)}
                            </span>
                          ) : report.image_data ? (
                            <span style={{
                              fontSize: '0.75rem',
                              color: 'var(--color-text-muted)',
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '4px',
                            }}>
                              <ImageIcon size={10} /> Ver imagen adjunta
                            </span>
                          ) : (
                            <span style={{ fontSize: '0.75rem', color: 'var(--color-text-muted)' }}>Sin evidencia adjunta</span>
                          )}
                        </td>
                        <td style={{ fontSize: '0.85rem', color: 'var(--color-text-secondary)' }}>
                          {report.platform || '—'}
                        </td>
                        <td style={{ fontSize: '0.85rem', color: 'var(--color-text-secondary)' }}>
                          {report.country || '—'}
                        </td>
                        <td style={{ fontSize: '0.85rem', color: 'var(--color-text-secondary)' }}>
                          {report.analyst_name || 'Anónimo'}
                        </td>
                        <td style={{ fontSize: '0.8rem', color: 'var(--color-text-muted)', whiteSpace: 'nowrap' }}>
                          {formatDate(report.created_at)}
                        </td>
                        <td>
                          <span className={`badge status-${report.status}`}>
                            {STATUS_LABELS[report.status]}
                          </span>
                          {!!report.archived && (
                            <span style={{ marginLeft: '6px', fontSize: '0.7rem', color: 'var(--color-text-muted)' }}>
                              (archivado)
                            </span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>

        {/* Ticket detail modal */}
        {selectedReport && (
          <div
            onClick={() => setSelectedReport(null)}
            style={{
              position: 'fixed',
              inset: 0,
              background: 'rgba(0,0,0,0.5)',
              zIndex: 60,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              padding: '24px',
            }}
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="glass-card"
              style={{ maxWidth: '920px', width: '100%', maxHeight: '80vh', overflowY: 'auto', padding: '28px' }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '20px', gap: '12px' }}>
                <div>
                  <p style={{ fontSize: '0.75rem', color: 'var(--color-text-muted)', fontFamily: 'var(--font-mono)' }}>
                    TICKET #{selectedReport.id}
                  </p>
                  <div style={{ display: 'flex', gap: '8px', marginTop: '6px', flexWrap: 'wrap' }}>
                    <span className={`badge badge-${selectedReport.severity}`}>{SEVERITY_LABELS[selectedReport.severity]}</span>
                    <span className={`badge status-${selectedReport.status}`}>{STATUS_LABELS[selectedReport.status]}</span>
                    {!!selectedReport.archived && <span className="badge" style={{ background: 'var(--color-bg-secondary)', color: 'var(--color-text-muted)' }}>Archivado</span>}
                  </div>
                </div>
                <div style={{ display: 'flex', gap: '8px' }}>
                  {!editMode && (
                    <>
                      <button onClick={runAiAnalysis} disabled={aiLoading} className="btn-secondary" title="Analizar con IA" style={{ padding: '8px', display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.8rem' }}>
                        <Sparkles size={16} /> {aiLoading ? 'Analizando...' : 'Analizar con IA'}
                      </button>
                      <button onClick={startEdit} className="btn-secondary" title="Editar" style={{ padding: '8px' }}>
                        <Pencil size={16} />
                      </button>
                    </>
                  )}
                  <button onClick={() => toggleArchived(selectedReport)} className="btn-secondary" title={selectedReport.archived ? 'Restaurar' : 'Archivar'} style={{ padding: '8px' }}>
                    {selectedReport.archived ? <ArchiveRestore size={16} /> : <Archive size={16} />}
                  </button>
                  <button onClick={() => deleteReport(selectedReport.id)} className="btn-secondary" title="Eliminar" style={{ padding: '8px', color: '#E5484D' }}>
                    <Trash2 size={16} />
                  </button>
                  <button onClick={() => setSelectedReport(null)} className="btn-secondary" style={{ padding: '8px' }}>
                    <X size={16} />
                  </button>
                </div>
              </div>

              {/* AI analysis result */}
              {(aiError || aiAnalysis) && (
                <div style={{
                  marginBottom: '20px',
                  padding: '14px 16px',
                  borderRadius: '8px',
                  border: `1px solid ${aiError ? 'rgba(229,72,77,0.3)' : 'rgba(0,169,157,0.3)'}`,
                  background: aiError ? 'rgba(229,72,77,0.05)' : 'rgba(0,169,157,0.05)',
                }}>
                  {aiError ? (
                    <p style={{ fontSize: '0.85rem', color: '#E5484D' }}>{aiError}</p>
                  ) : (
                    <>
                      {aiAnalysis.falsePositiveRisk && (
                        <p style={{ fontSize: '0.85rem', marginBottom: aiAnalysis.relatedReportIds.length > 0 ? '10px' : 0 }}>
                          <strong>⚠ Posible falso positivo:</strong> {aiAnalysis.falsePositiveReason}
                        </p>
                      )}
                      {aiAnalysis.relatedReportIds.length > 0 && (
                        <div>
                          <p style={{ fontSize: '0.85rem', marginBottom: '6px' }}>
                            <strong>Posiblemente relacionado con:</strong> {aiAnalysis.relatedReason}
                          </p>
                          <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                            {aiAnalysis.relatedReportIds.map((id) => (
                              <button
                                key={id}
                                onClick={() => openTicketById(id)}
                                className="btn-secondary"
                                style={{ fontSize: '0.75rem', padding: '4px 10px', display: 'flex', alignItems: 'center', gap: '4px' }}
                              >
                                <Link2 size={12} /> #{id}
                              </button>
                            ))}
                          </div>
                        </div>
                      )}
                      {!aiAnalysis.falsePositiveRisk && aiAnalysis.relatedReportIds.length === 0 && (
                        <p style={{ fontSize: '0.85rem', color: 'var(--color-text-secondary)' }}>
                          Sin señales de falso positivo ni reportes relacionados detectados.
                        </p>
                      )}
                    </>
                  )}
                </div>
              )}

              {editMode ? (
                <div>
                  <div style={{ marginBottom: '16px' }}>
                    <p className="form-label" style={{ fontSize: '0.7rem' }}>Descripción</p>
                    <textarea
                      className="form-input"
                      rows={4}
                      value={editForm.description}
                      onChange={(e) => setEditForm({ ...editForm, description: e.target.value })}
                      style={{ resize: 'vertical' }}
                    />
                  </div>
                  <div style={{ marginBottom: '16px' }}>
                    <p className="form-label" style={{ fontSize: '0.7rem' }}>URL</p>
                    <input
                      type="url"
                      className="form-input"
                      value={editForm.url}
                      onChange={(e) => setEditForm({ ...editForm, url: e.target.value })}
                      placeholder="https://marketplace.com/listado/..."
                    />
                  </div>
                  <div style={{ marginBottom: '20px' }}>
                    <p className="form-label" style={{ fontSize: '0.7rem' }}>Imagen</p>
                    {editForm.image_data && (
                      <img src={editForm.image_data} alt="Evidencia" style={{ width: '160px', borderRadius: '8px', marginBottom: '8px', border: '1px solid var(--color-border)' }} />
                    )}
                    <div style={{ display: 'flex', gap: '8px' }}>
                      <button type="button" onClick={() => fileInputRef.current?.click()} className="btn-secondary" style={{ fontSize: '0.8rem' }}>
                        {editForm.image_data ? 'Reemplazar imagen' : 'Agregar imagen'}
                      </button>
                      {editForm.image_data && (
                        <button type="button" onClick={() => setEditForm({ ...editForm, image_data: null, image_mime_type: null })} className="btn-secondary" style={{ fontSize: '0.8rem' }}>
                          Quitar imagen
                        </button>
                      )}
                      <input ref={fileInputRef} type="file" accept="image/*" onChange={handleEditImageChange} style={{ display: 'none' }} />
                    </div>
                  </div>
                  <div style={{ display: 'flex', gap: '8px' }}>
                    <button onClick={saveEdit} className="btn-primary" style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.85rem' }}>
                      <Save size={14} /> Guardar Cambios
                    </button>
                    <button onClick={() => setEditMode(false)} className="btn-secondary" style={{ fontSize: '0.85rem' }}>
                      Cancelar
                    </button>
                  </div>
                </div>
              ) : (
                <div style={{ display: 'grid', gridTemplateColumns: selectedReport.image_data ? '1fr 1fr' : '1fr', gap: '28px' }}>
                  {/* Left: description + evidence */}
                  <div>
                    <p style={{ fontSize: '0.95rem', lineHeight: 1.6, marginBottom: '16px' }}>
                      {selectedReport.description}
                    </p>

                    {selectedReport.image_data ? (
                      <img
                        src={selectedReport.image_data}
                        alt="Evidencia adjunta"
                        style={{ width: '100%', maxHeight: '340px', objectFit: 'contain', borderRadius: '10px', border: '1px solid var(--color-border)', background: 'var(--color-bg-secondary)' }}
                      />
                    ) : selectedReport.url ? (
                      <a href={selectedReport.url} target="_blank" rel="noopener noreferrer" style={{
                        fontSize: '0.85rem', color: 'var(--color-accent-blue)', wordBreak: 'break-all',
                        display: 'inline-flex', alignItems: 'center', gap: '4px',
                      }}>
                        <ExternalLink size={12} /> {selectedReport.url}
                      </a>
                    ) : (
                      <p style={{ fontSize: '0.85rem', color: 'var(--color-text-muted)' }}>Sin evidencia adjunta</p>
                    )}
                  </div>

                  {/* Right: metadata + status changer */}
                  <div>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px', marginBottom: '20px' }}>
                      {selectedReport.image_data && (
                        <div style={{ gridColumn: '1 / -1' }}>
                          <p className="form-label" style={{ fontSize: '0.7rem' }}>URL</p>
                          {selectedReport.url ? (
                            <a href={selectedReport.url} target="_blank" rel="noopener noreferrer" style={{
                              fontSize: '0.85rem', color: 'var(--color-accent-blue)', wordBreak: 'break-all',
                              display: 'inline-flex', alignItems: 'center', gap: '4px',
                            }}>
                              <ExternalLink size={12} /> {selectedReport.url}
                            </a>
                          ) : (
                            <p style={{ fontSize: '0.85rem', color: 'var(--color-text-muted)' }}>Sin URL</p>
                          )}
                        </div>
                      )}
                      <div>
                        <p className="form-label" style={{ fontSize: '0.7rem' }}>Plataforma</p>
                        <p style={{ fontSize: '0.85rem' }}>{selectedReport.platform || '—'}</p>
                      </div>
                      <div>
                        <p className="form-label" style={{ fontSize: '0.7rem' }}>País</p>
                        <p style={{ fontSize: '0.85rem' }}>{selectedReport.country || '—'}</p>
                      </div>
                      <div>
                        <p className="form-label" style={{ fontSize: '0.7rem' }}>Analista</p>
                        <p style={{ fontSize: '0.85rem' }}>{selectedReport.analyst_name || 'Anónimo'}</p>
                      </div>
                      <div>
                        <p className="form-label" style={{ fontSize: '0.7rem' }}>Creado</p>
                        <p style={{ fontSize: '0.85rem' }}>{formatDate(selectedReport.created_at)}</p>
                      </div>
                      <div style={{ gridColumn: '1 / -1' }}>
                        <p className="form-label" style={{ fontSize: '0.7rem' }}>Actualizado</p>
                        <p style={{ fontSize: '0.85rem' }}>{formatDate(selectedReport.updated_at)}</p>
                      </div>
                    </div>

                    <div>
                      <p className="form-label" style={{ fontSize: '0.7rem' }}>Cambiar Estado</p>
                      <select
                        className="form-input"
                        value={selectedReport.status}
                        onChange={(e) => updateStatus(selectedReport.id, e.target.value)}
                        style={{ fontSize: '0.85rem' }}
                      >
                        <option value="pending">Pendiente</option>
                        <option value="reviewed">Revisado</option>
                        <option value="escalated">Escalado</option>
                        <option value="resolved">Resuelto</option>
                      </select>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Toast */}
        {toast && (
          <div className={`toast toast-${toast.type}`}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <CheckCircle2 size={18} /> {toast.message}
            </div>
          </div>
        )}
      </main>
    </>
  );
}
