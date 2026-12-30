// Écran d'exercice (audit du 24.12.2026) : l'écriture fausse reste dans la grille, le libellé est réclamé avant la
// validation en évaluation (facultatif en entraînement depuis le 30.12.2026), la fiche « Bilan d'ouverture » s'ouvre en premier, « Valider » se voit sur un portable, la fin est marquée.
import { expect, test, type Page } from '@playwright/test';
import { exercicesCfc1 } from '../src/data/exercices-cfc1';

async function commencer(page: Page, id: string) {
  await page.goto(`./?exercice=${id}`);
  await page.getByLabel('Prénom').fill('Léa');
  await page.getByLabel('Nom', { exact: true }).fill('Martin');
  await page.getByLabel('Classe').fill('1CFC1');
  await page.getByRole('button', { name: 'Commencer' }).click();
  await expect(page.getByRole('heading', { name: /Votre mission/ })).toBeVisible();
}

async function comptes(page: Page, debit: string, credit: string, montant: string) {
  for (const [cote, compte] of [['débit', debit], ['crédit', credit]]) {
    const champ = page.getByLabel(`Compte au ${cote}, ligne 1`);
    await champ.fill(compte!);
    await champ.press('Tab');
  }
  await page.getByLabel('Montant, ligne 1').fill(montant);
}

async function ouvrirJournal(page: Page) {
  await page.getByRole('button', { name: 'Commencer la saisie' }).click();
  await page.getByRole('button', { name: 'Passer la visite' }).click();
}

test('une écriture fausse reste dans la grille ; la corriger ou passer à la suivante', async ({ page }) => {
  await page.setViewportSize({ width: 1366, height: 650 });
  await commencer(page, 'demo-cfc1-cycles-du-leman');
  await ouvrirJournal(page);
  const valider = page.locator('.btn-valider');
  // « Valider » est visible sans défiler, l'en-tête aussi.
  expect((await valider.boundingBox())!.y + (await valider.boundingBox())!.height).toBeLessThanOrEqual(650);

  // Libellé facultatif en entraînement (décision de l'enseignant du 30.12.2026) : le bouton s'ouvre sans lui.
  await comptes(page, '2000', '4200', '4800');
  await expect(valider).toBeEnabled();
  await page.locator('#saisie-libelle').fill('Achat');
  await valider.dblclick();

  // La grille reste sur l'opération 1 ; un double clic ne compte qu'un essai (l'indice du 2e essai n'apparaît pas).
  await expect(page.locator('.verdict')).toContainText('Opération 1 : à revoir');
  await expect(page.locator('#saisie-piece')).toHaveValue('1');
  await expect(valider).toBeDisabled();
  await expect(page.locator('.verdict').getByText('Indice :')).toHaveCount(0);
  expect((await page.locator('header.entete').boundingBox())!.y).toBe(0);

  // Passer à la suivante, revenir par la tuile, corriger : une seule écriture au journal, juste.
  await page.getByRole('button', { name: 'Passer à la suivante' }).click();
  await expect(page.locator('#saisie-piece')).toHaveValue('2');
  await page.getByRole('button', { name: 'Opération 1, à revoir' }).click();
  await comptes(page, '4200', '2000', '4800');
  await page.getByRole('button', { name: 'Enregistrer la modification' }).click();
  await expect(page.locator('.verdict')).toContainText('Juste');
  await expect(page.locator('#saisie-piece')).toHaveValue('2');
  await expect(page.locator('.sous')).toContainText('1 écriture validée');
});

test('menu : les étapes d’abord, le reste sous « Plus »', async ({ page }) => {
  await page.setViewportSize({ width: 1366, height: 768 });
  await commencer(page, 'demo-cfc1-cycles-du-leman');
  const nav = page.getByRole('navigation', { name: 'Navigation' });
  await expect(nav.getByRole('link', { name: 'Bouclement' })).toBeVisible();
  await expect(nav.getByRole('link', { name: 'Grand livre' })).toBeHidden();
  await nav.getByRole('button', { name: 'Plus' }).click();
  await nav.getByRole('link', { name: 'Grand livre' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Grand livre' })).toBeVisible();
  // Le choix est retenu.
  await page.reload();
  await expect(nav.getByRole('button', { name: 'Plus' })).toHaveAttribute('aria-expanded', 'true');
});

test('exercice sur les comptes de bilan : la fiche d’abord, ni résultat ni bouclement, puis la fin', async ({ page }) => {
  await commencer(page, 'exercice-cfc1-droguerie-vernet-comptes-bilan');
  const nav = page.getByRole('navigation', { name: 'Navigation' });
  await expect(nav.getByRole('link', { name: 'Compte de résultat' })).toBeHidden();
  await expect(nav.getByRole('link', { name: 'Bouclement' })).toBeHidden();
  await page.getByRole('button', { name: "Commencer par le bilan d'ouverture" }).click();
  await expect(page.getByRole('heading', { level: 1, name: "Bilan d'ouverture" })).toBeVisible();
  await page.getByRole('button', { name: 'Passer au journal' }).click();
  await expect(page.getByRole('dialog')).toContainText("Lisez l'opération");
});

test('entraînement : écriture sans libellé, inversion expliquée, seules les écritures justes comptent', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await commencer(page, 'demo-cfc1-cycles-du-leman');
  await ouvrirJournal(page);
  await expect(page.getByText('Raccourcis clavier')).toBeHidden();
  await expect(page.getByRole('button', { name: 'Insérer un modèle' })).toBeHidden();
  await comptes(page, '2000', '4200', '4800');
  await page.locator('.btn-valider').click();
  await expect(page.locator('.sous')).toContainText('0 écriture validée · 1 à revoir');
  await expect(page.locator('.avancement .declencheur')).toContainText('0 / 15');
  const verdict = page.locator('.verdict');
  await expect(verdict).toContainText('« Achats de marchandises » est un compte de charge. De quel côté augmente-t-il ?');
  await expect(verdict.getByText('Il augmente au débit et diminue au crédit.')).toBeHidden();
  await verdict.getByText('Vérifier ma réponse').click();
  await expect(verdict.getByText('Il augmente au débit et diminue au crédit.')).toBeVisible();
  await comptes(page, '4200', '2000', '4800');
  await page.locator('.btn-valider').click();
  await expect(page.locator('.sous')).toContainText('1 écriture validée');
  await expect(page.locator('.avancement .declencheur')).toContainText('1 / 15');
  await expect(page.locator('table.journal')).toContainText('Opération 1');
});

test('entraînement commencé sans nom : le nom est demandé à l’export', async ({ page }) => {
  await page.goto('./');
  await page.getByRole('button', { name: 'Commencer cet exercice' }).click();
  await page.getByRole('button', { name: 'Commencer', exact: true }).click();
  await expect(page.getByRole('heading', { name: /Votre mission/ })).toBeVisible();
  await page.getByRole('button', { name: 'Exporter ma copie' }).click();
  const boite = page.getByRole('dialog', { name: 'À quel nom exporter ?' });
  await boite.getByRole('button', { name: 'Exporter' }).click();
  await expect(boite).toContainText('Indiquez votre prénom.');
  await boite.getByLabel('Prénom').fill('Léa');
  await boite.getByLabel('Nom', { exact: true }).fill('Martin');
  await boite.getByLabel('Classe').fill('1CFC1');
  const fichier = page.waitForEvent('download');
  await boite.getByRole('button', { name: 'Exporter' }).click();
  expect((await fichier).suggestedFilename()).toMatch(/^Martin_L.a/);
  await expect(page.locator('.nom-eleve')).toContainText('Léa Martin');
});

test('évaluation : le libellé reste obligatoire', async ({ page }) => {
  await commencer(page, 'demo-cfc1-cycles-du-leman');
  // Même exercice, passé en évaluation dans le travail enregistré par le navigateur.
  await page.evaluate(() => {
    for (const k of Object.keys(localStorage)) {
      const v = localStorage.getItem(k)!;
      if (v.includes('"mode":"entrainement"')) localStorage.setItem(k, v.replaceAll('"mode":"entrainement"', '"mode":"formative"'));
    }
    window.stop();
  });
  await page.goto('./#journal');
  await page.reload();
  const passer = page.getByRole('button', { name: 'Passer la visite' });
  if (await passer.isVisible().catch(() => false)) await passer.click();
  await comptes(page, '4200', '2000', '4800');
  await expect(page.locator('.btn-valider')).toBeDisabled();
  await expect(page.locator('#raison-validation')).toContainText('Il manque le libellé');
});

test('écriture simple sans ligne d’équilibre ; ordinateur : grille complète ; téléphone : « Valider » à l’écran', async ({ page }) => {
  await page.setViewportSize({ width: 1366, height: 768 });
  await commencer(page, 'demo-cfc1-cycles-du-leman');
  await ouvrirJournal(page);
  for (const champ of ['#saisie-date', '#saisie-piece', '#saisie-libelle']) await expect(page.locator(champ)).toBeVisible();
  await expect(page.locator('.saisie .plateaux')).toHaveCount(0);
  await page.getByRole('button', { name: 'Ajouter une ligne' }).click();
  await expect(page.locator('.saisie .plateaux')).toBeVisible();
  await page.getByRole('button', { name: 'Effacer la saisie' }).click();
  await expect(page.locator('.saisie .plateaux')).toHaveCount(0);

  await page.setViewportSize({ width: 390, height: 844 });
  await expect(page.locator('.entete-repliee')).toContainText('05.01.2026');
  await expect(page.locator('#saisie-libelle')).toBeHidden();
  const b = (await page.locator('.btn-valider').boundingBox())!;
  expect(b.y + b.height).toBeLessThanOrEqual(844);
  await page.locator('.entete-repliee').getByRole('button', { name: 'Modifier' }).click();
  await expect(page.locator('#saisie-libelle')).toBeVisible();
});

test('dernière opération juste : le résultat reste affiché, l’élève ouvre lui-même la balance', async ({ page }) => {
  await commencer(page, 'exercice-cfc1-cabinet-keller-balance');
  await ouvrirJournal(page);
  const corrige = exercicesCfc1.find((e) => e.id === 'exercice-cfc1-cabinet-keller-balance')!.corrige!;
  for (const c of corrige) {
    const l = c.lignes[0]!;
    await comptes(page, l.debit!, l.credit!, String(l.montant / 100));
    await page.locator('.btn-valider').click();
  }
  await expect(page.locator('.verdict')).toContainText('Juste');
  await expect(page).toHaveURL(/#journal/);
  await page.getByRole('button', { name: 'Étape suivante : Balance' }).click();
  await expect(page).toHaveURL(/#balance/);
});

test('pièce à côté de la grille sur un portable : facture entière et « Valider » à l’écran', async ({ page }) => {
  await page.setViewportSize({ width: 1366, height: 768 });
  await commencer(page, 'dossier-cfc1-saveurs-de-carouge');
  await ouvrirJournal(page);
  const valider = (await page.locator('.btn-valider').boundingBox())!;
  expect(valider.y + valider.height).toBeLessThanOrEqual(768);
  const [piece, tableau] = [(await page.locator('.piece').boundingBox())!, (await page.locator('.piece table').boundingBox())!];
  expect(tableau.x + tableau.width).toBeLessThanOrEqual(piece.x + piece.width);
});
