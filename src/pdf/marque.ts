// Identité TaCompta dans les PDF (charte du 10.12.2026, maquettes docs/identite-geist/) : le mot « ta » à l'encre,
// suivi de « COMPTA » en blanc dans une étiquette vert pétrole arrondie, penchée de -3 degrés, dessinée en vectoriel.
// La police reste Helvetica (décision de l'enseignant) : Helvetica gras pour les deux mots.

type JsPDF = import('jspdf').jsPDF;
type Rvb = [number, number, number];

const ENCRE: Rvb = [17, 16, 20];
const VERT: Rvb = [11, 110, 95];
const BLANC: Rvb = [255, 255, 255];
/** Inclinaison de l'étiquette, en degrés (sens antihoraire, comme rotate(-3deg) à l'écran). */
const PENTE = 3;

/**
 * Rectangle arrondi plein, de centre (cx, cy), largeur l, hauteur h, rayon r (mm), tourné de `degres` dans le sens
 * antihoraire. Les coins sont approchés par des segments (invisibles à la taille d'un pied de page).
 */
function rectangleArrondiTourne(doc: JsPDF, cx: number, cy: number, l: number, h: number, r: number, degres: number, c: Rvb): void {
  const a = (degres * Math.PI) / 180;
  const cos = Math.cos(a);
  const sin = Math.sin(a);
  // Points du contour dans le repère de l'étiquette (y vers le bas), puis rotation antihoraire à l'écran.
  const points: [number, number][] = [];
  const coins: [number, number, number][] = [
    [l / 2 - r, -h / 2 + r, -90],
    [l / 2 - r, h / 2 - r, 0],
    [-l / 2 + r, h / 2 - r, 90],
    [-l / 2 + r, -h / 2 + r, 180],
  ];
  for (const [ox, oy, depart] of coins) {
    for (let i = 0; i <= 4; i++) {
      const t = ((depart + (i * 90) / 4) * Math.PI) / 180;
      points.push([ox + r * Math.cos(t), oy + r * Math.sin(t)]);
    }
  }
  const absolus = points.map(([x, y]): [number, number] => [cx + x * cos + y * sin, cy - x * sin + y * cos]);
  const relatifs: number[][] = [];
  let [xp, yp] = absolus[0] ?? [cx, cy];
  const [x0, y0] = [xp, yp];
  for (const [x, y] of absolus.slice(1)) {
    relatifs.push([x - xp, y - yp]);
    [xp, yp] = [x, y];
  }
  doc.setFillColor(...c).lines(relatifs, x0, y0, [1, 1], 'F', true);
}

/**
 * Logo (« ta » puis l'étiquette « COMPTA »), aligné à droite sur `droite` (mm), ligne de base `y`, en `taille` points.
 * Renvoie l'abscisse du bord gauche, pour placer un autre texte avant. Rétablit la police normale, gris 90, à la fin.
 */
export function marqueADroite(doc: JsPDF, droite: number, y: number, taille = 8): number {
  doc.setFont('helvetica', 'bold').setFontSize(taille);
  const lTa = doc.getTextWidth('ta');
  const tailleCompta = taille * 0.92;
  doc.setFontSize(tailleCompta);
  const lCompta = doc.getTextWidth('COMPTA');
  const mm = taille * 0.3528; // hauteur d'un point en mm
  const marge = mm * 0.45;
  const lEtiquette = lCompta + 2 * marge;
  const hEtiquette = tailleCompta * 0.3528 * 1.05;
  const xEtiquette = droite - lEtiquette;
  const cx = xEtiquette + lEtiquette / 2;
  const cy = y - hEtiquette * 0.36;
  rectangleArrondiTourne(doc, cx, cy, lEtiquette, hEtiquette, hEtiquette * 0.25, PENTE, VERT);
  // Texte tourné autour du centre de l'étiquette : point de départ ramené sur la ligne de base tournée.
  const a = (PENTE * Math.PI) / 180;
  const dx = -lCompta / 2;
  const dy = hEtiquette * 0.36;
  const xTexte = cx + dx * Math.cos(a) + dy * Math.sin(a);
  const yTexte = cy - dx * Math.sin(a) + dy * Math.cos(a);
  doc.setTextColor(...BLANC).text('COMPTA', xTexte, yTexte, { angle: PENTE });
  doc.setFontSize(taille);
  const xTa = xEtiquette - mm * 0.35 - lTa;
  doc.setTextColor(...ENCRE).text('ta', xTa, y);
  doc.setFont('helvetica', 'normal').setTextColor(90);
  return xTa;
}
