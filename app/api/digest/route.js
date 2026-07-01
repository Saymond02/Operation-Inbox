import { NextResponse } from 'next/server';

async function getDatabase() {
  const { getDb } = require('@/lib/db');
  return getDb();
}

export async function GET(request) {
  try {
    const db = await getDatabase();
    const { getDigestData } = require('@/lib/digest');
    const { searchParams } = new URL(request.url);
    const date = searchParams.get('date');
    const startDate = searchParams.get('startDate') || date || new Date().toISOString().split('T')[0];
    const endDate = searchParams.get('endDate') || startDate;

    const digestData = getDigestData(db, { startDate, endDate });
    return NextResponse.json(digestData);
  } catch (error) {
    console.error('GET /api/digest error:', error);
    return NextResponse.json({ error: 'No se pudo generar el resumen' }, { status: 500 });
  }
}
