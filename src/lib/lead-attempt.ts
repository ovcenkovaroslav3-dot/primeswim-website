/** In-memory request lifecycle. Never persist this payload in browser storage. */
export type LeadAttempt = { id: string; payload: string; conflict?: boolean };
export function prepareLeadAttempt(
  previous: LeadAttempt | null, payload: string, confirmedPayload: string | undefined,
  newId: () => string,
): { kind: 'confirm' } | { kind: 'send'; attempt: LeadAttempt } {
  if (!previous) return { kind: 'send', attempt: { id: newId(), payload } };
  if (!previous.conflict && previous.payload === payload) return { kind: 'send', attempt: previous };
  if (confirmedPayload !== payload) return { kind: 'confirm' };
  return { kind: 'send', attempt: { id: newId(), payload } };
}
export function readDeliveredTicket(responseOk: boolean, data: unknown): string | null {
  if (!responseOk || typeof data !== 'object' || data === null) return null;
  const value = data as Record<string, unknown>;
  return value.ok === true && typeof value.ticket === 'string' && /^\d{4}-\d{4}$/.test(value.ticket)
    ? value.ticket : null;
}
