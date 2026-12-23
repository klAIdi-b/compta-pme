// Évaluation en cours (décisions de l'enseignant du 02.12.2026) : énoncé papier en évaluation par le code EVAL-,
// théorie, Apprendre et autres dossiers fermés, fin d'une évaluation notée seulement après l'export de la copie.
import { expect, test } from '@playwright/test';
import { demoCfc1 } from '../src/data/demo-cfc1';
import { codeExercice } from '../src/engine/papier';

test('énoncé papier EVAL- : cours fermés pendant l’évaluation, fin après l’export de la copie', async ({ page }) => {
  await page.goto('./');
  await page.getByRole('navigation', { name: 'Espaces' }).getByRole('button', { name: 'Exercices' }).click();
  await page.getByRole('button', { name: "J'ai reçu un exercice" }).click();
  await page.getByRole('button', { name: /Une feuille avec un code/ }).click();
  await page.getByLabel(/Code de l'exercice/).fill(codeExercice(demoCfc1, 'fourni', true));
  await expect(page.getByText(/Pendant l'évaluation, restez sur la page/)).toBeVisible();
  await page.getByLabel('Prénom').fill('Léa');
  await page.getByLabel('Nom', { exact: true }).fill('Martin');
  await page.getByLabel('Classe').fill('1CA');
  await page.getByRole('button', { name: 'Créer le dossier' }).click();

  // Dossier en évaluation : mode affiché, compteur de sorties, pas de théorie dans le menu.
  await expect(page.getByText('Énoncé papier · Évaluation')).toBeVisible();
  await expect(page.locator('.badge-sorties')).toBeVisible();
  await expect(page.getByRole('navigation', { name: 'Navigation' }).getByRole('link', { name: /Théorie/ })).toHaveCount(0);

  // Le cours est fermé ; « Terminer » est refusé tant que la copie n'est pas exportée.
  await page.getByRole('button', { name: 'Mes dossiers' }).first().click();
  await page.getByRole('navigation', { name: 'Espaces' }).getByRole('button', { name: 'Cours' }).click();
  await expect(page.getByRole('heading', { name: 'Évaluation en cours' })).toBeVisible();
  await page.getByRole('button', { name: 'Terminer l’évaluation' }).click();
  await expect(page.getByRole('heading', { name: 'Exportez d’abord votre copie' })).toBeVisible();
  await page.getByRole('button', { name: 'Compris' }).click();

  // Export de la copie, puis fin de l'évaluation : Apprendre s'ouvre.
  await page.getByRole('button', { name: /^Ouvrir\s+Cycles du Léman/ }).click();
  const telechargement = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Exporter ma copie' }).click();
  await telechargement;
  await page.getByRole('button', { name: 'Mes dossiers' }).first().click();
  await page.getByRole('navigation', { name: 'Espaces' }).getByRole('button', { name: 'Cours' }).click();
  await page.getByRole('button', { name: 'Terminer l’évaluation' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Apprendre pas à pas' })).toBeVisible();
});
