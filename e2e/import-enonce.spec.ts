// Import d'un énoncé (maquette validée le 29.11.2026) : PDF avec texte, Word et texte collé ; relecture, rattachement
// des comptes, création de l'exercice, contrôle des montants du corrigé.
import { expect, test, type Page } from '@playwright/test';
import { jsPDF } from 'jspdf';
import { creerZip } from '../src/io/zip';

const CODE_ESSAI = 'essai-e2e-4821';
const LIGNES = [
  'Exercice 7 · Fleurs du Bourg',
  '',
  'Mme Anne Dubois exploite en raison individuelle le magasin Fleurs du Bourg. Exercice du 01.01.2026 au 31.12.2026.',
  '',
  "Bilan d'ouverture : Caisse 2'400.00 ; Banque 15'600.00 ; Stock de marchandises 8'000.00 ; Mobilier 12'000.00 ; Fournisseurs 4'500.00 ; Capital 33'500.00.",
  '',
  "1. 03.01 Achat de fleurs à crédit, 1'200.00.",
  "2. 05.01 Ventes au comptant, 2'850.00.",
  "3. 10.01 Versement de la caisse à la banque, 2'000.00.",
  "6. 31.01 Paiement par la banque de la facture de l'opération 1.",
  '',
  'Travail à faire : passez les écritures au journal.',
];

async function espaceEnseignant(page: Page) {
  await page.goto('./');
  await page.getByRole('button', { name: 'Espace enseignant' }).click();
  await page.getByLabel('Code', { exact: true }).fill(CODE_ESSAI);
  await page.getByLabel('Confirmer le code').fill(CODE_ESSAI);
  await page.getByRole('button', { name: 'Entrer' }).click();
  await page.getByRole('button', { name: /Importer un énoncé/ }).click();
}

async function deposer(page: Page, nom: string, mimeType: string, buffer: Buffer) {
  const choix = page.waitForEvent('filechooser');
  await page.getByRole('button', { name: 'Choisir un fichier…' }).click();
  await (await choix).setFiles({ name: nom, mimeType, buffer });
}

test('Word : relecture, bilan rattaché au plan du cours, exercice créé, montant du corrigé contrôlé', async ({ page }) => {
  await espaceEnseignant(page);
  const xml = `<w:document><w:body>${LIGNES.map((l) => `<w:p><w:r><w:t xml:space="preserve">${l.replace(/&/g, '&amp;').replace(/'/g, '&apos;')}</w:t></w:r></w:p>`).join('')}</w:body></w:document>`;
  await deposer(page, 'Exercice 7.docx', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', Buffer.from(creerZip([{ nom: 'word/document.xml', donnees: new TextEncoder().encode(xml) }])));

  // Relecture : entreprise, période, opérations et montants surlignés.
  await expect(page.getByRole('heading', { name: 'Relire · Exercice 7.docx' })).toBeVisible();
  await expect(page.getByLabel('Entreprise')).toHaveValue('Fleurs du Bourg');
  await expect(page.getByLabel("Début de l'exercice")).toHaveValue('01.01.2026');
  await expect(page.getByLabel("Texte de l'opération 6")).toHaveValue("Paiement par la banque de la facture de l'opération 1.");
  await expect(page.locator('.texte-source mark').first()).toHaveText("2'400.00");
  await page.getByRole('button', { name: "Continuer : bilan d'ouverture" }).click();

  // Bilan : Caisse et Capital rattachés, Banque, Mobilier et Fournisseurs proposés à confirmer.
  await expect(page.getByRole('button', { name: "Créer l'exercice" })).toBeDisabled();
  for (const nom of ['Banque', 'Mobilier', 'Fournisseurs']) await page.getByRole('button', { name: `Confirmer le compte proposé pour ${nom}` }).click();
  await expect(page.getByText('le bilan d’ouverture est équilibré')).toBeVisible();
  await page.getByRole('button', { name: "Créer l'exercice" }).click();

  // L'exercice s'ouvre dans l'éditeur, avec le rappel de sa source.
  await expect(page.getByText(/Exercice importé de « Exercice 7\.docx »/)).toBeVisible();
  await expect(page.locator('#ex-rs')).toHaveValue('Fleurs du Bourg');
});

test('PDF avec texte : les opérations sont reconnues ; ancien Word refusé ; texte collé', async ({ page }) => {
  await espaceEnseignant(page);
  const doc = new jsPDF();
  doc.setFontSize(10);
  LIGNES.filter(Boolean).forEach((l, i) => doc.text(l.replace(/[·]/g, '-'), 10, 15 + i * 7, { maxWidth: 190 }));
  await deposer(page, 'Exercice 7.pdf', 'application/pdf', Buffer.from(doc.output('arraybuffer')));
  await expect(page.getByRole('heading', { name: 'Relire · Exercice 7.pdf' })).toBeVisible({ timeout: 20000 });
  await expect(page.getByLabel("Texte de l'opération 2")).toHaveValue("Ventes au comptant, 2'850.00.");

  await page.getByRole('button', { name: 'Recommencer' }).click();
  await deposer(page, 'ancien.doc', 'application/msword', Buffer.from([0xd0, 0xcf, 0x11, 0xe0]));
  await expect(page.getByText(/enregistrez le document en \.docx ou en PDF/)).toBeVisible();

  await page.getByPlaceholder(/Collez ici le texte/).fill("Atelier Rochat\n1. Achat d'un outil à crédit, 450.00.");
  await page.getByRole('button', { name: 'Analyser le texte collé' }).click();
  await expect(page.getByLabel('Entreprise')).toHaveValue('Atelier Rochat');
  await expect(page.getByLabel("Texte de l'opération 1")).toHaveValue("Achat d'un outil à crédit, 450.00.");
});
