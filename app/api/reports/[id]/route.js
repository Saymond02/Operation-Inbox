import { NextResponse } from 'next/server';

async function getDatabase() {
  const { getDb } = require('@/lib/db');
  return getDb();
}

const MAX_IMAGE_BYTES = 5 * 1024 * 1024; // 5MB, base64-encoded length

// Used to open a single ticket that isn't in the currently-loaded/filtered table view —
// e.g. jumping to a related report the AI analysis surfaced.
export async function GET(request, { params }) {
  try {
    const db = await getDatabase();
    const { id } = await params;

    const report = db.prepare('SELECT * FROM reports WHERE id = @id').get({ id: parseInt(id) });
    if (!report) {
      return NextResponse.json({ error: 'Reporte no encontrado' }, { status: 404 });
    }

    return NextResponse.json({ report });
  } catch (error) {
    console.error('GET /api/reports/[id] error:', error);
    return NextResponse.json({ error: 'No se pudo obtener el reporte' }, { status: 500 });
  }
}

// Partial update: any of status, archived, description, url, image_data, platform,
// country can be sent — only the fields present in the body are changed. Used for
// status changes, archiving, and editing evidence (URL/image) on an existing ticket.
export async function PATCH(request, { params }) {
  try {
    const db = await getDatabase();
    const { id } = await params;
    const body = await request.json();

    const existing = db.prepare('SELECT * FROM reports WHERE id = @id').get({ id: parseInt(id) });
    if (!existing) {
      return NextResponse.json({ error: 'Reporte no encontrado' }, { status: 404 });
    }

    const updates = {};

    if (body.status !== undefined) {
      if (!['pending', 'reviewed', 'escalated', 'resolved'].includes(body.status)) {
        return NextResponse.json(
          { error: 'Estado inválido. Debe ser: pending, reviewed, escalated o resolved' },
          { status: 400 }
        );
      }
      updates.status = body.status;
    }

    if (body.archived !== undefined) {
      updates.archived = body.archived ? 1 : 0;
    }

    if (body.description !== undefined) {
      if (!body.description) {
        return NextResponse.json({ error: 'La descripción no puede estar vacía' }, { status: 400 });
      }
      updates.description = body.description;
    }

    if (body.platform !== undefined) updates.platform = body.platform || '';
    if (body.country !== undefined) updates.country = body.country || '';

    if (body.url !== undefined) updates.url = body.url || null;

    if (body.image_data !== undefined) {
      if (body.image_data && body.image_data.length > MAX_IMAGE_BYTES) {
        return NextResponse.json({ error: 'La imagen es demasiado grande (máx. 5MB).' }, { status: 400 });
      }
      updates.image_data = body.image_data || null;
      updates.image_mime_type = body.image_data ? (body.image_mime_type || 'image/jpeg') : null;
    }

    // A ticket always needs a URL or an image — but only enforce this when the update
    // actually touches evidence. Otherwise a plain status/archive change on one of the
    // legacy no-evidence reports (the 7 in the seed dump that predate this rule) would
    // fail despite never modifying url/image_data at all.
    if (updates.url !== undefined || updates.image_data !== undefined) {
      const finalUrl = updates.url !== undefined ? updates.url : existing.url;
      const finalImage = updates.image_data !== undefined ? updates.image_data : existing.image_data;
      if (!finalUrl && !finalImage) {
        return NextResponse.json(
          { error: 'El reporte necesita una URL o una imagen — no se pueden quitar ambas.' },
          { status: 400 }
        );
      }
    }

    if (Object.keys(updates).length === 0) {
      return NextResponse.json({ error: 'Nada para actualizar' }, { status: 400 });
    }

    const setClause = Object.keys(updates).map((key) => `${key} = @${key}`).join(', ');
    const result = db.prepare(`
      UPDATE reports SET ${setClause}, updated_at = datetime('now') WHERE id = @id
    `).run({ ...updates, id: parseInt(id) });

    if (result.changes === 0) {
      return NextResponse.json({ error: 'Reporte no encontrado' }, { status: 404 });
    }

    const updated = db.prepare('SELECT * FROM reports WHERE id = @id').get({ id: parseInt(id) });
    return NextResponse.json({ success: true, report: updated });
  } catch (error) {
    console.error('PATCH /api/reports/[id] error:', error);
    return NextResponse.json({ error: 'No se pudo actualizar el reporte' }, { status: 500 });
  }
}

// Permanent delete — distinct from archiving (PATCH { archived: true }), which just
// hides a report from the default view without losing it.
export async function DELETE(request, { params }) {
  try {
    const db = await getDatabase();
    const { id } = await params;

    const result = db.prepare('DELETE FROM reports WHERE id = @id').run({ id: parseInt(id) });

    if (result.changes === 0) {
      return NextResponse.json({ error: 'Reporte no encontrado' }, { status: 404 });
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('DELETE /api/reports/[id] error:', error);
    return NextResponse.json({ error: 'No se pudo eliminar el reporte' }, { status: 500 });
  }
}
