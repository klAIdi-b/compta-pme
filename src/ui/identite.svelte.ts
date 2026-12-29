// Nom de l'élève demandé à l'export (audit du 30.12.2026) : un exercice d'entraînement se commence sans s'identifier.
// Rien ne quitte le navigateur : le nom va dans la copie exportée, comme avant.
import { etat, type Eleve } from './etat.svelte';

export const estIdentifie = (e: Eleve | null | undefined): boolean => !!(e?.prenom.trim() && e.nom.trim() && e.classe.trim());

class Identite {
  demande = $state.raw<((ok: boolean) => void) | null>(null);

  /** Rend true si l'élève est identifié, au besoin après la fenêtre ; false s'il renonce. */
  assurer(): Promise<boolean> {
    if (etat.genre !== 'travail' || estIdentifie(etat.session?.eleve)) return Promise.resolve(true);
    return new Promise((resoudre) => {
      this.demande?.(false);
      this.demande = resoudre;
    });
  }

  repondre(eleve: Eleve | null) {
    const r = this.demande;
    this.demande = null;
    if (eleve) etat.nommer(eleve);
    r?.(!!eleve);
  }
}

export const identite = new Identite();
