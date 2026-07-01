'use client';

import { useState, useRef } from 'react';
import Navbar from '../components/Navbar';
import { Send, AlertTriangle, CheckCircle2, Link2, FileText, Tag, Globe, MapPin, User, Image as ImageIcon, X } from 'lucide-react';
import { SEVERITY_LABELS } from '@/lib/labels';

const MAX_IMAGE_BYTES = 5 * 1024 * 1024; // 5MB

export default function SubmitPage() {
  const [form, setForm] = useState({
    url: '',
    description: '',
    severity: '',
    platform: '',
    country: '',
    analyst_name: '',
  });
  const [image, setImage] = useState(null); // { data, mimeType, previewUrl, name }
  const fileInputRef = useRef(null);
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState(null);
  const [duplicateWarning, setDuplicateWarning] = useState(null);

  function handleImageChange(e) {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > MAX_IMAGE_BYTES) {
      showToast('La imagen es demasiado grande (máx. 5MB).', 'error');
      e.target.value = '';
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      setImage({ data: reader.result, mimeType: file.type, previewUrl: reader.result, name: file.name });
    };
    reader.readAsDataURL(file);
  }

  function removeImage() {
    setImage(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  }

  const platforms = ['Amazon', 'MercadoLibre', 'Shopee', 'Lazada', 'OLX', 'Tokopedia', 'TikTok Shop', 'Facebook Marketplace', 'Wish', 'Otra'];
  const countries = ['Brasil', 'Colombia', 'Filipinas', 'Indonesia', 'México', 'Otro'];

  function showToast(message, type = 'success') {
    setToast({ message, type });
    setTimeout(() => setToast(null), 4000);
  }

  async function handleSubmit(e) {
    e.preventDefault();

    if (!form.url && !image) {
      showToast('Provee una URL del listado o adjunta una imagen — se requiere al menos una.', 'error');
      return;
    }
    if (!form.description || !form.severity) {
      showToast('Por favor completa la descripción y la severidad.', 'error');
      return;
    }

    setLoading(true);
    setDuplicateWarning(null);

    try {
      const res = await fetch('/api/reports', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...form,
          url: form.url || null,
          image_data: image?.data || null,
          image_mime_type: image?.mimeType || null,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || 'No se pudo enviar el reporte');
      }

      if (data.duplicateWarning) {
        setDuplicateWarning(data.duplicateWarning);
      }

      showToast(`¡Reporte #${data.id} enviado con éxito!`, 'success');
      setForm({ url: '', description: '', severity: '', platform: '', country: '', analyst_name: '' });
      removeImage();
    } catch (error) {
      showToast(error.message, 'error');
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <Navbar />
      <main style={{ minHeight: '100vh', padding: '40px 24px 80px' }}>
        <div style={{ maxWidth: '640px', margin: '0 auto' }}>
          {/* Header */}
          <div className="animate-fade-in-up" style={{ marginBottom: '32px' }}>
            <h1 style={{
              fontSize: '1.8rem',
              fontWeight: 700,
              marginBottom: '8px',
            }}>
              Enviar un <span className="gradient-text">Reporte</span>
            </h1>
            <p style={{ color: 'var(--color-text-secondary)', fontSize: '0.95rem' }}>
              Reporta un listado sospechoso. Todos los campos obligatorios deben completarse.
            </p>
          </div>

          {/* Form */}
          <form onSubmit={handleSubmit}>
            {/* URL or Image - at least one required */}
            <div className="animate-fade-in-up animate-delay-1" style={{ marginBottom: '20px' }}>
              <label className="form-label">
                <Link2 size={12} style={{ display: 'inline', verticalAlign: 'middle', marginRight: '4px' }} />
                URL del Listado {!image && '*'}
              </label>
              <input
                type="url"
                className="form-input"
                placeholder="https://marketplace.com/listado/..."
                value={form.url}
                onChange={(e) => setForm({ ...form, url: e.target.value })}
                disabled={!!image}
              />
              <p style={{ fontSize: '0.75rem', color: 'var(--color-text-muted)', margin: '6px 0' }}>
                ¿No hay un link limpio en esta app? Adjunta una captura de pantalla en su lugar.
              </p>

              {!image ? (
                <label
                  htmlFor="image-upload"
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '8px',
                    padding: '14px',
                    borderRadius: '12px',
                    border: '1px dashed var(--color-border)',
                    color: 'var(--color-text-secondary)',
                    fontSize: '0.85rem',
                    cursor: 'pointer',
                  }}
                >
                  <ImageIcon size={16} /> Adjuntar una captura del listado
                  <input
                    id="image-upload"
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handleImageChange}
                    style={{ display: 'none' }}
                  />
                </label>
              ) : (
                <div style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '12px',
                  padding: '10px',
                  borderRadius: '12px',
                  border: '1px solid var(--color-border)',
                }}>
                  <img
                    src={image.previewUrl}
                    alt="Vista previa del listado"
                    style={{ width: '48px', height: '48px', objectFit: 'cover', borderRadius: '8px' }}
                  />
                  <span style={{ fontSize: '0.8rem', color: 'var(--color-text-secondary)', flex: 1 }}>{image.name}</span>
                  <button type="button" onClick={removeImage} className="btn-secondary" style={{ padding: '6px' }}>
                    <X size={14} />
                  </button>
                </div>
              )}
            </div>

            {/* Description - Required */}
            <div className="animate-fade-in-up animate-delay-2" style={{ marginBottom: '20px' }}>
              <label className="form-label">
                <FileText size={12} style={{ display: 'inline', verticalAlign: 'middle', marginRight: '4px' }} />
                Descripción *
              </label>
              <textarea
                className="form-input"
                placeholder="Describe el listado: producto, nombre del vendedor, comparación de precio, evidencia de falsificación..."
                rows={4}
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                required
                style={{ resize: 'vertical', minHeight: '100px' }}
              />
            </div>

            {/* Severity - Required (with Auto option) */}
            <div className="animate-fade-in-up animate-delay-3" style={{ marginBottom: '20px' }}>
              <label className="form-label">
                <Tag size={12} style={{ display: 'inline', verticalAlign: 'middle', marginRight: '4px' }} />
                Severidad *
              </label>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '8px' }}>
                {['low', 'medium', 'high', 'critical'].map((sev) => (
                  <button
                    key={sev}
                    type="button"
                    onClick={() => setForm({ ...form, severity: sev })}
                    className={`badge badge-${sev}`}
                    style={{
                      padding: '10px 8px',
                      cursor: 'pointer',
                      justifyContent: 'center',
                      fontSize: '0.8rem',
                      transition: 'all 0.2s ease',
                      transform: form.severity === sev ? 'scale(1.05)' : 'scale(1)',
                      boxShadow: form.severity === sev ? `0 0 0 2px ${
                        sev === 'critical' ? 'rgba(229,72,77,0.4)' :
                        sev === 'high' ? 'rgba(240,162,2,0.4)' :
                        sev === 'medium' ? 'rgba(0,169,157,0.4)' :
                        'rgba(155,160,166,0.4)'
                      }` : 'none',
                      opacity: form.severity && form.severity !== 'auto' && form.severity !== sev ? 0.4 : 1,
                    }}
                  >
                    {sev === 'critical' && '🔴 '}
                    {sev === 'high' && '🟠 '}
                    {sev === 'medium' && '🟡 '}
                    {sev === 'low' && '🟢 '}
                    {SEVERITY_LABELS[sev]}
                  </button>
                ))}
              </div>
              {!form.severity && (
                <p style={{ fontSize: '0.75rem', color: 'var(--color-text-muted)', marginTop: '6px' }}>
                  Selecciona un nivel de severidad para continuar.
                </p>
              )}
            </div>

            {/* Optional Fields */}
            <div className="animate-fade-in-up animate-delay-4" style={{
              marginBottom: '20px',
              padding: '20px',
              borderRadius: '16px',
              background: 'var(--color-bg-secondary)',
              border: '1px solid var(--color-border)',
            }}>
              <p style={{
                fontSize: '0.75rem',
                fontWeight: 600,
                textTransform: 'uppercase',
                letterSpacing: '0.08em',
                color: 'var(--color-text-muted)',
                marginBottom: '16px',
              }}>
                Campos Opcionales
              </p>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', marginBottom: '12px' }}>
                {/* Platform */}
                <div>
                  <label className="form-label" style={{ fontSize: '0.75rem' }}>
                    <Globe size={10} style={{ display: 'inline', verticalAlign: 'middle', marginRight: '4px' }} />
                    Plataforma
                  </label>
                  <select
                    className="form-input"
                    value={form.platform}
                    onChange={(e) => setForm({ ...form, platform: e.target.value })}
                    style={{ fontSize: '0.85rem', padding: '10px 12px' }}
                  >
                    <option value="">Seleccionar...</option>
                    {platforms.map(p => <option key={p} value={p}>{p}</option>)}
                  </select>
                </div>

                {/* Country */}
                <div>
                  <label className="form-label" style={{ fontSize: '0.75rem' }}>
                    <MapPin size={10} style={{ display: 'inline', verticalAlign: 'middle', marginRight: '4px' }} />
                    País
                  </label>
                  <select
                    className="form-input"
                    value={form.country}
                    onChange={(e) => setForm({ ...form, country: e.target.value })}
                    style={{ fontSize: '0.85rem', padding: '10px 12px' }}
                  >
                    <option value="">Seleccionar...</option>
                    {countries.map(c => <option key={c} value={c}>{c}</option>)}
                  </select>
                </div>
              </div>

              {/* Analyst Name */}
              <div>
                <label className="form-label" style={{ fontSize: '0.75rem' }}>
                  <User size={10} style={{ display: 'inline', verticalAlign: 'middle', marginRight: '4px' }} />
                  Tu Nombre
                </label>
                <input
                  type="text"
                  className="form-input"
                  placeholder="ej., Raj P."
                  value={form.analyst_name}
                  onChange={(e) => setForm({ ...form, analyst_name: e.target.value })}
                  style={{ fontSize: '0.85rem', padding: '10px 12px' }}
                />
              </div>
            </div>

            {/* Duplicate Warning */}
            {duplicateWarning && (
              <div style={{
                padding: '14px 18px',
                borderRadius: '8px',
                background: 'rgba(0, 169, 157, 0.08)',
                border: '1px solid rgba(0, 169, 157, 0.3)',
                marginBottom: '20px',
                display: 'flex',
                alignItems: 'flex-start',
                gap: '10px',
              }}>
                <AlertTriangle size={18} color="#00877D" style={{ flexShrink: 0, marginTop: '2px' }} />
                <div>
                  <p style={{ fontSize: '0.85rem', color: '#00877D', fontWeight: 600, marginBottom: '2px' }}>
                    URL Duplicada Detectada
                  </p>
                  <p style={{ fontSize: '0.8rem', color: 'var(--color-text-secondary)' }}>
                    {duplicateWarning.message}
                  </p>
                </div>
              </div>
            )}

            {/* Submit Button */}
            <button
              type="submit"
              className="btn-primary"
              disabled={loading}
              style={{
                width: '100%',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '8px',
                fontSize: '1rem',
                padding: '14px',
              }}
            >
              {loading ? (
                <>Enviando...</>
              ) : (
                <>
                  <Send size={18} /> Enviar Reporte
                </>
              )}
            </button>
          </form>
        </div>

        {/* Toast */}
        {toast && (
          <div className={`toast toast-${toast.type}`}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              {toast.type === 'success' && <CheckCircle2 size={18} />}
              {toast.type === 'error' && <AlertTriangle size={18} />}
              {toast.message}
            </div>
          </div>
        )}
      </main>
    </>
  );
}
