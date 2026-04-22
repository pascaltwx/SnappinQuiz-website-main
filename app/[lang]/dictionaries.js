import "server-only";

export const locales = ["de", "en"];
export const defaultLocale = "de";

const dictionaries = {
  de: () => import("./dictionaries/de.json").then((module) => module.default),
  en: () => import("./dictionaries/en.json").then((module) => module.default),
};

export function hasLocale(locale) {
  return locales.includes(locale);
}

export async function getDictionary(locale) {
  const loader = dictionaries[locale] || dictionaries[defaultLocale];
  return loader();
}
