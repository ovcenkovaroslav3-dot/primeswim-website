/** Serialize data for an inline application/ld+json script, without an HTML end tag. */
export function serializeJsonLd(data: object): string {
  return JSON.stringify(data).replace(/</g, '\\u003c');
}
