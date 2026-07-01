import { NextResponse } from 'next/server';

async function getDatabase() {
  const { getDb } = require('@/lib/db');
  return getDb();
}

// On-demand only — triggered by the "Analizar con IA" button in the ticket modal.
// Never runs automatically, never writes to the report; purely informational for the coordinator.
export async function POST(request, { params }) {
  try {
    if (!process.env.GROQ_API_KEY) {
      return NextResponse.json(
        { error: 'GROQ_API_KEY no está configurado. Agrégalo en .env.local y reinicia el servidor.' },
        { status: 400 }
      );
    }

    const db = await getDatabase();
    const { id } = await params;

    const report = db.prepare('SELECT * FROM reports WHERE id = @id').get({ id: parseInt(id) });
    if (!report) {
      return NextResponse.json({ error: 'Reporte no encontrado' }, { status: 404 });
    }

    const candidates = db.prepare(
      "SELECT id, description, platform, country FROM reports WHERE archived = 0 AND id != @id ORDER BY created_at DESC LIMIT 40"
    ).all({ id: parseInt(id) });

    const { analyzeReport } = require('@/lib/aiAnalysis');
    const analysis = await analyzeReport(report, candidates);

    return NextResponse.json({ success: true, analysis });
  } catch (error) {
    console.error('POST /api/reports/[id]/analyze error:', error);
    return NextResponse.json({ error: error.message || 'No se pudo analizar el reporte' }, { status: 500 });
  }
}
