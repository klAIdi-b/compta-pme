// Page d'accueil (direction « Le logiciel en action », reprise en tête pour l'élève qui revient) : démonstration,
// première action en un clic, clavier, mouvement réduit, largeurs de 360 à 1440 px.
import { expect, test } from '@playwright/test';

const horsCadre = (page: import('@playwright/test').Page) =>
  page.evaluate(() => ({
    page: document.documentElement.scrollWidth,
    largeur: window.innerWidth,
    droite: Math.max(...[...document.querySelectorAll<HTMLElement>('main *')].filter((e) => e.offsetParent !== null).map((e) => e.getBoundingClientRect().right)),
    petites: [...document.querySelectorAll<HTMLElement>('header button, main button, main a, main summary')]
      .filter((e) => e.offsetParent !== null)
      .map((e) => ({ n: (e.innerText || e.tagName).trim().slice(0, 30), r: e.getBoundingClientRect() }))
      .filter((x) => x.r.height < 24 || x.r.width < 24)
      .map((x) => `${x.n} ${Math.round(x.r.width)}×${Math.round(x.r.height)}`),
  }));

test('nouvel élève : un exercice en trois clics, le nom demandé dans la fenêtre de départ', async ({ page }) => {
  await page.goto('./');
  await expect(page.getByRole('heading', { level: 1, name: 'Entraînez-vous à la comptabilité.' })).toBeVisible();
  for (const nom of [/Commencer cet exercice/, /Apprendre une notion/, /J'ai reçu un exercice/, 'Mes dossiers', "Guide d'utilisation", 'Espace enseignant']) await expect(page.getByRole('button', { name: nom })).toBeVisible();
  // Une étape de l'accueil ouvre ses exercices, pas la théorie.
  await page.getByRole('button', { name: /Charges et produits/ }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Exercices' })).toBeVisible();
  await expect(page.locator('#choisir-exercice details[open]')).toHaveCount(1);
  await expect(page.locator('#choisir-exercice details[open] summary')).toContainText('Charges et produits');
  // Par le bandeau : des exercices sont visibles tout de suite.
  await page.getByTitle("Retour à la page d'accueil").click();
  await page.reload();
  await page.getByRole('navigation', { name: 'Espaces' }).getByRole('button', { name: 'Exercices' }).click();
  await expect(page.locator('#choisir-exercice .exercice').first()).toBeInViewport();
  await page.locator('#choisir-exercice .exercice').first().click();
  await expect(page.getByRole('dialog', { name: 'Électro-Service Morand' })).toBeVisible();
  await expect(page.getByLabel('Prénom')).toBeFocused();
});

test('démonstration : une première écriture en un clic', async ({ page }) => {
  await page.goto('./');
  await page.getByRole('button', { name: 'Voir une écriture en démonstration' }).click();
  const demo = page.getByRole('group', { name: /Démonstration/ });
  await expect(demo).toContainText('Le magasin achète une camionnette à crédit');
  await expect(demo).toContainText("93'000.00");
  await page.getByRole('button', { name: 'Valider cette écriture' }).click();
  await expect(demo.getByRole('status')).toContainText('Juste');
  await expect(demo).toContainText("98'000.00");
  await expect(demo).toContainText("42'000.00");
  await page.getByRole('button', { name: 'Rejouer la démonstration' }).click();
  await expect(demo).toContainText("93'000.00");
  await page.keyboard.press('Escape');
  await expect(demo).toHaveCount(0);
});

test('onglets du bandeau : chaque rubrique a sa page, le bouton Retour ramène en arrière', async ({ page }) => {
  await page.goto('./');
  const espaces = page.getByRole('navigation', { name: 'Espaces' });
  await expect(espaces.getByRole('button', { name: 'Accueil' })).toHaveAttribute('aria-current', 'page');
  // Seul le Cours a des rubriques.
  await expect(page.getByRole('navigation', { name: 'Rubriques' })).toHaveCount(0);
  await espaces.getByRole('button', { name: 'Cours' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Apprendre pas à pas' })).toBeVisible();
  await expect(page.getByRole('navigation', { name: 'Espaces' }).getByRole('button', { name: 'Cours' })).toHaveAttribute('aria-current', 'page');
  await expect(page.getByRole('navigation', { name: 'Rubriques' }).getByRole('button', { name: 'Apprendre' })).toHaveAttribute('aria-current', 'page');
  // Théorie sans exercice : l'élève choisit son année ; la 2ème CFC ajoute ses chapitres à ceux de la 1ère.
  await page.getByRole('navigation', { name: 'Espaces' }).getByRole('button', { name: 'Cours' }).click();
  await page.getByRole('navigation', { name: 'Rubriques' }).getByRole('button', { name: 'Théorie' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Théorie' })).toBeVisible();
  const annees = page.getByRole('group', { name: 'Votre année' });
  await expect(annees.getByRole('button', { name: '1ère CFC' })).toHaveAttribute('aria-pressed', 'true');
  const nb1 = await page.locator('.sommaire li').count();
  await annees.getByRole('button', { name: '2ème CFC' }).click();
  expect(await page.locator('.sommaire li').count()).toBeGreaterThan(nb1);
  await page.locator('.sommaire li button').first().click();
  await expect(page.getByRole('heading', { level: 2 }).first()).toBeVisible();
  // « Mes dossiers », « Exercices » et « Évaluation » s'ouvrent en un clic.
  await page.getByRole('button', { name: 'Mes dossiers' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Mes dossiers' })).toBeVisible();
  await expect(page.getByText("Rien à reprendre pour l'instant.")).toBeVisible();
  await expect(page.getByRole('button', { name: 'Choisir un exercice' })).toBeVisible();
  await espaces.getByRole('button', { name: 'Exercices' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Exercices' })).toBeVisible();
  await expect(page.getByRole('navigation', { name: 'Rubriques' })).toHaveCount(0);
  await espaces.getByRole('button', { name: 'Évaluation' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Évaluation' })).toBeVisible();
  await expect(page.getByRole('button', { name: "Ouvrir le fichier de l'évaluation" })).toBeVisible();
  await page.goBack();
  await expect(page.getByRole('heading', { level: 1, name: 'Exercices' })).toBeVisible();
  await page.goBack();
  await expect(page.getByRole('heading', { level: 1, name: 'Mes dossiers' })).toBeVisible();
  await page.goBack();
  await expect(page.getByRole('heading', { level: 1, name: 'Théorie' })).toBeVisible();
  await page.goBack();
  await expect(page.getByRole('heading', { level: 1, name: 'Apprendre pas à pas' })).toBeVisible();
  await page.goBack();
  await expect(page.getByRole('heading', { level: 1, name: 'Entraînez-vous à la comptabilité.' })).toBeVisible();
  // Le nom du site ramène toujours à l'accueil.
  await page.getByRole('navigation', { name: 'Espaces' }).getByRole('button', { name: 'Exercices' }).click();
  await page.getByTitle("Retour à la page d'accueil").click();
  await expect(page.getByRole('heading', { level: 1, name: 'Entraînez-vous à la comptabilité.' })).toBeVisible();
});

test('accueil au clavier et avec moins d’animations', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('./');
  // Clavier : après le nom du site, les pages, les liens du bandeau et les quatre années, la première action.
  let atteint = false;
  for (let i = 0; i < 14 && !atteint; i++) {
    await page.keyboard.press('Tab');
    atteint = await page.evaluate(() => !!document.activeElement?.textContent?.includes('Commencer cet exercice'));
  }
  expect(atteint).toBe(true);
  const contour = await page.evaluate(() => getComputedStyle(document.activeElement!).outlineStyle);
  expect(contour).not.toBe('none');
  // La démonstration s'ouvre et se joue au clavier.
  await page.getByRole('button', { name: 'Voir une écriture en démonstration' }).focus();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('button', { name: 'Valider cette écriture' })).toBeFocused();
  await page.keyboard.press('Enter');
  // Sans animation, l'état final est affiché tout de suite.
  const etat = await page.evaluate(() => ({
    champs: [...document.querySelectorAll('.demo .champ span')].map((e) => getComputedStyle(e).opacity),
    verdict: getComputedStyle(document.querySelector('.demo .verdict')!).opacity,
    animations: document.getAnimations().filter((a) => a.playState === 'running').length,
  }));
  expect(etat.champs).toEqual(['1', '1', '1']);
  expect(etat.verdict).toBe('1');
  expect(etat.animations).toBe(0);
});

for (const largeur of [360, 768, 1440]) {
  test(`accueil à ${largeur} px : rien ne dépasse, nouvel élève puis élève qui revient`, async ({ page }) => {
    await page.setViewportSize({ width: largeur, height: largeur < 700 ? 740 : 900 });
    await page.goto('./');
    let m = await horsCadre(page);
    expect(m.page).toBeLessThanOrEqual(m.largeur);
    expect(m.droite).toBeLessThanOrEqual(m.largeur + 1);
    expect(m.petites).toEqual([]);
    // La première action tient dans le premier écran.
    const premier = await page.getByRole('button', { name: /Commencer cet exercice/ }).boundingBox();
    expect(premier!.y + premier!.height).toBeLessThanOrEqual(largeur < 700 ? 740 : 900);

    // Un travail en cours : la reprise est tout en haut.
    await page.getByRole('navigation', { name: 'Espaces' }).getByRole('button', { name: 'Exercices' }).click();
    m = await horsCadre(page);
    expect(m.page).toBeLessThanOrEqual(m.largeur);
    expect(m.petites).toEqual([]);
    await page.getByLabel('Rechercher un exercice').fill('cycles');
    await page.locator('#choisir-exercice').getByText(/Cycles du Léman/).first().click();
    await page.getByLabel('Prénom').fill('Léa');
    await page.getByLabel('Nom', { exact: true }).fill('Martin');
    await page.getByLabel('Classe').fill('2CFC1');
    await page.getByRole('button', { name: 'Commencer' }).click();
    await expect(page.getByRole('heading', { name: /Votre mission/ })).toBeVisible();
    await page.getByTitle("Retour à la page d'accueil").click();
    await expect(page.getByRole('heading', { level: 1, name: 'Bon retour, Léa.' })).toBeVisible();
    await expect(page.getByText('À reprendre')).toBeVisible();
    const reprendre = await page.getByRole('button', { name: /^Reprendre/ }).first().boundingBox();
    expect(reprendre!.y + reprendre!.height).toBeLessThanOrEqual(largeur < 700 ? 740 : 900);
    m = await horsCadre(page);
    expect(m.page).toBeLessThanOrEqual(m.largeur);
    expect(m.droite).toBeLessThanOrEqual(m.largeur + 1);
    await page.getByRole('button', { name: /^Reprendre/ }).first().click();
    await expect(page.getByRole('heading', { name: /Votre mission/ })).toBeVisible();
  });
}

for (const [largeur, hauteur] of [[1440, 900], [360, 740]] as const) {
  test(`« Commencer » sans les informations amène l’élève au champ manquant (${largeur} × ${hauteur})`, async ({ page }) => {
    await page.setViewportSize({ width: largeur, height: hauteur });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('./');
    await page.getByRole('navigation', { name: 'Espaces' }).getByRole('button', { name: 'Exercices' }).click();
    await page.getByLabel('Rechercher un exercice').fill('cycles');
    await page.locator('#choisir-exercice').getByText(/Cycles du Léman/).first().click();
    // Le prénom est rempli, le nom et la classe manquent.
    await page.getByLabel('Prénom').fill('Léa');
    await page.getByRole('button', { name: 'Commencer' }).click();
    const nom = page.getByLabel('Nom', { exact: true });
    await expect(nom).toBeFocused();
    await expect(nom).toHaveAttribute('aria-invalid', 'true');
    await expect(page.getByLabel('Prénom')).toHaveAttribute('aria-invalid', 'false');
    await expect(nom).toBeInViewport();
    await expect(page.locator('#erreurs-identite')).toContainText('Indiquez votre nom.');
    await expect(page.locator('#erreurs-identite')).toBeInViewport();
  });
}
