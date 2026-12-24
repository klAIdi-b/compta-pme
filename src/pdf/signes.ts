// Signes absents d'Helvetica (police des PDF) : un seul d'entre eux, comme le vrai signe moins « − », écarte toutes les
// lettres de sa ligne et la fait sortir de la page (constaté le 24.12.2026). Ils sont remplacés par leur équivalent.

type JsPDF = import('jspdf').jsPDF;

const EQUIVALENTS: Record<string, string> = {
  '\u2212': '\u2013', // moins → tiret court, même largeur que le signe plus
  '\u2010': '-',
  '\u2011': '-',
  '\u2192': '>',
  '\u2264': '<=',
  '\u2265': '>=',
  '\u2260': '<>',
  '\u202F': '\u00A0', // espaces fines
  '\u2009': '\u00A0',
};
const MOTIF = new RegExp(`[${Object.keys(EQUIVALENTS).join('')}]`, 'g');

/** Texte écrit avec les seuls signes d'Helvetica, pour ceux que l'on sait remplacer. */
export const signesPdf = (t: string): string => t.replace(MOTIF, (s) => EQUIVALENTS[s]!);

/** Remplace ces signes dans tout ce qui est mesuré ou écrit par le document, tableaux compris. */
export function avecSignesPdf<T extends JsPDF>(doc: T): T {
  const nettoyer = (x: unknown) => (typeof x === 'string' ? signesPdf(x) : Array.isArray(x) ? x.map((l) => (typeof l === 'string' ? signesPdf(l) : l)) : x);
  const d = doc as unknown as Record<'text' | 'splitTextToSize' | 'getTextWidth' | 'getStringUnitWidth', (...a: unknown[]) => unknown>;
  for (const nom of ['text', 'splitTextToSize', 'getTextWidth', 'getStringUnitWidth'] as const) {
    const origine = d[nom].bind(doc);
    d[nom] = (premier, ...reste) => origine(nettoyer(premier), ...reste);
  }
  return doc;
}
