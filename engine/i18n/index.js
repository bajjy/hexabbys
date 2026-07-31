import { CANONICAL_TEXT, EN } from "./strings.en.js";

export const DEFAULT_LOCALE = "en";
export const TRANSLATIONS = Object.freeze({ en: EN });
export const CANONICAL_TEXT_BY_LOCALE = Object.freeze({ en: CANONICAL_TEXT });

export function translate(key, variables = {}, locale = DEFAULT_LOCALE) {
  const template = TRANSLATIONS[locale]?.[key] ?? TRANSLATIONS[DEFAULT_LOCALE]?.[key] ?? key;
  return template.replace(/\{([a-zA-Z0-9_]+)\}/g, (match, name) => (
    Object.hasOwn(variables, name) ? String(variables[name]) : match
  ));
}

export function canonicalText(locale = DEFAULT_LOCALE) {
  return CANONICAL_TEXT_BY_LOCALE[locale]
    ?? CANONICAL_TEXT_BY_LOCALE[DEFAULT_LOCALE];
}
