// Données de base de la facturation (demande de l'enseignant du 01.12.2026 : se rapprocher de la pratique, comme les
// logiciels de gestion bexio ou Abacus) : fichiers des clients, des articles et des conditions, consultables et
// exportables en CSV (séparateur « ; », ouvert directement par Excel en Suisse romande). Moteur pur.
import type { ArticleFacturation, ClientFacturation, ConditionsPaiement, ModuleFacturation } from './documents-vente';
import { formatMontant } from './money';

export interface TableDonnees {
  titre: string;
  entetes: string[];
  lignes: string[][];
  /** Colonnes de montants ou de nombres, alignées à droite. */
  nombres: number[];
}

const taux = (t: number) => `${(t / 10).toLocaleString('fr-CH', { maximumFractionDigits: 1 })} %`;
/** Lignes d'adresse, pays ajouté hors de Suisse (comme l'aperçu de la facture). */
export function lignesAdresse(a: { nom?: string; rue?: string; numero?: string; npa: string; localite: string; pays?: string }): string[] {
  const pays = a.pays && a.pays !== 'CH' ? ` (${a.pays})` : '';
  return [a.nom ?? '', [a.rue, a.numero].filter(Boolean).join(' '), `${a.npa} ${a.localite}${pays}`].filter((x) => x.trim());
}
const adresse = (c: ClientFacturation) => lignesAdresse({ ...c, nom: undefined }).join(', ');

/** Prix des articles TVA comprise quand un document du module est établi en prix TVA comprise. */
export function prixTtcDuModule(module: Pick<ModuleFacturation, 'documents'>): boolean {
  return module.documents.some((d) => d.attendu.prixTTC);
}

export function tableClients(clients: readonly ClientFacturation[]): TableDonnees {
  return { titre: 'Clients', entetes: ['Code', 'Nom', 'Adresse'], lignes: clients.map((c) => [c.code, c.nom, adresse(c)]), nombres: [] };
}

export function tableArticles(articles: readonly ArticleFacturation[], prixTtc: boolean): TableDonnees {
  return {
    titre: 'Articles (liste de prix)',
    entetes: ['Code', 'Désignation', 'Unité', prixTtc ? 'Prix TVA comprise' : 'Prix hors TVA', 'TVA'],
    lignes: [...articles].sort((a, b) => a.code.localeCompare(b.code)).map((a) => [a.code, a.designation, a.unite ?? 'pce', formatMontant(a.prix), taux(a.tauxTva)]),
    nombres: [3],
  };
}

export function tableConditions(conditions: readonly ConditionsPaiement[]): TableDonnees {
  return { titre: 'Conditions de paiement', entetes: ['Code', 'Conditions'], lignes: conditions.map((c) => [c.code, c.libelle]), nombres: [] };
}

/** CSV pour Excel : « ; », guillemets si nécessaire, montants sans apostrophe (1234.50), BOM pour les accents. */
export function enCsv(t: TableDonnees): string {
  const cellule = (x: string) => (/[;"\n]/.test(x) ? `"${x.replace(/"/g, '""')}"` : x);
  const lignes = [t.entetes, ...t.lignes.map((l) => l.map((x, i) => (t.nombres.includes(i) ? x.replace(/['’]/g, '') : x)))];
  return '﻿' + lignes.map((l) => l.map(cellule).join(';')).join('\r\n') + '\r\n';
}
