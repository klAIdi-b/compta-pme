// Document Word (.docx) minimal, sans dépendance (demande de l'enseignant du 02.12.2026 : énoncés modifiables).
// Un .docx est une archive ZIP de quelques fichiers XML (WordprocessingML) ; l'archive est faite par `src/io/zip.ts`.
// Seul ce dont les énoncés ont besoin : titres, paragraphes, listes à puces, tableaux, cadres (pièces), sauts de page.

import { creerZip } from '../io/zip';

export interface StyleTexte {
  gras?: boolean;
  italique?: boolean;
  /** Taille en points. */
  taille?: number;
  /** Couleur hexadécimale sans « # ». */
  couleur?: string;
  aligne?: 'gauche' | 'droite' | 'centre';
}

export type BlocWord =
  | { type: 'p'; texte: string; style?: StyleTexte; avant?: number; apres?: number }
  | { type: 'titre'; texte: string; niveau?: 1 | 2 }
  | { type: 'puces'; items: string[] }
  | {
      type: 'tableau';
      entetes?: string[];
      lignes: string[][];
      pied?: string[];
      /** Colonnes alignées à droite (montants). */
      droite?: number[];
      /** Largeurs relatives des colonnes (somme quelconque). */
      largeurs?: number[];
      /** Lignes en gras (index dans `lignes`). */
      grasLignes?: number[];
      /** Tableau de mise en page, sans bordures (en-tête d'une pièce). */
      sansBord?: boolean;
    }
  | { type: 'cadre'; blocs: BlocWord[] }
  | { type: 'saut' };

const TEINTE = '0F4C43';
const GRIS = 'EEEAE2';
/** Largeur utile d'une page A4 avec des marges de 1,6 cm, en vingtièmes de point. */
const LARGEUR_UTILE = 11906 - 2 * 907;

const echapper = (t: string) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

function run(texte: string, s: StyleTexte = {}): string {
  const props = [
    s.gras ? '<w:b/>' : '',
    s.italique ? '<w:i/>' : '',
    s.couleur ? `<w:color w:val="${s.couleur}"/>` : '',
    s.taille ? `<w:sz w:val="${Math.round(s.taille * 2)}"/>` : '',
  ].join('');
  // Les retours à la ligne du texte deviennent des sauts de ligne Word.
  const morceaux = texte.split('\n').map((x) => `<w:t xml:space="preserve">${echapper(x)}</w:t>`).join('<w:br/>');
  return `<w:r>${props ? `<w:rPr>${props}</w:rPr>` : ''}${morceaux}</w:r>`;
}

// Ordre imposé par le schéma WordprocessingML : keepNext, pBdr, spacing, ind, jc (Word refuse un autre ordre).
function paragraphe(texte: string, s: StyleTexte = {}, avant = 0, apres = 80, extra = '', retrait = ''): string {
  const jc = s.aligne === 'droite' ? '<w:jc w:val="right"/>' : s.aligne === 'centre' ? '<w:jc w:val="center"/>' : '';
  return `<w:p><w:pPr>${extra}<w:spacing w:before="${avant}" w:after="${apres}"/>${retrait}${jc}</w:pPr>${texte ? run(texte, s) : ''}</w:p>`;
}

function tableau(b: Extract<BlocWord, { type: 'tableau' }>, largeur: number): string {
  const n = Math.max(b.entetes?.length ?? 0, ...b.lignes.map((l) => l.length), b.pied?.length ?? 0, 1);
  const rel = b.largeurs && b.largeurs.length === n ? b.largeurs : Array.from({ length: n }, () => 1);
  const somme = rel.reduce((s, x) => s + x, 0);
  const larg = rel.map((x) => Math.round((largeur * x) / somme));
  const bord = '<w:tblBorders>' + ['top', 'left', 'bottom', 'right', 'insideH', 'insideV'].map((c) => `<w:${c} w:val="${b.sansBord ? 'nil' : 'single'}" w:sz="4" w:space="0" w:color="B8B2A6"/>`).join('') + '</w:tblBorders>';
  const cellule = (t: string, i: number, s: StyleTexte, fond?: string) =>
    `<w:tc><w:tcPr><w:tcW w:w="${larg[i]}" w:type="dxa"/>${fond ? `<w:shd w:val="clear" w:color="auto" w:fill="${fond}"/>` : ''}</w:tcPr>` +
    paragraphe(t, { ...s, taille: 9.5, aligne: b.droite?.includes(i) ? 'droite' : 'gauche' }, 20, 20) +
    '</w:tc>';
  const rangee = (l: string[], s: StyleTexte, fond?: string, entete = false) =>
    `<w:tr>${entete ? '<w:trPr><w:tblHeader/></w:trPr>' : ''}${Array.from({ length: n }, (_, i) => cellule(l[i] ?? '', i, s, fond)).join('')}</w:tr>`;
  return (
    `<w:tbl><w:tblPr><w:tblW w:w="${largeur}" w:type="dxa"/>${bord}<w:tblLayout w:type="fixed"/>` +
    '<w:tblCellMar><w:left w:w="80" w:type="dxa"/><w:right w:w="80" w:type="dxa"/></w:tblCellMar></w:tblPr>' +
    `<w:tblGrid>${larg.map((w) => `<w:gridCol w:w="${w}"/>`).join('')}</w:tblGrid>` +
    (b.entetes ? rangee(b.entetes, { gras: true, couleur: 'FFFFFF' }, TEINTE, true) : '') +
    b.lignes.map((l, i) => rangee(l, { gras: b.grasLignes?.includes(i) })).join('') +
    (b.pied ? rangee(b.pied, { gras: true }, GRIS) : '') +
    '</w:tbl>' +
    paragraphe('', {}, 0, 60)
  );
}

function blocs(liste: BlocWord[], largeur: number): string {
  return liste
    .map((b) => {
      switch (b.type) {
        case 'p':
          return paragraphe(b.texte, b.style, b.avant ?? 0, b.apres ?? 80);
        case 'titre':
          return b.niveau === 2
            ? paragraphe(b.texte, { gras: true, taille: 11 }, 160, 60, '<w:keepNext/>')
            : paragraphe(b.texte, { gras: true, taille: 12.5, couleur: TEINTE }, 240, 80, '<w:keepNext/><w:pBdr><w:bottom w:val="single" w:sz="6" w:space="1" w:color="0F4C43"/></w:pBdr>');
        case 'puces':
          return b.items.map((t) => paragraphe(t, {}, 0, 60, '', '<w:ind w:left="284" w:hanging="284"/>').replace('<w:r>', '<w:r><w:t>•</w:t><w:tab/></w:r><w:r>')).join('');
        case 'tableau':
          return tableau(b, largeur);
        case 'cadre': {
          const interieur = largeur - 240;
          return (
            `<w:tbl><w:tblPr><w:tblW w:w="${largeur}" w:type="dxa"/><w:tblBorders>` +
            ['top', 'left', 'bottom', 'right'].map((c) => `<w:${c} w:val="single" w:sz="8" w:space="0" w:color="7F8A96"/>`).join('') +
            '</w:tblBorders><w:tblCellMar><w:top w:w="100" w:type="dxa"/><w:left w:w="120" w:type="dxa"/><w:bottom w:w="100" w:type="dxa"/><w:right w:w="120" w:type="dxa"/></w:tblCellMar></w:tblPr>' +
            `<w:tblGrid><w:gridCol w:w="${largeur}"/></w:tblGrid><w:tr><w:tc><w:tcPr><w:tcW w:w="${largeur}" w:type="dxa"/></w:tcPr>` +
            blocs(b.blocs, interieur) +
            paragraphe('', {}, 0, 0) +
            '</w:tc></w:tr></w:tbl>' +
            paragraphe('', {}, 0, 80)
          );
        }
        case 'saut':
          return '<w:p><w:r><w:br w:type="page"/></w:r></w:p>';
      }
    })
    .join('');
}

const NS = 'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"';

/** Fichier .docx (octets) : texte en Arial 10, page A4, marges de 1,6 cm, pied de page avec le nom du document. */
export function documentWord(contenu: BlocWord[], piedDePage = ''): Uint8Array<ArrayBuffer> {
  const corps =
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document ${NS}><w:body>` +
    blocs(contenu, LARGEUR_UTILE) +
    `<w:sectPr>${piedDePage ? '<w:footerReference w:type="default" r:id="rIdPied"/>' : ''}<w:pgSz w:w="11906" w:h="16838"/>` +
    '<w:pgMar w:top="907" w:right="907" w:bottom="907" w:left="907" w:header="454" w:footer="454" w:gutter="0"/></w:sectPr>' +
    '</w:body></w:document>';
  const styles =
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:styles ${NS}><w:docDefaults><w:rPrDefault><w:rPr>` +
    '<w:rFonts w:ascii="Arial" w:hAnsi="Arial" w:cs="Arial" w:eastAsia="Arial"/><w:sz w:val="20"/><w:szCs w:val="20"/><w:lang w:val="fr-CH"/>' +
    '</w:rPr></w:rPrDefault><w:pPrDefault><w:pPr><w:spacing w:after="80" w:line="264" w:lineRule="auto"/></w:pPr></w:pPrDefault></w:docDefaults>' +
    '<w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/></w:style></w:styles>';
  const pied = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:ftr ${NS}>${paragraphe(piedDePage, { taille: 8, couleur: '666666' }, 0, 0)}</w:ftr>`;
  const types =
    '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">' +
    '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/>' +
    '<Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>' +
    '<Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/>' +
    (piedDePage ? '<Override PartName="/word/footer1.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.footer+xml"/>' : '') +
    '</Types>';
  const relsRacine =
    '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
    '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>';
  const relsDoc =
    '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
    '<Relationship Id="rIdStyles" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>' +
    (piedDePage ? '<Relationship Id="rIdPied" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/footer" Target="footer1.xml"/>' : '') +
    '</Relationships>';
  const enc = new TextEncoder();
  return creerZip([
    { nom: '[Content_Types].xml', donnees: enc.encode(types) },
    { nom: '_rels/.rels', donnees: enc.encode(relsRacine) },
    { nom: 'word/document.xml', donnees: enc.encode(corps) },
    { nom: 'word/styles.xml', donnees: enc.encode(styles) },
    { nom: 'word/_rels/document.xml.rels', donnees: enc.encode(relsDoc) },
    ...(piedDePage ? [{ nom: 'word/footer1.xml', donnees: enc.encode(pied) }] : []),
  ]);
}

export const TYPE_DOCX = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
