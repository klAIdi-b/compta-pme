// Logo « Débit ou Crédit ? » dans les PDF (29.12.2026) : deux étiquettes arrondies de même taille, penchées de -3 degrés,
// débit vert pétrole et crédit prune, dessinées en vectoriel. La police reste Helvetica (décision de l'enseignant).

type JsPDF = import('jspdf').jsPDF;
type Rvb = [number, number, number];

const ENCRE: Rvb = [17, 16, 20];
const VERT: Rvb = [11, 110, 95];
const PRUNE: Rvb = [122, 36, 87];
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
 * Logo (« DÉBIT » et « CRÉDIT ? » dans leurs étiquettes, à la même taille, « ou » entre les deux), aligné à droite sur
 * `droite` (mm), ligne de base `y`, en `taille` points. Renvoie l'abscisse du bord gauche, pour placer un autre texte
 * avant. Rétablit la police normale, gris 90, à la fin.
 */
export function marqueADroite(doc: JsPDF, droite: number, y: number, taille = 8): number {
  const mm = taille * 0.3528; // hauteur d'un point en mm
  const marge = mm * 0.4;
  const tailleMot = taille * 0.86;
  const corps = tailleMot * 0.3528;
  const hauteur = corps * 1.22; // place pour l'accent des capitales
  const a = (PENTE * Math.PI) / 180;
  doc.setFont('helvetica', 'bold');
  /** Dessine un mot dans son étiquette, bord droit sur `bord`, et renvoie son bord gauche. */
  const etiquette = (mot: string, bord: number, couleur: Rvb): number => {
    doc.setFontSize(tailleMot);
    const lMot = doc.getTextWidth(mot);
    const largeur = lMot + 2 * marge;
    const cx = bord - largeur / 2;
    const cy = y - corps * 0.44;
    rectangleArrondiTourne(doc, cx, cy, largeur, hauteur, hauteur * 0.25, PENTE, couleur);
    // Texte tourné autour du centre de l'étiquette : point de départ ramené sur la ligne de base tournée.
    const dx = -lMot / 2;
    const dy = corps * 0.44;
    const xTexte = cx + dx * Math.cos(a) + dy * Math.sin(a);
    const yTexte = cy - dx * Math.sin(a) + dy * Math.cos(a);
    doc.setTextColor(...BLANC).text(mot, xTexte, yTexte, { angle: PENTE });
    return bord - largeur;
  };
  const gaucheCredit = etiquette('CRÉDIT ?', droite, PRUNE);
  doc.setFontSize(taille);
  const xOu = gaucheCredit - mm * 0.35 - doc.getTextWidth('ou');
  doc.setTextColor(...ENCRE).text('ou', xOu, y);
  const gauche = etiquette('DÉBIT', xOu - mm * 0.35, VERT);
  doc.setFont('helvetica', 'normal').setTextColor(90);
  return gauche;
}
