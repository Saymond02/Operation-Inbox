// Shared validation + insert logic for creating a report.
// Used by both POST /api/reports (web form) and the Telegram bot (lib/telegramBot.js)
// so every intake channel enforces the exact same rules — one backend, multiple front doors.

const MAX_IMAGE_BYTES = 5 * 1024 * 1024; // 5MB, base64-encoded length
const VALID_SEVERITIES = ['low', 'medium', 'high', 'critical'];

class ReportValidationError extends Error {}

function createReport(db, { url, image_data, image_mime_type, description, severity, platform, country, analyst_name }) {
  // Per the case brief: a submission needs a URL OR an image, plus a description and severity.
  // Some marketplace apps (per the field report dump — Facebook Marketplace, Wish) don't expose
  // a clean shareable link, so requiring a URL unconditionally would reject valid reports.
  if (!url && !image_data) {
    throw new ReportValidationError('Provee una URL del listado o adjunta una imagen — se requiere al menos una.');
  }

  if (!description) {
    throw new ReportValidationError('Falta un campo obligatorio: descripción');
  }

  if (!VALID_SEVERITIES.includes(severity)) {
    throw new ReportValidationError('Severidad faltante o inválida. Debe ser: baja, media, alta o crítica.');
  }

  if (image_data && image_data.length > MAX_IMAGE_BYTES) {
    throw new ReportValidationError('La imagen es demasiado grande (máx. 5MB).');
  }

  // Check for duplicate URL (only meaningful when a URL was actually provided)
  let duplicateWarning = null;
  if (url) {
    const existing = db.prepare('SELECT id, created_at, analyst_name FROM reports WHERE url = @url').get({ url });
    if (existing) {
      duplicateWarning = {
        message: `Esta URL ya fue reportada el ${existing.created_at} por ${existing.analyst_name} (Reporte #${existing.id})`,
        existingId: existing.id,
      };
    }
  }

  const result = db.prepare(`
    INSERT INTO reports (url, image_data, image_mime_type, description, severity, platform, country, analyst_name)
    VALUES (@url, @image_data, @image_mime_type, @description, @severity, @platform, @country, @analyst_name)
  `).run({
    url: url || null,
    image_data: image_data || null,
    image_mime_type: image_data ? (image_mime_type || 'image/jpeg') : null,
    description,
    severity,
    platform: platform || '',
    country: country || '',
    analyst_name: analyst_name || 'Anónimo',
  });

  return { id: result.lastInsertRowid, duplicateWarning };
}

module.exports = { createReport, ReportValidationError, VALID_SEVERITIES };
