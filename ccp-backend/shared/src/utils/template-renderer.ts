/**
 * Replaces {{variable}} placeholders in a template string with corresponding values.
 * Supports nested access via dot notation (e.g., {{user.name}}).
 */
export function renderTemplate(
  template: string,
  data: Record<string, unknown>
): string {
  return template.replace(/\{\{(\w+(?:\.\w+)*)\}\}/g, (_match, key: string) => {
    const keys = key.split(".");
    let value: unknown = data;
    for (const k of keys) {
      if (value && typeof value === "object") {
        value = (value as Record<string, unknown>)[k];
      } else {
        return `{{${key}}}`;
      }
    }
    return value !== undefined && value !== null ? String(value) : `{{${key}}}`;
  });
}
