// Lecture du texte d'un document déposé par l'enseignant (import d'un énoncé, maquette validée le 29.11.2026). Tout
// se passe dans le navigateur : le document n'est envoyé nulle part.
// - Word (.docx) et LibreOffice (.odt) : archives ZIP de fichiers XML, lues sans dépendance (`lireZip`) ;
// - texte (.txt) : UTF-8, ou Windows-1252 pour un ancien fichier ;
// - PDF : pdf.js (Mozilla, licence Apache 2.0, accepté le 29.11.2026), chargé seulement à ce moment-là. Un PDF sans
//   texte (page scannée, photo) est reconnu et refusé avec un conseil ; la reconnaissance de caractères viendra plus tard.

import { lireZip } from './zip';

export class ErreurDocument extends Error {}

const ENTITES: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" };
function decoderXml(t: string): string {
  return t.replace(/&(#x[0-9a-f]+|#\d+|\w+);/gi, (tout, e: string) => {
    if (e.startsWith('#x') || e.startsWith('#X')) return String.fromCodePoint(parseInt(e.slice(2), 16));
    if (e.startsWith('#')) return String.fromCodePoint(Number(e.slice(1)));
    return ENTITES[e] ?? tout;
  });
}

/** Texte d'un document Word : un paragraphe par ligne ; les cellules d'une ligne de tableau séparées par une tabulation. */
export function texteDocx(xml: string): string {
  const corps = xml.replace(/<w:tbl\b[\s\S]*?<\/w:tbl>/g, (tableau) =>
    tableau.replace(/<w:tr\b[\s\S]*?<\/w:tr>/g, (rangee) => {
      const cellules = [...rangee.matchAll(/<w:tc\b[\s\S]*?<\/w:tc>/g)].map((c) => texteParagraphesDocx(c[0]).replace(/\n/g, ' ').trim());
      return `<w:p><w:r><w:t>${cellules.join('\u0001')}</w:t></w:r></w:p>`;
    }),
  );
  return texteParagraphesDocx(corps).replace(/\u0001/g, '\t');
}

function texteParagraphesDocx(xml: string): string {
  return [...xml.matchAll(/<w:p\b[\s\S]*?<\/w:p>|<w:p\b[^>]*\/>/g)]
    .map((p) =>
      decoderXml(
        p[0]
          .replace(/<w:tab\/>/g, '\t')
          .replace(/<w:br\/>/g, '\n')
          .replace(/<w:t(?:\s[^>]*)?>([\s\S]*?)<\/w:t>/g, '\u0002$1\u0003')
          .replace(/[^\u0002\u0003\t\n]*?(\u0002[\s\S]*?\u0003)/g, '$1')
          .replace(/\u0003[^\u0002\t\n]*/g, '')
          .replace(/\u0002/g, ''),
      ),
    )
    .join('\n');
}

/** Texte d'un document LibreOffice : paragraphes et titres ; cellules d'une ligne de tableau séparées par une tabulation. */
export function texteOdt(xml: string): string {
  const corps = xml.replace(/<table:table-row\b[\s\S]*?<\/table:table-row>/g, (rangee) => {
    const cellules = [...rangee.matchAll(/<table:table-cell\b[\s\S]*?<\/table:table-cell>|<table:table-cell\b[^>]*\/>/g)].map((c) =>
      texteParagraphesOdt(c[0]).replace(/\n/g, ' ').trim(),
    );
    return `<text:p>${cellules.join('\u0001')}</text:p>`;
  });
  return texteParagraphesOdt(corps).replace(/\u0001/g, '\t');
}

function texteParagraphesOdt(xml: string): string {
  return [...xml.matchAll(/<text:(p|h)\b[^>]*?(?:\/>|>([\s\S]*?)<\/text:\1>)/g)]
    .map((p) =>
      decoderXml(
        (p[2] ?? '')
          .replace(/<text:tab\/>/g, '\t')
          .replace(/<text:line-break\/>/g, '\n')
          .replace(/<text:s(?:\s+text:c="(\d+)")?\/>/g, (_t, n: string | undefined) => ' '.repeat(Number(n ?? 1)))
          .replace(/<[^>]+>/g, ''),
      ),
    )
    .join('\n');
}

/** Texte brut : UTF-8 si possible, sinon Windows-1252 (ancien fichier enregistré sous Windows). */
export function texteBrut(octets: Uint8Array): string {
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(octets).replace(/^﻿/, '');
  } catch {
    return new TextDecoder('windows-1252').decode(octets);
  }
}

/** Assemble les morceaux de texte d'une page PDF en lignes, d'après leur position. */
export function lignesPdf(items: readonly { str: string; transform: number[]; width: number; hasEOL?: boolean }[]): string {
  let texte = '';
  let y: number | null = null;
  let finX = 0;
  for (const it of items) {
    const x = it.transform[4]!;
    const yy = it.transform[5]!;
    if (y !== null && Math.abs(yy - y) > 2) texte += '\n';
    else if (y !== null && it.str && x - finX > 12) texte += '\t';
    else if (y !== null && it.str && x - finX > 1 && !texte.endsWith(' ') && !it.str.startsWith(' ')) texte += ' ';
    texte += it.str;
    y = yy;
    finX = x + it.width;
    if (it.hasEOL) {
      texte += '\n';
      y = null;
    }
  }
  return texte.replace(/\n{3,}/g, '\n\n');
}

async function textePdf(octets: Uint8Array): Promise<string> {
  // Version « legacy » de pdf.js : elle fonctionne aussi sur les navigateurs moins récents des ordinateurs d'école.
  const pdfjs = await import('pdfjs-dist/legacy/build/pdf.mjs');
  const { default: worker } = await import('pdfjs-dist/legacy/build/pdf.worker.min.mjs?url');
  pdfjs.GlobalWorkerOptions.workerSrc = worker;
  let doc;
  try {
    doc = await pdfjs.getDocument({ data: octets }).promise;
  } catch (e) {
    const nom = e instanceof Error ? e.name : '';
    throw new ErreurDocument(
      nom === 'PasswordException' ? 'Ce PDF est protégé par un mot de passe : il ne peut pas être lu.' : "Ce PDF n'a pas pu être lu : le fichier est peut-être endommagé.",
    );
  }
  const pages: string[] = [];
  for (let i = 1; i <= doc.numPages; i++) {
    const page = await doc.getPage(i);
    const contenu = await page.getTextContent();
    pages.push(lignesPdf(contenu.items.filter((x): x is typeof x & { str: string; transform: number[]; width: number } => 'str' in x)));
  }
  return pages.join('\n\n');
}

export const FORMATS_ACCEPTES = '.pdf,.docx,.odt,.txt,.text,.md';

/** Texte d'un document déposé. Lève `ErreurDocument` avec un message clair (format, scan, fichier endommagé). */
export async function lireDocument(nom: string, octets: Uint8Array): Promise<string> {
  const ext = nom.toLowerCase().match(/\.([a-z0-9]+)$/)?.[1] ?? '';
  let texte: string;
  if (ext === 'docx' || ext === 'odt') {
    let z;
    try {
      z = await lireZip(octets);
    } catch {
      throw new ErreurDocument('Ce document n’a pas pu être ouvert : le fichier est peut-être endommagé.');
    }
    const partie = z.fichiers.find((f) => f.nom === (ext === 'docx' ? 'word/document.xml' : 'content.xml'));
    if (!partie) throw new ErreurDocument('Ce document n’a pas pu être lu : son contenu est introuvable.');
    const xml = new TextDecoder().decode(partie.donnees);
    texte = ext === 'docx' ? texteDocx(xml) : texteOdt(xml);
  } else if (ext === 'pdf') {
    texte = await textePdf(octets);
    if (texte.replace(/\s/g, '').length < 20) {
      throw new ErreurDocument(
        'Ce PDF ne contient pas de texte (page scannée ou photo). Ouvrez-le dans Word, qui le convertit en texte, ou copiez le texte d’une photo avec votre téléphone, puis collez-le dans la zone de texte.',
      );
    }
  } else if (ext === 'doc' || ext === 'rtf' || ext === 'pages') {
    throw new ErreurDocument('Ce format n’est pas lu directement : enregistrez le document en .docx ou en PDF (Fichier › Enregistrer sous), puis déposez-le à nouveau.');
  } else if (ext === 'txt' || ext === 'text' || ext === 'md' || ext === '') {
    texte = texteBrut(octets);
  } else {
    throw new ErreurDocument('Format non reconnu. Formats acceptés : PDF avec texte, Word (.docx), LibreOffice (.odt), texte (.txt) ; ou collez le texte.');
  }
  return texte.replace(/\r\n?/g, '\n').replace(/[  ]/g, ' ').replace(/[ \t]+\n/g, '\n').trim();
}
