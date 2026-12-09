// Identité TaCompta dans les PDF (maquette partie-double.html, validée le 08.12.2026) : logo compte en T en traits
// vectoriels (tuile encre, côté gauche sarcelle, côté droit prune) et nom « Ta » en prune, « Compta » à l'encre.
// La police reste Helvetica (décision de l'enseignant).

type JsPDF = import('jspdf').jsPDF;
type Rvb = [number, number, number];

const ENCRE: Rvb = [29, 27, 47];
const PAPIER: Rvb = [250, 248, 244];
const SARCELLE_CLAIRE: Rvb = [92, 200, 190];
const PRUNE_CLAIRE: Rvb = [227, 147, 198];
const PRUNE: Rvb = [138, 58, 110];

/** Logo de côté `cote` (mm), coin supérieur gauche en (x, y). Même dessin que le logo de 32 px de la maquette. */
export function dessinerLogo(doc: JsPDF, x: number, y: number, cote: number): void {
  const k = cote / 32;
  const r = (rx: number, ry: number, w: number, h: number, rayon: number, c: Rvb) =>
    doc.setFillColor(...c).roundedRect(x + rx * k, y + ry * k, w * k, h * k, rayon * k, rayon * k, 'F');
  r(0, 0, 32, 32, 8, ENCRE);
  r(5.5, 6.5, 21, 5, 2.5, PAPIER);
  r(13.5, 6.5, 5, 19, 2.5, PAPIER);
  r(5.5, 14, 6, 9.5, 2, SARCELLE_CLAIRE);
  r(20.5, 14, 6, 9.5, 2, PRUNE_CLAIRE);
}

/**
 * Logo et nom, alignés à droite sur `droite` (mm), ligne de base `y`, en `taille` points. Renvoie l'abscisse du bord
 * gauche, pour placer un autre texte avant. Rétablit la police normale, gris 90, à la fin.
 */
export function marqueADroite(doc: JsPDF, droite: number, y: number, taille = 8): number {
  doc.setFont('helvetica', 'bold').setFontSize(taille);
  const lCompta = doc.getTextWidth('Compta');
  const lTa = doc.getTextWidth('Ta');
  const cote = taille * 0.42;
  const xCompta = droite - lCompta;
  const xTa = xCompta - lTa;
  const xLogo = xTa - cote - 1.2;
  dessinerLogo(doc, xLogo, y - cote * 0.82, cote);
  doc.setTextColor(...PRUNE).text('Ta', xTa, y);
  doc.setTextColor(...ENCRE).text('Compta', xCompta, y);
  doc.setFont('helvetica', 'normal').setTextColor(90);
  return xLogo;
}
