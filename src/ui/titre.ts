/** « Entreprise — sujet » : l'entreprise, puis le sujet avec une majuscule (vide si le titre n'en a pas). */
export function couperTitre(titre: string): [string, string] {
  const [entreprise, ...reste] = titre.split(' — ');
  const sujet = reste.join(', ');
  return [entreprise!, sujet.charAt(0).toUpperCase() + sujet.slice(1)];
}
