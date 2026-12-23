// Module Facturation (maquette facturation-module.html validée le 30.11.2026) : l'élève établit une facture juste, et
// l'enseignant ajoute le module à un nouvel exercice depuis l'exemple, puis un document à établir.
import { expect, test } from '@playwright/test';

const CODE_ESSAI = 'essai-e2e-4821';

test("l'élève établit la facture 4108 et la voit jugée juste", async ({ page }) => {
  await page.goto('./?exercice=facturation-cfc2-animalerie-du-rhone-factures');
  await page.getByLabel('Prénom').fill('Léa');
  await page.getByLabel('Nom', { exact: true }).fill('Martin');
  await page.getByLabel('Classe').fill('2CFC1');
  await page.getByRole('button', { name: 'Commencer' }).click();
  await page.getByRole('button', { name: /Facturation/ }).first().click();
  await expect(page.getByRole('heading', { name: 'Documents de vente' })).toBeVisible();

  await page.getByLabel('Client').selectOption('C-021');
  await page.getByLabel('Conditions de paiement').selectOption('30N');
  await page.getByRole('button', { name: '+ Ajouter une position' }).click();
  await page.getByLabel('Article de la position 1').selectOption('A-501');
  await page.getByRole('button', { name: '+ Ajouter une position' }).click();
  await page.getByLabel('Article de la position 2').selectOption('A-402');
  await page.getByLabel('Quantité de la position 1').fill('1');
  await page.getByLabel('Montant de la position 1').fill('159.00');
  await page.getByLabel('Quantité de la position 2').fill('2');
  await page.getByLabel('Montant de la position 2').fill('89.00');
  await page.getByLabel('Frais de port hors TVA').fill('12.00');
  await page.getByLabel('Total des positions').fill('248.00');
  await page.getByLabel('Total hors TVA').fill('260.00');
  await page.getByLabel('TVA 8,1 %').fill('21.05');
  await page.getByLabel('Total à payer').fill('281.05');
  await page.getByLabel('Échéance').fill('22.07.2026');
  await page.getByRole('button', { name: 'Valider la facture' }).click();
  await expect(page.getByText('Facture juste.')).toBeVisible();
});

test("les exercices de facturation sont un bloc de la liste de 2ème CFC", async ({ page }) => {
  await page.goto('./?exercice=facturation-cfc2-animalerie-du-rhone-factures');
  // Le lien de l'enseignant ouvre la fenêtre de départ ; fermée, l'exercice reste proposé en haut de la page.
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('heading', { name: 'Exercice donné par votre enseignant' })).toBeVisible();
  await expect(page.getByRole('button', { name: '2ème CFC', exact: true })).toHaveAttribute('aria-pressed', 'true');
  const bloc = page.locator('#bloc-facturation');
  await bloc.locator('summary').click();
  await expect(bloc.getByText('Situation complète').first()).toBeVisible();
  await expect(bloc.getByText('Animalerie du Rhône').first()).toBeVisible();
  // Pas en 1ère CFC.
  await page.getByRole('button', { name: '1ère CFC', exact: true }).click();
  await expect(page.locator('#bloc-facturation')).toHaveCount(0);
});

test("l'enseignant ajoute le module Facturation à un exercice et prépare une facture", async ({ page }) => {
  await page.goto('./');
  await page.getByRole('button', { name: 'Espace enseignant' }).click();
  await page.getByLabel('Code', { exact: true }).fill(CODE_ESSAI);
  await page.getByLabel('Confirmer le code').fill(CODE_ESSAI);
  await page.getByRole('button', { name: 'Entrer' }).click();
  await page.getByRole('button', { name: 'Nouvel exercice' }).click();

  await page.getByRole('button', { name: "Partir de l'exemple « Animalerie du Rhône »" }).click();
  await expect(page.getByLabel('Nom du client').first()).toHaveValue('Pension canine des Bois');
  const documents = page.locator('.document');
  const avant = await documents.count();
  await page.getByRole('button', { name: '+ Document à établir' }).click();
  await expect(documents).toHaveCount(avant + 1);
  await documents.last().getByRole('button', { name: '+ Position' }).click();
  // Document complet : aucune erreur de calcul affichée.
  await expect(documents.last().locator('.message.erreur')).toHaveCount(0);


  // Parties avancées par formulaires (01.12.2026) : contrôle des débiteurs, sans JSON.
  await page.getByRole('button', { name: 'Ajouter le contrôle des débiteurs' }).click();
  await page.getByRole('button', { name: '+ Facture ouverte' }).click();
  await page.getByLabel('Total de la facture 4101').fill('540.00');
  await page.getByLabel('Total de la facture 4101').blur();
  await page.getByLabel('Rappel attendu pour la facture 4101').check();
  await page.getByRole('button', { name: '+ Encaissement' }).click();
  await page.getByLabel("Montant de l'encaissement 1").fill('529.20');
  await page.getByLabel("Montant de l'encaissement 1").blur();
  await expect(page.getByLabel("Facture payée par l'encaissement 1")).toHaveValue('4101');
  await page.getByText('Données brutes').click();
  // Le champ se remplit à l'ouverture du bloc : attendre son contenu avant de le lire.
  const champBrut = page.getByLabel('Parties avancées du module, au format JSON');
  await expect(champBrut).not.toHaveValue('');
  const brut = await champBrut.inputValue();
  expect(JSON.parse(brut).debiteurs).toMatchObject({ rappels: ['4101'], factures: [{ numero: '4101', total: 54000 }], credits: [{ montant: 52920, facture: '4101' }] });
});
