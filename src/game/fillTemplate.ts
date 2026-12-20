/**
 * Replaces {placeholders} in a template, e.g. fill('Hi {name}!', { name: 'Flappy' }).
 * {{double braces}} (button markers like {{undo}}) are left alone.
 */
export function fill(template: string, vars: Record<string, string | number>): string {
  return template.replace(/(?<!\{)\{(\w+)\}(?!\})/g, (match, key: string) => String(vars[key] ?? match))
}
