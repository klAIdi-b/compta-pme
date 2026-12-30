// Parcours essentiel, lancé par /verify : un élève travaille du début à la fin sur un téléphone de 360 px.
// Les montants attendus sont calculés à la main (bilan d'ouverture de Cycles du Léman, total 93'000.00), pas repris
// du logiciel : si le moteur ou l'affichage se trompe, le test échoue.
import { expect, test, type Page } from '@playwright/test';

test.use({ viewport: { width: 360, height: 740 }, hasTouch: true });

const centimes = (texte: string) => Math.round(Number(texte.replace(/[^\d.,-]/g, '').replace(',', '.')) * 100);

async function totaux(page: Page, vue: string) {
  await page.goto(`./#${vue}`);
  const ligne = page.locator('main .ligne-equilibre').last();
  await expect(ligne).toBeVisible();
  return {
    gauche: centimes(await ligne.locator('.cote-g strong').innerText()),
    droite: centimes(await ligne.locator('.cote-d strong').innerText()),
  };
}

async function saisir(page: Page, libelle: string, debit: string, credit: string, montant: string) {
  // Sur téléphone, en entraînement, la date, la pièce et le libellé facultatif sont repliés (maquette du 30.12.2026).
  const replie = page.locator('.entete-repliee').getByRole('button', { name: 'Modifier' });
  if (await replie.isVisible().catch(() => false)) await replie.click();
  await page.locator('#saisie-libelle').fill(libelle);
  for (const [cote, compte] of [['débit', debit], ['crédit', credit]]) {
    const champ = page.getByLabel(`Compte au ${cote}, ligne 1`);
    await champ.fill(compte);
    await champ.press('Tab');
  }
  await page.getByLabel('Montant, ligne 1').fill(montant);
  await page.getByRole('button', { name: "Valider l'écriture" }).click();
}

test('sur téléphone : écriture juste, erreur signalée, balance et bilan équilibrés, travail retrouvé', async ({ page }) => {
  const erreurs: string[] = [];
  page.on('pageerror', (e) => erreurs.push(e.message));

  // 1. Ouvrir l'exercice donné par l'enseignant et s'identifier.
  await page.goto('./?exercice=demo-cfc1-cycles-du-leman');
  await page.getByLabel('Prénom').fill('Léa');
  await page.getByLabel('Nom', { exact: true }).fill('Martin');
  await page.getByLabel('Classe').fill('1CFC1');
  await page.getByRole('button', { name: 'Commencer' }).click();
  await expect(page.getByRole('heading', { name: /Votre mission/ })).toBeVisible();

  // 2. Avant toute écriture, le bilan est celui de l'ouverture.
  expect(await totaux(page, 'bilan')).toEqual({ gauche: 9_300_000, droite: 9_300_000 });

  // 3. Écriture juste : 4200 / 2000, 4'800.00.
  await page.goto('./#journal');
  const fermerVisite = page.getByRole('button', { name: /Passer|Fermer la visite|Terminer/ });
  if (await fermerVisite.first().isVisible().catch(() => false)) await fermerVisite.first().click();
  await saisir(page, 'Achat de marchandises à crédit', '4200', '2000', '4800');
  await expect(page.locator('.verdict').getByText('Juste').first()).toBeVisible();

  // 4. Bilan : dettes + 4'800.00 au passif, perte provisoire de 4'800.00 à l'actif, donc 97'800.00 des deux côtés.
  expect(await totaux(page, 'bilan')).toEqual({ gauche: 9_780_000, droite: 9_780_000 });
  // Balance, soldes débiteurs et créditeurs : 93'000.00 d'ouverture + 4'800.00.
  expect(await totaux(page, 'balance')).toEqual({ gauche: 9_780_000, droite: 9_780_000 });

  // 5. Écriture fausse (comptes inversés) : elle ne doit jamais être jugée juste.
  await page.goto('./#journal');
  await saisir(page, 'Essai', '2000', '4200', '4800');
  await expect(page.locator('.verdict')).toBeVisible();
  await expect(page.locator('.verdict')).not.toContainText('Juste');
  await expect(page.locator('.resume', { hasText: '1 juste · 1 à revoir' }).first()).toBeAttached();

  // 6. Page rechargée : rien n'est perdu.
  await page.reload();
  await expect(page.getByText('Achat de marchandises à crédit').first()).toBeVisible();

  // 7. Aucun débordement, aucune erreur de script.
  for (const vue of ['journal', 'balance', 'bilan', 'resultat']) {
    await page.goto(`./#${vue}`);
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth), vue).toBeLessThanOrEqual(360);
  }
  expect(erreurs).toEqual([]);
});
