// Display labels for internal enum values. Keys stay in English (low/medium/high/critical,
// pending/reviewed/escalated/resolved) since they're the DB/API contract — only what the
// user reads gets translated, so no schema or validation logic has to change.

const SEVERITY_LABELS = {
  low: 'Bajo',
  medium: 'Medio',
  high: 'Alto',
  critical: 'Crítico',
};

const STATUS_LABELS = {
  pending: 'Pendiente',
  reviewed: 'Revisado',
  escalated: 'Escalado',
  resolved: 'Resuelto',
};

module.exports = { SEVERITY_LABELS, STATUS_LABELS };
