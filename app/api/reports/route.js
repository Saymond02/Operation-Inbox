import { NextResponse } from 'next/server';

// Dynamic import for better-sqlite3 (Node.js only)
async function getDatabase() {
  const { getDb } = require('@/lib/db');
  return getDb();
}

export async function GET(request) {
  try {
    const db = await getDatabase();
    const { searchParams } = new URL(request.url);
    
    const severity = searchParams.get('severity');
    const status = searchParams.get('status');
    const date = searchParams.get('date');
    const archived = searchParams.get('archived'); // 'all' | '1' | null (default: exclude archived)

    let query = 'SELECT * FROM reports WHERE 1=1';
    const params = {};

    if (archived === '1') {
      query += ' AND archived = 1';
    } else if (archived !== 'all') {
      query += ' AND archived = 0';
    }

    if (severity && severity !== 'all') {
      query += ' AND severity = @severity';
      params.severity = severity;
    }

    if (status && status !== 'all') {
      query += ' AND status = @status';
      params.status = status;
    }

    if (date) {
      query += ' AND DATE(created_at) = @date';
      params.date = date;
    }

    query += ' ORDER BY created_at DESC';

    const reports = db.prepare(query).all(params);
    return NextResponse.json({ reports });
  } catch (error) {
    console.error('GET /api/reports error:', error);
    return NextResponse.json({ error: 'No se pudieron obtener los reportes' }, { status: 500 });
  }
}

export async function POST(request) {
  try {
    const db = await getDatabase();
    const body = await request.json();
    const { createReport, ReportValidationError } = require('@/lib/reports');

    let result;
    try {
      result = createReport(db, body);
    } catch (err) {
      if (err instanceof ReportValidationError) {
        return NextResponse.json({ error: err.message }, { status: 400 });
      }
      throw err;
    }

    return NextResponse.json({
      success: true,
      id: result.id,
      duplicateWarning: result.duplicateWarning,
    }, { status: 201 });
  } catch (error) {
    console.error('POST /api/reports error:', error);
    return NextResponse.json({ error: 'No se pudo crear el reporte' }, { status: 500 });
  }
}
