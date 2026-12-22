/* ==========================================================================
   Feel Good - Immo & Patrimoine (ex-Sacha Immo, VisiorIA, Worthcrest) (simulateur fiscal et budget du foyer) — moteur de calcul et interface
   HTML, CSS et JavaScript purs. Aucun stockage persistant.
   Tous les paramètres fiscaux sont regroupés dans l'objet CFG ci-dessous.
   ========================================================================== */
'use strict';

/* --------------------------------------------------------------------------
   1. Paramètres fiscaux (seul endroit où ils apparaissent)
   Chaque paramètre est documenté dans PARAMS (source, millésime, état).
   -------------------------------------------------------------------------- */
const CFG = {
  millesime: { revenus: 2025, bareme: 2026 },

  ir: {
    tranches: [
      { jusqua: 11600, taux: 0 },
      { jusqua: 29579, taux: 0.11 },
      { jusqua: 84577, taux: 0.30 },
      { jusqua: 181917, taux: 0.41 },
      { jusqua: Infinity, taux: 0.45 }
    ],
    decote: { seuil: { 1: 1982, 2: 3277 }, forfait: { 1: 897, 2: 1483 }, taux: 0.4525 },
    plafondDemiPart: 1807,
    plafondQuart: 904,
    plafondParentIsole: 4262,
    plafondNiches: 10000
  },

  salaires: { taux: 0.10, min: 509, max: 14555, tauxCotisDefaut: 0.22, ratioNetVerse: 0.963 },
  pensions: { taux: 0.10, min: 454, maxFoyer: 4439 },
  // allocations chômage (ARE) : imposables comme des salaires (déduction de 10 %) ; CSG non déductible 2,4 % + CRDS 0,5 % sur 98,25 % de l'allocation
  chomage: { csgCrdsNonDeductible: 0.029, assiette: 0.9825 },
  micro: { minAbattement: 305 },
  interessement: { csgCrds: 0.097 },
  independants: {
    vente: { abattement: 0.71, cotisations: 0.123 },
    service: { abattement: 0.50, cotisations: 0.212 },
    bnc: { abattement: 0.34, cotisations: 0.256 }
  },

  lmp: { seuil: 23000, tauxCotisations: 0.30, cotisationMin: 1300 },
  meuble: {
    ld: { plafond: { 2025: 77700, 2026: 83600 }, abattement: 0.50, microSocial: 0.212 },
    tc: { plafond: { 2025: 77700, 2026: 83600 }, abattement: 0.50, microSocial: 0.06 },
    tnc: { plafond: { 2025: 15000, 2026: 15000 }, abattement: 0.30, microSocial: null }
  },
  foncier: {
    microPlafond: 15000, microAbattement: 0.30,
    deficitPlafond: 10700, deficitPlafondEnergie: 21400, reportAns: 10
  },
  ps: { lmnp: 0.186, csgDeductible: 0.068, foncier: 0.172, capital: 0.186 },
  capital: { pfuIR: 0.128, abattementDividendes: 0.40 },
  // Placements détaillés : assurance-vie et épargne logement hors hausse de CSG 2026 (17,2 %) ; PEA et crypto-actifs au taux du capital
  placements: {
    psAssuranceVie: 0.172, psEpargneLogement: 0.172, psCrypto: 0.186, irCrypto: 0.128, irEpargneLogement: 0.128,
    av: { ans: 8, abattement: { 1: 4600, 2: 9200 }, tauxApres: 0.075, tauxAvant: 0.128 },
    pea: { ans: 5, irAvant: 0.128 }
  },
  cehr: {
    celibataire: [{ de: 250000, a: 500000, taux: 0.03 }, { de: 500000, a: Infinity, taux: 0.04 }],
    couple: [{ de: 500000, a: 1000000, taux: 0.03 }, { de: 1000000, a: Infinity, taux: 0.04 }]
  },
  ifi: {
    seuil: 1300000,
    tranches: [
      { jusqua: 800000, taux: 0 }, { jusqua: 1300000, taux: 0.005 },
      { jusqua: 2570000, taux: 0.007 }, { jusqua: 5000000, taux: 0.01 },
      { jusqua: 10000000, taux: 0.0125 }, { jusqua: Infinity, taux: 0.015 }
    ],
    decote: { plafond: 1400000, forfait: 17500, taux: 0.0125 },
    abattementResidencePrincipale: 0.30
  },
  taxeFonciere: { abattementValeurLocative: 0.50 },
  // Transmission (donations et successions), vérifié le 14/12/2026 : impots.gouv.fr « Calcul et paiement des droits » (abattements, barèmes, 15 ans),
  // « Que puis-je donner à mes enfants… » (790 G, 790 A bis), BOFiP BOI-ENR-DMTG-10-40-10-50 (art. 669), service-public F14198 (succession),
  // BOFiP / art. 990 I et 757 B (assurance-vie). Montants inchangés depuis 2011 sauf 790 A bis (temporaire, loi de finances 2025).
  transmission: {
    rappelAns: 15,
    abattement: { enfant: 100000, petitEnfant: 31865, conjointDonation: 80724, handicap: 159325, petitEnfantSuccession: 1594 },
    baremeDirect: [[8072, 0.05], [12109, 0.10], [15932, 0.15], [552324, 0.20], [902838, 0.30], [1805677, 0.40], [Infinity, 0.45]],
    baremeEpoux: [[8072, 0.05], [15932, 0.10], [31865, 0.15], [552324, 0.20], [902838, 0.30], [1805677, 0.40], [Infinity, 0.45]],
    donArgent: { plafond: 31865, ageMaxDonateur: 80, ageMinDonataire: 18 },                       // art. 790 G
    donLogement: { parDonateur: 100000, parDonataire: 300000, derniereAnnee: 2026 },              // art. 790 A bis, du 15/02/2025 au 31/12/2026
    usufruit: [[21, 0.9], [31, 0.8], [41, 0.7], [51, 0.6], [61, 0.5], [71, 0.4], [81, 0.3], [91, 0.2], [Infinity, 0.1]],   // art. 669 : âge < seuil → part de l'usufruit
    assuranceVie: { ageLimite: 70, abattement: 152500, taux1: 0.20, seuil: 700000, taux2: 0.3125, abattementApres70: 30500 }
  },
  calendrier: { moisTaxeFonciere: 10, moisPrelevementsEtIFI: 9, moisTaxeHabitation: 12 },
  taxeHabitation: { majorationMax: 0.60 },     // résidence secondaire : majoration communale de 5 % à 60 % en zone tendue
  // Plus-value immobilière des particuliers (CGI art. 150 U à 150 VH, 1609 nonies G) ; prélèvements sociaux hors hausse de CSG 2026
  plusValue: {
    tauxIR: 0.19, tauxPS: 0.172, fraisAcqForfait: 0.075, travauxForfait: 0.15, travauxForfaitAns: 5, exoPrixMax: 15000,
    abatIR: { debut: 6, taux: 0.06, dernier: 0.04, exo: 22 },
    abatPS: { debut: 6, taux: 0.0165, an22: 0.016, apres: 0.09, exo: 30 },
    surtaxe: { seuil: 50000 },
    lmp: { exoRecettes: 90000, exoPartielle: 126000, ans: 5, tauxLT: 0.128 }
  }
};

/* --------------------------------------------------------------------------
   2. Table documentaire des paramètres (affichée dans « Méthode et sources »)
   etat : « source » = confirmé par une source citée ; « verifier » = à vérifier.
   -------------------------------------------------------------------------- */
const URL_BOFIP = 'https://bofip.impots.gouv.fr/doctrine/';
const PARAMS = [
  { g: 'Impôt sur le revenu', l: 'Barème, 5 tranches (0 %, 11 %, 30 %, 41 %, 45 %)', v: () => CFG.ir.tranches.map(t => t.jusqua === Infinity ? 'au-delà' : fmtNum(t.jusqua) + NBSP + '€').join(' ; '), m: 'revenus 2025', s: 'service-public.fr, barème 2026', u: 'https://www.service-public.gouv.fr/particuliers/vosdroits/F1419', e: 'source' },
  { g: 'Impôt sur le revenu', l: 'Décote, seuils célibataire / couple', v: () => eur(CFG.ir.decote.seuil[1]) + ' / ' + eur(CFG.ir.decote.seuil[2]), m: 'revenus 2025', s: 'service-public.fr, barème 2026', u: 'https://www.service-public.gouv.fr/particuliers/vosdroits/F1419', e: 'source' },
  { g: 'Impôt sur le revenu', l: 'Décote, forfaits célibataire / couple et taux', v: () => eur(CFG.ir.decote.forfait[1]) + ' / ' + eur(CFG.ir.decote.forfait[2]) + ' ; ' + pct(CFG.ir.decote.taux, 2), m: 'revenus 2025', s: 'service-public.fr, barème 2026', u: 'https://www.service-public.gouv.fr/particuliers/vosdroits/F1419', e: 'source' },
  { g: 'Impôt sur le revenu', l: 'Plafond du quotient familial, par demi-part / par quart', v: () => eur(CFG.ir.plafondDemiPart) + ' / ' + eur(CFG.ir.plafondQuart), m: 'revenus 2025', s: 'BOFiP, BOI-IR-LIQ-20-20-20', u: URL_BOFIP + 'BOI-IR-LIQ-20-20-20', e: 'source' },
  { g: 'Impôt sur le revenu', l: 'Plafond du quotient familial, parent isolé (premier enfant)', v: () => eur(CFG.ir.plafondParentIsole), m: 'revenus 2025', s: 'BOFiP, BOI-IR-LIQ-20-20-20', u: URL_BOFIP + 'BOI-IR-LIQ-20-20-20', e: 'source' },
  { g: 'Impôt sur le revenu', l: 'Plafonnement global des avantages fiscaux', v: () => eur(CFG.ir.plafondNiches), m: 'revenus 2025', s: 'service-public.fr (plafonnement des niches fiscales)', u: 'https://www.service-public.gouv.fr/particuliers/vosdroits/F2658', e: 'verifier' },
  { g: 'Revenus d’activité', l: 'Déduction forfaitaire de 10 % des salaires, minimum / maximum par personne', v: () => eur(CFG.salaires.min) + ' / ' + eur(CFG.salaires.max), m: 'revenus 2025', s: 'impots.gouv.fr, frais professionnels', u: 'https://www.service-public.gouv.fr/particuliers/vosdroits/F1989', e: 'source' },
  { g: 'Revenus d’activité', l: 'Allocations chômage : imposables comme les salaires ; CSG non déductible et CRDS (sur 98,25 % de l’allocation)', v: () => pct(CFG.chomage.csgCrdsNonDeductible) + ' sur ' + pct(CFG.chomage.assiette, 2), m: 'revenus 2025', s: 'service-public.fr, allocations chômage et impôt', u: 'https://www.service-public.gouv.fr/particuliers/vosdroits/F1226', e: 'verifier' },
  { g: 'Revenus d’activité', l: 'Abattement de 10 % des pensions, minimum par pensionné / maximum par foyer', v: () => eur(CFG.pensions.min) + ' / ' + eur(CFG.pensions.maxFoyer), m: 'revenus 2025', s: 'impots.gouv.fr, pensions et retraites', u: 'https://www.impots.gouv.fr/particulier/pensions-retraites', e: 'source' },
  { g: 'Revenus d’activité', l: 'Abattement minimal du micro (BIC, BNC)', v: () => eur(CFG.micro.minAbattement), m: 'permanent', s: 'service-public.fr, régime micro', u: 'https://www.service-public.gouv.fr/', e: 'source' },
  { g: 'Revenus d’activité', l: 'Micro-entrepreneur : abattement et cotisations (vente / service / BNC)', v: () => `${pct(CFG.independants.vente.abattement, 0)} et ${pct(CFG.independants.vente.cotisations)} ; ${pct(CFG.independants.service.abattement, 0)} et ${pct(CFG.independants.service.cotisations)} ; ${pct(CFG.independants.bnc.abattement, 0)} et ${pct(CFG.independants.bnc.cotisations)}`, m: '2026', s: 'economie.gouv.fr, cotisations de la micro-entreprise ; taux BNC à confirmer sur urssaf.fr', u: 'https://www.service-public.gouv.fr/entreprendre/vosdroits/F36232', e: 'verifier' },
  { g: 'Meublé', l: 'Seuil LMP (recettes) et double condition', v: () => eur(CFG.lmp.seuil), m: 'permanent', s: 'BOFiP, BOI-BIC-CHAMP-40-10 (art. 155, IV du CGI)', u: URL_BOFIP + 'BOI-BIC-CHAMP-40-10', e: 'source' },
  { g: 'Meublé', l: 'Micro-BIC longue durée : plafond, abattement, micro-social', v: () => `${eur(CFG.meuble.ld.plafond[2026])} (${eur(CFG.meuble.ld.plafond[2025])} pour les revenus 2025), ${pct(CFG.meuble.ld.abattement, 0)}, ${pct(CFG.meuble.ld.microSocial)}`, m: 'revenus 2026 à 2028', s: 'service-public.fr, meublé de tourisme et longue durée ; impots.gouv.fr', u: 'https://www.service-public.gouv.fr/', e: 'source' },
  { g: 'Meublé', l: 'Micro-BIC tourisme classé : plafond, abattement, micro-social', v: () => `${eur(CFG.meuble.tc.plafond[2026])}, ${pct(CFG.meuble.tc.abattement, 0)}, ${pct(CFG.meuble.tc.microSocial, 0)}`, m: 'revenus 2026 à 2028', s: 'service-public.fr, cotisations des meublés', u: 'https://www.service-public.gouv.fr/', e: 'source' },
  { g: 'Meublé', l: 'Micro-BIC tourisme non classé : plafond, abattement', v: () => `${eur(CFG.meuble.tnc.plafond[2026])}, ${pct(CFG.meuble.tnc.abattement, 0)}, pas de micro-social`, m: 'revenus 2025 et suivants', s: 'service-public.fr, cotisations des meublés', u: 'https://www.service-public.gouv.fr/', e: 'source' },
  { g: 'Meublé', l: 'Cotisations LMP : taux saisi (défaut) et minimum annuel', v: () => `${pct(CFG.lmp.tauxCotisations, 0)} et ${eur(CFG.lmp.cotisationMin)}`, m: 'paramètre utilisateur', s: 'paramètre modifiable dans le formulaire', u: '', e: 'source' },
  { g: 'Revenus fonciers', l: 'Micro-foncier : plafond de loyers et abattement', v: () => `${eur(CFG.foncier.microPlafond)} et ${pct(CFG.foncier.microAbattement, 0)}`, m: 'revenus 2025', s: 'ANIL, location nue : micro-foncier et réel', u: 'https://www.anil.org/votre-besoin/gerer-un-bien/bailleur/location-vide/location-nue-micro-foncier-et-regime-reel-quelles-differences', e: 'source' },
  { g: 'Revenus fonciers', l: 'Déficit foncier imputable sur le revenu global, droit commun / rénovation énergétique', v: () => `${eur(CFG.foncier.deficitPlafond)} / ${eur(CFG.foncier.deficitPlafondEnergie)} (dépenses payées en 2026 et 2027)`, m: '2026 et 2027', s: 'legifiscal.fr, déficit foncier renforcé ; texte réglementaire à confirmer', u: 'https://www.legifiscal.fr/placements/immobilier/investissements-locatifs/deficit-foncier-renforce-travaux-renovation-energetique-2026-2027.html', e: 'verifier' },
  { g: 'Prélèvements sociaux', l: 'Prélèvements sociaux, résultat LMNP (CSG 10,6 % incluse)', v: () => pct(CFG.ps.lmnp), m: '2026', s: 'service-public.fr, revenus du patrimoine ; LFSS 2026, art. 12', u: 'https://www.quechoisir.org/actualite-hausse-de-la-csg-vos-revenus-sont-ils-concernes-n173786/', e: 'source' },
  { g: 'Prélèvements sociaux', l: 'CSG déductible', v: () => pct(CFG.ps.csgDeductible), m: '2026', s: 'service-public.fr, revenus du patrimoine', u: 'https://www.service-public.gouv.fr/', e: 'source' },
  { g: 'Prélèvements sociaux', l: 'Prélèvements sociaux, revenus fonciers', v: () => pct(CFG.ps.foncier), m: '2026', s: 'legifiscal.fr (taux historique maintenu) ; sources divergentes selon les articles', u: 'https://www.legifiscal.fr/reperes-fiscaux/flat-tax-pfu-champ-application-taux-applicables-2026.html', e: 'verifier' },
  { g: 'Revenus du capital', l: 'Prélèvements sociaux sur les revenus de placement ; part IR du prélèvement forfaitaire', v: () => `${pct(CFG.ps.capital)} ; ${pct(CFG.capital.pfuIR)} (total ${pct(CFG.ps.capital + CFG.capital.pfuIR)})`, m: '2026 (calendrier à confirmer)', s: 'LFSS 2026 ; legifiscal.fr, flat tax 2026', u: 'https://www.legifiscal.fr/reperes-fiscaux/flat-tax-pfu-champ-application-taux-applicables-2026.html', e: 'verifier' },
  { g: 'Placements', l: 'Prélèvements sociaux : assurance-vie et capitalisation ; PEL et CEL (hors hausse de CSG 2026)', v: () => pct(CFG.placements.psAssuranceVie) + ' ; ' + pct(CFG.placements.psEpargneLogement), m: '2026', s: 'LFSS 2026 ; La finance pour tous, janvier 2026', u: 'https://www.lafinancepourtous.com/2026/01/20/csg-quels-sont-les-placements-concernes-par-la-hausse-de-la-contribution-sociale-generalisee/', e: 'source' },
  { g: 'Placements', l: 'Assurance-vie de plus de 8 ans : abattement annuel sur les gains retirés (seul / couple), puis taux', v: () => eur(CFG.placements.av.abattement[1]) + ' / ' + eur(CFG.placements.av.abattement[2]) + ' ; ' + pct(CFG.placements.av.tauxApres, 1) + ' (12,8 % pour la part des versements au-delà de 150 000 €, non simulée) ; avant 8 ans : ' + pct(CFG.placements.av.tauxAvant), m: 'permanent', s: 'CGI, art. 125-0 A ; service-public.fr', u: 'https://www.service-public.gouv.fr/particuliers/vosdroits/F22414', e: 'source' },
  { g: 'Placements', l: 'PEA : retraits après 5 ans exonérés d’impôt sur le revenu, prélèvements sociaux sur les gains', v: () => pct(CFG.ps.capital), m: '2026', s: 'CGI, art. 157, 5° bis ; Meilleurtaux, janvier 2026', u: 'https://placement.meilleurtaux.com/placement-financier/actualites/2026-janvier/patrimoine-et-placements-ce-qui-a-change-au-1er-janvier-2026.html', e: 'source' },
  { g: 'Placements', l: 'Crypto-actifs : plus-values de cession, impôt forfaitaire et prélèvements sociaux', v: () => pct(CFG.placements.irCrypto) + ' + ' + pct(CFG.placements.psCrypto), m: '2026', s: 'CGI, art. 150 VH bis ; taux social 2026 à confirmer', u: 'https://www.impots.gouv.fr/', e: 'verifier' },
  { g: 'Revenus du capital', l: 'Abattement sur les dividendes au barème', v: () => pct(CFG.capital.abattementDividendes, 0), m: 'permanent', s: 'CGI, art. 158, 3-2°', u: 'https://www.service-public.gouv.fr/', e: 'source' },
  { g: 'Hauts revenus', l: 'Contribution exceptionnelle (CEHR), 3 % puis 4 %', v: () => `célibataire : au-delà de ${eur(250000)} et ${eur(500000)} ; couple : au-delà de ${eur(500000)} et ${eur(1000000)}`, m: 'revenus 2025', s: 'service-public.fr, CEHR (tranches supérieures à confirmer)', u: 'https://www.service-public.gouv.fr/particuliers/vosdroits/F31130', e: 'verifier' },
  { g: 'IFI', l: 'Seuil d’entrée et barème (0,5 % à 1,5 %)', v: () => `${eur(CFG.ifi.seuil)} ; barème à partir de ${eur(800000)}`, m: '2026', s: 'service-public.fr, calcul de l’IFI', u: 'https://www.service-public.gouv.fr/particuliers/vosdroits/F138', e: 'source' },
  { g: 'IFI', l: 'Décote et abattement sur la résidence principale', v: () => `${eur(CFG.ifi.decote.forfait)} − ${pct(CFG.ifi.decote.taux, 2)} du patrimoine ; ${pct(CFG.ifi.abattementResidencePrincipale, 0)}`, m: '2026', s: 'service-public.fr, calcul de l’IFI', u: 'https://www.service-public.gouv.fr/particuliers/vosdroits/F138', e: 'source' },
  { g: 'Plus-value immobilière', l: 'Impôt sur le revenu et prélèvements sociaux', v: () => pct(CFG.plusValue.tauxIR, 0) + ' + ' + pct(CFG.plusValue.tauxPS), m: 'cessions 2026', s: 'CGI art. 200 B ; prélèvements sociaux hors hausse de la CSG 2026 (Finary, PAP)', u: 'https://www.service-public.gouv.fr/particuliers/vosdroits/F10864', e: 'verifier' },
  { g: 'Plus-value immobilière', l: 'Abattements pour durée de détention : impôt (exonéré après 22 ans), prélèvements sociaux (après 30 ans)', v: () => '6 % puis 4 % ; 1,65 %, 1,60 % puis 9 %', m: 'permanent', s: 'CGI art. 150 VC', u: 'https://www.service-public.gouv.fr/particuliers/vosdroits/F10864', e: 'source' },
  { g: 'Plus-value immobilière', l: 'Forfaits : frais d’acquisition / travaux (après 5 ans de détention)', v: () => pct(CFG.plusValue.fraisAcqForfait, 1) + ' / ' + pct(CFG.plusValue.travauxForfait, 0), m: 'permanent', s: 'CGI art. 150 VB', u: 'https://www.service-public.gouv.fr/particuliers/vosdroits/F10864', e: 'source' },
  { g: 'Plus-value immobilière', l: 'Taxe sur les plus-values élevées (seuil par vendeur, après abattement)', v: () => eur(CFG.plusValue.surtaxe.seuil) + ' ; 2 % à 6 %', m: 'permanent', s: 'CGI art. 1609 nonies G ; BOI-RFPI-TPVIE-20', u: 'https://bofip.impots.gouv.fr/doctrine/BOI-RFPI-TPVIE-20', e: 'source' },
  { g: 'Plus-value immobilière', l: 'Meublé non professionnel : amortissements déduits réintégrés (cessions depuis le 15 février 2025, hors résidences services)', v: () => 'oui', m: 'loi de finances 2025, art. 84', s: 'CGI art. 150 VB', u: 'https://www.legifrance.gouv.fr/', e: 'verifier' },
  { g: 'Taxe d’habitation', l: 'Résidence secondaire : taxe maintenue ; majoration communale possible en zone tendue (plafond)', v: () => pct(CFG.taxeHabitation.majorationMax, 0), m: 'permanent', s: 'CGI, art. 1407 et 1407 ter ; service-public.fr', u: 'https://www.service-public.gouv.fr/particuliers/vosdroits/F42', e: 'source' },
  { g: 'Taxe foncière', l: 'Abattement sur la valeur locative cadastrale', v: () => pct(CFG.taxeFonciere.abattementValeurLocative, 0), m: 'permanent', s: 'CGI, art. 1388 ; estimation indicative', u: 'https://www.service-public.gouv.fr/', e: 'verifier' },
  { g: 'Revenus d’activité', l: 'Intéressement et participation : CSG et CRDS (dont 6,8 % déductible)', v: () => pct(CFG.interessement.csgCrds), m: '2026', s: 'service-public.fr, intéressement et participation ; taux à confirmer', u: 'https://www.service-public.gouv.fr/', e: 'verifier' },
  { g: 'Estimations', l: 'Net versé rapporté au net imposable (salaires), cotisations salariales par défaut', v: () => `${pct(CFG.salaires.ratioNetVerse)} ; ${pct(CFG.salaires.tauxCotisDefaut, 0)}`, m: 'estimation', s: 'estimation indicative, remplaçable par le net versé réel', u: '', e: 'verifier' }
];

/* --------------------------------------------------------------------------
   3. Utilitaires de formatage
   -------------------------------------------------------------------------- */
const NBSP = ' ';
const MINUS = '−';
function num(v) { const n = Number(v); return isFinite(n) ? n : 0; }
function clamp(v, a, b) { return Math.min(b, Math.max(a, v)); }
function fmtNum(v, d) {
  d = d || 0;
  const n = num(v);
  const r = Math.round(Math.abs(n) * Math.pow(10, d));
  const s = (r / Math.pow(10, d)).toLocaleString('fr-FR', { minimumFractionDigits: d, maximumFractionDigits: d }).replace(/[  ]/g, NBSP);
  return (n < 0 && r > 0 ? MINUS : '') + s;
}
function eur(v, d) { return fmtNum(v, d || 0) + NBSP + '€'; }
function pct(v, d) { return fmtNum(num(v) * 100, d === undefined ? 1 : d) + NBSP + '%'; }
function esc(s) { return String(s === undefined || s === null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }

/* --------------------------------------------------------------------------
   4. Impôt sur le revenu
   -------------------------------------------------------------------------- */
function baremePart(q) {
  let imp = 0, prev = 0;
  for (const t of CFG.ir.tranches) {
    if (q > prev) imp += (Math.min(q, t.jusqua) - prev) * t.taux;
    if (q <= t.jusqua) break;
    prev = t.jusqua;
  }
  return imp;
}
function indexTranche(q) {
  for (let i = 0; i < CFG.ir.tranches.length; i++) if (q <= CFG.ir.tranches[i].jusqua) return i;
  return CFG.ir.tranches.length - 1;
}

function partsFoyer(f) {
  const L = Array.isArray(f.enfantsListe) && f.enfantsListe.length ? f.enfantsListe : null;   // fiches enfants : elles décident des enfants à charge
  if (L) f = Object.assign({}, f, { enfants: L.filter(e => (e.rattache || 'plein') === 'plein').length, enfantsAlt: L.filter(e => e.rattache === 'alterne').length });
  const base = f.situation === 'couple' ? 2 : 1;
  let p = base, rang = 0;
  for (let i = 0; i < Math.max(0, Math.floor(num(f.enfants))); i++) { rang++; p += rang <= 2 ? 0.5 : 1; }
  for (let i = 0; i < Math.max(0, Math.floor(num(f.enfantsAlt))); i++) { rang++; p += rang <= 2 ? 0.25 : 0.5; }
  const isole = f.situation !== 'couple' && !!f.parentIsole && num(f.enfants) > 0;
  if (isole) p += 0.5;
  p += num(f.partsExtra);
  const manuel = f.partsManuel === '' || f.partsManuel === null || f.partsManuel === undefined ? NaN : Number(f.partsManuel);
  const forcees = isFinite(manuel) && manuel >= 1;
  if (forcees) p = manuel;
  return { parts: p, base, isole: isole && !forcees, forcees };
}

function plafondQF(fo) {
  let extra = Math.max(0, fo.parts - fo.base), cap = 0;
  if (fo.isole && extra >= 1) { cap += CFG.ir.plafondParentIsole; extra -= 1; }
  const demis = Math.floor(extra / 0.5 + 1e-9);
  const quarts = Math.round((extra - demis * 0.5) / 0.25);
  return cap + demis * CFG.ir.plafondDemiPart + quarts * CFG.ir.plafondQuart;
}

function impotFoyer(revenu, fo) {
  const r = Math.max(0, num(revenu));
  const q = r / fo.parts;
  const brutParts = baremePart(q) * fo.parts;
  const brutBase = baremePart(r / fo.base) * fo.base;
  const avantage = brutBase - brutParts;
  let impotQF = brutParts, plafonne = false, plafond = 0;
  if (fo.parts > fo.base) {
    plafond = plafondQF(fo);
    if (avantage > plafond) { impotQF = brutBase - plafond; plafonne = true; }
  }
  let decote = 0;
  const seuil = CFG.ir.decote.seuil[fo.base], forfait = CFG.ir.decote.forfait[fo.base];
  if (impotQF < seuil) decote = Math.min(impotQF, Math.max(0, forfait - CFG.ir.decote.taux * impotQF));
  const t = indexTranche(q);
  return {
    revenu: r, parts: fo.parts, base: fo.base, quotient: q, tranche: t, tmi: CFG.ir.tranches[t].taux,
    brutParts, brutBase, avantage, plafond, plafonne, impotQF, decote, impot: impotQF - decote
  };
}

function calcCEHR(rfr, couple) {
  let tot = 0;
  for (const t of (couple ? CFG.cehr.couple : CFG.cehr.celibataire)) if (rfr > t.de) tot += (Math.min(rfr, t.a) - t.de) * t.taux;
  return tot;
}

function calcIFIMontant(net) {
  if (net < CFG.ifi.seuil) return { brut: 0, decote: 0, montant: 0 };
  let brut = 0, prev = 0;
  for (const t of CFG.ifi.tranches) {
    if (net > prev) brut += (Math.min(net, t.jusqua) - prev) * t.taux;
    if (net <= t.jusqua) break;
    prev = t.jusqua;
  }
  let decote = 0;
  if (net < CFG.ifi.decote.plafond) decote = Math.max(0, CFG.ifi.decote.forfait - CFG.ifi.decote.taux * net);
  decote = Math.min(decote, brut);
  return { brut, decote, montant: brut - decote };
}

/* --------------------------------------------------------------------------
   5. Revenus d'activité et pensions
   -------------------------------------------------------------------------- */
function deriveSalaire(r) {
  const m = num(r.montant), t = num(r.tauxCotis) / 100, ra = CFG.salaires.ratioNetVerse, ab = CFG.salaires.taux;
  let netImp, verse;
  if (r.saisie === 'brut') { netImp = m * (1 - t); verse = netImp * ra; }
  else if (r.saisie === 'verse') { verse = m; netImp = m / ra; }
  else if (r.saisie === 'imposable') { netImp = m / (1 - ab); verse = netImp * ra; }
  else { netImp = m; verse = m * ra; }
  const frais = num(r.fraisReels);
  const abat = frais > 0 ? Math.min(frais, netImp) : Math.min(netImp, clamp(netImp * ab, CFG.salaires.min, CFG.salaires.max));
  return { verse, netImp, brut: t < 1 ? netImp / (1 - t) : 0, imposable: r.saisie === 'imposable' ? m : netImp - abat };
}

const TYPES_REVENU = [
  ['salaire', 'Salaire'], ['prime', 'Prime, 13e mois, bonus'], ['interessement', 'Intéressement ou participation'], ['retraite', 'Pension de retraite'], ['chomage', 'Allocations chômage (France Travail)'], ['micro_vente', 'Micro-entrepreneur, vente'],
  ['micro_service', 'Micro-entrepreneur, prestations BIC'], ['micro_bnc', 'Micro-entrepreneur, BNC'],
  ['tns_reel', 'Indépendant au réel (bénéfice)']
];

// Année simulée : S.foyer.annee (vide = année du barème). Les paramètres fiscaux restent ceux de CFG quelle que soit l'année.
let ANNEE_SIM = null;
function anneeSimulee(S) { return Math.round(num(S && S.foyer && S.foyer.annee)) || CFG.millesime.bareme; }
// Période de versement d'un revenu régulier (salaire, pension, activité) : de moisDebut/anDebut à moisFin/anFin inclus.
// Année vide = année simulée. Renvoie les mois versés pendant l'année simulée Y (n = 0 si rien n'est versé cette année-là).
function periodeRevenu(r, Y) {
  Y = Y || ANNEE_SIM || CFG.millesime.bareme;
  const aD = Math.round(num(r.anDebut)) || Y;
  let aF = Math.round(num(r.anFin)) || Y;
  const deb = clamp(Math.round(num(r.moisDebut) || 1), 1, 12);
  let fin = clamp(Math.round(num(r.moisFin) || 12), 1, 12);
  if (aF < aD) aF = aD;
  if (aF === aD && fin < deb) fin = deb;
  const total = (aF - aD) * 12 + fin - deb + 1;                                       // durée totale en mois
  if (Y < aD || Y > aF) return { deb: 1, fin: 0, n: 0, aD, aF, mDeb: deb, mFin: fin, total, Y };
  const d = Y === aD ? deb : 1, f = Y === aF ? fin : 12;
  return { deb: d, fin: f, n: f - d + 1, aD, aF, mDeb: deb, mFin: fin, total, Y };
}
function calcActivite(S) {
  const res = {
    lignes: [], salairesImp: 0, chomageImp: 0, pensionsImp: 0, microImp: 0, tnsImp: 0, cotisMicro: 0,
    cash: 0, impTotal: 0, activiteTest: 0, abattSal: 0, abattPens: 0, brutSal: 0,
    primesMois: new Array(12).fill(0), primesTotal: 0, sources: [],
    revMois: new Array(12).fill(0),                                                   // revenus réguliers encaissés chaque mois (selon leur période de versement)
    parT: { 1: { cash: 0, imp: 0, cotis: 0 }, 2: { cash: 0, imp: 0, cotis: 0 } }     // part de chaque déclarant (revenus encaissés, imposables, cotisations)
  };
  const tOf = r => +r.titulaire === 2 ? 2 : 1;
  const etaler = (r, v) => { const p = periodeRevenu(r); for (let m = p.deb; m <= p.fin; m++) res.revMois[m - 1] += v / p.n; };
  const montantAn = r => periodeRevenu(r).n > 0 ? num(r.montant) : 0;                  // rien si le revenu n'est pas versé pendant l'année simulée
  const lblR = r => r.libelle || (TYPES_REVENU.find(x => x[0] === r.type) || [0, r.type])[1];
  for (const t of [1, 2]) {
    let pool = 0, direct = 0, frais = 0, cashSal = 0, chom = 0;
    for (const r of S.revenus) {
      if ((r.type !== 'salaire' && r.type !== 'prime' && r.type !== 'interessement' && r.type !== 'chomage') || +r.titulaire !== t) continue;
      const ponct = r.type === 'prime' || r.type === 'interessement', m = ponct ? num(r.montant) : montantAn(r);
      let cashLigne;
      if (r.type === 'chomage') {
        // saisie 'declare' : montant imposable de l'attestation France Travail ; sinon montant net reçu
        const k = 1 - CFG.chomage.csgCrdsNonDeductible * CFG.chomage.assiette;
        const imp = r.saisie === 'declare' ? m : m / k;
        pool += imp; chom += imp; cashLigne = r.saisie === 'declare' ? m * k : m;
      } else if (r.type === 'interessement') {
        if (!r.place) { pool += m * (1 - CFG.ps.csgDeductible); cashLigne = m * (1 - CFG.interessement.csgCrds); } else cashLigne = 0;
      } else if (r.saisie === 'imposable') { direct += m; cashLigne = (m / (1 - CFG.salaires.taux)) * CFG.salaires.ratioNetVerse; }
      else if (r.saisie === 'verse') { pool += m / CFG.salaires.ratioNetVerse; frais += num(r.fraisReels); cashLigne = m; }
      else {
        const net = r.saisie === 'brut' ? m * (1 - num(r.tauxCotis) / 100) : m;
        pool += net; frais += num(r.fraisReels); cashLigne = net * CFG.salaires.ratioNetVerse;
      }
      if (r.type === 'salaire' && num(r.netVerseMensuel) > 0) cashLigne = num(r.netVerseMensuel) * periodeRevenu(r).n;
      if (!ponct) etaler(r, cashLigne);
      cashSal += cashLigne;
      res.sources.push({ l: lblR(r), v: cashLigne, type: r.type, mois: ponct ? clamp(Math.round(num(r.moisVersement) || 12), 1, 12) : 0, t: t });
      if (ponct) {
        const mo = clamp(Math.round(num(r.moisVersement) || 12), 1, 12);
        res.primesMois[mo - 1] += cashLigne; res.primesTotal += cashLigne;
      }
    }
    const abatt = frais > 0 ? Math.min(frais, pool) : Math.min(pool, clamp(pool * CFG.salaires.taux, CFG.salaires.min, CFG.salaires.max));
    res.chomageImp += pool > 0 ? chom * (pool - abatt) / pool : 0;                      // part des allocations chômage, après déduction de 10 %
    res.abattSal += abatt; res.salairesImp += pool - abatt + direct; res.cash += cashSal; res.brutSal += pool + direct;
    res.parT[t].cash += cashSal; res.parT[t].imp += pool - abatt + direct;
    if (pool + direct > 0) res.lignes.push({ l: 'Salaires, déclarant ' + t, v: pool - abatt + direct });
  }
  let sumAbatP = 0;
  const pensT = { 1: 0, 2: 0 }, abatT = { 1: 0, 2: 0 };
  for (const t of [1, 2]) {
    let p = 0;
    for (const r of S.revenus) if (r.type === 'retraite' && +r.titulaire === t) {
      const m = montantAn(r); p += m;
      const cl = num(r.netVerseMensuel) > 0 ? num(r.netVerseMensuel) * periodeRevenu(r).n : m;
      res.cash += cl; etaler(r, cl); res.sources.push({ l: lblR(r), v: cl, type: 'retraite', t: t });
      res.parT[t].cash += cl;
    }
    abatT[t] = Math.min(p, Math.max(p * CFG.pensions.taux, p > 0 ? CFG.pensions.min : 0));
    sumAbatP += abatT[t]; pensT[t] = p;
    res.pensionsImp += p;
  }
  res.abattPens = Math.min(sumAbatP, CFG.pensions.maxFoyer);
  res.pensionsImp -= res.abattPens;
  for (const t of [1, 2]) res.parT[t].imp += pensT[t] - (sumAbatP > 0 ? abatT[t] * res.abattPens / sumAbatP : 0);
  for (const r of S.revenus) {
    const m = montantAn(r);
    if (r.type === 'micro_vente' || r.type === 'micro_service' || r.type === 'micro_bnc') {
      const c = r.type === 'micro_vente' ? CFG.independants.vente : r.type === 'micro_service' ? CFG.independants.service : CFG.independants.bnc;
      const ab = Math.min(m, Math.max(m * c.abattement, CFG.micro.minAbattement));
      const taux = r.tauxMicro === '' || r.tauxMicro === undefined ? c.cotisations : num(r.tauxMicro) / 100;
      res.microImp += m - ab; res.cotisMicro += m * taux; res.cash += m; etaler(r, m); res.sources.push({ l: lblR(r) + ' (avant cotisations)', v: m, type: r.type, t: tOf(r) });
      const pt = res.parT[tOf(r)]; pt.cash += m; pt.imp += m - ab; pt.cotis += m * taux;
    } else if (r.type === 'tns_reel') { res.tnsImp += m; res.cash += m; etaler(r, m); res.sources.push({ l: lblR(r), v: m, type: r.type, t: tOf(r) }); res.parT[tOf(r)].cash += m; res.parT[tOf(r)].imp += m; }
  }
  res.impTotal = res.salairesImp + res.pensionsImp + res.microImp + res.tnsImp;
  res.activiteTest = res.salairesImp + res.microImp + res.tnsImp;   // salaires au sens de l'article 79 du CGI, allocations chômage comprises
  return res;
}

/* --------------------------------------------------------------------------
   6. Biens immobiliers
   -------------------------------------------------------------------------- */
const TYPES_BIEN = [
  ['rp', 'Résidence principale'], ['rs', 'Résidence secondaire (non louée)'], ['nu', 'Location nue (revenus fonciers)'], ['parking', 'Parking, box ou garage loué (revenus fonciers)'],
  ['meuble_ld', 'Meublé, longue durée'], ['meuble_tc', 'Meublé de tourisme classé'], ['meuble_tnc', 'Meublé de tourisme non classé']
];
const estNu = t => t === 'nu' || t === 'parking';                     // revenus fonciers : location nue, parking, box, garage
const estLocatif = t => estNu(t) || t.indexOf('meuble') === 0;
const estMeuble = t => t.indexOf('meuble') === 0;

/* Crédit d'un bien : saisie directe (capital restant dû, mensualité, intérêts) ou calcul à partir des conditions du prêt.
   Capital restant dû au 1er janvier suivant l'année de revenus ; intérêts et assurance de l'année de revenus. */
let CREDIT_DECALAGE = 0;          // années ajoutées par la projection pluriannuelle (crédits calculés)
function infoCredit(b) {
  const dejaSaisi = num(b.dette) > 0 || num(b.mensualite) > 0 || num(b.interets) > 0;
  const actif = b.credit === undefined ? dejaSaisi : !!b.credit;
  const res = { actif, auto: false, dette: 0, mensualite: 0, interets: 0, mensHA: 0, assur: 0, complet: true, fini: false };
  if (!actif) return res;
  const K = num(b.empruntCapital), ans = num(b.empruntDuree), an = Math.round(num(b.empruntAnnee));
  if (b.creditMode === 'calcul') {
    if (!(K > 0 && ans > 0 && an > 1900)) { res.complet = false; return res; }
    const mo = clamp(Math.round(num(b.empruntMois) || 1), 1, 12);
    const n = Math.max(1, Math.round(ans * 12)), r = num(b.tauxEmprunt) / 100 / 12, as = num(b.empruntAssurance);
    const M = r > 0 ? K * r / (1 - Math.pow(1 + r, -n)) : K / n;
    const solde = k => k <= 0 ? K : k >= n ? 0 : (r > 0 ? K * (Math.pow(1 + r, n) - Math.pow(1 + r, k)) / (Math.pow(1 + r, n) - 1) : K * (1 - k / n));
    const paye = Y => clamp((Y - an) * 12 - mo + 1, 0, n);
    const Yi = CFG.millesime.revenus + CREDIT_DECALAGE, k0 = paye(Yi), k1 = paye(Yi + 1);
    const nb = k1 - k0;
    res.auto = true; res.mensHA = M; res.assur = as; res.n = n;
    res.dette = an <= Yi + 1 ? solde(k1) : 0;
    res.interets = Math.max(0, nb * M - (solde(k0) - solde(k1))) + nb * as;
    res.fini = k1 >= n;
    res.mensualite = res.fini ? 0 : M + as;
    const dern = mo - 1 + n - 1;
    res.finMois = dern % 12 + 1; res.finAnnee = an + Math.floor(dern / 12);
    return res;
  }
  res.dette = num(b.dette); res.mensualite = num(b.mensualite); res.interets = num(b.interets);
  return res;
}

function deriveBien(b) {
  const loc = estLocatif(b.type);
  const locataireRP = b.type === 'rp' && b.occupation === 'locataire';      // résidence principale louée : pas de taxe foncière, de crédit ni d'IFI
  const logement = b.type === 'rp' || b.type === 'rs';
  const loyersHC = loc ? num(b.loyers) : 0;
  const cPerc = loc ? num(b.chargesPercues) : 0, cRec = loc ? num(b.chargesRecup) : 0, netRec = cPerc - cRec;
  const loyers = loyersHC + cPerc;                      // encaissé : loyer hors charges + provisions pour charges
  const recettes = loyersHC + Math.max(0, netRec);      // imposable : seul l'excédent des charges perçues sur les charges avancées
  const tfEstime = num(b.vlc) * CFG.taxeFonciere.abattementValeurLocative * num(b.tauxTF) / 100;
  const tfBrut = num(b.tf) > 0 ? num(b.tf) : tfEstime;
  const tfNet = locataireRP ? 0 : Math.max(0, tfBrut - (loc ? num(b.teom) : 0));
  // résidence secondaire : taxe d'habitation (saisie, ou estimée : valeur locative × taux communal × (1 + majoration))
  const thEstime = b.type === 'rs' ? num(b.vlc) * num(b.tauxTH) / 100 * (1 + clamp(num(b.majorationTH), 0, CFG.taxeHabitation.majorationMax * 100) / 100) : 0;
  const th = b.type === 'rs' ? (num(b.th) > 0 ? num(b.th) : thEstime) : 0;
  const ass0 = (loc || logement) ? num(b.assurance) : 0;
  const cc = num(b.chargesCourantes) + Math.max(0, -netRec) + (loc ? ass0 : 0), au = (loc || logement) ? num(b.autresCharges) : 0;
  const ass = (loc || logement) ? num(b.assurance) : 0, assCash = b.assuranceBudget ? 0 : ass, loyerRP = locataireRP ? num(b.loyerRP) : 0;
  const tv = estNu(b.type) ? num(b.travauxDeduc) : 0;
  const cr = locataireRP ? infoCredit({ credit: false }) : infoCredit(b);
  const interEstimes = loc && cr.actif && !cr.auto && !(cr.interets > 0) && cr.dette > 0 && num(b.tauxEmprunt) > 0;
  const inter = loc ? (interEstimes ? cr.dette * num(b.tauxEmprunt) / 100 : cr.interets) : 0;
  const terr = clamp(num(b.partTerrain), 0, 90) / 100;
  const dB = Math.max(1, num(b.dureeBati) || 1), dM = Math.max(1, num(b.dureeMobilier) || 1), dT = Math.max(1, num(b.dureeTravaux) || 1);
  const amB = estMeuble(b.type) ? (num(b.prix) + num(b.fraisAcq)) * (1 - terr) / dB : 0;
  const amM = estMeuble(b.type) ? num(b.valeurMobilier) / dM : 0;
  const amT = estMeuble(b.type) ? num(b.travaux) / dT : 0;
  return {
    b, cr, loc, locataireRP, ass, loyerRP, th, thEstimee: b.type === 'rs' && !(num(b.th) > 0) && thEstime > 0, loyers, loyersHC, recettes, cPerc, cRec, tfNet, tfEstimee: !(num(b.tf) > 0) && tfEstime > 0, interEstimes, cc, au, tv, inter,
    chargesHI: cc + tfNet + au + tv, charges: cc + tfNet + au + tv + inter,
    cashCharges: num(b.chargesCourantes) + cRec + tfNet + th + au + tv + assCash + loyerRP, mensualites: cr.mensualite * 12,
    amB, amM, amT, amort: amB + amM + amT
  };
}

/* --------------------------------------------------------------------------
   Plus-value immobilière : « et si je vendais ce bien ? »
   Régime des particuliers (location nue, résidence secondaire, meublé non professionnel),
   résidence principale exonérée ; meublé professionnel : plus-values professionnelles (estimation simplifiée).
   -------------------------------------------------------------------------- */
// années pleines de détention entre deux dates { annee, mois }
function anneesDetention(acq, vente) {
  const m = (vente.annee - acq.annee) * 12 + (vente.mois - acq.mois);
  return Math.max(0, Math.floor(m / 12));
}
function abattementsDetention(ans) {
  const a = CFG.plusValue.abatIR, p = CFG.plusValue.abatPS;
  const ir = ans < a.debut ? 0 : ans >= a.exo ? 1 : (ans - a.debut + 1) * a.taux;
  let ps = 0;
  if (ans >= p.exo) ps = 1;
  else if (ans >= a.debut) ps = Math.min(ans, 21) - p.debut + 1 > 0 ? (Math.min(ans, 21) - p.debut + 1) * p.taux : 0;
  if (ans >= 22 && ans < p.exo) ps += p.an22 + (ans - 22) * p.apres;
  return { ir: Math.min(1, ir), ps: Math.min(1, Math.round(ps * 1e6) / 1e6) };
}
// taxe sur les plus-values élevées, par vendeur (CGI art. 1609 nonies G), avec lissage à l'entrée de chaque tranche
function surtaxePV(pv) {
  if (pv <= 50000) return 0;
  const lisse = [[60000, 0.02, 1 / 20], [110000, 0.03, 1 / 10], [160000, 0.04, 0.15], [210000, 0.05, 0.20], [260000, 0.06, 0.25]];
  const plein = [[100000, 0.02], [150000, 0.03], [200000, 0.04], [250000, 0.05], [Infinity, 0.06]];
  for (let i = 0; i < 5; i++) {
    const bas = i === 0 ? 50000 : plein[i - 1][0];
    if (pv > bas && pv <= lisse[i][0]) return Math.max(0, lisse[i][1] * pv - (lisse[i][0] - pv) * lisse[i][2]);
    if (pv <= plein[i][0]) return plein[i][1] * pv;
  }
  return 0.06 * pv;
}
// amortissements déduits (bâti + travaux amortis) estimés depuis l'acquisition, pour un meublé au réel
function amortEstimes(b, ans) {
  const d = deriveBien(b);
  return Math.round((d.amB + d.amT) * ans);
}
/* ctx : { vente: { annee, mois }, lmp, reel (meublé au réel), recettesMeuble, tmi, couple } */
function calcPlusValue(S, b, ctx) {
  const P = CFG.plusValue, c = ctx || {};
  const vente = { annee: Math.round(num(b.venteAnnee)) || (c.vente && c.vente.annee) || CFG.millesime.bareme, mois: clamp(Math.round(num(b.venteMois)) || (c.vente && c.vente.mois) || 1, 1, 12) };
  const res = { id: b.id, nom: b.nom, type: b.type, vente, complet: true, manque: [], exo: '', regime: 'particulier' };
  const acqA = Math.round(num(b.acqAnnee)), acqM = clamp(Math.round(num(b.acqMois)) || 1, 1, 12);
  const prixVente = num(b.valeur) > 0 ? num(b.valeur) : num(b.prixVente), prixAcq = num(b.prix);   // prix de vente estimé (b.valeur) ; b.prixVente : ancien champ
  if (!acqA) res.manque.push('l’année d’acquisition');
  if (!(prixAcq > 0)) res.manque.push('le prix d’acquisition');
  if (!(prixVente > 0)) res.manque.push('le prix de vente estimé (en haut de la fiche du bien)');
  res.complet = !res.manque.length;
  const ans = acqA ? anneesDetention({ annee: acqA, mois: acqM }, vente) : 0;
  const fraisVente = num(b.fraisVente);
  const fraisReels = num(b.fraisAcq), fraisForfait = prixAcq * P.fraisAcqForfait;
  const fraisAcq = Math.max(fraisReels, fraisForfait);
  const travReels = num(b.travauxPV) + (estMeuble(b.type) && !c.reel ? num(b.travaux) : 0);   // travaux amortis au réel : déjà déduits
  const travForfait = ans > P.travauxForfaitAns ? prixAcq * P.travauxForfait : 0;
  const travaux = Math.max(travReels, travForfait);
  const meuble = estMeuble(b.type);
  const amortSaisis = b.amortDeduits !== '' && b.amortDeduits !== undefined && b.amortDeduits !== null && num(b.amortDeduits) >= 0 && String(b.amortDeduits) !== '';
  // amortissements réellement déduits : saisis, sinon estimés selon le régime des années passées
  //   regimePasse 'micro' : abattement forfaitaire jusqu'ici, amortissements seulement depuis l'année simulée si elle est au réel ;
  //   'reel' : réel depuis l'achat ; vide : comme le régime de l'année simulée (réel depuis l'achat, ou rien au micro-BIC)
  const Ysim = anneeSimulee(S), moisReel = Math.max(0, (vente.annee - Ysim) * 12 + vente.mois);
  const ansReel = b.regimePasse === 'micro' ? (c.reel ? Math.min(ans, moisReel / 12) : 0) : b.regimePasse === 'reel' ? ans : (c.reel ? ans : 0);
  const amort = meuble && ansReel > 0 ? (amortSaisis ? num(b.amortDeduits) : amortEstimes(b, ansReel)) : 0;
  const reintegre = meuble && !c.lmp && !b.residenceServices ? amort : 0;
  const prixRevient = prixAcq + fraisAcq + travaux;
  const brute = prixVente - fraisVente - prixRevient + reintegre;
  Object.assign(res, { ans, prixVente, fraisVente, prixAcq, fraisAcq, fraisForfait: fraisAcq === fraisForfait && fraisForfait > fraisReels, travaux, travauxForfait: travaux === travForfait && travForfait > travReels,
    amort, ansReel, amortEstime: meuble && amort > 0 && !amortSaisis, reintegre, prixRevient, brute: Math.max(0, brute), moinsValue: brute < 0 ? -brute : 0,
    abIR: 0, abPS: 0, baseIR: 0, basePS: 0, ir: 0, ps: 0, surtaxe: 0, impot: 0 });
  const parts = [1, 2].map(t => partBien(S, b, t)).filter(x => x > 0);
  const crd = b.type === 'rp' && b.occupation === 'locataire' ? 0 : infoCredit(b).dette;
  const fin = () => { res.impot = res.ir + res.ps + res.surtaxe; res.crd = crd; res.netVendeur = prixVente - fraisVente - res.impot - crd; res.netAvantCredit = prixVente - fraisVente - res.impot; return res; };
  if (b.type === 'rp' && b.occupation === 'locataire') { res.exo = 'locataire'; return fin(); }
  if (b.type === 'rp') { res.exo = 'rp'; return fin(); }
  if (brute <= 0) { res.exo = brute < 0 ? 'moinsvalue' : ''; return fin(); }
  if (prixVente * Math.max(...parts, 1) <= P.exoPrixMax) { res.exo = 'petitprix'; return fin(); }
  if (meuble && c.lmp) {
    // plus-values professionnelles : court terme = amortissements pratiqués (barème + cotisations), long terme = le reste (12,8 % + prélèvements sociaux)
    res.regime = 'lmp';
    const pv = prixVente - fraisVente - (prixAcq + num(b.fraisAcq) + num(b.travaux) - amort);
    const ct = Math.max(0, Math.min(pv, amort)), lt = Math.max(0, pv - ct);
    // article 151 septies : seules comptent les années d'activité exercée à titre professionnel (S.opt.lmpDepuis ; vide = LMP depuis l'année simulée)
    const lmpDep = Math.round(num(S.opt.lmpDepuis)) || Ysim;
    const ansPro = anneesDetention({ annee: lmpDep, mois: 1 }, vente);
    let exo = 0;
    if (ansPro >= P.lmp.ans) { const r = num(c.recettesMeuble); exo = r <= P.lmp.exoRecettes ? 1 : r < P.lmp.exoPartielle ? (P.lmp.exoPartielle - r) / (P.lmp.exoPartielle - P.lmp.exoRecettes) : 0; }
    Object.assign(res, { brute: Math.max(0, pv), ct, lt, exoPart: exo, ansPro, lmpDepuis: lmpDep, lmpDepuisSaisi: !!Math.round(num(S.opt.lmpDepuis)), ir: (1 - exo) * (ct * num(c.tmi) + lt * P.lmp.tauxLT), ps: (1 - exo) * (ct * CFG.lmp.tauxCotisations + lt * P.tauxPS) });
    if (exo >= 1) res.exo = 'lmp151';
    return fin();
  }
  const ab = abattementsDetention(ans);
  res.abIR = ab.ir; res.abPS = ab.ps;
  res.baseIR = brute * (1 - ab.ir); res.basePS = brute * (1 - ab.ps);
  res.ir = res.baseIR * P.tauxIR; res.ps = res.basePS * P.tauxPS;
  // surtaxe : seuil apprécié sur la part de plus-value de chaque vendeur (époux ou indivisaires)
  res.surtaxe = parts.reduce((s, w) => s + surtaxePV(res.baseIR * w), 0);
  if (ab.ir >= 1 && ab.ps >= 1) res.exo = 'duree';
  return fin();
}
function calcPlusValues(S, R, vente) {
  if (!vente) { const d = new Date(); vente = { annee: d.getFullYear(), mois: d.getMonth() + 1 }; }    // par défaut : vente ce mois-ci
  const reel = R.M && R.M.regime === 'reel';
  return S.biens.map(b => calcPlusValue(S, b, { vente, lmp: !!R.lmp, reel, recettesMeuble: R.A.rec.total, tmi: R.IR.tmi }));
}

function biensAgg(S) {
  const A = {
    biens: S.biens.map(deriveBien),
    nu: [], meuble: [], rec: { ld: 0, tc: 0, tnc: 0, total: 0 },
    nuRec: 0, nuChargesHI: 0, nuInt: 0, nuSpecial: false, nuEnergie: false,
    meubleCharges: 0, amB: 0, amM: 0, amT: 0, amort: 0,
    loyers: 0, cashCharges: 0, mensualites: 0, tf: 0, th: 0
  };
  for (const d of A.biens) {
    A.loyers += d.loyers; A.cashCharges += d.cashCharges; A.mensualites += d.mensualites; A.tf += d.tfNet; A.th += d.th;
    if (estNu(d.b.type)) {
      A.nu.push(d); A.nuRec += d.recettes; A.nuChargesHI += d.chargesHI; A.nuInt += d.inter;
      if (d.b.regimeSpecial) A.nuSpecial = true;
      if (d.b.travauxEnergie) A.nuEnergie = true;
    } else if (estMeuble(d.b.type)) {
      A.meuble.push(d);
      const k = d.b.type === 'meuble_ld' ? 'ld' : d.b.type === 'meuble_tc' ? 'tc' : 'tnc';
      A.rec[k] += d.recettes; A.rec.total += d.recettes;
      A.meubleCharges += d.charges; A.amB += d.amB; A.amM += d.amM; A.amT += d.amT; A.amort += d.amort;
    }
  }
  return A;
}

/* --------------------------------------------------------------------------
   7. Location meublée : statut et quatre scénarios
   -------------------------------------------------------------------------- */
function statutLMP(A, act) {
  return A.meuble.length > 0 && A.rec.total > CFG.lmp.seuil && A.rec.total > act.activiteTest;
}
/* Changement de régime automatique : activé (par défaut), les seuils légaux décident du statut (LMNP ou LMP) et des régimes micro.
   Désactivé, le statut choisi (opt.statutMeuble) et les régimes imposés (opt.regimeFoncier / opt.regimeBic = micro) sont maintenus,
   même au-delà des seuils : un avertissement signale alors l'écart avec la loi. */
const basculeAuto = S => S.opt.changementAuto !== false;
function statutRetenu(S, A, act) {
  const legal = statutLMP(A, act);
  if (basculeAuto(S) || A.meuble.length === 0) return { legal, retenu: legal, auto: basculeAuto(S) };
  return { legal, retenu: S.opt.statutMeuble === 'LMP', auto: false };
}
function plafondMicro(S, k) { return CFG.meuble[k].plafond[S.opt.plafondMicroAnnee] || CFG.meuble[k].plafond[2026]; }

function scenMeuble(S, A, statut, regime, lmp) {
  const o = S.opt, rec = A.rec.total, ch = A.meubleCharges;
  const sc = { statut, regime, id: statut + '-' + regime, libelle: (statut === 'LMP' ? 'LMP' : 'LMNP') + ' ' + (regime === 'micro' ? 'micro-BIC' : 'réel'), applicable: true, motif: '', rec, charges: ch };
  if (A.meuble.length === 0) return Object.assign(sc, { applicable: false, motif: 'Aucun bien meublé n’est saisi.' });
  if (statut === 'LMP' && !lmp) return Object.assign(sc, { applicable: false, motif: 'Le foyer ne remplit pas les deux conditions du statut LMP.' });
  if (statut === 'LMNP' && lmp) return Object.assign(sc, { applicable: false, motif: 'Le foyer relève du statut LMP : ce scénario n’est pas ouvert.' });
  const tour = A.rec.tc + A.rec.tnc;
  const cotisMode = statut === 'LMP' || tour > CFG.lmp.seuil;
  sc.social = cotisMode ? 'cotisations' : 'prélèvements sociaux';
  sc.ps = 0; sc.cotis = 0; sc.csgDed = 0; sc.deficit = 0; sc.ard = 0; sc.amortDeduit = 0; sc.deficitImputable = 0;
  const cotisTaux = num(o.tauxCS) / 100, cotisMin = num(o.cotMin);

  if (regime === 'micro') {
    const maintenu = !basculeAuto(S) && o.regimeBic === 'micro';           // micro imposé, bascule désactivée : plafonds non appliqués
    for (const k of ['ld', 'tc', 'tnc']) if (A.rec[k] > plafondMicro(S, k)) {
      if (maintenu) { sc.horsPlafond = true; continue; }
      return Object.assign(sc, { applicable: false, motif: 'Les recettes dépassent le plafond du micro-BIC de ' + eur(plafondMicro(S, k)) + ' pour ce type de location.' });
    }
    if (o.depassement2ans && !maintenu) return Object.assign(sc, { applicable: false, motif: 'Le plafond du micro-BIC a été dépassé deux années consécutives : le régime réel s’applique.' });
    if (statut === 'LMP' && A.rec.tnc > 0) return Object.assign(sc, { applicable: false, motif: 'Le micro-social n’est pas ouvert aux meublés de tourisme non classés.' });
    if (cotisMode && A.rec.tnc > 0) return Object.assign(sc, { applicable: false, motif: 'Le micro-social n’est pas ouvert aux meublés de tourisme non classés au-delà de ' + eur(CFG.lmp.seuil) + '.' });
    const abSum = ['ld', 'tc', 'tnc'].reduce((s, k) => s + A.rec[k] * CFG.meuble[k].abattement, 0);
    sc.abattement = Math.min(rec, Math.max(abSum, CFG.micro.minAbattement));
    sc.base = rec - sc.abattement;
    sc.resAvantAmort = null; sc.amortTotal = 0;
    if (cotisMode) sc.cotis = ['ld', 'tc'].reduce((s, k) => s + A.rec[k] * CFG.meuble[k].microSocial, 0);
    else { sc.ps = sc.base * CFG.ps.lmnp; sc.csgDed = sc.base * CFG.ps.csgDeductible; }
    sc.imp = sc.base - (o.csgCroisiere ? sc.csgDed : 0);
    sc.resFiscal = sc.base;
    return sc;
  }

  // régime réel
  sc.amB = A.amB; sc.amM = A.amM; sc.amT = A.amT; sc.amortTotal = A.amort;
  sc.resAvantAmort = rec - ch;
  if (statut === 'LMP') {
    sc.amortDeduit = A.amort;
    sc.resAvantCot = rec - ch - A.amort;
    sc.cotis = Math.max(cotisMin, cotisTaux * Math.max(0, sc.resAvantCot));
    sc.base = sc.resAvantCot - sc.cotis;
    sc.deficitImputable = Math.max(0, -sc.base);
    sc.imp = sc.base; sc.resFiscal = sc.base;
  } else {
    const ardAnt = num(o.ardAnt);
    sc.amortDeduit = Math.min(A.amort + ardAnt, Math.max(0, sc.resAvantAmort));
    sc.ard = A.amort + ardAnt - sc.amortDeduit;
    const brut = sc.resAvantAmort - sc.amortDeduit;
    sc.deficit = Math.max(0, -brut);
    let base = Math.max(0, brut);
    sc.defAnt = Math.min(base, num(o.defBicAnt)); base -= sc.defAnt;
    if (cotisMode) { sc.cotis = Math.max(cotisMin, cotisTaux * base); base = Math.max(0, base - sc.cotis); }
    else { sc.ps = base * CFG.ps.lmnp; sc.csgDed = base * CFG.ps.csgDeductible; }
    sc.base = base; sc.resFiscal = base;
    sc.imp = base - (o.csgCroisiere ? sc.csgDed : 0);
  }
  return sc;
}

function finaliserMeuble(sc, irOf, baseF) {
  if (!sc.applicable) return sc;
  sc.irSupp = irOf(baseF + sc.imp) - irOf(baseF);
  sc.prelevements = sc.ps + sc.cotis;
  sc.totalPreleve = sc.prelevements + sc.irSupp;
  sc.net = sc.rec - sc.charges - sc.totalPreleve;
  sc.tauxGlobal = sc.rec > 0 ? sc.totalPreleve / sc.rec : 0;
  return sc;
}

function cartesMeuble(S, A, act, irOf, baseF) {
  const lmp = statutRetenu(S, A, act).retenu;
  const cartes = [];
  for (const st of ['LMNP', 'LMP']) for (const rg of ['micro', 'reel']) cartes.push(finaliserMeuble(scenMeuble(S, A, st, rg, lmp), irOf, baseF));
  return { lmp, cartes };
}

/* --------------------------------------------------------------------------
   8. Revenus fonciers (location nue)
   -------------------------------------------------------------------------- */
function scenFoncier(S, A, regime) {
  const o = S.opt, rec = A.nuRec;
  const sc = { regime, id: 'foncier-' + regime, libelle: regime === 'micro' ? 'Micro-foncier' : 'Régime réel foncier', applicable: true, motif: '', rec, charges: A.nuChargesHI + A.nuInt };
  sc.ps = 0; sc.csgDed = 0; sc.defGlobal = 0; sc.reportDeficit = 0; sc.reportInterets = 0; sc.base = 0; sc.imp = 0;
  if (A.nu.length === 0) return Object.assign(sc, { applicable: false, motif: 'Aucun bien en location nue n’est saisi.' });
  if (regime === 'micro') {
    if (rec > CFG.foncier.microPlafond) {
      if (!basculeAuto(S) && o.regimeFoncier === 'micro') sc.horsPlafond = true;   // micro imposé, bascule désactivée
      else return Object.assign(sc, { applicable: false, motif: 'Les loyers dépassent le plafond du micro-foncier de ' + eur(CFG.foncier.microPlafond) + '.' });
    }
    if (A.nuSpecial) return Object.assign(sc, { applicable: false, motif: 'Un dispositif spécifique (Pinel, Malraux, monument historique…) exclut le micro-foncier.' });
    sc.abattement = rec * CFG.foncier.microAbattement;
    sc.base = rec - sc.abattement;
  } else {
    const hi = A.nuChargesHI, inter = A.nuInt;
    const r1 = rec - hi;
    sc.resHorsInterets = r1;
    const cap = A.nuEnergie ? CFG.foncier.deficitPlafondEnergie : CFG.foncier.deficitPlafond;
    if (r1 >= 0) {
      let b = Math.max(0, r1 - inter);
      sc.reportInterets = Math.max(0, inter - r1);
      sc.defAnt = Math.min(b, num(o.defFoncierAnt)); b -= sc.defAnt;
      sc.base = b;
    } else {
      sc.defGlobal = Math.min(cap, -r1);
      sc.reportDeficit = (-r1 - sc.defGlobal) + inter;
      sc.base = 0;
    }
    sc.resultat = rec - hi - inter;
  }
  sc.ps = sc.base * CFG.ps.foncier;
  sc.csgDed = sc.base * CFG.ps.csgDeductible;
  sc.imp = sc.base - (o.csgCroisiere ? sc.csgDed : 0) - sc.defGlobal;
  return sc;
}
function finaliserFoncier(sc, irOf, base0) {
  if (!sc.applicable) return sc;
  sc.irSupp = irOf(base0 + sc.imp) - irOf(base0);
  sc.totalPreleve = sc.ps + sc.irSupp;
  sc.net = sc.rec - sc.charges - sc.totalPreleve;
  sc.tauxGlobal = sc.rec > 0 ? sc.totalPreleve / sc.rec : 0;
  return sc;
}

/* --------------------------------------------------------------------------
   9. IFI
   -------------------------------------------------------------------------- */
function calcIFI(S, A, lmp) {
  const lignes = []; let actifs = 0, dettes = 0;
  for (const d of A.biens) {
    const b = d.b, v = num(b.valeur) || num(b.prix), dette = d.cr.dette;
    if (d.locataireRP) continue;
    if (estMeuble(b.type) && lmp && S.opt.ifiLmpExo) { lignes.push({ l: (b.nom || 'Bien') + ' (exonéré, activité LMP)', v: 0, exo: true }); continue; }
    const taxable = b.type === 'rp' ? v * (1 - CFG.ifi.abattementResidencePrincipale) : v;
    actifs += taxable; dettes += dette;
    lignes.push({ l: (b.nom || 'Bien') + (b.type === 'rp' ? ' (après abattement de 30 %)' : ''), v: taxable - dette });
  }
  actifs += num(S.ifi.autresActifs); dettes += num(S.ifi.autresDettes);
  const net = actifs - dettes;
  const m = calcIFIMontant(net);
  return Object.assign({ actifs, dettes, net, lignes }, m, { assujetti: net >= CFG.ifi.seuil });
}

/* Synthèse du changement de régime : ce que les seuils légaux ont déclenché (ou auraient déclenché) et ses conséquences. */
function syntheseBascule(S, A, act, st, F, M, ifi, Mset) {
  const o = S.opt, ev = [], cons = [], al = [];
  const rec = A.rec.total, seuil = CFG.lmp.seuil, autres = act.activiteTest;
  const out = { auto: st.auto, legal: st.legal, retenu: st.retenu, evenements: ev, consequences: cons, alertes: al };
  // statut meublé
  if (A.meuble.length) {
    if (st.auto) {
      if (st.retenu) ev.push({ k: 'lmp', t: 'Statut LMP activé : les recettes meublées (' + eur(rec) + ') dépassent ' + eur(seuil) + ' et les autres revenus d’activité du foyer (' + eur(autres) + ').' });
      else ev.push({ k: 'lmnp', t: 'Statut LMNP conservé : les deux conditions du statut LMP ne sont pas réunies (recettes de ' + eur(rec) + ', seuil de ' + eur(seuil) + ', autres revenus d’activité de ' + eur(autres) + ').' });
    } else {
      if (st.legal && !st.retenu) al.push('Changement de régime automatique désactivé : les recettes meublées (' + eur(rec) + ') dépassent ' + eur(seuil) + ' et les autres revenus d’activité (' + eur(autres) + '), le statut LMP s’imposerait. Le statut LMNP est maintenu à votre demande.');
      if (!st.legal && st.retenu) al.push('Changement de régime automatique désactivé : le statut LMP est maintenu alors que ses deux conditions légales ne sont pas remplies (recettes de ' + eur(rec) + ', seuil de ' + eur(seuil) + ', autres revenus d’activité de ' + eur(autres) + ').');
    }
  }
  // micro-foncier
  if (A.nu.length && A.nuRec > CFG.foncier.microPlafond) {
    if (st.auto) ev.push({ k: 'foncier', t: 'Micro-foncier écarté : les loyers nus (' + eur(A.nuRec) + ') dépassent ' + eur(CFG.foncier.microPlafond) + '. Le régime réel s’applique, avec déduction des charges et des intérêts.' });
    else if (o.regimeFoncier === 'micro') al.push('Changement de régime automatique désactivé : le micro-foncier est maintenu alors que les loyers nus (' + eur(A.nuRec) + ') dépassent ' + eur(CFG.foncier.microPlafond) + '.');
  }
  // micro-BIC
  if (A.meuble.length) {
    const lib = { ld: 'meublé longue durée', tc: 'meublé de tourisme classé', tnc: 'meublé de tourisme non classé' };
    const dep = ['ld', 'tc', 'tnc'].filter(k => A.rec[k] > plafondMicro(S, k));
    if (dep.length) {
      const txt = dep.map(k => lib[k] + ' : ' + eur(A.rec[k]) + ' pour un plafond de ' + eur(plafondMicro(S, k))).join(' ; ');
      if (st.auto) ev.push({ k: 'bic', t: 'Micro-BIC écarté : ' + txt + '. Le régime réel s’applique à la location meublée.' });
      else if (o.regimeBic === 'micro') al.push('Changement de régime automatique désactivé : le micro-BIC est maintenu au-delà du plafond (' + txt + ').');
    } else if (o.depassement2ans && st.auto) ev.push({ k: 'bic', t: 'Micro-BIC écarté : le plafond a été dépassé deux années consécutives, le régime réel s’applique.' });
    const tour = A.rec.tc + A.rec.tnc;
    if (!st.retenu && tour > CFG.lmp.seuil) ev.push({ k: 'social', t: 'Meublé de tourisme au-delà de ' + eur(CFG.lmp.seuil) + ' de recettes : les cotisations sociales des indépendants remplacent les prélèvements sociaux de ' + pct(CFG.ps.lmnp) + '.' });
  }
  // conséquences du statut LMP
  if (A.meuble.length && st.retenu) {
    if (M && M.applicable) {
      cons.push({ k: 'cotis', t: 'Cotisations sociales des indépendants (' + eur(M.cotis) + ') à la place des prélèvements sociaux de ' + pct(CFG.ps.lmnp) + '.' });
      if (M.regime === 'reel') cons.push({ k: 'amort', t: 'Amortissements déduits sans limite (' + eur(M.amortDeduit) + ') : ils peuvent créer un déficit, alors qu’en LMNP ils ne peuvent pas en créer.' });
      if (M.deficitImputable > 0) cons.push({ k: 'deficit', t: 'Déficit de ' + eur(M.deficitImputable) + ' imputé sur le revenu global du foyer, sans report limité aux seuls revenus meublés.' });
      else if (M.regime === 'reel') cons.push({ k: 'deficit', t: 'Un éventuel déficit meublé s’imputerait sur le revenu global (aucun déficit cette année).' });
    }
    if (S.opt.ifiLmpExo) {
      const sans = calcIFI(S, A, false), eco = Math.max(0, sans.montant - ifi.montant);
      const nb = A.biens.filter(d => estMeuble(d.b.type) && !d.locataireRP).length;
      if (nb) cons.push({ k: 'ifi', t: 'IFI : ' + nb + ' bien' + (nb > 1 ? 's' : '') + ' meublé' + (nb > 1 ? 's' : '') + ' exonéré' + (nb > 1 ? 's' : '') + ' au titre de l’activité professionnelle' + (eco > 0 ? ', soit ' + eur(eco) + ' d’IFI en moins' : '') + '. L’exonération suppose aussi que cette activité procure plus de 50 % des revenus professionnels du foyer.' });
    }
    cons.push({ k: 'pv', t: 'Plus-values de cession : le régime des plus-values professionnelles peut s’appliquer (non simulé ici).' });
  }
  return out;
}

/* --------------------------------------------------------------------------
   10. Simulation complète
   -------------------------------------------------------------------------- */
/* --------------------------------------------------------------------------
   10 bis. Revenus par personne (couple : déclarant 1 et déclarant 2)
   L'impôt est calculé pour le foyer, puis réparti entre les déclarants selon S.opt.partageIR :
   'marginal' (par défaut) : l'IR des revenus d'activité au taux individualisé (méthode du prélèvement à la source :
              le déclarant aux revenus les plus faibles est imposé seul avec la moitié des parts, l'autre supporte le solde) ;
              l'IR supplémentaire dû aux loyers et au capital va au propriétaire du bien ou du placement ;
   'prorata' : IR au barème et CEHR au prorata du revenu imposable de chacun ;
   'egal'    : IR, prélèvement forfaitaire et CEHR moitié-moitié.
   Prélèvements sociaux, cotisations, taxes foncières et IFI suivent toujours le propriétaire du revenu ou du bien.
   Le « rapport » de l'immobilier retient toujours l'impôt supplémentaire réellement causé par les loyers.
   Invariant (testé) : la somme des disponibles des personnes est égale au disponible du foyer (R.apresImpots).
   -------------------------------------------------------------------------- */
const PARTAGES_IR = [
  ['marginal', 'Méthode officielle (taux individualisé) et coût réel de chaque bien'],
  ['prorata', 'Au prorata des revenus imposables de chacun'],
  ['egal', 'Moitié-moitié']
];
const VUES_IMMO = [['les2', 'Gain net et trésorerie'], ['net', 'Gain net (le capital remboursé est de l’épargne)'], ['tresorerie', 'Trésorerie (mensualités de crédit comprises)']];
const DETENTIONS = [['1', 'Déclarant 1 seul'], ['2', 'Déclarant 2 seul'], ['commun', 'Les deux, à parts égales'], ['autre', 'Autre répartition (en %)']];
const nomDeclarant = (S, t) => String((S.foyer && S.foyer['prenom' + t]) || '').trim() || 'Déclarant ' + t;
function partBien(S, b, t) {
  if (S.foyer.situation !== 'couple') return t === 1 ? 1 : 0;
  if (b.type === 'rp' && b.occupation === 'locataire') return 0.5;          // logement loué : dépense commune du foyer
  const d = b.detention;
  const p1 = d === '1' ? 1 : d === '2' ? 0 : d === 'autre' ? clamp(num(b.part1), 0, 100) / 100 : 0.5;
  return t === 1 ? p1 : 1 - p1;
}
function partTitulaire(S, v, t) {
  if (S.foyer.situation !== 'couple') return t === 1 ? 1 : 0;
  return v === '1' ? (t === 1 ? 1 : 0) : v === '2' ? (t === 2 ? 1 : 0) : 0.5;
}
/* Répartit un montant selon des poids (résultats de chaque bien, éventuellement négatifs) ; à défaut, selon les recettes, puis à parts égales. */
function repartir(total, poids, secours) {
  const n = poids.length; if (!n) return [];
  const s = poids.reduce((a, x) => a + x, 0), abs = poids.reduce((a, x) => a + Math.abs(x), 0);
  const memeSigne = poids.every(x => x >= 0) || poids.every(x => x <= 0);
  if (abs > 1e-6 && memeSigne) return poids.map(w => total * Math.abs(w) / abs);
  if (abs > 1e-6 && Math.abs(s) >= 0.25 * abs && (total === 0 || Math.sign(total) === Math.sign(s))) return poids.map(w => total * w / s);
  const s2 = (secours || []).reduce((a, x) => a + Math.max(0, x), 0);
  if (s2 > 1e-6) return secours.map(w => total * Math.max(0, w) / s2);
  return poids.map(() => total / n);
}
function calcPersonnes(R) {
  const S = R.S, A = R.A, F = R.F, M = R.M, act = R.act, couple = S.foyer.situation === 'couple';
  const mode = S.opt.partageIR === 'prorata' || S.opt.partageIR === 'egal' ? S.opt.partageIR : 'marginal';
  const ids = couple ? [1, 2] : [1];
  // 1. Biens : résultat, impôts et prélèvements de chacun (à 100 %), puis quote-part de chaque déclarant
  const parBien = new Map();
  A.biens.forEach(d => parBien.set(d, { social: 0, ps: 0, cotis: 0, ir: 0, imp: 0 }));
  const fOk = F && F.applicable && A.nu.length > 0, mOk = M && M.applicable && A.meuble.length > 0;
  if (fOk) {
    const w = A.nu.map(d => F.regime === 'micro' ? d.recettes : d.recettes - d.chargesHI - d.inter), rec = A.nu.map(d => d.recettes);
    const ps = repartir(F.ps, w, rec), ir = repartir(F.irSupp || 0, w, rec), imp = repartir(F.imp, w, rec);
    A.nu.forEach((d, i) => Object.assign(parBien.get(d), { ps: ps[i], social: ps[i], ir: ir[i], imp: imp[i] }));
  }
  if (mOk) {
    const w = A.meuble.map(d => M.regime === 'micro' ? d.recettes : d.recettes - d.charges - d.amort), rec = A.meuble.map(d => d.recettes);
    const ps = repartir(M.ps, w, rec), co = repartir(M.cotis, w, rec), ir = repartir(M.irSupp || 0, w, rec), imp = repartir(M.imp, w, rec);
    A.meuble.forEach((d, i) => Object.assign(parBien.get(d), { ps: ps[i], cotis: co[i], social: ps[i] + co[i], ir: ir[i], imp: imp[i] }));
  }
  // IFI : au prorata de la valeur nette taxable de chaque bien (mêmes règles que calcIFI) ; autres actifs partagés
  const ifiBiens = A.biens.filter(d => !d.locataireRP);
  const wIfi = ifiBiens.map(d => (estMeuble(d.b.type) && R.lmp && S.opt.ifiLmpExo) ? 0 : (d.b.type === 'rp' ? (num(d.b.valeur) || num(d.b.prix)) * (1 - CFG.ifi.abattementResidencePrincipale) : (num(d.b.valeur) || num(d.b.prix))) - d.cr.dette);
  const ifiAl = repartir(R.ifi.montant, wIfi.concat([num(S.ifi.autresActifs) - num(S.ifi.autresDettes)]));
  const ifiAutres = ifiAl.pop() || 0;
  ifiBiens.forEach((d, i) => { parBien.get(d).ifi = ifiAl[i]; });
  // 2. IR des revenus d'activité (barème), selon la méthode du taux individualisé
  const sommeA = act.parT[1].imp + act.parT[2].imp, base0 = Math.max(0, R.base0);
  const aAdj = { 1: 0, 2: 0 };
  for (const t of [1, 2]) aAdj[t] = sommeA > 0 ? act.parT[t].imp * base0 / sommeA : base0 / 2;
  const irAct = R.irOf(R.base0), irActT = { 1: 0, 2: 0 };
  if (!couple) irActT[1] = irAct;
  else {
    const bas = aAdj[1] <= aAdj[2] ? 1 : 2, haut = 3 - bas;
    const seul = impotFoyer(aAdj[bas], { parts: R.fo.parts / 2, base: 1, isole: false }).impot;
    irActT[bas] = Math.min(irAct, seul); irActT[haut] = irAct - irActT[bas];
  }
  // 3. Personnes
  const cap = R.capital, capBareme = cap.mode === 'bareme', PL = R.placements || { lignes: [] }, abD = CFG.capital.abattementDividendes;
  // revenus du capital de chacun : section Capital selon son titulaire, placements détaillés selon le leur
  const capT = t => {
    const sG = partTitulaire(S, S.autres.capitalTitulaire, t);
    let d = num(S.autres.dividendes) * sG, i = num(S.autres.interets) * sG;
    for (const l of PL.lignes) if (l.dansCapital) { const k = partTitulaire(S, l.titulaire, t) * l.brut; if (l.nature === 'div') d += k; else i += k; }
    return { d, i, sG };
  };
  const capParT = { 1: capT(1), 2: capT(2) };
  const impCap = t => capParT[t].d * (1 - abD) + capParT[t].i, impCapTot = ids.reduce((x, t) => x + impCap(t), 0);
  const out = ids.map(t => {
    const ct = capParT[t], brutT = ct.d + ct.i;
    const sCap = cap.total > 0 ? brutT / cap.total : ct.sG, sImp = impCapTot > 0 ? impCap(t) / impCapTot : ct.sG;
    const plac = { cash: 0, ir: 0, ps: 0, gain: 0, lignes: [] };
    for (const l of PL.lignes) {
      const k = partTitulaire(S, l.titulaire, t); if (!(k > 0)) continue;
      plac.lignes.push(Object.assign({}, l, { part: k, brut: l.brut * k, gain: l.gain * k, ir: l.ir * k, ps: l.ps * k, net: l.net === null ? null : l.net * k }));
      if (l.dansCapital) continue;
      plac.cash += l.brut * k; plac.ir += l.ir * k; plac.ps += l.ps * k; if (l.nature !== 'exo') plac.gain += (l.gain - l.abattement) * k;
    }
    const p = {
      t, nom: nomDeclarant(S, t), activite: act.parT[t].cash, imposableActivite: aAdj[t], cotisMicro: act.parT[t].cotis,
      nonImposables: R.nonImposables * (couple ? 0.5 : 1),
      capital: { brut: cap.total * sCap, ps: cap.ps * sCap, irBareme: capBareme ? cap.irBareme * sImp : 0, pfu: R.irPFU * sCap, imp: capBareme ? cap.impBareme * sImp : 0, part: sCap },
      plac,
      biens: [], residences: 0, residencesBiens: [],
      immo: { loyers: 0, charges: 0, interets: 0, capitalRembourse: 0, mensualites: 0, ps: 0, cotis: 0, ir: 0, imp: 0, ifi: 0, gainNet: 0, tresorerie: 0 },
      ifi: ifiAutres * (couple ? 0.5 : 1)
    };
    for (const d of A.biens) {
      const part = partBien(S, d.b, t), x = parBien.get(d);
      p.ifi += (x.ifi || 0) * part;
      if (part <= 0) continue;
      if (!d.loc) {
        const cout = (d.cashCharges + d.mensualites) * part;
        p.residences += cout; p.residencesBiens.push({ nom: d.b.nom || 'Bien', type: d.b.type, part, cout });
        continue;
      }
      const inter = Math.min(d.inter, d.mensualites > 0 ? d.mensualites : d.inter), capR = Math.max(0, d.mensualites - inter);
      const ligne = {
        id: d.b.id, nom: d.b.nom || 'Bien', type: d.b.type, part,
        loyers: d.loyers * part, charges: d.cashCharges * part, interets: inter * part, capitalRembourse: capR * part, mensualites: d.mensualites * part,
        ps: x.ps * part, cotis: (x.cotis || 0) * part, ir: x.ir * part, imp: x.imp * part, ifi: (x.ifi || 0) * part
      };
      ligne.gainNet = ligne.loyers - ligne.charges - ligne.interets - ligne.ps - ligne.cotis - ligne.ir;
      ligne.tresorerie = ligne.loyers - ligne.charges - ligne.mensualites - ligne.ps - ligne.cotis - ligne.ir;
      p.biens.push(ligne);
      for (const k of Object.keys(p.immo)) p.immo[k] += ligne[k] || 0;
    }
    return p;
  });
  // 4. Répartition de l'IR, du prélèvement forfaitaire et de la CEHR
  const irBareme = R.IR.impot, red = R.redUtilisee + R.credits;
  const poidsImp = out.map(p => p.imposableActivite + p.immo.imp + p.capital.imp);
  const poidsRfr = out.map((p, i) => poidsImp[i] + (capBareme ? 0 : p.capital.brut) + p.plac.gain);
  const moitie = out.map(() => 1 / out.length);
  let irB, pfu, cehr;
  if (mode === 'egal') { irB = moitie.map(x => irBareme * x); pfu = moitie.map(x => (R.irPFU + (R.irPlac || 0)) * x); cehr = moitie.map(x => R.cehr * x); }
  else {
    irB = mode === 'prorata' ? repartir(irBareme, poidsImp, moitie) : out.map(p => irActT[p.t] + p.immo.ir + p.capital.irBareme);
    pfu = out.map(p => p.capital.pfu + p.plac.ir);
    cehr = repartir(R.cehr, poidsRfr, moitie);
  }
  out.forEach((p, i) => {
    const partRed = mode === 'egal' ? moitie[i] : irBareme > 0 ? irB[i] / irBareme : moitie[i];
    const ir = irB[i] - red * partRed + pfu[i];
    const ps = p.immo.ps + p.capital.ps + p.plac.ps, cotis = p.immo.cotis + p.cotisMicro;
    p.impots = { ir, irBareme: irB[i], pfu: pfu[i], reductions: red * partRed, cehr: cehr[i], ps, cotis, ifi: p.ifi };
    p.impots.total = ir + cehr[i] + ps + cotis + p.ifi;
    p.ressources = p.activite + p.nonImposables + p.immo.loyers + p.capital.brut + p.plac.cash;
    p.chargesLocatives = p.immo.charges + p.immo.mensualites;
    p.net = p.ressources - p.chargesLocatives - p.impots.total;     // revenu net après impôts (hors résidences et budget)
    p.disponible = p.net - p.residences;
    p.budget = R.budget ? R.budget.parT[p.t] : 0;      // dépenses du budget à sa charge (communes : moitié)
    p.reste = p.disponible - p.budget;
    p.tauxImpot = p.ressources > 0 ? p.impots.total / p.ressources : 0;
    p.capital.net = p.capital.brut - p.capital.ps - p.capital.pfu - p.capital.irBareme;
  });
  return { mode, couple, personnes: out };
}

const bienActif = b => b.actif !== false;
// biens et revenus mis de côté (case « pris en compte » décochée) : gardés dans la saisie, ignorés par tous les calculs
function sansBiensInactifs(S) {
  const rev = S.revenus || [];
  return S.biens.every(bienActif) && rev.every(bienActif) ? S : Object.assign({}, S, { biens: S.biens.filter(bienActif), revenus: rev.filter(bienActif) });
}
function simulate(S) {
  S = sansBiensInactifs(S);
  ANNEE_SIM = anneeSimulee(S);
  const fo = partsFoyer(S.foyer);
  const act = calcActivite(S);
  const A = biensAgg(S);
  const a = S.autres;
  const ded = {
    per: num(a.perPlafond) > 0 ? Math.min(num(a.per), num(a.perPlafond)) : num(a.per),
    pension: num(a.pensionAlim)
  };
  ded.total = ded.per + ded.pension;
  const base0 = act.impTotal - ded.total;
  const irOf = r => impotFoyer(r, fo).impot;
  const st = statutRetenu(S, A, act), lmp = st.retenu;

  // foncier
  const fAlts = ['micro', 'reel'].map(r => scenFoncier(S, A, r));
  fAlts.forEach(s => finaliserFoncier(s, irOf, base0));
  // combinaisons foncier x meublé
  const rf = S.opt.regimeFoncier, rm = S.opt.regimeBic;
  let best = null, avertissements = [];
  const fOptions = fAlts.filter(s => s.applicable && (rf === 'auto' || s.regime === rf));
  if (rf !== 'auto' && fAlts.some(s => s.regime === rf && !s.applicable) && A.nu.length) avertissements.push('Le régime foncier choisi n’est pas applicable : l’autre régime est retenu. ' + fAlts.find(s => s.regime === rf).motif);
  const fCand = fOptions.length ? fOptions : fAlts.filter(s => s.applicable);
  const fList = fCand.length ? fCand : [fAlts[1]];
  for (const f of fList) {
    const baseF = base0 + f.imp;
    const m = cartesMeuble(S, A, act, irOf, baseF);
    let appl = m.cartes.filter(c => c.applicable && (m.lmp ? c.statut === 'LMP' : c.statut === 'LMNP'));
    let chosen = appl.filter(c => rm === 'auto' || c.regime === rm);
    if (!chosen.length) chosen = appl;
    const meilleur = chosen.sort((x, y) => y.net - x.net)[0] || null;
    const totalNet = (f.applicable ? f.net - 0 : 0) + (meilleur ? meilleur.net : 0);
    // le calcul de F.irSupp ne dépend pas du meublé : somme télescopique
    if (!best || totalNet > best.totalNet) best = { f, m, baseF, meilleur, totalNet };
  }
  // F recalculé avec l'ordre retenu (irSupp foncier calculé avant le meublé)
  const F = best.f, Mset = best.m, baseF = best.baseF;
  const Mchoisi = best.meilleur;
  if (rm !== 'auto' && Mchoisi && Mchoisi.regime !== rm) {
    const forced = Mset.cartes.find(c => c.statut === (Mset.lmp ? 'LMP' : 'LMNP') && c.regime === rm);
    if (forced && !forced.applicable) avertissements.push('Le régime meublé choisi n’est pas applicable : l’autre régime est retenu. ' + forced.motif);
  }
  const base1 = baseF + (Mchoisi ? Mchoisi.imp : 0);

  // capital mobilier : section Capital + placements détaillés soumis au prélèvement forfaitaire
  const PL = calcPlacements(S);
  const div = num(a.dividendes) + PL.div, inte = num(a.interets) + PL.inte, capTot = div + inte;
  const capital = { div, inte, total: capTot, ps: capTot * CFG.ps.capital, mode: 'pfu', irPFU: capTot * CFG.capital.pfuIR, csgDed: capTot * CFG.ps.csgDeductible };
  capital.impBareme = div * (1 - CFG.capital.abattementDividendes) + inte - (S.opt.csgCroisiere ? capital.csgDed : 0);
  capital.irBareme = capTot > 0 ? irOf(base1 + capital.impBareme) - irOf(base1) : 0;
  if (capTot > 0) {
    const m = a.optionCapital;
    if (m === 'bareme' || (m === 'auto' && capital.irBareme < capital.irPFU)) capital.mode = 'bareme';
  }
  capital.ir = capital.mode === 'pfu' ? capital.irPFU : capital.irBareme;
  const revFinal = base1 + (capital.mode === 'bareme' ? capital.impBareme : 0);

  // impôt sur le revenu
  const IR = impotFoyer(revFinal, fo);
  const IR0 = impotFoyer(base0 + (capital.mode === 'bareme' ? capital.impBareme : 0), fo);
  const reductions = Math.min(num(a.reductions), CFG.ir.plafondNiches);
  const redUtilisee = Math.min(reductions, IR.impot);
  const credits = num(a.credits);
  const irNet = IR.impot - redUtilisee - credits;
  const rfr = Math.max(0, revFinal) + (capital.mode === 'pfu' ? capTot : 0) + PL.rfr;
  const cehr = calcCEHR(rfr, S.foyer.situation === 'couple');

  const ifi = calcIFI(S, A, lmp);
  const bascule = syntheseBascule(S, A, act, st, F, Mchoisi, ifi, Mset);
  if (!st.auto) bascule.alertes.forEach(a => avertissements.push(a));

  // totaux
  const psTotal = (F.applicable ? F.ps : 0) + (Mchoisi ? Mchoisi.ps : 0) + capital.ps + PL.ps;
  const cotisLMP = Mchoisi ? Mchoisi.cotis : 0;
  const irPFU = capital.mode === 'pfu' ? capital.irPFU : 0;
  const taxes = {
    ir: irNet + irPFU + PL.ir, cehr, ps: psTotal, cotisLMP, cotisMicro: act.cotisMicro, ifi: ifi.montant, tf: A.tf, th: A.th
  };
  taxes.directs = taxes.ir + taxes.cehr + taxes.ps + taxes.cotisLMP + taxes.cotisMicro + taxes.ifi;
  taxes.total = taxes.directs + taxes.tf + taxes.th;            // taxes locales comprises (elles sont aussi dans les charges immobilières)

  // trésorerie annuelle
  const nonImposables = num(a.nonImposablesMensuel) * 12;
  const ressources = act.cash + nonImposables + A.loyers + capTot + PL.cashAPart;
  const chargesImmo = A.cashCharges + A.mensualites;
  const apresImpots = ressources - chargesImmo - taxes.directs;
  const budget = calcBudget(S);
  const reste = apresImpots - budget.total;
  const R = {
    S, fo, act, A, ded, base0, base1, revFinal, lmp, irOf, F, fAlts, M: Mchoisi, cartes: Mset.cartes, baseF,
    capital, placements: PL, irPlac: PL.ir, IR, IR0, redUtilisee, credits, irNet, irPFU, rfr, cehr, ifi, taxes, ressources, nonImposables,
    chargesImmo, apresImpots, budget, reste, avertissements, bascule
  };
  R.mois = calcMois(R);
  R.parPersonne = calcPersonnes(R);
  R.plusValues = calcPlusValues(S, R);
  R.patri = calcPatrimoine(S, A, ifi);
  R.banque = calcBanque(S);
  R.or = calcOr(S);
  R.art = calcArt(S);
  R.epargne = calcEpargne(S);
  try { R.transmission = calcTransmission(S, R); } catch (e) { R.transmission = null; }
  return R;
}

/* Patrimoine : valeur de ce qui est détenu, dettes, patrimoine net. Reprend les biens, leurs crédits, la trésorerie et les postes de l'IFI. */
const PATRI_TYPES = [
  ['livret', 'Livret, compte et épargne disponible', 'liquide', '🐷'], ['assurancevie', 'Assurance-vie', 'financier', '🛡️'], ['pea', 'PEA ou compte-titres', 'financier', '📈'],
  ['per', 'PER, épargne retraite', 'financier', '⏳'], ['crypto', 'Crypto-actifs', 'financier', '🪙'], ['societe', 'Parts de société, fonds de commerce', 'financier', '🏢'], ['crowdfunding', 'Prêts participatifs (crowdfunding)', 'financier', '🤝'],
  ['vehicule', 'Véhicule, bateau, moto', 'autres', '🚗'], ['objets', 'Autre objet de valeur', 'autres', '💎'], ['autre', 'Autre actif', 'autres', '📦']
];
const PATRI_CLASSES = { immobilier: ['Immobilier', 'k-immo'], financier: ['Placements financiers', 'k-ps'], liquide: ['Liquidités', 'k-ir'], or: ['Or', 'k-or'], art: ['Œuvres d’art', 'k-art'], autres: ['Autres biens', 'k-pat'] };
function nouvelActif(type, libelle, valeur) { return { id: uid('a'), type: type || 'livret', libelle: libelle || '', valeur: valeur || 0, titulaire: 'commun', dividendes: 0, interets: 0, plusValue: 0 }; }
function nouvelleDette(libelle, montant) { return { id: uid('d'), libelle: libelle || '', montant: montant || 0 }; }
/* Banque et ETF : comptes, livrets et fonds indiciels ; plus-values latentes, frais et intérêts estimés (informatif, sans effet sur l'impôt). */
const BANQUE_TYPES = [['courant', 'Compte courant', '🏦'], ['livretA', 'Livret A', '🐷'], ['ldds', 'LDDS', '🐷'], ['lep', 'LEP', '🐷'], ['pel', 'PEL, CEL', '🏠'], ['terme', 'Compte à terme', '⏱️'], ['pro', 'Compte professionnel ou de société', '💼'], ['autre', 'Autre compte', '📄']];
const ETF_ENVELOPPES = [['pea', 'PEA'], ['pme', 'PEA-PME'], ['cto', 'Compte-titres'], ['av', 'Assurance-vie'], ['per', 'PER']];
/* --------------------------------------------------------------------------
   Lecture d'une capture d'écran bancaire (texte reconnu par le Mac, Vision, hors ligne)
   lignes : [{ t, x, y, w, h }] en coordonnées relatives (0 à 1, origine en haut à gauche).
   Renvoie des propositions de comptes { type, libelle, solde, taux, reconnu } à faire confirmer.
   -------------------------------------------------------------------------- */
const sansAccent = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
const OCR_TYPES = [
  ['ldds', /\bldds\b|\bldd\b|developpement durable/],
  ['lep', /\blep\b|epargne populaire/],
  ['livretA', /livret\s*a\b|livret bleu/],
  ['pel', /\bpel\b|\bcel\b|plan (d.)?epargne logement|compte (d.)?epargne logement/],
  ['terme', /compte a terme|\bcat\b|depot a terme/],
  ['pro', /professionnel|\bpro\b|entreprise|\bsci\b|\bsarl\b|\bsas\b|\beurl\b/],
  ['courant', /compte (courant|cheques?|de depot|joint)|\bcheques?\b|\bc\/c\b|compte personnel|\bcpte?\b|compte bancaire/],
  ['autre', /livret|compte sur livret|\bcsl\b|epargne|super livret/]
];
const OCR_HORS = /\bpea\b|assurance.?vie|compte.?titres?|\bcto\b|\bper\b|capitalisation|carte|credit|pret|emprunt|decouvert/;
const RE_MONTANT = /([-−–+]?\s?\d{1,3}(?:[   .]\d{3})*(?:,\d{1,2})?)\s?(?:€|eur\b)/i;
const RE_TAUX = /(\d{1,2}(?:[,.]\d{1,3})?)\s?%/;
function lireMontantFr(txt) {
  const m = RE_MONTANT.exec(txt); if (!m) return null;
  const v = Number(m[1].replace(/[−–]/g, '-').replace(/[\s  .+]/g, '').replace(',', '.'));
  return Number.isFinite(v) ? v : null;
}
function lireReleveBancaire(lignes) {
  const obs = (lignes || []).filter(o => o && String(o.t || '').trim()).map(o => ({ t: String(o.t).trim(), x: +o.x || 0, y: +o.y || 0, w: +o.w || 0, h: +o.h || 0.02 }));
  // 1. regrouper en rangées (même hauteur à l'écran), de gauche à droite
  obs.sort((a, b) => (a.y + a.h / 2) - (b.y + b.h / 2));
  const rangs = [];
  for (const o of obs) {
    const c = o.y + o.h / 2, r = rangs[rangs.length - 1];
    if (r && Math.abs(c - r.c) < Math.min(o.h, r.h) * 0.6) { r.items.push(o); r.c = (r.c + c) / 2; r.h = Math.max(r.h, o.h); }
    else rangs.push({ c, h: o.h, items: [o] });
  }
  const textes = rangs.map(r => r.items.sort((a, b) => a.x - b.x).map(o => o.t).join('  '));
  // 2. rangées décrivant un compte (nom reconnu), puis montant et taux sur la même rangée ou les deux suivantes
  const typeDe = t => { const n = sansAccent(t); if (OCR_HORS.test(n)) return 'hors'; const f = OCR_TYPES.find(([, re]) => re.test(n)); return f ? f[0] : null; };
  const nettoyer = t => t.replace(RE_MONTANT, ' ').replace(RE_TAUX, ' ').replace(/\b(solde|disponible|taux|au \d{1,2}\/\d{1,2}(\/\d{2,4})?)\b.*$/i, ' ').replace(/[•*·]{2,}\s*\d*/g, ' ').replace(/\s{2,}/g, ' ').trim().slice(0, 50);
  const out = [], pris = new Set();
  textes.forEach((t, i) => {
    const ty = typeDe(t); if (!ty || ty === 'hors' || pris.has(i)) return;
    let solde = lireMontantFr(t), taux = RE_TAUX.test(t) ? Number(RE_TAUX.exec(t)[1].replace(',', '.')) : null;
    for (let j = i + 1; j <= i + 2 && j < textes.length && (solde === null || taux === null); j++) {
      if (typeDe(textes[j]) && typeDe(textes[j]) !== 'hors' && j > i) break;              // le compte suivant commence
      if (solde === null && lireMontantFr(textes[j]) !== null) { solde = lireMontantFr(textes[j]); pris.add(j); }
      if (taux === null && RE_TAUX.test(textes[j])) taux = Number(RE_TAUX.exec(textes[j])[1].replace(',', '.'));
    }
    if (solde === null) return;
    out.push({ type: ty, libelle: nettoyer(t), solde, taux: taux !== null && taux < 20 ? taux : '', reconnu: true });
  });
  // 3. autres montants : proposés décochés (peuvent être des opérations, pas des comptes)
  textes.forEach((t, i) => {
    if (pris.has(i) || typeDe(t)) return;
    const v = lireMontantFr(t); if (v === null) return;
    const lib = nettoyer(t) || (i > 0 ? nettoyer(textes[i - 1]) : '');
    if (lib && !/^[\d\s,.€-]*$/.test(lib)) out.push({ type: 'autre', libelle: lib, solde: v, taux: '', reconnu: false });
  });
  return { comptes: out, texte: textes.join('\n') };
}
// Propositions confrontées aux comptes déjà saisis : même type et même nom (ou seul compte de ce type sans nom) → mise à jour du solde
function rapprocherComptes(props, comptes) {
  const n = s => sansAccent(s).replace(/[^a-z0-9]/g, '');
  return props.map(p => {
    const memeType = comptes.filter(c => c.type === p.type);
    const cible = memeType.find(c => n(c.libelle) && n(p.libelle) && (n(c.libelle) === n(p.libelle) || n(p.libelle).includes(n(c.libelle)) || n(c.libelle).includes(n(p.libelle))))
      || (memeType.length === 1 && !n(memeType[0].libelle) && p.type !== 'autre' && p.type !== 'courant' ? memeType[0] : null);
    return Object.assign({}, p, { cible: cible ? cible.id : '', coche: p.reconnu });
  });
}
function nouveauCompte(type) { return { id: uid('c'), type: type || 'courant', libelle: '', solde: 0, taux: '', titulaire: 'commun' }; }
function nouvelETF() { return { id: uid('e'), libelle: '', isin: '', enveloppe: 'pea', valeur: 0, investi: 0, frais: '', versement: 0, titulaire: 'commun', dividendes: 0 }; }
function calcBanque(S) {
  const B = S.banque, comptes = B.comptes.map(c => ({ c, solde: num(c.solde), interets: num(c.solde) * num(c.taux) / 100 }));
  const etf = B.etf.map(e => { const v = num(e.valeur), inv = num(e.investi); return { e, valeur: v, investi: inv, pv: inv > 0 ? v - inv : 0, perf: inv > 0 ? (v - inv) / inv : null, fraisAn: v * num(e.frais) / 100, versementAn: num(e.versement) * 12 }; });
  const sum = (a, k) => a.reduce((s, x) => s + x[k], 0);
  const parEnv = {}; etf.forEach(x => { parEnv[x.e.enveloppe] = (parEnv[x.e.enveloppe] || 0) + x.valeur; });
  const investiTot = sum(etf.filter(x => x.investi > 0), 'investi'), valeurAvecPRU = sum(etf.filter(x => x.investi > 0), 'valeur');
  return { comptes, etf, soldes: sum(comptes, 'solde'), interets: sum(comptes, 'interets'), valeurETF: sum(etf, 'valeur'), investi: investiTot, pv: sum(etf, 'pv'), perf: investiTot > 0 ? (valeurAvecPRU - investiTot) / investiTot : null, fraisAn: sum(etf, 'fraisAn'), versementAn: sum(etf, 'versementAn'), parEnv };
}
/* Or : lingots de tous poids, pièces, bijoux. Valorisation au cours spot (€/g d'or fin) +/- un écart saisi (prime ou décote). */
const ONCE_G = 31.1034768;
const OR_CATS = { lingot: ['Lingot', '🥇'], piece: ['Pièce', '🪙'], bijou: ['Bijou', '💍'], autre: ['Autre or', '✨'] };
const OR_PRESETS = [].concat(
  [[1, '1 g'], [2, '2 g'], [2.5, '2,5 g'], [5, '5 g'], [10, '10 g'], [20, '20 g'], [31.1035, '1 once (31,1 g)'], [50, '50 g'], [100, '100 g'], [250, '250 g'], [500, '500 g'], [1000, '1 kg (1 000 g)']].map(x => ({ k: 'l' + x[0], cat: 'lingot', lib: 'Lingot ' + x[1], poids: x[0], titre: 999.9 })),
  [['napoleon20', '20 francs Napoléon, Coq, Vreneli (20 FS), 20 lires', 6.4516, 900], ['napoleon10', '10 francs Napoléon', 3.2258, 900], ['napoleon5', '5 francs Napoléon', 1.6129, 900], ['napoleon40', '40 francs Napoléon', 12.9032, 900],
   ['napoleon50', '50 francs Napoléon III', 16.129, 900], ['napoleon100', '100 francs Napoléon III', 32.258, 900], ['souverain', 'Souverain', 7.98805, 916.7], ['demisouverain', 'Demi-souverain', 3.99403, 916.7],
   ['pesos50', '50 pesos mexicain (Centenario)', 41.666, 900], ['dollar20', '20 dollars Liberty ou Saint-Gaudens', 33.436, 900], ['dollar10', '10 dollars Liberty', 16.718, 900],
   ['kruger1', 'Krugerrand 1 once', 33.931, 916.7], ['kruger12', 'Krugerrand 1/2 once', 16.966, 916.7], ['kruger14', 'Krugerrand 1/4 once', 8.483, 916.7], ['kruger110', 'Krugerrand 1/10 once', 3.393, 916.7],
   ['eagle1', 'American Eagle 1 once', 33.931, 916.7], ['maple1', 'Maple Leaf 1 once', 31.1035, 999.9], ['phil1', 'Philharmonique de Vienne 1 once', 31.1035, 999.9], ['brit1', 'Britannia 1 once', 31.1035, 999.9],
   ['panda1', 'Panda chinois 1 once', 31.1035, 999], ['bullion12', 'Pièce d’investissement 1/2 once (999,9)', 15.5518, 999.9], ['bullion14', 'Pièce d’investissement 1/4 once (999,9)', 7.7759, 999.9], ['bullion110', 'Pièce d’investissement 1/10 once (999,9)', 3.1104, 999.9]]
    .map(x => ({ k: 'p' + x[0], cat: 'piece', lib: x[1], poids: x[2], titre: x[3] })),
  [['24', '24 carats (999 ‰)', 999], ['22', '22 carats (916 ‰)', 916], ['18', '18 carats (750 ‰, le plus courant en France)', 750], ['14', '14 carats (585 ‰)', 585], ['9', '9 carats (375 ‰)', 375]].map(x => ({ k: 'b' + x[0], cat: 'bijou', lib: 'Bijou or ' + x[1], poids: 0, titre: x[2] })),
  [{ k: 'aperso', cat: 'autre', lib: 'Autre (or dentaire, débris, grains…)', poids: 0, titre: 999 }]
);
const orPreset = k => OR_PRESETS.find(p => p.k === k);
function nouvelOr(presetKey) {
  const p = orPreset(presetKey) || OR_PRESETS[0];
  return { id: uid('o'), cat: p.cat, preset: p.k, libelle: '', qte: 1, poids: p.poids, titre: p.titre, achat: '' };
}
function orPrixG(S) { const c = S.or.cours; return num(c.eurG) * (1 + num(S.or.adj) / 100); }
function orItem(S, it) {
  const fin = num(it.qte) * num(it.poids) * num(it.titre) / 1000, valeur = fin * orPrixG(S), achat = num(it.achat);
  return { fin, valeur, achat, pv: achat > 0 ? valeur - achat : 0 };
}
function calcOr(S) {
  const lignes = S.or.pieces.map(it => Object.assign({ it }, orItem(S, it)));
  const sum = (a, k) => a.reduce((s, x) => s + x[k], 0), avecAchat = lignes.filter(x => x.achat > 0);
  const parCat = {}; lignes.forEach(x => { parCat[x.it.cat] = (parCat[x.it.cat] || 0) + x.valeur; });
  const achat = sum(avecAchat, 'achat'), valAchat = sum(avecAchat, 'valeur');
  const c = S.or.cours;
  return { lignes, fin: sum(lignes, 'fin'), valeur: sum(lignes, 'valeur'), achat, pv: sum(avecAchat, 'pv'), perf: achat > 0 ? (valAchat - achat) / achat : null, parCat,
    prixG: orPrixG(S), prixOnce: orPrixG(S) * ONCE_G, coursOk: num(c.eurG) > 0, date: c.date, usdOz: num(c.usdOz), fx: num(c.fx) };
}
/* Œuvres d'art et objets de collection : valeur estimée, prix d'achat, assurance (informatif ; hors IFI). */
const ART_TYPES = [['peinture', 'Peinture', '🖼️'], ['sculpture', 'Sculpture', '🗿'], ['dessin', 'Dessin, estampe, gravure', '✏️'], ['photo', 'Photographie', '📷'], ['mobilier', 'Mobilier et objets d’art', '🪑'],
  ['montre', 'Montre ou bijou de collection', '⌚'], ['antiquite', 'Antiquité, tapis, céramique', '🏺'], ['collection', 'Collection (timbres, monnaies, livres rares…)', '📚'], ['vin', 'Vins et spiritueux de collection', '🍷'], ['autre', 'Autre objet de valeur', '📦']];
function nouvelleOeuvre(type) { return { id: uid('w'), type: type || 'peinture', libelle: '', artiste: '', annee: '', valeur: 0, achat: '', assuree: false, expertisee: false }; }
function calcArt(S) {
  const lignes = S.art.oeuvres.map(o => ({ o, valeur: num(o.valeur), achat: num(o.achat), pv: num(o.achat) > 0 ? num(o.valeur) - num(o.achat) : 0 }));
  const sum = (a, k) => a.reduce((s, x) => s + x[k], 0), avecAchat = lignes.filter(x => x.achat > 0);
  const parType = {}; lignes.forEach(x => { parType[x.o.type] = (parType[x.o.type] || 0) + x.valeur; });
  const achat = sum(avecAchat, 'achat'), valAchat = sum(avecAchat, 'valeur'), valeur = sum(lignes, 'valeur'), assuree = sum(lignes.filter(x => x.o.assuree), 'valeur');
  return { lignes, valeur, achat, pv: sum(avecAchat, 'pv'), perf: achat > 0 ? (valAchat - achat) / achat : null, parType, assuree, nonAssuree: valeur - assuree, nonExpertisee: sum(lignes.filter(x => !x.o.expertisee), 'valeur') };
}
/* Épargne et assurance-vie : contrats détaillés (valeur, versements, rendement, unités de compte). Informatif, sans effet sur l'impôt. */
const EPARGNE_TYPES = [['assurancevie', 'Assurance-vie', '🛡️', 'financier'], ['capitalisation', 'Contrat de capitalisation', '📜', 'financier'], ['per', 'PER, PERP, Madelin (retraite)', '⏳', 'financier'],
  ['salariale', 'Épargne salariale (PEE, PEI, PERCO)', '🏢', 'financier'], ['pea', 'PEA ou PEA-PME', '📈', 'financier'], ['cto', 'Compte-titres (CTO)', '📊', 'financier'],
  ['pel', 'PEL, CEL (épargne logement)', '🏠', 'liquide'], ['autre', 'Autre contrat d’épargne', '📄', 'financier']];
function nouveauContrat(type) { return { id: uid('k'), type: type || 'assurancevie', libelle: '', valeur: 0, investi: '', versement: 0, taux: '', annee: '', uc: '', clause: false, titulaire: 'commun', rachat: 0, dividendes: 0 }; }
function calcEpargne(S) {
  const lignes = S.epargne.contrats.map(c => { const v = num(c.valeur), inv = num(c.investi); return { c, valeur: v, investi: inv, pv: inv > 0 ? v - inv : 0, rendement: v * num(c.taux) / 100, versementAn: num(c.versement) * 12, valeurUC: v * clamp(num(c.uc), 0, 100) / 100 }; });
  const sum = (a, k) => a.reduce((s, x) => s + x[k], 0), avecInv = lignes.filter(x => x.investi > 0);
  const parType = {}; lignes.forEach(x => { parType[x.c.type] = (parType[x.c.type] || 0) + x.valeur; });
  const investi = sum(avecInv, 'investi'), valInv = sum(avecInv, 'valeur'), valeur = sum(lignes, 'valeur');
  return { lignes, valeur, investi, pv: sum(avecInv, 'pv'), perf: investi > 0 ? (valInv - investi) / investi : null, rendement: sum(lignes, 'rendement'), versementAn: sum(lignes, 'versementAn'), valeurUC: sum(lignes, 'valeurUC'), parType,
    sansClause: lignes.filter(x => (x.c.type === 'assurancevie' || x.c.type === 'capitalisation') && !x.c.clause && x.valeur > 0).length };
}
/* Revenus des placements détaillés (Banque, Épargne, Patrimoine), avec leur titulaire. Deux familles :
   - « dans le capital » : intérêts et dividendes soumis au prélèvement forfaitaire unique ou, sur option globale, au barème
     (comptes à terme ou rémunérés, ETF distribuants et contrats en compte-titres, parts de société, compte courant d'associé,
     prêts participatifs) ; ils s'ajoutent aux dividendes et intérêts saisis dans la section Capital ;
   - « à part », avec leur propre fiscalité : livrets réglementés (exonérés), PEL et CEL, retraits d'assurance-vie et de PEA,
     plus-values de cession de crypto-actifs. */
function calcPlacements(S) {
  const P = CFG.placements, an = CFG.millesime.revenus, couple = S.foyer.situation === 'couple';
  const out = { lignes: [], div: 0, inte: 0, cashAPart: 0, ir: 0, ps: 0, rfr: 0, incomplets: [] };
  const add = l => { out.lignes.push(Object.assign({ ir: 0, ps: 0, abattement: 0 }, l)); };
  const anciennete = c => { const m = /(\d{4})/.exec(String(c.annee || '')); return m ? an - parseInt(m[1], 10) : null; };
  for (const c of S.banque.comptes) {
    const v = num(c.solde) * num(c.taux) / 100;
    if (!(v > 0) || c.type === 'pro') continue;                       // compte de société : ses intérêts reviennent à la société
    const t = BANQUE_TYPES.find(x => x[0] === c.type) || BANQUE_TYPES[BANQUE_TYPES.length - 1], lib = t[1] + (c.libelle ? ' · ' + c.libelle : '');
    const l = { id: c.id, lib, titulaire: c.titulaire, brut: v, gain: v };
    if (['livretA', 'ldds', 'lep'].includes(c.type)) add(Object.assign(l, { nature: 'exo' }));
    else if (c.type === 'pel') add(Object.assign(l, { nature: 'pel', ir: v * P.irEpargneLogement, ps: v * P.psEpargneLogement }));
    else add(Object.assign(l, { nature: 'int' }));
  }
  for (const e of S.banque.etf) {
    const v = num(e.dividendes);
    if (v > 0 && e.enveloppe === 'cto') add({ id: e.id, lib: 'ETF' + (e.libelle ? ' · ' + e.libelle : '') + ' (compte-titres)', titulaire: e.titulaire, nature: 'div', brut: v, gain: v });
  }
  const avs = [];
  for (const c of S.epargne.contrats) {
    const t = EPARGNE_TYPES.find(x => x[0] === c.type) || EPARGNE_TYPES[EPARGNE_TYPES.length - 1], lib = t[1] + (c.libelle ? ' · ' + c.libelle : '');
    if (c.type === 'cto' && num(c.dividendes) > 0) add({ id: c.id, lib, titulaire: c.titulaire, nature: 'div', brut: num(c.dividendes), gain: num(c.dividendes) });
    const r = num(c.rachat), vie = c.type === 'assurancevie' || c.type === 'capitalisation';
    if (!(r > 0) || !(vie || c.type === 'pea')) continue;
    const val = num(c.valeur), inv = num(c.investi);
    if (!(inv > 0)) out.incomplets.push(lib);
    const gain = r * (inv > 0 && val > 0 ? clamp((val - inv) / val, 0, 1) : 0);   // chaque retrait contient une part de gains
    const age = anciennete(c);
    const l = { id: c.id, lib, titulaire: c.titulaire, brut: r, gain, age, ageInconnu: age === null };
    if (vie) { l.nature = 'av'; l.ancien = age !== null && age >= P.av.ans; l.ps = gain * P.psAssuranceVie; avs.push(l); }
    else { l.nature = 'pea'; l.ancien = age !== null && age >= P.pea.ans; l.ir = l.ancien ? 0 : gain * P.pea.irAvant; l.ps = gain * CFG.ps.capital; }
    add(l);
  }
  // assurance-vie : abattement annuel du foyer sur les gains des contrats de plus de 8 ans
  const lignesAV = out.lignes.filter(l => l.nature === 'av');
  let reste = P.av.abattement[couple ? 2 : 1];
  for (const l of lignesAV) {
    if (l.ancien) { l.abattement = Math.min(reste, l.gain); reste -= l.abattement; l.ir = (l.gain - l.abattement) * P.av.tauxApres; }
    else l.ir = l.gain * P.av.tauxAvant;
  }
  for (const a of S.patrimoine.actifs) {
    const t = PATRI_TYPES.find(x => x[0] === a.type) || PATRI_TYPES[PATRI_TYPES.length - 1], lib = t[1] + (a.libelle ? ' · ' + a.libelle : '');
    if (a.type === 'societe') {
      if (num(a.dividendes) > 0) add({ id: a.id, lib: lib + ' (dividendes)', titulaire: a.titulaire, nature: 'div', brut: num(a.dividendes), gain: num(a.dividendes) });
      if (num(a.interets) > 0) add({ id: a.id, lib: lib + ' (compte courant d’associé)', titulaire: a.titulaire, nature: 'int', brut: num(a.interets), gain: num(a.interets) });
    } else if (a.type === 'crowdfunding' && num(a.interets) > 0) add({ id: a.id, lib, titulaire: a.titulaire, nature: 'int', brut: num(a.interets), gain: num(a.interets) });
    else if (a.type === 'crypto' && num(a.plusValue) > 0) { const v = num(a.plusValue); add({ id: a.id, lib: lib + ' (plus-value de cession)', titulaire: a.titulaire, nature: 'crypto', brut: v, gain: v, ir: v * P.irCrypto, ps: v * P.psCrypto }); }
  }
  for (const l of out.lignes) {
    l.dansCapital = l.nature === 'div' || l.nature === 'int';
    if (l.nature === 'div') out.div += l.brut;
    else if (l.nature === 'int') out.inte += l.brut;
    else { out.cashAPart += l.brut; out.ir += l.ir; out.ps += l.ps; if (l.nature !== 'exo') out.rfr += l.gain - l.abattement; }
    l.net = l.dansCapital ? null : l.brut - l.ir - l.ps;
  }
  return out;
}
function calcPatrimoine(S, A, ifi) {
  const lignes = [], classes = { immobilier: 0, financier: 0, liquide: 0, or: 0, art: 0, autres: 0 };
  const ajout = (classe, lib, valeur, dette) => { if (!(valeur > 0) && !(dette > 0)) return; lignes.push({ classe, lib, valeur, dette }); classes[classe] += valeur; };
  for (const d of A.biens) { if (d.locataireRP) continue; ajout('immobilier', (d.b.nom || 'Bien') + (!(num(d.b.valeur) > 0) && num(d.b.prix) > 0 ? ' (prix d’achat, prix de vente estimé à saisir)' : ''), num(d.b.valeur) || num(d.b.prix), d.cr.dette); }
  ajout('immobilier', 'Autres actifs immobiliers (SCPI, parts de SCI)', num(S.ifi.autresActifs), num(S.ifi.autresDettes));
  for (const c of S.banque.comptes) { const t = BANQUE_TYPES.find(x => x[0] === c.type) || BANQUE_TYPES[BANQUE_TYPES.length - 1]; ajout('liquide', c.libelle ? t[1] + ' · ' + c.libelle : t[1], num(c.solde), 0); }
  for (const e of S.banque.etf) { const env = (ETF_ENVELOPPES.find(x => x[0] === e.enveloppe) || ['', ''])[1]; ajout('financier', 'ETF' + (e.libelle ? ' · ' + e.libelle : '') + (env ? ' (' + env + ')' : ''), num(e.valeur), 0); }
  for (const c of S.epargne.contrats) { const t = EPARGNE_TYPES.find(x => x[0] === c.type) || EPARGNE_TYPES[EPARGNE_TYPES.length - 1]; ajout(t[3], t[1] + (c.libelle ? ' · ' + c.libelle : ''), num(c.valeur), 0); }
  for (const o of S.art.oeuvres) { const t = ART_TYPES.find(x => x[0] === o.type) || ART_TYPES[ART_TYPES.length - 1]; ajout('art', (o.libelle || t[1]) + (o.artiste ? ' · ' + o.artiste : ''), num(o.valeur), 0); }
  for (const it of S.or.pieces) { const v = orItem(S, it).valeur, p = orPreset(it.preset); ajout('or', 'Or · ' + (it.libelle || (p ? p.lib : OR_CATS[it.cat][0])) + (num(it.qte) > 1 ? ' × ' + num(it.qte) : ''), v, 0); }
  for (const a of S.patrimoine.actifs) {
    const t = PATRI_TYPES.find(x => x[0] === a.type) || PATRI_TYPES[PATRI_TYPES.length - 1];
    ajout(t[2], a.libelle ? t[1] + ' · ' + a.libelle : t[1], num(a.valeur), 0);
  }
  for (const d of S.patrimoine.dettes) ajout('autres', d.libelle || 'Autre dette', 0, num(d.montant));
  const brut = lignes.reduce((s, l) => s + l.valeur, 0), dettes = lignes.reduce((s, l) => s + l.dette, 0);
  return { lignes, classes, brut, dettes, net: brut - dettes, immoNet: lignes.filter(l => l.classe === 'immobilier').reduce((s, l) => s + l.valeur - l.dette, 0), ifiNet: ifi.net, ifiAssujetti: ifi.assujetti };
}
function calcBudget(S) {
  const mult = { mensuel: 12, trimestriel: 4, annuel: 1 };
  const cats = {}, parT = { 1: 0, 2: 0 }; let total = 0;
  const couple = S.foyer && S.foyer.situation === 'couple';
  for (const l of S.budget.lignes) {
    const v = num(l.montant) * (mult[l.periode] || 12);
    total += v; cats[l.cat] = (cats[l.cat] || 0) + v;
    // qui paie : '1', '2' ou les deux (vide ou 'commun' : moitié chacun) ; seul, tout revient au déclarant 1
    if (!couple || l.payeur === '1') parT[1] += v; else if (l.payeur === '2') parT[2] += v; else { parT[1] += v / 2; parT[2] += v / 2; }
  }
  return { total, cats, parT };
}

// Calendrier de paiement des impôts (prélèvement à la source et mensualisation).
// Prélèvement à la source (PAS) : taux x revenus ; retenue mensuelle sur les salaires, acomptes (mensuels ou
// trimestriels : février, mai, août, novembre) sur les revenus fonciers et BIC ; régularisation en septembre.
// tf : 'octobre' | 'mensuel' (10 prélèvements, janvier à octobre) | 'provision' (1/12 par mois)
// annuels (prélèvements sociaux, IFI, CEHR) : 'septembre' | 'provision'
function modesImpots(S) {
  const m = (S.budget && S.budget.mensu) || {};
  const t = m.tauxPAS === '' || m.tauxPAS === undefined || m.tauxPAS === null ? null : Math.max(0, num(m.tauxPAS)) / 100;
  const ancien = m.annuels === 'provision' ? 'mensuel' : 'annuel';     // ancien réglage commun (PS, IFI, CEHR)
  const mode = (v, def) => v === 'mensuel' || v === 'annuel' ? v : def;
  return {
    tauxPAS: t, acomptes: m.acomptes === 'trimestriel' ? 'trimestriel' : 'mensuel',
    tf: ['mensuel', 'provision'].includes(m.tf) ? m.tf : 'octobre',
    ir: mode(m.ir, 'mensuel'), ps: mode(m.ps, ancien), ifi: mode(m.ifi, ancien), cehr: mode(m.cehr, ancien), cotis: mode(m.cotis, 'mensuel'),
    annuels: m.annuels === 'provision' ? 'provision' : 'septembre'
  };
}
// Chaque impôt a son propre mode : 'mensuel' (retenue à la source, prélèvement ou provision de 1/12 chaque mois) ou 'annuel'
// (une seule échéance : septembre pour l'IR, les prélèvements sociaux, l'IFI et la CEHR ; octobre pour la taxe foncière ; décembre pour les cotisations).
const MOIS_COTISATIONS_ANNUELLES = 12;
function calcMois(R) {
  const S = R.S, T = R.taxes, A = R.A, modes = modesImpots(S);
  const base = (R.nonImposables + R.capital.total + (R.placements ? R.placements.cashAPart : 0) + A.loyers) / 12;   // les revenus d'activité suivent leur période de versement
  const poidsAct = R.act.revMois.map((v, i) => v + R.act.primesMois[i]), totAct = poidsAct.reduce((a, b) => a + b, 0);
  const immo = (A.cashCharges - A.tf - A.th + A.mensualites) / 12;
  const cotisAn = T.cotisLMP + T.cotisMicro;
  const budget = R.budget.total / 12;
  const sept = CFG.calendrier.moisPrelevementsEtIFI, oct = CFG.calendrier.moisTaxeFonciere, dec = CFG.calendrier.moisTaxeHabitation;
  // prélèvement à la source : base salaires et base fonciers + BIC (sans objet si l'IR est réglé en une fois)
  const baseSal = Math.max(0, R.base0), baseFonc = Math.max(0, (R.F && R.F.applicable ? R.F.imp : 0)) + Math.max(0, R.M ? R.M.imp : 0);
  const tauxAuto = R.revFinal > 0 ? Math.max(0, R.irNet) / R.revFinal : 0;
  const taux = modes.tauxPAS === null ? tauxAuto : modes.tauxPAS;
  const pasOn = modes.ir === 'mensuel';
  const pasSal = pasOn ? taux * baseSal : 0, pasFonc = pasOn ? taux * baseFonc : 0, pfu = (R.irPFU || 0) + (R.irPlac || 0);   // retenus à la source : PFU, retraits, crypto
  const solde = (T.ir - pfu) - pasSal - pasFonc;
  R.pas = { taux, tauxAuto, auto: modes.tauxPAS === null, sal: pasSal, fonc: pasFonc, solde, acomptes: modes.acomptes, moisSolde: sept, mode: modes.ir };
  const dist = (mode, tot, mois, m) => mode === 'mensuel' ? tot / 12 : (m === mois ? tot : 0);
  const rows = []; let cumul = 0;
  for (let m = 1; m <= 12; m++) {
    const entrees = base + R.act.revMois[m - 1] + R.act.primesMois[m - 1];
    const acompte = modes.acomptes === 'trimestriel' ? ([2, 5, 8, 11].includes(m) ? pasFonc / 4 : 0) : pasFonc / 12;
    // retenue à la source sur les salaires et pensions : prélevée sur chaque versement, donc seulement les mois où ils sont payés
    const irPas = (totAct > 0 ? pasSal * poidsAct[m - 1] / totAct : pasSal / 12) + acompte + pfu / 12;
    const irSolde = m === sept ? solde : 0;
    const ir = irPas + irSolde;
    const tf = modes.tf === 'provision' ? A.tf / 12 : modes.tf === 'mensuel' ? (m <= oct ? A.tf / oct : 0) : (m === oct ? A.tf : 0);
    // taxe d'habitation : même rythme que la taxe foncière (mensualisation de janvier à octobre), sinon en décembre
    const th = modes.tf === 'provision' ? A.th / 12 : modes.tf === 'mensuel' ? (m <= oct ? A.th / oct : 0) : (m === dec ? A.th : 0);
    const psM = dist(modes.ps, T.ps, sept, m), ifiM = dist(modes.ifi, T.ifi, sept, m), cehrM = dist(modes.cehr, T.cehr, sept, m);
    const lissees = dist(modes.cotis, cotisAn, MOIS_COTISATIONS_ANNUELLES, m);
    const annuels = psM + ifiM + cehrM;
    const ponctuel = tf + th + annuels;
    const impots = ir + tf + th + annuels + lissees;
    const sorties = immo + lissees + budget + ir + ponctuel;
    cumul += entrees - sorties;
    rows.push({ m, entrees, immo, ir, irPas, irSolde, tf, th, psM, ifiM, cehrM, annuels, lissees, ponctuel, impots, budget, net: entrees - sorties, cumul });
  }
  R.mensuel = syntheseMensuelle(R, modes, rows, { immo, budget, pfu, cotisAn });
  return rows;
}
// Synthèse du « mois type » : ce qui sort chaque mois (budget, charges, impôts prélevés ou provisionnés) et ce qui tombe en une fois.
function syntheseMensuelle(R, modes, rows, o) {
  const T = R.taxes, A = R.A, sept = CFG.calendrier.moisPrelevementsEtIFI, oct = CFG.calendrier.moisTaxeFonciere;
  const lignes = [];
  const add = (id, lib, cls, an, mode, mensuel, nbMois, ponct) => { if (Math.abs(an) > 0.5 || Math.abs(mensuel) > 0.5 || (ponct || []).some(x => Math.abs(x.v) > 0.5)) lignes.push({ id, lib, cls, an, mode, mensuel, nbMois, ponct: (ponct || []).filter(x => Math.abs(x.v) > 0.5) }); };
  const irMens = R.pas.mode === 'mensuel' ? (R.pas.sal + R.pas.fonc) / 12 + o.pfu / 12 : o.pfu / 12;
  add('ir', 'Impôt sur le revenu', 'k-ir', T.ir, modes.ir, irMens, 12, [{ m: sept, v: R.pas.solde, lib: R.pas.solde < 0 ? 'remboursement' : (modes.ir === 'mensuel' ? 'régularisation' : 'solde de l’impôt') }]);
  add('cehr', 'Contribution hauts revenus', 'k-ifi', T.cehr, modes.cehr, modes.cehr === 'mensuel' ? T.cehr / 12 : 0, 12, modes.cehr === 'annuel' ? [{ m: sept, v: T.cehr }] : []);
  add('ps', 'Prélèvements sociaux', 'k-ps', T.ps, modes.ps, modes.ps === 'mensuel' ? T.ps / 12 : 0, 12, modes.ps === 'annuel' ? [{ m: sept, v: T.ps }] : []);
  add('ifi', 'Impôt sur la fortune immobilière', 'k-ifi', T.ifi, modes.ifi, modes.ifi === 'mensuel' ? T.ifi / 12 : 0, 12, modes.ifi === 'annuel' ? [{ m: sept, v: T.ifi }] : []);
  const tfMens = modes.tf === 'provision' ? A.tf / 12 : modes.tf === 'mensuel' ? A.tf / oct : 0;
  add('tf', 'Taxes foncières', 'k-immo', A.tf, modes.tf === 'octobre' ? 'annuel' : 'mensuel', tfMens, modes.tf === 'mensuel' ? oct : 12, modes.tf === 'octobre' ? [{ m: oct, v: A.tf }] : []);
  const thMens = modes.tf === 'provision' ? A.th / 12 : modes.tf === 'mensuel' ? A.th / oct : 0;
  add('th', 'Taxe d’habitation (résidence secondaire)', 'k-immo', A.th, modes.tf === 'octobre' ? 'annuel' : 'mensuel', thMens, modes.tf === 'mensuel' ? oct : 12, modes.tf === 'octobre' ? [{ m: CFG.calendrier.moisTaxeHabitation, v: A.th }] : []);
  add('cotis', 'Cotisations sociales (LMP, micro-entreprise)', 'k-bud', o.cotisAn, modes.cotis, modes.cotis === 'mensuel' ? o.cotisAn / 12 : 0, 12, modes.cotis === 'annuel' ? [{ m: MOIS_COTISATIONS_ANNUELLES, v: o.cotisAn }] : []);
  const sum = (arr, f) => arr.reduce((s, x) => s + f(x), 0);
  const mensuelTot = sum(lignes, l => l.mensuel);
  const ponctLignes = lignes.filter(l => l.ponct.length);
  const ponctuelTot = sum(lignes, l => sum(l.ponct, x => x.v));
  const entrees = sum(rows, r => r.entrees) / 12;
  let pb = rows[0]; rows.forEach(r => { if (r.cumul < pb.cumul) pb = r; });
  let pic = rows[0]; rows.forEach(r => { if (r.impots > pic.impots) pic = r; });
  return {
    lignes, ponctLignes, mensuelTot, ponctuelTot, entrees, budget: o.budget, immo: o.immo,
    sortiesMois: o.budget + o.immo + mensuelTot,
    resteHors: entrees - o.budget - o.immo - mensuelTot,
    aProvisionner: ponctuelTot / 12,
    resteLisse: rows[11].cumul / 12,
    tfDixMois: modes.tf === 'mensuel' && A.tf > 0,
    pointBas: { v: pb.cumul, m: pb.m }, reserve: Math.max(0, -pb.cumul), moisCharge: { m: pic.m, v: pic.impots },
    nbMensuels: lignes.filter(l => l.mensuel > 0.5).length, nbAnnuels: ponctLignes.filter(l => l.id !== 'ir' || modes.ir === 'annuel').length
  };
}

/* --------------------------------------------------------------------------
   11. Courbe de sensibilité (meublé)
   -------------------------------------------------------------------------- */
function courbeMeuble(R, de, a, pas) {
  const S = R.S;
  const idx = S.biens.map((b, i) => estMeuble(b.type) ? i : -1).filter(i => i >= 0);
  if (!idx.length) return null;
  const tot = idx.reduce((s, i) => s + num(S.biens[i].loyers), 0);
  const xs = [], series = { 'LMNP-micro': [], 'LMNP-reel': [], 'LMP-micro': [], 'LMP-reel': [] };
  for (let x = de; x <= a + 1e-6; x += pas) {
    const S2 = Object.assign({}, S, { biens: S.biens.map((b, i) => {
      if (idx.indexOf(i) < 0) return b;
      const c = Object.assign({}, b);
      c.loyers = tot > 0 ? num(b.loyers) * x / tot : (i === idx[0] ? x : 0);
      return c;
    }) });
    const A2 = biensAgg(S2);
    const m = cartesMeuble(S2, A2, R.act, R.irOf, R.baseF);
    xs.push(x);
    for (const c of m.cartes) series[c.id].push(c.applicable ? c.net : null);
  }
  return { xs, series };
}

/* --------------------------------------------------------------------------
   12. États et préréglages
   -------------------------------------------------------------------------- */
let _uid = 0;
const uid = p => (p || 'x') + (++_uid);

/* --------------------------------------------------------------------------
   Pistes pour améliorer le revenu net de l'immobilier
   Chaque piste modifie une copie de la saisie, est simulée en entier (simulate) et comparée au revenu net
   actuel (R.apresImpots : ressources − charges immobilières − impôts directs). Rien n'est modifié dans la saisie.
   Hypothèses : loyer inchangé en passant en meublé (souvent plus élevé en réalité), mobilier MOBILIER_DEFAUT,
   prix d'achat repris de la valeur s'il manque (amortissement) ; saisonnier : recettes et frais selon S.opt.pistes.
   -------------------------------------------------------------------------- */
const MOBILIER_DEFAUT = 5000;
const CONTRAINTES = {
  meuble: ['Logement équipé selon la liste minimale du décret du 31 juillet 2015 (environ ' + eur(MOBILIER_DEFAUT) + ' de mobilier, compté ici en amortissement)', 'Bail meublé d’un an (9 mois pour un étudiant) ; un locataire en place garde son bail nu jusqu’à son terme', 'Déclaration de début d’activité sur le guichet unique de l’INPI pour obtenir un numéro SIRET, puis déclaration 2031 si régime réel (expert-comptable conseillé)', 'À la revente, les amortissements déduits sont ajoutés à la plus-value (ventes depuis le 15 février 2025)'],
  nu: ['Bail nu de 3 ans, plus protecteur pour le locataire', 'Le mobilier n’est plus amortissable ; fin du statut de loueur en meublé pour ce bien'],
  tourisme: ['Classement en meublé de tourisme par un organisme accrédité (quelques centaines d’euros, valable 5 ans) : sans classement, plafond de 15 000 € et abattement de 30 % seulement', 'Déclaration en mairie avec numéro d’enregistrement ; autorisation de changement d’usage dans de nombreuses villes ; le règlement de copropriété peut l’interdire', 'Exigences de performance énergétique (DPE) renforcées par la loi du 19 novembre 2024 ; quotas possibles décidés par la commune', 'Gestion beaucoup plus prenante : accueil, ménage, annonces, avis, périodes vides'],
};
/* --------------------------------------------------------------------------
   Projection sur plusieurs années : la saisie est recopiée et simulée en entier pour chaque année.
   Hypothèses (S.opt.projection, % par an) : revenus d'activité, loyers et charges, dépenses du budget, valeur des biens.
   Les revenus datés (anDebut / anFin) s'arrêtent ou commencent à leur date ; les crédits calculés suivent leur échéancier,
   les crédits saisis directement baissent du capital remboursé chaque année. Paramètres fiscaux inchangés (barème de l'année simulée).
   -------------------------------------------------------------------------- */
function projection(S, nAns) {
  S = sansBiensInactifs(S);
  const N = nAns || 10, Y0 = anneeSimulee(S), H = Object.assign({ revenus: 1.5, loyers: 1.5, depenses: 1.5, valeurs: 1 }, S.opt.projection || {});
  const g = k => ({ rev: Math.pow(1 + num(H.revenus) / 100, k), loy: Math.pow(1 + num(H.loyers) / 100, k), dep: Math.pow(1 + num(H.depenses) / 100, k), val: Math.pow(1 + num(H.valeurs) / 100, k) });
  const ponct = t => t === 'prime' || t === 'interessement';
  // montant mensuel de référence de chaque revenu régulier
  const mens = {};
  for (const r of S.revenus) if (!ponct(r.type)) { const n0 = periodeRevenu(r, Y0).n; mens[r.id] = n0 > 0 ? num(r.montant) / n0 : num(r.mensuelRef); }
  const annees = [], decal0 = CREDIT_DECALAGE;
  let cumul = 0, prec = null;
  try {
    for (let k = 0; k < N; k++) {
      const y = Y0 + k, f = g(k), X = JSON.parse(JSON.stringify(S));
      X.foyer.annee = y;
      X.revenus.forEach(r => { r.montant = ponct(r.type) ? num(r.montant) * f.rev : (mens[r.id] || 0) * periodeRevenu(r, y).n * f.rev; });
      X.biens.forEach(b => {
        ['loyers', 'chargesPercues', 'chargesRecup', 'loyerRP'].forEach(c => { b[c] = num(b[c]) * f.loy; });
        ['chargesCourantes', 'autresCharges', 'tf', 'teom', 'th', 'assurance'].forEach(c => { b[c] = num(b[c]) * f.loy; });
        if (num(b.valeur) > 0) b.valeur = num(b.valeur) * f.val;
        if (b.creditMode !== 'calcul' && num(b.dette) > 0) {
          const capAn = Math.max(0, num(b.mensualite) * 12 - num(b.interets)), d0 = num(b.dette), dk = Math.max(0, d0 - capAn * k);
          b.interets = d0 > 0 ? num(b.interets) * dk / d0 : 0; b.dette = dk; if (dk <= 0) b.mensualite = 0;
        }
      });
      X.budget.lignes.forEach(l => { l.montant = num(l.montant) * f.dep; });
      CREDIT_DECALAGE = k;
      const R = simulate(X);
      cumul += R.reste;
      const statut = R.A.meuble.length ? (R.lmp ? 'LMP' : 'LMNP') : '';
      const ev = [];
      if (prec) {
        if (statut && prec.statut && statut !== prec.statut) ev.push('passage en ' + statut);
        if (prec.dettes > 0.5 && R.patri.dettes < 0.5) ev.push('plus aucun crédit');
        S.revenus.forEach(r => { const a = periodeRevenu(r, y - 1).n, b = periodeRevenu(r, y).n; if (a > 0 && b === 0) ev.push('fin : ' + (r.libelle || (TYPES_REVENU.find(t => t[0] === r.type) || ['', r.type])[1])); if (a === 0 && b > 0) ev.push('début : ' + (r.libelle || r.type)); });
        if (R.IR.tmi !== prec.tmi) ev.push('tranche ' + Math.round(R.IR.tmi * 100) + ' %');
        if (R.ifi.assujetti && !prec.ifi) ev.push('assujetti à l’IFI');
      }
      const ligne = { annee: y, ressources: R.ressources, impots: R.taxes.total, apresImpots: R.apresImpots, budget: R.budget.total, reste: R.reste, cumul,
        brut: R.patri.brut, dettes: R.patri.dettes, net: R.patri.net, statut, regime: R.M && R.M.applicable ? R.M.regime : '', tmi: R.IR.tmi, ifi: !!R.ifi.assujetti, recettesMeuble: R.A.rec.total, evenements: ev };
      annees.push(ligne); prec = ligne;
    }
  } finally { CREDIT_DECALAGE = decal0; ANNEE_SIM = Y0; }
  return { annees, hypotheses: H, Y0 };
}
/* --------------------------------------------------------------------------
   Transmission : abattements restants, donation simulée (argent, pleine ou nue-propriété), succession estimée et assurance-vie.
   Outil pédagogique : hypothèses simples, signalées dans l'interface (patrimoine du couple partagé à parts égales hors biens
   attribués, enfants héritiers à parts égales, conjoint exonéré et non compté, valeurs constantes jusqu'au décès supposé).
   -------------------------------------------------------------------------- */
function baremeTr(montant, bareme) { let imp = 0, prev = 0; for (const [j, t] of bareme) { if (montant <= prev) break; imp += (Math.min(montant, j) - prev) * t; prev = j; } return imp; }
function partUsufruit(age) { for (const [lim, u] of CFG.transmission.usufruit) if (age < lim) return u; return 0.1; }
function enfantsDe(S) {
  const L = S.foyer && Array.isArray(S.foyer.enfantsListe) ? S.foyer.enfantsListe : [];
  return L.map((e, i) => ({ id: e.id, nom: String(e.prenom || '').trim() || 'Enfant ' + (i + 1), lien: 'enfant', naissance: num(e.naissance) || null, handicap: !!e.handicap }));
}
function beneficiairesTr(S) {
  const T = S.transmission || {}, enf = enfantsDe(S);
  const pe = (T.petitsEnfants || []).map((e, i) => ({ id: e.id, nom: String(e.prenom || '').trim() || 'Petit-enfant ' + (i + 1), lien: 'petitEnfant', naissance: num(e.naissance) || null, handicap: !!e.handicap, parent: e.parent }));
  return enf.concat(pe);
}
const ageTr = (naissance, Y) => naissance ? Y - naissance : null;
// abattement légal d'un donateur vers un bénéficiaire (donation) ; 'conjoint' = l'autre déclarant
function abattementDonation(b) {
  const A = CFG.transmission.abattement;
  const base = b.lien === 'enfant' ? A.enfant : b.lien === 'petitEnfant' ? A.petitEnfant : b.lien === 'conjoint' ? A.conjointDonation : 0;
  return base + (b.handicap ? A.handicap : 0);
}
// état des donations d'un donateur à un bénéficiaire faites dans les 15 ans précédant l'année Y (incluse)
function historiqueTr(liste, donateur, benef, Y) {
  const TR = CFG.transmission;
  const lst = liste.filter(d => String(d.donateur) === String(donateur) && d.beneficiaire === benef && num(d.annee) > Y - TR.rappelAns && num(d.annee) <= Y).sort((a, b) => num(a.annee) - num(b.annee));
  let abatt = 0, taxe = 0, argent = 0, logement = 0, premier = null;
  return { lst, abatt, taxe, argent, logement, premier: lst.length ? num(lst[0].annee) : premier };
}
// applique une donation (assiette déjà calculée) en tenant compte des donations antérieures rappelées
function appliquerDonation(etat, assiette, o) {
  const TR = CFG.transmission, r = { assiette, logement: 0, argent: 0, abatt: 0, taxable: 0, droits: 0 };
  let reste = assiette;
  if (o.logement) { r.logement = Math.min(reste, Math.max(0, o.logementMax)); reste -= r.logement; etat.logement += r.logement; }
  if (o.argent) { r.argent = Math.min(reste, Math.max(0, TR.donArgent.plafond - etat.argent)); reste -= r.argent; etat.argent += r.argent; }
  r.abatt = Math.min(reste, Math.max(0, o.abattTotal - etat.abatt)); reste -= r.abatt; etat.abatt += r.abatt;
  r.taxable = reste;
  r.droits = baremeTr(etat.taxe + reste, o.bareme) - baremeTr(etat.taxe, o.bareme); etat.taxe += reste;
  return r;
}
// rejoue les donations passées d'un donateur à un bénéficiaire pour connaître ce qui est déjà consommé à l'année Y
function consommeTr(S, donateur, b, Y) {
  const T = S.transmission || {}, TR = CFG.transmission;
  const etat = { abatt: 0, taxe: 0, argent: 0, logement: 0 };
  const h = historiqueTr(T.donations || [], donateur, b.id, Y);
  for (const d of h.lst) {
    const nat = d.nature || 'classique';
    appliquerDonation(etat, num(d.montant), { abattTotal: abattementDonation(b), bareme: b.lien === 'conjoint' ? TR.baremeEpoux : TR.baremeDirect, argent: nat === 'argent', logement: nat === 'logement', logementMax: Infinity });
  }
  etat.premier = h.premier; etat.n = h.lst.length;
  return etat;
}
function estimationParts(S, R) {
  // part de chaque déclarant dans le patrimoine net (hors assurance-vie) : biens selon leur détention, le reste à parts égales
  const couple = S.foyer.situation === 'couple', parts = { 1: 0, 2: 0 };
  let immoNet = 0;
  for (const d of R.A.biens) {
    if (d.locataireRP) continue;
    const v = num(d.b.valeur) > 0 ? num(d.b.valeur) : num(d.b.prix), dette = d.cr && d.cr.dette > 0 ? d.cr.dette : 0, n = v - dette;
    immoNet += n;
    const p1 = couple ? partBien(S, d.b, 1) : 1;
    parts[1] += n * p1; parts[2] += n * (1 - p1);
  }
  const av = avParDeclarant(S);
  const reste = R.patri.net - immoNet - av[1] - av[2];
  if (couple) { parts[1] += reste / 2; parts[2] += reste / 2; } else parts[1] += reste;
  return { parts, av };
}
function avParDeclarant(S) {
  const av = { 1: 0, 2: 0 }, couple = S.foyer.situation === 'couple';
  const add = (x) => { const v = num(x.valeur); if (!(v > 0)) return; if (!couple || x.titulaire === '1') av[1] += v; else if (x.titulaire === '2') av[2] += v; else { av[1] += v / 2; av[2] += v / 2; } };
  ((S.epargne && S.epargne.contrats) || []).filter(c => c.type === 'assurancevie').forEach(add);
  ((S.patrimoine && S.patrimoine.actifs) || []).filter(a => a.type === 'assurancevie').forEach(add);
  return av;
}
// valeur d'un bien revenant à un donateur (pour une donation de bien)
function valeurBienDonateur(S, R, bienId, donateur) {
  const d = R.A.biens.find(x => x.b.id === bienId); if (!d) return 0;
  const v = num(d.b.valeur) > 0 ? num(d.b.valeur) : num(d.b.prix);
  const p1 = S.foyer.situation === 'couple' ? partBien(S, d.b, 1) : 1;
  return v * (String(donateur) === '1' ? p1 : 1 - p1);
}
function calcTransmission(S, R) {
  const TR = CFG.transmission, T = Object.assign({ petitsEnfants: [], donations: [], projet: {}, avApres70: {} }, S.transmission || {});
  const Y = anneeSimulee(S), couple = S.foyer.situation === 'couple';
  const donateurs = [1].concat(couple ? [2] : []).map(t => ({ t, nom: nomDeclarant(S, t), naissance: num(S.foyer['naissance' + t]) || null }));
  donateurs.forEach(d => { d.age = ageTr(d.naissance, Y); });
  const enf = enfantsDe(S), benefs = beneficiairesTr(S);
  const benefsDe = t => benefs.concat(couple ? [{ id: 'conjoint', nom: nomDeclarant(S, t === 1 ? 2 : 1), lien: 'conjoint', naissance: num(S.foyer['naissance' + (t === 1 ? 2 : 1)]) || null, handicap: false }] : []);
  const res = { annee: Y, donateurs, enfants: enf, beneficiaires: benefs, couple, manque: [] };
  donateurs.forEach(d => { if (!d.naissance) res.manque.push('l’année de naissance de ' + d.nom); });
  enf.forEach(e => { if (!e.naissance) res.manque.push('l’année de naissance de ' + e.nom); });
  // 1. abattements disponibles cette année
  res.abattements = [];
  for (const d of donateurs) for (const b of benefsDe(d.t)) {
    const c = consommeTr(S, d.t, b, Y), ab = abattementDonation(b), ageB = ageTr(b.naissance, Y);
    const argentOk = b.lien !== 'conjoint' && (d.age === null || d.age < TR.donArgent.ageMaxDonateur) && (ageB === null || ageB >= TR.donArgent.ageMinDonataire);
    res.abattements.push({ donateur: d.t, donateurNom: d.nom, benef: b, abattement: ab, utilise: c.abatt, reste: Math.max(0, ab - c.abatt),
      argentOk, argentReste: argentOk ? Math.max(0, TR.donArgent.plafond - c.argent) : 0, argentMajeurEn: b.naissance && ageB !== null && ageB < TR.donArgent.ageMinDonataire ? b.naissance + TR.donArgent.ageMinDonataire : null,
      donateurTropAge: d.age !== null && d.age >= TR.donArgent.ageMaxDonateur, reconstitue: c.premier ? c.premier + TR.rappelAns : null, nDons: c.n });
  }
  res.logementPossible = Y <= TR.donLogement.derniereAnnee;
  // 2. donation simulée
  const P = Object.assign({ donateur: couple ? 'les2' : '1', benef: [], nature: 'argent', montant: '', bienId: '', part: 100, logement: false, horizon: 20 }, T.projet || {});
  const qui = P.donateur === 'les2' ? donateurs : donateurs.filter(d => String(d.t) === String(P.donateur));
  const lignes = [];
  for (const d of qui) {
    const cibles = benefsDe(d.t).filter(b => (P.benef || []).includes(b.id));
    if (!cibles.length) continue;
    let valeurParBenef = 0, nue = 0;
    if (P.nature === 'argent') valeurParBenef = num(P.montant);
    else { const vb = valeurBienDonateur(S, R, P.bienId, d.t) * Math.min(100, Math.max(0, num(P.part))) / 100; valeurParBenef = vb / cibles.length; }
    if (P.nature === 'nue') nue = d.age === null ? 0.5 : 1 - partUsufruit(d.age);
    let logementDonateur = TR.donLogement.parDonateur;
    for (const b of cibles) {
      if (!(valeurParBenef > 0)) continue;
      const etat = consommeTr(S, d.t, b, Y), ageB = ageTr(b.naissance, Y);
      const argentOk = P.nature === 'argent' && b.lien !== 'conjoint' && (d.age === null || d.age < TR.donArgent.ageMaxDonateur) && (ageB === null || ageB >= TR.donArgent.ageMinDonataire);
      const assiette = P.nature === 'nue' ? valeurParBenef * nue : valeurParBenef;
      const logement = P.nature === 'argent' && !!P.logement && res.logementPossible && b.lien !== 'conjoint';
      const r = appliquerDonation(etat, assiette, { abattTotal: abattementDonation(b), bareme: b.lien === 'conjoint' ? TR.baremeEpoux : TR.baremeDirect, argent: argentOk, logement, logementMax: Math.min(logementDonateur, TR.donLogement.parDonataire) });
      logementDonateur -= r.logement;
      lignes.push(Object.assign(r, { donateur: d.t, donateurNom: d.nom, benef: b, valeur: valeurParBenef, nue, ageDonateur: d.age }));
    }
  }
  res.projet = { P, lignes, droits: lignes.reduce((a, l) => a + l.droits, 0), valeur: lignes.reduce((a, l) => a + l.valeur, 0), actif: lignes.length > 0 };
  // 3. succession estimée (décès supposé dans P.horizon ans, valeurs constantes), sans et avec la donation simulée
  const H = Math.max(0, Math.round(num(P.horizon))), Yd = Y + H;
  const { parts, av } = estimationParts(S, R);
  res.parts = parts; res.av = av;
  const AVc = TR.assuranceVie;
  const succ = avecProjet => {
    let droits = 0, droitsAV = 0; const det = [];
    for (const d of donateurs) {
      const donne = avecProjet ? res.projet.lignes.filter(l => l.donateur === d.t) : [];
      const sortie = donne.reduce((a, l) => a + l.valeur, 0);                       // la nue-propriété sort aussi en entier : l'usufruit s'éteint sans droits
      const apres70 = Math.min(av[d.t], Math.max(0, num((T.avApres70 || {})[d.t])));
      const actif = Math.max(0, parts[d.t] - sortie) + Math.max(0, apres70 - AVc.abattementApres70);
      const ligne = { t: d.t, nom: d.nom, actif, sortie, droits: 0, av: av[d.t], droitsAV: 0, parEnfant: [] };
      if (enf.length) {
        const partE = actif / enf.length, av990 = Math.max(0, av[d.t] - apres70) / enf.length;
        for (const e of enf) {
          // donations rappelées : passées dans les 15 ans avant le décès, plus la donation simulée si elle tombe dans ce délai
          const etat = consommeTr(S, d.t, e, Yd);
          if (avecProjet && H < TR.rappelAns) donne.filter(l => l.benef.id === e.id).forEach(l => { etat.abatt += l.abatt; etat.taxe += l.taxable; });
          const r = appliquerDonation(etat, partE, { abattTotal: abattementDonation(e), bareme: TR.baremeDirect });
          const tAV = Math.max(0, av990 - AVc.abattement), dAV = Math.min(tAV, AVc.seuil) * AVc.taux1 + Math.max(0, tAV - AVc.seuil) * AVc.taux2;
          ligne.droits += r.droits; ligne.droitsAV += dAV; ligne.parEnfant.push({ e, part: partE, abatt: r.abatt, droits: r.droits, av: av990, droitsAV: dAV });
        }
      }
      droits += ligne.droits; droitsAV += ligne.droitsAV; det.push(ligne);
    }
    return { droits, droitsAV, total: droits + droitsAV, det };
  };
  res.horizon = H; res.anneeDeces = Yd;
  res.sans = succ(false);
  res.avec = res.projet.actif ? succ(true) : null;
  if (res.avec) { res.avec.totalAvecDonation = res.avec.total + res.projet.droits; res.economie = res.sans.total - res.avec.totalAvecDonation; }
  return res;
}
/* --------------------------------------------------------------------------
   Simulateur d'achat : le bien envisagé est ajouté à une copie de la saisie (crédit calculé, première année pleine),
   la simulation complète est comparée à la situation actuelle, puis les seuils légaux sont passés en revue
   (statut LMP, plafonds micro-BIC et micro-foncier, IFI, tranche marginale, endettement de 35 % du HCSF).
   -------------------------------------------------------------------------- */
const HCSF_ENDETTEMENT = 0.35;          // taux d'effort maximal recommandé par le Haut Conseil de stabilité financière (assurance comprise)
function bienAchat(S, a) {
  const prix = num(a.prix), frais = prix * num(a.notaire) / 100, emprunt = Math.max(0, prix + frais + num(a.mobilier) - num(a.apport));
  const Y = CFG.millesime.revenus + CREDIT_DECALAGE;
  return nouveauBien(a.type || 'meuble_ld', {
    id: 'achat', nom: 'Bien envisagé', valeur: prix, prix, fraisAcq: frais, acqAnnee: anneeSimulee(S), acqMois: 1,
    loyers: num(a.loyer) * 12, chargesCourantes: num(a.charges), tf: num(a.tf), valeurMobilier: estMeuble(a.type) ? num(a.mobilier) : 0,
    credit: emprunt > 0, creditMode: 'calcul', empruntCapital: emprunt, empruntDuree: num(a.duree) || 20, empruntAnnee: Y, empruntMois: 1,
    tauxEmprunt: num(a.taux), empruntAssurance: num(a.assurance)
  });
}
function simulerAchat(S, a) {
  a = a || (S.opt && S.opt.achat) || {};
  if (!(num(a.prix) > 0)) return null;
  const S0 = sansBiensInactifs(S), R0 = simulate(S0);
  const b = bienAchat(S0, a), S1 = JSON.parse(JSON.stringify(S0)); S1.biens.push(b);
  const R1 = simulate(S1), d = deriveBien(b), cr = infoCredit(b);
  const loc = estLocatif(b.type), meuble = estMeuble(b.type), nu = estNu(b.type);
  const impSupp = R1.taxes.directs - R0.taxes.directs;                           // impôts et prélèvements en plus (la taxe foncière est déjà dans les charges du bien)
  const cash = d.loyers - d.cashCharges - d.mensualites - impSupp;               // trésorerie du bien après impôts supplémentaires
  const cout = num(a.prix) * (1 + num(a.notaire) / 100) + num(a.mobilier);
  const res = { R0, R1, bien: b, credit: cr, cout, emprunt: b.empruntCapital, mensualite: cr.mensualite, impSupp, cash,
    rendBrut: loc && num(a.prix) > 0 ? d.loyersHC / cout : null, rendNet: loc && cout > 0 ? (d.loyers - d.cashCharges - impSupp) / cout : null,
    dReste: R1.reste - R0.reste, dPatri: R1.patri.net - R0.patri.net, conseils: [] };
  const C = res.conseils, add = (niveau, titre, texte) => C.push({ niveau, titre, texte });
  // revenus retenus par les banques : revenus d'activité nets + 70 % des loyers ; charges : toutes les mensualités
  const revMois = (R0.act.cash + R0.nonImposables + 0.7 * R1.A.loyers) / 12, mens0 = R0.A.mensualites / 12, mens1 = R1.A.mensualites / 12;
  res.endettement = revMois > 0 ? mens1 / revMois : null; res.endettement0 = revMois > 0 ? mens0 / ((R0.act.cash + R0.nonImposables + 0.7 * R0.A.loyers) / 12) : null;
  if (res.endettement !== null) {
    if (res.endettement > HCSF_ENDETTEMENT) add('attention', 'Taux d’endettement au-dessus de 35 %', `Après cet achat, vos mensualités représenteraient ${Math.round(res.endettement * 100)} % de vos revenus (les banques comptent 70 % des loyers). La norme du HCSF est de 35 %, assurance comprise : un apport plus élevé ou une durée plus longue (25 ans au maximum) réduit ce taux.`);
    else add('ok', 'Endettement dans la norme', `Taux d’effort estimé : ${Math.round(res.endettement * 100)} % (maximum recommandé : 35 %). Marge : environ ${Math.round(Math.max(0, HCSF_ENDETTEMENT * revMois - mens1))} € de mensualité supplémentaire.`);
  }
  // statut LMP : recettes meublées > 23 000 € ET > autres revenus d'activité du foyer
  if (meuble || R0.A.meuble.length) {
    const rec0 = R0.A.rec.total, rec1 = R1.A.rec.total, act = R1.act.activiteTest, seuil = CFG.lmp.seuil, lim = Math.max(seuil, act);   // LMP seulement si les DEUX seuils sont dépassés
    const marge = Math.max(0, lim - rec0);
    if (!R0.lmp && R1.lmp) add('attention', 'Vous deviendriez loueur meublé professionnel (LMP)', `Vos recettes meublées passeraient de ${Math.round(rec0)} € à ${Math.round(rec1)} € par an : au-delà de ${seuil} € et de vos autres revenus d’activité (${Math.round(act)} €). Pour rester LMNP, les loyers meublés de ce bien ne doivent pas dépasser ${Math.round(marge)} € par an (${Math.round(marge / 12)} € par mois), ou vos autres revenus d’activité doivent rester au-dessus de vos recettes meublées. En LMP : cotisations sociales d’indépendant au lieu des prélèvements sociaux, déficit imputable sur le revenu global, plus-value professionnelle à la revente (exonérée après 5 ans d’activité LMP si les recettes restent sous 90 000 €), exonération possible d’IFI. Effet net ici : ${res.dReste >= 0 ? '+' : '−'}${Math.round(Math.abs(res.dReste) / 12)} € par mois.`);
    else if (R0.lmp && R1.lmp) add('info', 'Déjà loueur meublé professionnel', 'Cet achat ne change pas votre statut LMP ; il augmente les recettes servant au calcul des cotisations.');
    else if (meuble && !R1.lmp) {
      const reste = Math.max(0, lim - rec1);
      add(rec1 > lim * 0.8 ? 'attention' : 'ok', 'Statut LMNP conservé', `Recettes meublées après achat : ${Math.round(rec1)} € par an. Marge avant le statut LMP : ${Math.round(reste)} € de loyers par an (${Math.round(reste / 12)} € par mois)${act > seuil && rec1 > seuil ? `. Vous restez LMNP parce que vos autres revenus d’activité (${Math.round(act)} €) dépassent vos recettes meublées : s’ils baissent (fin d’allocations, retraite, temps partiel), vous basculeriez en LMP` : ''}.`);
    }
    // plafonds du micro-BIC
    const pLD = plafondMicro(S, 'ld'), pTNC = plafondMicro(S, 'tnc');
    const recLD1 = R1.A.rec.ld + R1.A.rec.tc, recTNC1 = R1.A.rec.tnc;
    if (meuble && recLD1 + recTNC1 > pLD) add('attention', 'Micro-BIC impossible', `Recettes meublées supérieures à ${pLD} € : le régime réel s’impose (souvent plus favorable grâce aux amortissements).`);
    else if (b.type === 'meuble_tnc' && recTNC1 > pTNC) add('attention', 'Plafond du meublé de tourisme non classé dépassé', `Au-delà de ${pTNC} € de recettes, le micro-BIC n’est plus possible pour ce type de location : régime réel obligatoire. Le classement en meublé de tourisme relève le plafond à ${pLD} €.`);
  }
  // micro-foncier
  if (nu) {
    const n0 = R0.A.nuRec, n1 = R1.A.nuRec, p = CFG.foncier.microPlafond;
    if (n0 <= p && n1 > p) add('attention', 'Passage au régime réel du foncier', `Vos loyers nus passeraient à ${Math.round(n1)} € : au-delà de ${p} €, le micro-foncier n’est plus possible. Le réel permet de déduire intérêts, charges et travaux (déficit foncier imputable jusqu’à ${CFG.foncier.deficitPlafond} € par an sur le revenu global).`);
    else if (n0 > p) add('info', 'Déjà au régime réel du foncier', `Vos loyers nus dépassent déjà ${p} € : ceux de ce bien relèveront aussi du réel (intérêts, charges et travaux déductibles).`);
    else if (n1 <= p) add('ok', 'Micro-foncier toujours possible', `Loyers nus après achat : ${Math.round(n1)} € (plafond ${p} €, marge ${Math.round(p - n1)} €). Le réel peut rester plus avantageux avec un crédit : comparez dans l’onglet Immobilier.`);
  }
  // IFI
  const ifi0 = R0.ifi.net, ifi1 = R1.ifi.net, sI = CFG.ifi.seuil;
  if (!R0.ifi.assujetti && R1.ifi.assujetti) add('attention', 'Vous deviendriez redevable de l’IFI', `Votre patrimoine immobilier net taxable passerait à ${Math.round(ifi1)} €, au-dessus de ${sI} €. Le crédit restant dû est déductible : un apport plus faible (emprunt plus élevé) ou un bien détenu via une activité LMP peut réduire la base.`);
  else if (!R1.ifi.assujetti && ifi1 > sI * 0.8) add('info', 'Proche du seuil de l’IFI', `Patrimoine immobilier net taxable après achat : ${Math.round(ifi1)} €. Marge avant l’IFI : ${Math.round(sI - ifi1)} € (le remboursement du crédit et la hausse des prix la réduisent chaque année).`);
  // tranche marginale
  if (R1.IR.tmi > R0.IR.tmi) add('info', 'Changement de tranche d’imposition', `Les loyers vous font passer de la tranche à ${Math.round(R0.IR.tmi * 100)} % à celle de ${Math.round(R1.IR.tmi * 100)} % : le régime réel (amortissements en meublé, charges et intérêts en nu) limite cet effet.`);
  // trésorerie
  if (loc) add(cash >= 0 ? 'ok' : 'info', cash >= 0 ? 'Le bien s’autofinance' : 'Effort d’épargne mensuel', cash >= 0 ? `Après crédit, charges et impôts supplémentaires, il vous laisse ${Math.round(cash / 12)} € par mois.` : `Après crédit, charges et impôts supplémentaires, il vous coûte ${Math.round(-cash / 12)} € par mois, en échange de ${Math.round(cr.mensHA * 12 - Math.max(0, cr.interets - cr.assur * 12))} € de capital remboursé la première année (votre épargne).`);
  return res;
}
function pistesImmo(S, R0) {
  S = sansBiensInactifs(S);
  const base = R0 || simulate(S), net0 = base.apresImpots, P = S.opt.pistes || {};
  const hausse = num(P.hausseSaison) / 100, frais = num(P.fraisSaison) / 100;
  const pistes = [], vues = new Set([JSON.stringify([S.biens, S.opt])]);
  const copie = () => JSON.parse(JSON.stringify(S));
  const essai = (id, titre, modif, info) => {
    const S2 = copie(); const notes = modif(S2) || [];
    const sig = JSON.stringify([S2.biens, S2.opt]); if (vues.has(sig)) return null; vues.add(sig);   // même situation qu'une piste déjà étudiée
    let R2; try { R2 = simulate(S2); } catch (e) { return null; }
    if (!!R2.lmp !== !!base.lmp) notes.push(R2.lmp ? 'vous deviendriez loueur en meublé professionnel (LMP) : cotisations sociales des indépendants au lieu des prélèvements sociaux, déficit imputable sur le revenu global' : 'vous ne seriez plus loueur en meublé professionnel (LMP)');
    const p = Object.assign({ id, titre, gain: R2.apresImpots - net0, impots: R2.taxes.directs - base.taxes.directs, statut: R2.lmp ? 'LMP' : (R2.A.meuble.length ? 'LMNP' : ''), S: S2, notes: Array.from(new Set(notes)) }, info);
    pistes.push(p); return p;
  };
  const versMeuble = (b, type) => {
    const notes = [];
    if (!estMeuble(b.type) && !(num(b.valeurMobilier) > 0)) b.valeurMobilier = MOBILIER_DEFAUT;
    if (!(num(b.prix) > 0) && num(b.valeur) > 0) { b.prix = num(b.valeur); notes.push('prix d’achat non saisi : amortissement calculé sur le prix de vente estimé'); }
    b.type = type; return notes;
  };
  const nus = S.biens.filter(b => b.type === 'nu'), meubles = S.biens.filter(b => estMeuble(b.type));
  ANNEE_SIM = anneeSimulee(S);
  // 1. régimes imposés par l'utilisateur
  if (meubles.length && S.opt.regimeBic && S.opt.regimeBic !== 'auto') essai('regime-bic', 'Laisser le simulateur choisir le régime du meublé', s => { s.opt.regimeBic = 'auto'; }, { quoi: 'Le régime du meublé est imposé (' + (S.opt.regimeBic === 'micro' ? 'micro-BIC' : 'réel') + '). Le plus favorable entre micro-BIC et réel est retenu à la place.', contraintes: ['Le réel demande une comptabilité (expert-comptable, environ 400 à 800 € par an, en partie déductibles)'] });
  if (nus.length && S.opt.regimeFoncier && S.opt.regimeFoncier !== 'auto') essai('regime-foncier', 'Laisser le simulateur choisir le régime de la location nue', s => { s.opt.regimeFoncier = 'auto'; }, { quoi: 'Le régime foncier est imposé (' + (S.opt.regimeFoncier === 'micro' ? 'micro-foncier' : 'réel') + '). Le plus favorable est retenu à la place.', contraintes: ['L’option pour le réel engage pour 3 ans'] });
  // 2. location nue → meublée, bien par bien puis tous ensemble
  nus.forEach(b => essai('meuble-' + b.id, `Louer « ${b.nom || 'le bien'} » en meublé plutôt qu’en nu`, s => versMeuble(s.biens.find(x => x.id === b.id), 'meuble_ld'), { quoi: 'Loyer identique, mobilier de ' + eur(MOBILIER_DEFAUT) + ' si rien n’est saisi. Au réel, l’amortissement du logement et du mobilier réduit fortement l’impôt ; au micro-BIC, l’abattement est de 50 % au lieu de 30 %.', contraintes: CONTRAINTES.meuble, biens: [b.id] }));
  if (nus.length > 1) essai('meuble-tous', 'Louer tous les biens nus en meublé', s => [].concat.apply([], s.biens.filter(x => x.type === 'nu').map(x => versMeuble(x, 'meuble_ld'))), { quoi: 'Loyers identiques, mobilier de ' + eur(MOBILIER_DEFAUT) + ' par bien si rien n’est saisi, pour tous les biens loués nus. Attention au seuil de 23 000 € de recettes meublées (statut de loueur professionnel).', contraintes: CONTRAINTES.meuble, biens: nus.map(b => b.id) });
  // 3. meublé → nu
  meubles.forEach(b => essai('nu-' + b.id, `Louer « ${b.nom || 'le bien'} » en nu plutôt qu’en meublé`, s => { s.biens.find(x => x.id === b.id).type = 'nu'; }, { quoi: 'Même loyer, revenus fonciers (micro-foncier ou réel) au lieu des bénéfices du meublé.', contraintes: CONTRAINTES.nu, biens: [b.id] }));
  // 4. meublé de tourisme classé (si l'option est cochée)
  if (P.tourisme) S.biens.filter(b => b.type === 'nu' || b.type === 'meuble_ld' || b.type === 'meuble_tnc').forEach(b => essai('tourisme-' + b.id, `Louer « ${b.nom || 'le bien'} » en meublé de tourisme classé`, s => {
    const x = s.biens.find(y => y.id === b.id), notes = versMeuble(x, 'meuble_tc');
    const avant = num(x.loyers); x.loyers = Math.round(avant * (1 + hausse)); x.chargesCourantes = num(x.chargesCourantes) + Math.round(x.loyers * frais);
    return notes;
  }, { quoi: `Hypothèses : recettes ${hausse >= 0 ? '+' : '−'}${Math.round(Math.abs(hausse) * 100)} % par rapport au loyer actuel, frais en plus de ${Math.round(frais * 100)} % des recettes (plateformes, ménage, linge, conciergerie). Classé : plafond et abattement du micro-BIC comme en longue durée.`, contraintes: CONTRAINTES.tourisme, biens: [b.id] }));
  // 5. meilleure combinaison : la meilleure piste positive de chaque bien, et les régimes laissés au choix du simulateur
  const parBien = {};
  pistes.filter(p => p.gain > 0 && p.biens && p.biens.length === 1).forEach(p => { const k = p.biens[0]; if (!parBien[k] || p.gain > parBien[k].gain) parBien[k] = p; });
  const choix = Object.values(parBien), regs = pistes.filter(p => p.gain > 0 && !p.biens);
  if (choix.length + regs.length > 1) {
    const ids = choix.map(p => p.id).concat(regs.map(p => p.id));
    essai('combinaison', 'La meilleure piste de chaque bien, toutes ensemble', s => {
      const notes = [];
      regs.forEach(p => { if (p.id === 'regime-bic') s.opt.regimeBic = 'auto'; if (p.id === 'regime-foncier') s.opt.regimeFoncier = 'auto'; });
      choix.forEach(p => { const src = p.S.biens.find(x => x.id === p.biens[0]), i = s.biens.findIndex(x => x.id === p.biens[0]); if (i >= 0) s.biens[i] = JSON.parse(JSON.stringify(src)); });
      return notes;
    }, { quoi: 'Les pistes favorables ci-dessus appliquées ensemble : les seuils (statut LMP, plafonds) jouent sur l’ensemble des biens, le gain peut donc différer de leur somme.', contraintes: [], combine: ids });
  }
  ANNEE_SIM = anneeSimulee(S);
  pistes.sort((a, b) => b.gain - a.gain);
  return { net0, pistes, gagnantes: pistes.filter(p => p.gain >= 100), autres: pistes.filter(p => p.gain < 100) };
}

function nouveauBien(type, extra) {
  return Object.assign({
    id: uid('b'), nom: 'Nouveau bien', type: type || 'meuble_ld', valeur: 0, dette: 0, mensualite: 0, loyers: 0, tf: 0, teom: 0,
    chargesCourantes: 0, interets: 0, autresCharges: 0, travauxDeduc: 0, travauxEnergie: false, regimeSpecial: false,
    prix: 0, fraisAcq: 0, partTerrain: 15, dureeBati: 30, valeurMobilier: 0, dureeMobilier: 7, travaux: 0, dureeTravaux: 10,
    vlc: 0, tauxTF: 0, tauxEmprunt: 0,
    chargesPercues: 0, chargesRecup: 0, assurance: 0, assuranceBudget: false, loyerRP: 0,
    empruntCapital: 0, empruntDuree: 0, empruntMois: 1, empruntAnnee: 0, empruntAssurance: 0,
    detention: 'commun', part1: 50, th: 0, tauxTH: 0, majorationTH: 0,
    acqAnnee: '', acqMois: 1, regimePasse: '', travauxPV: 0, venteAnnee: '', venteMois: '', prixVente: '', fraisVente: 0, amortDeduits: '', residenceServices: false
  }, extra || {});
}
function nouveauRevenu(type, extra) {
  return Object.assign({ id: uid('r'), type: type || 'salaire', titulaire: 1, libelle: '', montant: 0, saisie: 'net', tauxCotis: 22, fraisReels: 0, netVerseMensuel: 0, tauxMicro: '', moisVersement: 12, moisDebut: 1, moisFin: 12, anDebut: '', anFin: '', place: false }, extra || {});
}
function nouvelleLigneBudget(cat, libelle, montant, periode) {
  return { id: uid('l'), cat, libelle, montant, periode: periode || 'mensuel' };
}
const ASSURANCES = [['rc', 'Responsabilité civile'], ['habitation', 'Assurance habitation'], ['auto', 'Assurance auto'], ['moto', 'Assurance moto'], ['bateau', 'Assurance bateau'],
  ['mutuelle', 'Mutuelle santé'], ['prevoyance', 'Prévoyance, décès, invalidité'], ['scolaire', 'Assurance scolaire'], ['voyage', 'Assistance et voyage'], ['animal', 'Assurance animaux'], ['autre', 'Autre assurance (à saisir)']];
const CATEGORIES = ['Logement', 'Énergie et communications', 'Alimentation', 'Transports', 'Santé et assurances', 'Enfants et éducation', 'Loisirs et abonnements', 'Épargne et projets', 'Autres'];

function etatVide() {
  return {
    foyer: { situation: 'couple', enfants: 0, enfantsAlt: 0, enfantsListe: [], naissance1: '', naissance2: '', parentIsole: false, partsExtra: 0, partsManuel: '', prenom1: '', prenom2: '', annee: '' },
    transmission: { petitsEnfants: [], donations: [], projet: { donateur: 'les2', benef: [], nature: 'argent', montant: '', bienId: '', part: 100, logement: false, horizon: 20 }, avApres70: { 1: '', 2: '' } },
    revenus: [], biens: [],
    opt: {
      pistes: { tourisme: false, hausseSaison: 30, fraisSaison: 20 },
      projection: { revenus: 1.5, loyers: 1.5, depenses: 1.5, valeurs: 1 },
      achat: { type: 'meuble_ld', prix: '', notaire: 7.5, apport: '', taux: 3.5, duree: 20, assurance: '', loyer: '', charges: '', tf: '', mobilier: '' },
      lmpDepuis: '', regimeFoncier: 'auto', regimeBic: 'auto', plafondMicroAnnee: '2026', depassement2ans: false, changementAuto: true, statutMeuble: 'LMNP',
      tauxCS: 30, cotMin: 1300, ardAnt: 0, defFoncierAnt: 0, defBicAnt: 0, csgCroisiere: false, ifiLmpExo: true,
      partageIR: 'marginal', vueImmo: 'les2'
    },
    autres: { dividendes: 0, interets: 0, optionCapital: 'auto', nonImposablesMensuel: 0, per: 0, perPlafond: 0, pensionAlim: 0, reductions: 0, credits: 0, capitalTitulaire: 'commun' },
    ifi: { autresActifs: 0, autresDettes: 0 },
    patrimoine: { actifs: [], dettes: [] },
    banque: { comptes: [], etf: [] },
    epargne: { contrats: [] },
    art: { oeuvres: [] },
    or: { adj: 0, cours: { eurG: 0, usdOz: 0, fx: 0, date: '' }, pieces: [] },
    budget: { tresorerie: 0, lignes: [], mensu: { tauxPAS: '', acomptes: 'mensuel', tf: 'octobre', ir: 'mensuel', ps: 'annuel', ifi: 'annuel', cehr: 'annuel', cotis: 'mensuel', annuels: 'septembre' } }
  };
}

function budgetExemple() {
  return [
    nouvelleLigneBudget('Logement', 'Loyer ou crédit de la résidence principale', 1400),
    nouvelleLigneBudget('Énergie et communications', 'Électricité, eau, internet, téléphone', 260),
    nouvelleLigneBudget('Alimentation', 'Courses et restaurants', 850),
    nouvelleLigneBudget('Transports', 'Carburant, transports, entretien', 450),
    nouvelleLigneBudget('Santé et assurances', 'Mutuelle et assurances', 320),
    nouvelleLigneBudget('Enfants et éducation', 'Garde, scolarité, activités', 300),
    nouvelleLigneBudget('Loisirs et abonnements', 'Loisirs, abonnements, vacances', 500),
    nouvelleLigneBudget('Autres', 'Dépenses diverses', 200)
  ];
}

function budgetSobre() {
  return [
    nouvelleLigneBudget('Logement', 'Loyer ou crédit de la résidence principale', 750),
    nouvelleLigneBudget('Énergie et communications', 'Électricité, eau, internet, téléphone', 150),
    nouvelleLigneBudget('Alimentation', 'Courses et restaurants', 400),
    nouvelleLigneBudget('Transports', 'Transports et entretien', 250),
    nouvelleLigneBudget('Santé et assurances', 'Mutuelle et assurances', 100),
    nouvelleLigneBudget('Loisirs et abonnements', 'Loisirs et abonnements', 250)
  ];
}

const PRESETS = {
  seuil: {
    label: 'Couple, LMNP sous le seuil',
    build() {
      const S = etatVide();
      S.foyer = { situation: 'couple', enfants: 1, enfantsAlt: 0, enfantsListe: [{ id: 'enf-lea', prenom: 'Léa', naissance: 2015, rattache: 'plein', handicap: false }], naissance1: 1976, naissance2: 1978, parentIsole: false, partsExtra: 0, partsManuel: '' };
      S.revenus = [
        nouveauRevenu('salaire', { titulaire: 1, libelle: 'Salaire 1', montant: 52000, saisie: 'imposable' }),
        nouveauRevenu('salaire', { titulaire: 2, libelle: 'Salaire 2', montant: 28000, saisie: 'imposable' })
      ];
      S.biens = [nouveauBien('meuble_ld', { nom: 'Appartement meublé', valeur: 240000, dette: 120000, mensualite: 650, loyers: 36000, chargesCourantes: 4200, interets: 3600, prix: 240000, fraisAcq: 18000, valeurMobilier: 12000 })];
      S.budget.lignes = budgetExemple();
      return S;
    }
  },
  bascule: {
    label: 'Bascule en LMP',
    build() {
      const S = etatVide();
      S.foyer.situation = 'celibataire';
      S.revenus = [nouveauRevenu('salaire', { libelle: 'Salaire', montant: 22000, saisie: 'imposable' })];
      S.biens = [nouveauBien('meuble_ld', { nom: 'Appartement meublé', valeur: 160000, dette: 90000, mensualite: 520, loyers: 30000, chargesCourantes: 3600, interets: 4200, prix: 160000, fraisAcq: 18000, valeurMobilier: 8000, travaux: 5000, dureeTravaux: 10 })];
      S.budget.lignes = budgetSobre();
      return S;
    }
  },
  installe: {
    label: 'LMP installé',
    build() {
      const S = etatVide();
      S.opt.lmpDepuis = 2018;
      S.foyer.situation = 'couple';
      S.revenus = [
        nouveauRevenu('salaire', { titulaire: 1, libelle: 'Salaire 1', montant: 24000, saisie: 'imposable' }),
        nouveauRevenu('salaire', { titulaire: 2, libelle: 'Salaire 2', montant: 18000, saisie: 'imposable' })
      ];
      S.biens = [nouveauBien('meuble_ld', { nom: 'Résidence meublée', valeur: 320000, dette: 180000, mensualite: 900, loyers: 60000, chargesCourantes: 7800, interets: 8200, prix: 320000, fraisAcq: 18000, valeurMobilier: 18000, travaux: 12000, dureeTravaux: 10 })];
      S.budget.lignes = budgetExemple();
      return S;
    }
  },
  salarie: {
    label: 'Salarié seul, sans bien',
    build() {
      const S = etatVide();
      S.foyer.situation = 'celibataire';
      S.revenus = [nouveauRevenu('salaire', { libelle: 'Salaire', montant: 38000, saisie: 'net' })];
      S.budget.lignes = budgetSobre();
      return S;
    }
  },
  famille: {
    label: 'Famille, foncier et résidence principale',
    build() {
      const S = etatVide();
      S.foyer = { situation: 'couple', enfants: 2, enfantsAlt: 0, enfantsListe: [{ id: 'enf-hugo', prenom: 'Hugo', naissance: 2006, rattache: 'plein', handicap: false }, { id: 'enf-jade', prenom: 'Jade', naissance: 2011, rattache: 'plein', handicap: false }], naissance1: 1968, naissance2: 1970, parentIsole: false, partsExtra: 0, partsManuel: '' };
      S.revenus = [
        nouveauRevenu('salaire', { titulaire: 1, libelle: 'Salaire 1', montant: 62000, saisie: 'net' }),
        nouveauRevenu('salaire', { titulaire: 2, libelle: 'Salaire 2', montant: 41000, saisie: 'net' })
      ];
      S.biens = [
        nouveauBien('rp', { nom: 'Résidence principale', valeur: 520000, dette: 260000, mensualite: 1650, tf: 1900 }),
        nouveauBien('nu', { nom: 'T3 en location nue', valeur: 210000, dette: 110000, mensualite: 780, loyers: 13200, tf: 1250, chargesCourantes: 1500, interets: 3100 }),
        nouveauBien('nu', { nom: 'Studio en location nue', valeur: 95000, dette: 0, loyers: 5400, tf: 640, chargesCourantes: 700 })
      ];
      S.autres.dividendes = 1800; S.autres.interets = 900; S.autres.nonImposablesMensuel = 131;
      S.budget.lignes = budgetExemple().slice(1);
      return S;
    }
  },
  vide: { label: 'Formulaire vide', build() { const S = etatVide(); S.budget.lignes = []; return S; } }
};

function etatDefaut() { return etatVide(); }

/* Export pour les tests (Node) */
/* --------------------------------------------------------------------------
   Suivi des paramètres avec OpenFisca (modèle public de la législation française)
   Comparaison seulement : une valeur d'OpenFisca n'est appliquée qu'après accord
   de l'utilisateur (surcharges enregistrées avec les profils), et réversible.
   -------------------------------------------------------------------------- */
const CFG_ORIGINE = structuredClone(CFG);
const OF_API = 'https://api.fr.openfisca.org/latest/parameter/';
const OF_IR = 'impot_revenu.', OF_QF = 'impot_revenu.calcul_impot_revenu.plaf_qf.', OF_DED = 'impot_revenu.calcul_revenus_imposables.deductions.';
const OF_RV = 'impot_revenu.calcul_revenus_imposables.rvcm.', OF_IFI = 'taxation_capital.impot_fortune_immobiliere_ifi_partir_2018.', OF_PS = 'taxation_capital.prelevements_sociaux.';
const OF_CRDS = 'prelevements_sociaux.contributions_sociales.crds';
// an : « revenus » = valeur des revenus de l'année CFG.millesime.revenus ; « bareme » = valeur en vigueur au 1er janvier de CFG.millesime.bareme
const SUIVI_OF = [
  { cle: 'ir.tranches', lib: 'Barème de l’impôt sur le revenu (tranches et taux)', ids: [OF_IR + 'bareme_ir_depuis_1945.bareme'], an: 'revenus', type: 'bareme' },
  { cle: 'ir.decote.forfait.1', lib: 'Décote : montant pour une personne seule', ids: [OF_QF + 'decote.seuil_celib'], an: 'revenus', type: 'eur' },
  { cle: 'ir.decote.forfait.2', lib: 'Décote : montant pour un couple', ids: [OF_QF + 'decote.seuil_couple'], an: 'revenus', type: 'eur' },
  { cle: 'ir.decote.taux', lib: 'Décote : taux', ids: [OF_QF + 'decote.taux'], an: 'revenus', type: 'taux' },
  { cle: 'ir.plafondDemiPart', lib: 'Quotient familial : plafond par demi-part', ids: [OF_QF + 'plafond_avantages_procures_par_demi_part.general'], an: 'revenus', type: 'eur' },
  { cle: 'ir.plafondParentIsole', lib: 'Quotient familial : plafond de la demi-part de parent isolé', ids: [OF_QF + 'plafond_avantages_procures_par_demi_part.celib_enf'], an: 'revenus', type: 'eur' },
  { cle: 'salaires.taux', lib: 'Salaires : taux de l’abattement de 10 %', ids: [OF_DED + 'abatpro.taux'], an: 'revenus', type: 'taux' },
  { cle: 'salaires.min', lib: 'Salaires : abattement de 10 %, minimum', ids: [OF_DED + 'abatpro.min'], an: 'revenus', type: 'eur' },
  { cle: 'salaires.max', lib: 'Salaires : abattement de 10 %, maximum', ids: [OF_DED + 'abatpro.max'], an: 'revenus', type: 'eur' },
  { cle: 'pensions.min', lib: 'Pensions : abattement de 10 %, minimum', ids: [OF_DED + 'abatpen.min'], an: 'revenus', type: 'eur' },
  { cle: 'pensions.maxFoyer', lib: 'Pensions : abattement de 10 %, maximum par foyer', ids: [OF_DED + 'abatpen.max'], an: 'revenus', type: 'eur' },
  { cle: 'foncier.microPlafond', lib: 'Micro-foncier : plafond de loyers', ids: [OF_IR + 'calcul_revenus_imposables.rpns.micro.microfoncier.plafond_recettes'], an: 'revenus', type: 'eur' },
  { cle: 'foncier.microAbattement', lib: 'Micro-foncier : abattement', ids: [OF_IR + 'calcul_revenus_imposables.rpns.micro.microfoncier.taux'], an: 'revenus', type: 'taux' },
  { cle: 'meuble.ld.plafond.{revenus}', lib: 'Micro-BIC meublé longue durée : plafond de recettes', ids: [OF_IR + 'calcul_revenus_imposables.rpns.micro.microentreprise.regime_micro_bic.services.plafond'], an: 'revenus', type: 'eur' },
  { cle: 'capital.pfuIR', lib: 'Prélèvement forfaitaire unique : part impôt sur le revenu', ids: ['taxation_capital.prelevement_forfaitaire.partir_2018.taux_prelevement_forfaitaire_rev_capital_eligibles_pfu_interets_dividendes_etc'], an: 'bareme', type: 'taux' },
  { cle: 'capital.abattementDividendes', lib: 'Dividendes au barème : abattement', ids: [OF_RV + 'revenus_capitaux_mobiliers_dividendes.taux_abattement'], an: 'revenus', type: 'taux' },
  { cle: 'ps.capital', lib: 'Prélèvements sociaux sur les revenus du capital (CSG + solidarité + CRDS)', ids: [OF_PS + 'csg.taux_global.produits_de_placement', OF_PS + 'prelevements_solidarite.produits_de_placement', OF_CRDS], an: 'bareme', type: 'taux', somme: 1 },
  { cle: 'placements.psAssuranceVie', lib: 'Prélèvements sociaux sur l’assurance-vie et l’épargne logement', ids: [OF_PS + 'csg.taux_global.produits_de_placement_alleges', OF_PS + 'prelevements_solidarite.produits_de_placement', OF_CRDS], an: 'bareme', type: 'taux', somme: 1 },
  { cle: 'placements.av.abattement.1', lib: 'Assurance-vie de plus de 8 ans : abattement d’une personne seule', ids: [OF_RV + 'produits_assurances_vies_assimiles.abattement_celib'], an: 'revenus', type: 'eur' },
  { cle: 'placements.av.abattement.2', lib: 'Assurance-vie de plus de 8 ans : abattement d’un couple', ids: [OF_RV + 'produits_assurances_vies_assimiles.abattement_couple'], an: 'revenus', type: 'eur' },
  { cle: 'placements.av.tauxApres', lib: 'Assurance-vie de plus de 8 ans : taux d’impôt après abattement', ids: ['taxation_capital.prelevement_forfaitaire.partir_2018.taux_prelevement_produits_assurance_vie_non_eligibles_prelevement_forfaitaire_unique'], an: 'bareme', type: 'taux' },
  { cle: 'cehr.celibataire', lib: 'Contribution sur les hauts revenus : personne seule', ids: [OF_IR + 'contributions_exceptionnelles.contribution_exceptionnelle_hauts_revenus.celibataire_ou_assimile'], an: 'revenus', type: 'cehr' },
  { cle: 'cehr.couple', lib: 'Contribution sur les hauts revenus : couple', ids: [OF_IR + 'contributions_exceptionnelles.contribution_exceptionnelle_hauts_revenus.maries_ou_pacses'], an: 'revenus', type: 'cehr' },
  { cle: 'ifi.tranches', lib: 'Barème de l’IFI', ids: [OF_IFI + 'bareme'], an: 'bareme', type: 'bareme' },
  { cle: 'ifi.decote.plafond', lib: 'IFI : patrimoine jusqu’auquel la décote s’applique', ids: [OF_IFI + 'decote.borne_superieure_decote'], an: 'bareme', type: 'eur' },
  { cle: 'ifi.decote.forfait', lib: 'IFI : montant de la décote', ids: [OF_IFI + 'decote.parametre_calcul_decote'], an: 'bareme', type: 'eur' },
  { cle: 'ifi.decote.taux', lib: 'IFI : taux de la décote', ids: [OF_IFI + 'decote.taux_decote'], an: 'bareme', type: 'taux' },
  { cle: 'ifi.abattementResidencePrincipale', lib: 'IFI : abattement sur la résidence principale', ids: [OF_IFI + 'reduc_exo.abattement_residence_principale'], an: 'bareme', type: 'taux' }
];
const ofIds = () => [...new Set(SUIVI_OF.flatMap(p => p.ids))];
const cheminOF = (p, cfg) => p.cle.replace('{revenus}', (cfg || CFG).millesime.revenus).split('.');
function lireChemin(obj, ch) { return ch.reduce((o, k) => (o == null ? undefined : o[k]), obj); }
function ecrireChemin(obj, ch, v) { const o = lireChemin(obj, ch.slice(0, -1)); if (o) o[ch[ch.length - 1]] = v; }
// forme commune, enregistrable en JSON : nombre, ou barème [[seuil, taux], …] commençant à 0
function versForme(p, v) {
  if (p.type === 'bareme') { let s = 0; return v.map(t => { const r = [s, t.taux]; s = t.jusqua; return r; }); }
  if (p.type === 'cehr') return [[0, 0]].concat(v.map(t => [t.de, t.taux]));
  return v;
}
function depuisForme(p, v) {
  if (p.type === 'bareme') return v.map((x, i) => ({ jusqua: i + 1 < v.length ? v[i + 1][0] : Infinity, taux: x[1] }));
  if (p.type === 'cehr') { const t = v.filter(x => x[1] > 0); return t.map((x, i) => ({ de: x[0], a: i + 1 < t.length ? t[i + 1][0] : Infinity, taux: x[1] })); }
  return v;
}
const valeurParametre = (p, cfg) => versForme(p, lireChemin(cfg || CFG, cheminOF(p, cfg)));
function egalForme(a, b) {
  if (Array.isArray(a) || Array.isArray(b)) return Array.isArray(a) && Array.isArray(b) && a.length === b.length && a.every((x, i) => egalForme(x, b[i]));
  return typeof a === 'number' && typeof b === 'number' && Math.abs(a - b) <= 1e-7 * Math.max(1, Math.abs(a));
}
// série d'OpenFisca → [{ date, v }] ; un barème devient [[seuil, taux], …]
function serieOF(d) {
  if (!d) return null;
  const src = d.values || d.brackets; if (!src) return null;
  return Object.keys(src).sort().map(date => {
    let v = src[date];
    if (v && typeof v === 'object') { v = Object.keys(v).map(k => [Number(k), v[k]]).sort((a, b) => a[0] - b[0]); if (v.length && v[0][0] > 0) v.unshift([0, 0]); }
    return { date, v: v == null ? null : v };
  });
}
// ne garde que les valeurs récentes d'une réponse d'OpenFisca (la dernière avant « depuis » et les suivantes)
function abregerOF(d, depuis) {
  const src = d && (d.values || d.brackets); if (!src) return null;
  const dates = Object.keys(src).sort(), i = Math.max(0, dates.filter(x => x < depuis).length - 1), garde = {};
  dates.slice(i).forEach(x => { garde[x] = src[x]; });
  return d.values ? { values: garde } : { brackets: garde };
}
function lireOF(p, donnees) {
  const an = p.an === 'bareme' ? CFG.millesime.bareme : CFG.millesime.revenus, ref = an + '-01-01';
  let date = '', val = null, nouv = null, dateNouv = '';
  for (const id of p.ids) {
    const se = serieOF(donnees && donnees[id]); if (!se || !se.length) return { an, indispo: true };
    const av = se.filter(x => x.date <= ref).pop(), ap = se.filter(x => x.date > ref).pop();
    if (!av || av.v == null) return { an, indispo: true };
    if (av.date > date) date = av.date;
    const vNouv = ap && ap.v != null ? ap.v : av.v;
    if (ap && ap.v != null && ap.date > dateNouv) dateNouv = ap.date;
    if (p.somme) { val = (val || 0) + av.v; nouv = (nouv || 0) + vNouv; } else { val = av.v; nouv = vNouv; }
  }
  if (p.somme) { val = Math.round(val * 1e6) / 1e6; nouv = Math.round(nouv * 1e6) / 1e6; }
  return { an, ref, val, date, nouv: dateNouv ? nouv : null, dateNouv };
}
/* statut : ok (identique), ecart (OpenFisca diffère pour la même année), nouveau (valeur plus récente annoncée),
   ancien (OpenFisca n'a pas encore la valeur de l'année : rien à signaler), indispo (paramètre non reçu) */
function comparerOF(donnees, surcharges) {
  surcharges = surcharges || {};
  return SUIVI_OF.map(p => {
    const actuel = valeurParametre(p), origine = valeurParametre(p, CFG_ORIGINE), o = lireOF(p, donnees);
    const r = { cle: p.cle, lib: p.lib, type: p.type, an: o.an, actuel, origine, applique: !!surcharges[p.cle], statut: 'indispo', of: null, date: '' };
    if (o.indispo) return r;
    if (o.nouv != null && !egalForme(o.nouv, actuel)) return Object.assign(r, { statut: 'nouveau', of: o.nouv, date: o.dateNouv, ofAnnee: o.val });
    if (egalForme(o.val, actuel) || (o.nouv != null && egalForme(o.nouv, actuel))) return Object.assign(r, { statut: 'ok', of: o.val, date: o.date });
    return Object.assign(r, { statut: o.date >= o.ref ? 'ecart' : 'ancien', of: o.val, date: o.date });
  });
}
// remet les paramètres suivis à leur valeur d'origine, puis applique les valeurs acceptées par l'utilisateur
function appliquerParametres(surcharges) {
  surcharges = surcharges || {};
  SUIVI_OF.forEach(p => ecrireChemin(CFG, cheminOF(p), structuredClone(lireChemin(CFG_ORIGINE, cheminOF(p, CFG_ORIGINE)))));
  const faits = [];
  SUIVI_OF.forEach(p => {
    const s = surcharges[p.cle]; if (!s || s.valeur == null) return;
    const v = s.valeur, ok = p.type === 'bareme' || p.type === 'cehr' ? Array.isArray(v) && v.every(x => Array.isArray(x) && x.length === 2 && x.every(Number.isFinite)) : Number.isFinite(v);
    if (ok) { ecrireChemin(CFG, cheminOF(p), depuisForme(p, v)); faits.push(p.cle); }
  });
  // valeurs qui en découlent : seuils de la décote, plafond du quart de part
  const d = CFG.ir.decote, d0 = CFG_ORIGINE.ir.decote;
  [1, 2].forEach(k => { d.seuil[k] = (d.forfait[k] === d0.forfait[k] && d.taux === d0.taux) ? d0.seuil[k] : Math.round(d.forfait[k] / d.taux); });
  CFG.ir.plafondQuart = CFG.ir.plafondDemiPart === CFG_ORIGINE.ir.plafondDemiPart ? CFG_ORIGINE.ir.plafondQuart : Math.round(CFG.ir.plafondDemiPart / 2);
  return faits;
}


/* ---------- Foyer partagé : fusion de deux versions modifiées en même temps ----------
   base = dernière version commune, local = celle de cet appareil, distant = celle reçue.
   Chaque côté garde ses changements ; les listes à fiches (revenus, biens, comptes…) sont fusionnées fiche par fiche (id) ;
   ajouts et suppressions des deux côtés conservés ; si les deux ont changé la même valeur, celle de cet appareil l'emporte. */
function fusionner3(base, local, distant) {
  const J = x => JSON.stringify(x), eg = (a, b) => J(a) === J(b), cl = x => x === undefined ? undefined : JSON.parse(J(x));
  const obj = x => x && typeof x === 'object' && !Array.isArray(x);
  const fiches = x => Array.isArray(x) && x.length > 0 && x.every(e => obj(e) && e.id != null);
  if (eg(local, distant)) return cl(local);
  if (eg(local, base)) return cl(distant);
  if (eg(distant, base)) return cl(local);
  if (obj(local) && obj(distant)) {
    const b = obj(base) ? base : {}, out = {};
    const cles = [...new Set([...Object.keys(distant), ...Object.keys(local)])];
    for (const k of cles) {
      const inL = k in local, inR = k in distant, inB = k in b;
      if (inL && inR) out[k] = fusionner3(b[k], local[k], distant[k]);
      else if (inL) { if (!(inB && eg(local[k], b[k]))) out[k] = cl(local[k]); }      // absent à distance : supprimé là-bas si inchangé ici
      else if (!(inB && eg(distant[k], b[k]))) out[k] = cl(distant[k]);
    }
    return out;
  }
  if ((fiches(local) || local && local.length === 0) && (fiches(distant) || distant && distant.length === 0) && Array.isArray(local) && Array.isArray(distant)) {
    const bm = new Map((Array.isArray(base) ? base : []).filter(obj).map(e => [String(e.id), e]));
    const lm = new Map(local.map(e => [String(e.id), e])), rm = new Map(distant.map(e => [String(e.id), e]));
    const out = [];
    const ordre = [...distant.map(e => String(e.id)), ...local.map(e => String(e.id)).filter(id => !rm.has(id))];
    for (const id of ordre) {
      const l = lm.get(id), r = rm.get(id), bb = bm.get(id);
      if (l && r) out.push(fusionner3(bb, l, r));
      else if (l) { if (!(bb && eg(l, bb))) out.push(cl(l)); }                 // supprimée à distance, inchangée ici : on la retire
      else if (!(bb && eg(r, bb))) out.push(cl(r));                            // supprimée ici, inchangée à distance : on la retire
    }
    return out;
  }
  return cl(local);
}
if (typeof module !== 'undefined' && module.exports) {
  module.exports = { fusionner3, calcTransmission, partUsufruit, baremeTr, bienAchat, simulerAchat, projection, lireReleveBancaire, rapprocherComptes, lireMontantFr, pistesImmo, MOBILIER_DEFAUT, anneeSimulee, calcPlusValue, calcPlusValues, abattementsDetention, surtaxePV, anneesDetention, periodeRevenu, abregerOF, SUIVI_OF, CFG_ORIGINE, OF_API, ofIds, serieOF, comparerOF, appliquerParametres, valeurParametre, egalForme, calcPlacements, calcPersonnes, partBien, partTitulaire, repartir, nomDeclarant, PARTAGES_IR, VUES_IMMO, DETENTIONS, statutRetenu, syntheseBascule, modesImpots, infoCredit, deriveSalaire, CFG, PARAMS, simulate, impotFoyer, partsFoyer, calcIFIMontant, calcCEHR, calcActivite, biensAgg, PRESETS, etatVide, calcPatrimoine, calcBanque, calcOr, calcArt, calcEpargne, nouveauContrat, nouvelleOeuvre, nouvelOr, orPreset, OR_PRESETS, nouveauCompte, nouvelETF, nouvelActif, nouvelleDette, nouveauBien, nouveauRevenu, courbeMeuble, scenFoncier, fmtNum, eur, pct };
}

/* ==========================================================================
   13. Interface
   ========================================================================== */
if (typeof document !== 'undefined') (function () {
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  let S = etatDefaut();
  let R = null;
  const ui = { tab: 'synthese', openBiens: {}, editLignes: {}, editRevenus: {}, editSec: {}, openDetails: {}, focusId: null, modes: {} };

  /* ---------- Génération des champs ---------- */
  function sid(s) { return String(s).replace(/[^a-zA-Z0-9]+/g, '-'); }
  function fld(d, val, bind, id) {
    const dual = !!d.dual && (d.t || 'num') === 'num';
    if (dual && !ui.modes[id]) ui.modes[id] = d.defMode || 'mois';                   // saisie « par mois » par défaut
    const mode = dual ? (ui.modes[id] || 'mois') : 'an', nm = d.nm || 12;     // nm : nombre de mois versés dans l'année
    if (dual && mode === 'mois' && val !== '' && val !== undefined && val !== null) val = Math.round(num(val) / nm * 100) / 100;
    const dat = ` ${bind} data-t="${d.t || 'num'}"${d.rs ? ' data-rs="1"' : ''}${d.empty ? ' data-e="1"' : ''}${dual ? ' data-dual="1"' + (nm !== 12 ? ` data-nm="${nm}"` : '') : ''}`;
    const perSel = dual ? `<select class="per" data-modefor="${id}" aria-label="Périodicité du montant">${[['an', 'par an'], ['mois', 'par mois']].map(o => `<option value="${o[0]}"${mode === o[0] ? ' selected' : ''}>${o[1]}</option>`).join('')}</select>` : '';
    const help = d.help ? `<small id="${id}-h">${d.help}</small>` : '';
    const desc = d.help ? ` aria-describedby="${id}-h"` : '';
    if (d.t === 'chk') {
      return `<div class="fld chk"><label for="${id}"><input type="checkbox" id="${id}"${dat}${val ? ' checked' : ''}${desc}> <span>${d.label}</span></label>${help}</div>`;
    }
    let ctl;
    if (d.t === 'sel') {
      ctl = `<select id="${id}"${dat}${desc}>${d.opts.map(o => `<option value="${esc(o[0])}"${String(val) === String(o[0]) ? ' selected' : ''}>${esc(o[1])}</option>`).join('')}</select>`;
    } else if (d.t === 'txt') {
      ctl = `<input type="text" id="${id}"${dat} value="${esc(val)}"${desc}>`;
    } else {
      const v = val === '' || val === undefined || val === null ? '' : val;
      ctl = `<input type="number" id="${id}" inputmode="decimal"${dat} step="${d.step || 'any'}"${d.min !== undefined ? ` min="${d.min}"` : ''}${d.max !== undefined ? ` max="${d.max}"` : ''} value="${esc(v)}"${d.ph ? ` placeholder="${esc(d.ph)}"` : ''}${desc}>`;
    }
    return `<div class="fld${dual ? ' wide' : ''}"><label for="${id}">${d.label}</label><div class="inp">${ctl}${d.u ? `<span class="u">${d.u}</span>` : ''}${perSel}</div>${help}</div>`;
  }
  const gp = (path, d) => {
    const v = path.split('.').reduce((o, k) => o[k], S);
    return fld(d, v, `data-p="${path}"`, 'f-' + sid(path));
  };
  const gl = (list, item, d) => fld(d, item[d.k], `data-l="${list}" data-id="${item.id}" data-k="${d.k}"`, `f-${item.id}-${d.k}`);

  /* ---------- Panneau de saisie ---------- */
  const OPT_SIT = [['couple', 'Couple marié ou pacsé (imposition commune)'], ['celibataire', 'Célibataire, divorcé, séparé ou veuf']];
  const couple = () => S.foyer.situation === 'couple';
  const nomT = t => nomDeclarant(S, t);
  const optsTitulaire = () => [['1', nomT(1)], ['2', nomT(2)]];
  const optsDetention = () => [['1', nomT(1) + ' uniquement'], ['2', nomT(2) + ' uniquement'], ['commun', 'Les deux, à parts égales'], ['autre', 'Autre répartition (en %)']];
  const optsTit3 = () => [['1', nomT(1)], ['2', nomT(2)], ['commun', 'Les deux, à parts égales']];
  const champTit = g => couple() ? g('titulaire', 'Titulaire', { t: 'sel', opts: optsTit3(), help: 'Ses revenus et leurs impôts sont attribués à cette personne.' }) : '';
  const libTit = x => !couple() ? '' : x.titulaire === '1' ? nomT(1) : x.titulaire === '2' ? nomT(2) : 'commun';
  function libDetention(b) {
    if (!couple()) return '';
    if (b.type === 'rp' && b.occupation === 'locataire') return '';
    const p1 = partBien(S, b, 1);
    if (p1 >= 1) return 'à ' + nomT(1);
    if (p1 <= 0) return 'à ' + nomT(2);
    if (Math.abs(p1 - 0.5) < 1e-9) return 'aux deux, 50 / 50';
    return fmtNum(p1 * 100, 0) + ' % ' + nomT(1) + ', ' + fmtNum(100 - p1 * 100, 0) + ' % ' + nomT(2);
  }
  /* ---------- Enfants, petits-enfants et donations (transmission) ---------- */
  const nid = p => p + Date.now().toString(36) + Math.floor(Math.random() * 46656).toString(36);   // identifiant unique même d'une session à l'autre
  const RATTACHE = [['plein', 'À charge (compte dans les parts)'], ['alterne', 'En garde alternée'], ['non', 'Non rattaché (majeur indépendant)']];
  const NATURES_DON = [['classique', 'Donation (bien ou argent) avec abattement'], ['argent', 'Don familial d’argent (31 865 €, art. 790 G)'], ['logement', 'Don pour un logement neuf ou des travaux (art. 790 A bis)']];
  function syncEnfants() {
    const L = S.foyer.enfantsListe || [];
    S.foyer.enfants = L.filter(e => (e.rattache || 'plein') === 'plein').length;
    S.foyer.enfantsAlt = L.filter(e => e.rattache === 'alterne').length;
    const h = document.querySelector('[data-sec-card="foyer"] .bc-head'); if (h) h.innerHTML = teteSection('foyer');
  }
  function enfantCard(e) {
    const g = (k, label, extra) => gl('enfants', e, Object.assign({ k, label }, extra)), Y = anneeSimulee(S), age = num(e.naissance) ? Y - num(e.naissance) : null;
    return `<div class="bcard mini" style="--kc:var(--k-res)"><div class="grid2">${g('prenom', 'Prénom', { t: 'txt' })}${g('naissance', 'Année de naissance', { step: 1, min: 1900, max: Y, empty: 1, ph: 'ex. 2012', help: age !== null ? age + ' ans en ' + Y : '' })}${g('rattache', 'Foyer fiscal', { t: 'sel', opts: RATTACHE, rs: 1 })}${g('handicap', 'En situation de handicap (abattement supplémentaire)', { t: 'chk' })}</div>
      <div class="bc-actions"><button type="button" class="btn small ghost" data-act="rm" data-l="enfants" data-id="${e.id}" aria-label="Supprimer cet enfant">Supprimer</button></div></div>`;
  }
  function petitEnfantCard(e) {
    const g = (k, label, extra) => gl('pEnfants', e, Object.assign({ k, label }, extra)), Y = anneeSimulee(S);
    const parents = (S.foyer.enfantsListe || []).map((x, i) => [x.id, String(x.prenom || '').trim() || 'Enfant ' + (i + 1)]);
    return `<div class="bcard mini" style="--kc:var(--k-epa)"><div class="grid2">${g('prenom', 'Prénom', { t: 'txt' })}${g('naissance', 'Année de naissance', { step: 1, min: 1900, max: Y, empty: 1, ph: 'ex. 2020' })}${parents.length ? g('parent', 'Enfant de', { t: 'sel', opts: [['', '—']].concat(parents) }) : ''}${g('handicap', 'En situation de handicap', { t: 'chk' })}</div>
      <div class="bc-actions"><button type="button" class="btn small ghost" data-act="rm" data-l="pEnfants" data-id="${e.id}" aria-label="Supprimer ce petit-enfant">Supprimer</button></div></div>`;
  }
  function optsBenef() {
    const enf = (S.foyer.enfantsListe || []).map((x, i) => [x.id, (String(x.prenom || '').trim() || 'Enfant ' + (i + 1)) + ' (enfant)']);
    const pe = ((S.transmission && S.transmission.petitsEnfants) || []).map((x, i) => [x.id, (String(x.prenom || '').trim() || 'Petit-enfant ' + (i + 1)) + ' (petit-enfant)']);
    return [['', '— choisir —']].concat(enf, pe, couple() ? [['conjoint', 'Le conjoint']] : []);
  }
  function donationCard(d) {
    const g = (k, label, extra) => gl('dons', d, Object.assign({ k, label }, extra)), Y = anneeSimulee(S);
    return `<div class="bcard mini" style="--kc:var(--k-pat)"><div class="grid2">${couple() ? g('donateur', 'Donateur', { t: 'sel', opts: optsTitulaire() }) : ''}${g('beneficiaire', 'Bénéficiaire', { t: 'sel', opts: optsBenef() })}${g('annee', 'Année', { step: 1, min: Y - 30, max: Y, empty: 1, ph: String(Y - 3) })}${g('montant', 'Valeur déclarée', { u: '€', step: 1000, min: 0, help: 'Pour une nue-propriété : la valeur taxée (après démembrement).' })}${g('nature', 'Nature', { t: 'sel', opts: NATURES_DON })}</div>
      <div class="bc-actions"><button type="button" class="btn small ghost" data-act="rm" data-l="dons" data-id="${d.id}" aria-label="Supprimer cette donation">Supprimer</button></div></div>`;
  }
  function sectionTransmission() {
    const duo = couple();
    return `<p class="note">Ces informations servent au bloc « Transmission » de l’onglet Patrimoine. Les enfants se saisissent dans « Foyer ».</p>
    <h4>Petits-enfants</h4><div id="list-pEnfants" class="bcards">${(S.transmission && S.transmission.petitsEnfants || []).map(petitEnfantCard).join('') || '<p class="note">Aucun élément saisi.</p>'}</div>
    <div class="btns"><button type="button" class="btn small" data-act="add-pEnfant">＋ Ajouter un petit-enfant</button></div>
    <h4>Donations déjà faites (15 dernières années)</h4>
    <p class="note">Elles réduisent les abattements encore disponibles et sont « rappelées » en cas de succession dans les 15 ans.</p>
    <div id="list-dons" class="bcards">${(S.transmission && S.transmission.donations || []).map(donationCard).join('') || '<p class="note">Aucun élément saisi.</p>'}</div>
    <div class="btns"><button type="button" class="btn small" data-act="add-don">＋ Ajouter une donation passée</button></div>
    <h4>Assurance-vie</h4>
    <div class="grid2">${gp('transmission.avApres70.1', { label: 'Versements faits après 70 ans' + (duo ? ' par ' + esc(nomT(1)) : ''), u: '€', step: 1000, min: 0, empty: 1, help: 'Ces versements ne bénéficient que d’un abattement global de 30 500 € (art. 757 B). Le reste des contrats relève de l’abattement de 152 500 € par bénéficiaire.' })}
    ${duo ? gp('transmission.avApres70.2', { label: 'Versements faits après 70 ans par ' + esc(nomT(2)), u: '€', step: 1000, min: 0, empty: 1 }) : ''}</div>`;
  }
  function sectionFoyer() {
    const duo = couple();
    return `<div class="grid2">
      ${gp('foyer.situation', { t: 'sel', label: 'Situation', opts: OPT_SIT, rs: 1 })}
      ${gp('foyer.annee', { t: 'sel', label: 'Année simulée', rs: 1, opts: [['', CFG.millesime.bareme + ' (par défaut)']].concat([1, 2, 3].map(d => [String(CFG.millesime.bareme + d), String(CFG.millesime.bareme + d)])), help: `Les revenus datés (chômage, fin de contrat…) ne comptent que pour les mois versés cette année-là. Barème et règles fiscales restent ceux de ${CFG.millesime.bareme} (revenus ${CFG.millesime.revenus}).` })}
      ${gp('foyer.prenom1', { t: 'txt', label: duo ? 'Prénom du déclarant 1' : 'Votre prénom', help: 'Facultatif : remplace « Déclarant 1 » partout.' })}
      ${duo ? gp('foyer.prenom2', { t: 'txt', label: 'Prénom du déclarant 2' }) : ''}
      ${gp('foyer.naissance1', { label: duo ? 'Année de naissance du déclarant 1' : 'Votre année de naissance', step: 1, min: 1900, max: CFG.millesime.bareme, empty: 1, ph: 'ex. 1975', help: 'Sert aux calculs de transmission (don d’argent avant 80 ans, usufruit, assurance-vie avant 70 ans).' })}
      ${duo ? gp('foyer.naissance2', { label: 'Année de naissance du déclarant 2', step: 1, min: 1900, max: CFG.millesime.bareme, empty: 1, ph: 'ex. 1977' }) : ''}
    </div>
    <h4>Enfants</h4>
    <p class="note">Une fiche par enfant, même majeur ou parti du foyer : les enfants « à charge » comptent dans les parts, tous comptent pour la transmission.</p>
    <div id="list-enfants" class="bcards">${(S.foyer.enfantsListe || []).length ? S.foyer.enfantsListe.map(enfantCard).join('') : '<p class="note">Aucun enfant saisi.</p>'}</div>
    <div class="btns"><button type="button" class="btn small" data-act="add-enfant">＋ Ajouter un enfant</button></div>
    <div class="grid2">
      ${gp('foyer.partsExtra', { label: 'Parts supplémentaires (invalidité, ancien combattant…)', step: 0.5, min: 0 })}
      ${gp('foyer.partsManuel', { label: 'Forcer le nombre de parts', step: 0.25, min: 1, empty: 1, ph: 'automatique', help: 'Laissez vide pour le calcul automatique.' })}
    </div>
    ${gp('foyer.parentIsole', { t: 'chk', label: 'Parent isolé, case T (célibataire élevant seul un enfant)' })}
    <p class="note" id="parts-info"></p>
    <h4>Revenus de chacun</h4>
    <div class="grid2">
      ${duo ? gp('opt.partageIR', { t: 'sel', label: 'Partage de l’impôt sur le revenu entre vous', opts: PARTAGES_IR, help: 'L’impôt est calculé pour le foyer ; ce choix dit seulement quelle part en revient à chacun. Les prélèvements sociaux, l’IFI et la taxe foncière suivent toujours le propriétaire du bien ou du revenu.' }) : ''}
      ${gp('opt.vueImmo', { t: 'sel', label: 'Ce que rapporte l’immobilier', opts: VUES_IMMO, help: 'Gain net : loyers moins charges, intérêts et impôts. Trésorerie : ce qui reste sur le compte après les mensualités de crédit.' })}
    </div>`;
  }
  function revenuRow(r) {
    const ab = (k, label, extra) => gl('revenus', r, Object.assign({ k, label }, extra));
    const lab = { salaire: 'Montant', prime: 'Montant de la prime', interessement: 'Montant brut', retraite: 'Pension imposable', chomage: 'Allocations', micro_vente: 'Chiffre d’affaires', micro_service: 'Chiffre d’affaires', micro_bnc: 'Chiffre d’affaires', tns_reel: 'Bénéfice imposable' }[r.type];
    let f = ab('type', 'Nature du revenu', { t: 'sel', opts: TYPES_REVENU, rs: 1 }) +
      (couple() ? ab('titulaire', 'Titulaire', { t: 'sel', opts: optsTitulaire() }) : '') +
      ab('libelle', 'Libellé', { t: 'txt' });
    const ponct = r.type === 'prime' || r.type === 'interessement', per = periodeRevenu(r);
    const Y = anneeSimulee(S);
    if (!ponct) f += ab('moisDebut', 'Versé à partir de', { t: 'sel', rs: 1, opts: MOIS.map((m, i) => [String(i + 1), m]) }) +
      ab('anDebut', 'de l’année', { step: 1, min: 1950, max: 2100, empty: 1, rs: 1, ph: String(Y) }) +
      ab('moisFin', 'Jusqu’à (inclus)', { t: 'sel', rs: 1, opts: MOIS.map((m, i) => [String(i + 1), m]) }) +
      ab('anFin', 'de l’année', { step: 1, min: 1950, max: 2100, empty: 1, rs: 1, ph: String(Y), help: per.n === 0 ? `Rien de versé en ${Y}, l’année simulée.` : per.n < 12 ? `Versé ${per.n} mois en ${Y} : rien les autres mois.` : `Années vides = ${Y}, l’année simulée (choix dans Foyer).` });
    if (!ponct && per.n === 0) f += ab('montant', lab + ' (par mois)', { u: '€', step: 100, min: 0, help: `Pas versé en ${Y} : il ne compte pas dans cette simulation.` }).replace('data-k="montant"', 'data-k="montant" disabled');
    else f += ab('montant', lab, { u: '€', step: 100, min: 0, dual: ponct ? 0 : 1, nm: ponct ? 12 : per.n, help: !ponct && per.n < 12 ? `« par an » : le total perçu en ${Y} ; « par mois » : le montant de chaque mois versé (× ${per.n}).` : '' });
    if (r.type === 'salaire' || r.type === 'prime') {
      f += ab('saisie', 'Le montant saisi est', { t: 'sel', rs: 1, opts: [['verse', 'Net perçu avant impôt (virement reçu)'], ['net', 'Net imposable (bulletin de paie)'], ['brut', 'Brut'], ['imposable', 'Revenu imposable, déjà après abattement de 10 %']] });
      if (r.saisie === 'brut') f += ab('tauxCotis', 'Cotisations salariales estimées', { u: '%', step: 0.5, min: 0, max: 60 });
      if (r.type === 'salaire' && r.saisie !== 'imposable') f += ab('fraisReels', 'Frais réels par an (si supérieurs à 10 %)', { u: '€', min: 0, step: 100 });
    }
    if (r.type === 'chomage') f += ab('saisie', 'Le montant saisi est', { t: 'sel', rs: 1, opts: [['verse', 'Net reçu sur votre compte (avant impôt)'], ['declare', 'Montant imposable (attestation annuelle de France Travail)']], help: 'Imposées comme un salaire, avec la déduction de 10 %. Le prélèvement à la source est retenu par France Travail.' });
    if (r.type === 'prime' || r.type === 'interessement') f += ab('moisVersement', 'Mois de versement', { t: 'sel', opts: MOIS.map((m, i) => [String(i + 1), m]) });
    if (r.type === 'interessement') f += ab('place', 'Versement placé sur un PEE ou un PER (non imposable, bloqué)', { t: 'chk' });
    if (r.type.indexOf('micro_') === 0) f += ab('tauxMicro', 'Cotisations sociales', { u: '%', step: 0.1, min: 0, empty: 1, ph: 'taux par défaut' });
    const edit = !!ui.editRevenus[r.id];
    const actif = r.actif !== false;
    return `<div class="bcard k-res${edit ? ' editing' : ''}${actif ? '' : ' inactif'}" data-revenu="${r.id}">
      <div class="bc-head">${teteRevenu(r)}</div><div class="der" data-der="r:${r.id}"></div>
      ${edit ? `<div class="bc-edit"><div class="grid2">${f}</div></div>` : ''}
      <div class="bc-actions"><button type="button" class="btn small${edit ? '' : ' ghost'}" data-act="edit-revenu" data-id="${r.id}" aria-expanded="${edit}">${edit ? '✓ Terminer' : '✏️ Modifier'}</button>
        <label class="chk bc-actif" title="Décochez pour mettre ce revenu de côté : il reste enregistré mais n’entre plus dans aucun calcul."><input type="checkbox" data-act="revenu-actif" data-id="${r.id}"${actif ? ' checked' : ''}> <span>Pris en compte</span></label>
        <button type="button" class="btn small ghost" data-act="rm" data-l="revenus" data-id="${r.id}" aria-label="Supprimer ce revenu">Supprimer</button></div></div>`;
  }
  const REV_ICO = { salaire: '💼', prime: '🎁', interessement: '🤝', retraite: '👵', chomage: '🧭', micro_vente: '🛍️', micro_service: '🧰', micro_bnc: '✍️', tns_reel: '📊' };
  function teteRevenu(r) {
    const m = num(r.montant), type = (TYPES_REVENU.find(t => t[0] === r.type) || ['', r.type])[1], ponct = r.type === 'prime' || r.type === 'interessement';
    const per = periodeRevenu(r, anneeSimulee(S)), moisTxt = i => MOIS[i - 1].toLowerCase();
    const plage = !ponct && (per.aD !== per.Y || per.aF !== per.Y) ? `<small>versé de ${moisTxt(per.mDeb)} ${per.aD} à ${moisTxt(per.mFin)} ${per.aF}</small>` : '';
    const montant = ponct ? `<strong>${eur(m)}</strong><small>versé en ${MOIS[clamp(Math.round(num(r.moisVersement) || 12), 1, 12) - 1].toLowerCase()}</small>`
      : per.n === 0 ? `<strong>—</strong><small>rien de versé en ${per.Y}</small>${plage}`
      : per.n < 12 ? `<strong>${eur(m)}</strong><small>en ${per.Y} · ${eur(m / per.n)} par mois ${per.n === 1 ? 'en ' + moisTxt(per.deb) : `de ${moisTxt(per.deb)} à ${moisTxt(per.fin)}`}</small>${plage}`
      : `<strong>${eur(m)}</strong><small>${plage ? 'en ' + per.Y : 'par an'} · ${eur(m / 12)} par mois</small>${plage}`;
    return `<span class="bc-ico" aria-hidden="true">${REV_ICO[r.type] || '💶'}</span>
      <div class="bc-main"><strong class="bc-lib">${esc(r.libelle || type)}</strong><small>${r.actif === false ? '<span class="bc-off">mis de côté</span> · ' : ''}${esc(type)}${couple() ? ' · ' + esc(nomT(+r.titulaire === 2 ? 2 : 1)) : ''}</small></div><div class="bc-amt">${montant}</div>`;
  }
  /* « Et si je vendais ce bien ? » : saisie de l'achat et de la vente envisagée, résultat dans la zone dérivée pv:id */
  function blocVente(b, g) {
    const key = 'pv-' + b.id, open = ui.openDetails[key] ? ' open' : '', meuble = estMeuble(b.type), rp = b.type === 'rp';
    const now = new Date(), moisOpts = MOIS.map((m, i) => [String(i + 1), m]);
    let f = g('acqMois', 'Mois d’achat', { t: 'sel', opts: moisOpts }) + g('acqAnnee', 'Année d’achat', { step: 1, min: 1900, max: 2100, ph: 'ex. 2012' });
    if (!meuble) f += g('prix', 'Prix d’achat', { u: '€', step: 5000, min: 0 }) + g('fraisAcq', 'Frais d’achat payés (notaire, agence)', { u: '€', step: 500, min: 0, help: 'Laissez à 0 : un forfait de 7,5 % du prix est retenu (il l’est aussi s’il est plus favorable).' });
    if (!rp) f += g('travauxPV', 'Travaux de construction, agrandissement ou amélioration', { u: '€', step: 1000, min: 0, help: 'Avec factures, et ni déduits de vos loyers ni amortis. Après 5 ans de détention, un forfait de 15 % du prix d’achat est retenu s’il est plus favorable.' });
    f += g('venteMois', 'Mois de vente envisagé', { t: 'sel', opts: [['', 'ce mois-ci']].concat(moisOpts) }) + g('venteAnnee', 'Année de vente envisagée', { step: 1, min: 1900, max: 2100, ph: String(now.getFullYear()) }) +
      (rp ? '' : g('fraisVente', 'Frais de vente à votre charge (diagnostics, agence)', { u: '€', step: 500, min: 0 }));
    if (meuble) f += g('regimePasse', 'Régime de ce meublé les années passées', { t: 'sel', rs: 1, opts: [['', 'Comme le régime simulé cette année'], ['micro', 'Micro-BIC (abattement forfaitaire) jusqu’ici'], ['reel', 'Réel (amortissements) depuis l’achat']], help: 'Au micro-BIC, aucun amortissement n’a été déduit : rien à réintégrer ni à imposer à court terme pour ces années.' });
    if (meuble) f += g('amortDeduits', 'Amortissements déjà déduits (bâti et travaux)', { u: '€', step: 1000, min: 0, empty: 1, ph: 'estimés automatiquement', help: 'Au réel, ils sont ajoutés à la plus-value d’un meublé non professionnel (ventes depuis le 15 février 2025). Laissez vide pour une estimation d’après les durées d’amortissement saisies.' }) +
      g('residenceServices', 'Résidence services (étudiants, seniors, EHPAD) : pas de réintégration', { t: 'chk' });
    return `<details class="mini" data-key="${key}"${open}><summary>💶 Et si je vendais ce bien ? Plus-value et impôt</summary>
      <p class="note">Prix de vente : le <strong>prix de vente estimé</strong> saisi en haut de la fiche.${meuble ? ' Prix et frais d’achat : ceux saisis plus haut pour l’amortissement.' : ''}</p><div class="grid2">${f}</div><div class="der" data-der="pv:${b.id}"></div></details>`;
  }
  function faitsPV(b) {
    const v = R && R.plusValues && R.plusValues.find(x => x.id === b.id); if (!v) return null;
    const rows = [], rem = [], moisTxt = i => MOIS[i - 1].toLowerCase();
    if (v.exo === 'locataire') return null;
    if (v.exo === 'rp') return { rows: [F('Impôt sur la plus-value', 'aucun', 'ok')], rem: ['La résidence principale est exonérée, quelle que soit la durée de détention, si vous y habitez encore au moment de la vente (ou si elle est vendue dans un délai normal après votre départ).'].concat(num(v.crd) > 0 ? [`Après remboursement du crédit (${eur(v.crd)}), il vous resterait environ ${eur(v.netVendeur)}.`] : []) };
    if (!v.complet) return { rows: [], rem: ['Pour estimer la plus-value, renseignez ' + v.manque.join(', ') + '.'] };
    rows.push(F('Durée de détention', `${v.ans} an${v.ans > 1 ? 's' : ''} (vente en ${moisTxt(v.vente.mois)} ${v.vente.annee})`));
    rows.push(F('Prix de vente', eur(v.prixVente) + (v.fraisVente > 0 ? ` − frais ${eur(v.fraisVente)}` : '')));
    if (v.regime === 'lmp') {
      rows.push(F('Plus-value (professionnelle)', eur(v.brute)), F('Court terme (amortissements)', eur(v.ct)), F('Long terme', eur(v.lt)));
      rem.push('Meublé professionnel : régime des plus-values professionnelles. Court terme imposé au barème et aux cotisations sociales, long terme à 12,8 % + prélèvements sociaux. Estimation simplifiée : faites-la confirmer par votre expert-comptable.');
      rem.unshift(`Statut LMP : vos recettes meublées (${eur(R.A.rec.total)}) dépassent ${eur(CFG.lmp.seuil)} et les autres revenus d’activité du foyer (${eur(R.act.activiteTest)}). Ce statut s’applique de plein droit, même si vous vous déclariez jusqu’ici en LMNP ; il est apprécié chaque année.`);
      if (v.exoPart > 0) rem.push(v.exoPart >= 1 ? `Exonération totale (article 151 septies du CGI) : ${v.ansPro} ans d’activité professionnelle depuis ${v.lmpDepuis}, recettes de moins de 90 000 €.` : `Exonération partielle (${pct(v.exoPart, 0)}) : recettes entre 90 000 et 126 000 €.`);
      else rem.push(`Pas d’exonération de l’article 151 septies : elle demande 5 ans d’activité exercée en LMP (${v.lmpDepuisSaisi ? v.ansPro + ' an' + (v.ansPro > 1 ? 's' : '') + ' depuis ' + v.lmpDepuis : 'aucune année passée en LMP indiquée, à préciser dans Régimes'}) ; les années en LMNP ne comptent pas.`);
      if (v.amort > 0 && v.amortEstime && !b.regimePasse) rem.push('Amortissements estimés comme si ce meublé était au réel depuis l’achat. S’il était au micro-BIC (abattement forfaitaire), indiquez-le dans « Régime de ce meublé les années passées » : la part imposée à court terme baisse fortement.');
    } else {
      rows.push(F('Prix de revient', `${eur(v.prixRevient)} : achat ${eur(v.prixAcq)} + frais ${eur(v.fraisAcq)}${v.fraisForfait ? ' (forfait 7,5 %)' : ''}${v.travaux > 0 ? ` + travaux ${eur(v.travaux)}${v.travauxForfait ? ' (forfait 15 %)' : ''}` : ''}`));
      if (v.reintegre > 0) rows.push(F('Amortissements réintégrés', '+ ' + eur(v.reintegre) + (v.amortEstime ? ' (estimés)' : ''), 'alerte'));
      if (v.moinsValue > 0) return { rows: rows.concat([F('Moins-value', eur(-v.moinsValue), 'ok'), F('Impôt sur la plus-value', 'aucun', 'ok')]), rem: ['Une moins-value immobilière ne se déduit pas d’autres revenus ni d’autres plus-values.'] };
      rows.push(F('Plus-value brute', eur(v.brute)));
      rows.push(F('Abattement pour durée de détention', `impôt ${pct(v.abIR, 0)} · prélèvements sociaux ${pct(v.abPS, 2)}`));
      if (v.exo === 'petitprix') rem.push('Exonérée : prix de vente inférieur ou égal à 15 000 € (par vendeur).');
      else {
        rows.push(F(`Impôt sur le revenu (${pct(CFG.plusValue.tauxIR, 0)} sur ${eur(v.baseIR)})`, eur(v.ir)), F(`Prélèvements sociaux (${pct(CFG.plusValue.tauxPS)} sur ${eur(v.basePS)})`, eur(v.ps)));
        if (v.surtaxe > 0) rows.push(F('Taxe sur les plus-values élevées', eur(v.surtaxe), 'alerte'));
      }
      if (v.ans < 22) rem.push(`Exonération d’impôt après 22 ans de détention (en ${(Math.round(num(b.acqAnnee)) || 0) + 22}), de prélèvements sociaux après 30 ans (en ${(Math.round(num(b.acqAnnee)) || 0) + 30}).`);
      else if (v.ans < 30) rem.push(`Plus d’impôt sur le revenu ; prélèvements sociaux nuls à partir de ${(Math.round(num(b.acqAnnee)) || 0) + 30}.`);
      if (estMeuble(b.type) && R.M && R.M.regime !== 'reel') rem.push('Meublé au micro-BIC : aucun amortissement déduit, donc rien à réintégrer.');
    }
    rows.push(F('Total à payer au notaire', eur(v.impot), v.impot > 0 ? 'alerte' : 'ok'));
    if (v.crd > 0) rows.push(F('Crédit restant à rembourser', eur(v.crd)));
    rows.push(F('Il vous resterait', eur(v.netVendeur), 'ok'));
    rem.push('Estimation : l’impôt est prélevé par le notaire lors de la vente. Cas non simulés : première vente d’un logement autre que la résidence principale en vue d’en acheter une, retraités ou invalides modestes, expropriation, vente à un organisme de logement social.');
    return { rows, rem };
  }
  function estimTH(b) { return num(b.vlc) * num(b.tauxTH) / 100 * (1 + clamp(num(b.majorationTH), 0, CFG.taxeHabitation.majorationMax * 100) / 100); }
  function estimTF(b) { return num(b.vlc) * CFG.taxeFonciere.abattementValeurLocative * num(b.tauxTF) / 100; }
  function bienCard(b) {
    const g = (k, label, extra) => gl('biens', b, Object.assign({ k, label }, extra));
    const loc = estLocatif(b.type);
    const rp = b.type === 'rp', logement = rp || b.type === 'rs', tenant = rp && b.occupation === 'locataire';
    let f = g('nom', 'Nom du bien', { t: 'txt' }) + g('type', 'Nature', { t: 'sel', opts: TYPES_BIEN, rs: 1 });
    if (couple() && !(rp && b.occupation === 'locataire')) {
      f += g('detention', 'Propriétaire', { t: 'sel', rs: 1, opts: optsDetention(), help: 'Les loyers, les charges, le crédit et les impôts du bien sont attribués selon cette répartition.' });
      if (b.detention === 'autre') f += g('part1', 'Part revenant à ' + nomT(1), { u: '%', step: 5, min: 0, max: 100, help: 'Le reste revient à ' + nomT(2) + '.' });
    }
    if (rp) f += g('occupation', 'Vous occupez ce logement en tant que', { t: 'sel', rs: 1, opts: [['proprietaire', 'Propriétaire'], ['locataire', 'Locataire ou hébergé']] });
    if (tenant) f += g('loyerRP', 'Loyer payé', { u: '€', step: 50, min: 0, dual: 1, defMode: 'mois', help: 'Charges locatives à saisir plus bas.' });
    else f += g('valeur', 'Prix de vente estimé aujourd’hui', { u: '€', step: 5000, min: 0, help: 'Ce que vous en obtiendriez en le vendant maintenant (estimation d’agence, prix au m² du quartier). Il sert au patrimoine, à l’IFI et au calcul de la plus-value.' });
    if (loc) f += g('loyers', 'Loyers hors charges encaissés', { u: '€', step: 100, min: 0, dual: 1 }) +
      g('chargesPercues', 'Charges perçues du locataire (provisions pour charges)', { u: '€', step: 50, min: 0, dual: 1, help: 'S’ajoutent au loyer hors charges. La taxe d’ordures ménagères est saisie plus bas.' }) +
      g('chargesRecup', 'Charges récupérables que vous payez (copropriété, eau, chauffage collectif)', { u: '€', step: 50, min: 0, dual: 1, help: 'Elles compensent les charges perçues : seul l’écart pèse sur votre budget et votre impôt.' });
    f += g('chargesCourantes', loc ? 'Charges courantes non récupérables' : tenant ? 'Charges locatives (provisions, eau, chauffage collectif)' : 'Charges de copropriété et d’entretien', { u: '€', step: 50, min: 0, dual: 1, help: loc ? 'Copropriété, assurance propriétaire, gestion, entretien.' : '' });
    if (logement || loc) {
      f += g('assurance', loc ? 'Assurance habitation du bien (propriétaire non occupant)' : tenant ? 'Assurance habitation (locataire)' : 'Assurance habitation', { u: '€', step: 20, min: 0, dual: 1, help: loc ? 'Déductible de vos revenus locatifs.' : '' });
      f += g('assuranceBudget', 'Cette assurance est déjà comprise dans mon forfait assurances du Budget mensuel', { t: 'chk', help: loc ? 'Elle reste déductible de vos loyers, mais n’est pas comptée deux fois dans la trésorerie.' : 'Elle n’est pas comptée deux fois dans la trésorerie.' });
    }
    if (!tenant) f += g('tf', 'Taxe foncière', { u: '€', step: 50, min: 0, dual: 1, help: 'Laissez vide pour utiliser l’estimation ci-dessous.' });
    if (b.type === 'rs') f += g('th', 'Taxe d’habitation', { u: '€', step: 50, min: 0, dual: 1, help: 'Toujours due pour une résidence secondaire, majorée dans certaines communes en zone tendue. Laissez vide pour l’estimer ci-dessous.' });
    if (loc) f += g('teom', 'dont taxe d’enlèvement des ordures ménagères (TEOM) récupérée sur le locataire', { u: '€', step: 10, min: 0, help: 'Part de la taxe d’ordures ménagères refacturée au locataire dans les charges.' });
    if (loc) f += g('autresCharges', 'Autres charges déductibles', { u: '€', step: 50, min: 0, dual: 1 });
    else if (logement) f += g('autresCharges', 'Autres charges du logement (entretien, jardin, ramonage…)', { u: '€', step: 50, min: 0, dual: 1 });
    const cr = infoCredit(b);
    const gv = (k, val, label, ex) => fld(Object.assign({ k, label }, ex), val, `data-l="biens" data-id="${b.id}" data-k="${k}"`, `f-${b.id}-${k}`);
    const refAn = CFG.millesime.revenus;
    // deux cases complémentaires : « Pas de crédit en cours » replie toutes les options du prêt
    let credit = tenant ? '' : `<div class="credit${cr.actif ? '' : ' sans'}"><h4>Crédit immobilier</h4><div class="credit-choix">${gv('credit', cr.actif, 'Un crédit est en cours sur ce bien', { t: 'chk', rs: 1 }) + gv('sansCredit', !cr.actif, 'Pas de crédit en cours', { t: 'chk', rs: 1 })}</div>`;
    if (!tenant && cr.actif) {
      const mode = b.creditMode === 'calcul' ? 'calcul' : 'manuel';
      credit += gv('creditMode', mode, 'Comment renseigner le crédit', { t: 'sel', rs: 1, opts: [['calcul', 'Calculer à partir des conditions du prêt'], ['manuel', 'Saisir le capital restant dû et la mensualité']] });
      if (mode === 'calcul') {
        credit += `<div class="grid2">${g('empruntCapital', 'Capital emprunté à l’origine', { u: '€', step: 5000, min: 0 }) + g('tauxEmprunt', 'Taux nominal annuel du prêt', { u: '%', step: 0.05, min: 0 }) +
          g('empruntDuree', 'Durée du prêt', { u: 'ans', step: 1, min: 1, max: 40 }) + g('empruntAssurance', 'Assurance emprunteur', { u: '€/mois', step: 5, min: 0, help: 'Laissez à 0 si elle est déjà incluse dans votre échéance.' }) +
          g('empruntMois', 'Mois du premier remboursement', { t: 'sel', opts: MOIS.map((m, i) => [String(i + 1), m]) }) + g('empruntAnnee', 'Année du premier remboursement', { step: 1, min: 1980, max: 2100, ph: 'ex. 2021' })}</div>
          <div class="der" data-der="c:${b.id}"></div>`;
      } else {
        credit += `<div class="grid2">${g('dette', 'Capital restant dû au 1er janvier ' + (refAn + 1), { u: '€', step: 5000, min: 0 }) + g('mensualite', 'Mensualité de crédit, assurance comprise', { u: '€/mois', step: 10, min: 0 })}
          ${loc ? g('interets', 'Intérêts d’emprunt et assurance emprunt de l’année', { u: '€', step: 100, min: 0, dual: 1, help: 'Laissez vide : estimés avec le taux ci-dessous.' }) + g('tauxEmprunt', 'Taux du crédit (pour estimer les intérêts)', { u: '%', step: 0.05, min: 0 }) : ''}</div>`;
      }
    }
    if (!tenant) credit += '</div>';
    let extra = '';
    if (estNu(b.type)) {
      extra += g('travauxDeduc', 'Travaux déductibles (entretien, réparation, amélioration)', { u: '€', step: 500, min: 0 }) +
        g('travauxEnergie', 'Travaux de rénovation énergétique ouvrant le plafond majoré de déficit', { t: 'chk' }) +
        g('regimeSpecial', 'Dispositif excluant le micro-foncier (Pinel, Malraux, monument historique…)', { t: 'chk' });
    }
    if (estMeuble(b.type)) {
      extra += `<div class="grid2">${g('prix', 'Prix du bien', { u: '€', step: 5000, min: 0 }) + g('fraisAcq', 'Frais d’acquisition', { u: '€', step: 500, min: 0 }) +
        g('partTerrain', 'Part du terrain', { u: '%', step: 1, min: 0, max: 90 }) + g('dureeBati', 'Durée d’amortissement du bâti', { u: 'ans', step: 1, min: 10, max: 50 }) +
        g('valeurMobilier', 'Valeur du mobilier', { u: '€', step: 500, min: 0 }) + g('dureeMobilier', 'Durée du mobilier', { u: 'ans', step: 1, min: 1, max: 15 }) +
        g('travaux', 'Travaux amortissables', { u: '€', step: 500, min: 0 }) + g('dureeTravaux', 'Durée des travaux', { u: 'ans', step: 1, min: 1, max: 30 })}</div>`;
    }
    const tfAide = tenant ? '' : `<details class="mini"><summary>Estimer la taxe foncière</summary><div class="grid2">${g('vlc', 'Valeur locative cadastrale', { u: '€', step: 50, min: 0 }) + g('tauxTF', 'Taux cumulé commune, intercommunalité, département', { u: '%', step: 0.1, min: 0 })}</div>
      <p class="note">Estimation indicative : ${eur(estimTF(b))}, hors frais de gestion. <button type="button" class="btn small ghost" data-act="tf" data-id="${b.id}">Reporter dans la taxe foncière</button></p></details>`;
    const thAide = b.type !== 'rs' ? '' : `<details class="mini"><summary>Estimer la taxe d’habitation</summary><div class="grid2">${g('tauxTH', 'Taux de taxe d’habitation de la commune', { u: '%', step: 0.1, min: 0, help: 'Sur votre dernier avis ou sur le site de la commune. La valeur locative est celle saisie pour la taxe foncière.' }) + g('majorationTH', 'Majoration résidence secondaire (zone tendue)', { u: '%', step: 5, min: 0, max: 60, help: 'De 5 à 60 % selon la commune ; 0 si elle n’en vote pas.' })}</div>
      <p class="note">Estimation indicative : ${eur(estimTH(b))}, hors frais de gestion et taxes annexes. <button type="button" class="btn small ghost" data-act="th" data-id="${b.id}">Reporter dans la taxe d’habitation</button></p></details>
      <p class="note">Résidence secondaire : pas d’abattement de 30 % pour l’IFI, et la plus-value est imposable à la revente (contrairement à la résidence principale). Si vous la louez une partie de l’année, saisissez plutôt un meublé de tourisme.</p>`;
    const pvAide = tenant ? '' : blocVente(b, g);
    const edit = !!ui.openBiens[b.id];
    const actif = b.actif !== false;
    return `<div class="bcard k-immo b-${b.type}${edit ? ' editing' : ''}${actif ? '' : ' inactif'}" data-bien="${b.id}" style="--kc:${coulBien(b.id)}">
      <div class="bc-head">${teteBien(b)}</div><div class="der" data-der="b:${b.id}"></div>
      ${edit ? `<div class="bc-edit"><div class="grid2">${f}</div>${credit}${extra}${tfAide}${thAide}${pvAide}</div>` : ''}
      <div class="bc-actions"><button type="button" class="btn small${edit ? '' : ' ghost'}" data-act="edit-bien" data-id="${b.id}" aria-expanded="${edit}">${edit ? '✓ Terminer' : '✏️ Modifier'}</button>
        <label class="chk bc-actif" title="Décochez pour mettre ce bien de côté : il reste enregistré mais n’entre plus dans aucun calcul (impôts, budget, patrimoine, IFI, ventes)."><input type="checkbox" data-act="bien-actif" data-id="${b.id}"${actif ? ' checked' : ''}> <span>Pris en compte</span></label>
        <button type="button" class="btn small ghost" data-act="rm" data-l="biens" data-id="${b.id}" aria-label="Supprimer ce bien">Supprimer</button></div></div>`;
  }
  // une couleur par type de bien (résidence, location nue, meublé…), reprise dans les fiches et tous les tableaux
  const COUL_TYPE = { rp: '#20a58c', rs: '#d8a531', nu: '#4a8fe0', parking: '#7d8b99', meuble_ld: '#9278e3', meuble_tc: '#ee8a4a', meuble_tnc: '#e0628f' };
  const LIB_COUL = { rp: 'Résidence principale', rs: 'Résidence secondaire', nu: 'Location nue', parking: 'Parking, box, garage', meuble_ld: 'Meublé longue durée', meuble_tc: 'Meublé de tourisme classé', meuble_tnc: 'Meublé de tourisme non classé' };
  const typeDe = id => { const b = S.biens.find(x => x.id === id); return b ? b.type : ''; };
  const coulBien = id => COUL_TYPE[typeDe(id)] || '#7d8b99';
  const pastille = id => `<span class="pastille" style="--pc:${coulBien(id)}" title="${esc(LIB_COUL[typeDe(id)] || '')}" aria-hidden="true"></span>`;
  const legendeBiens = ids => { const ts = [...new Set(ids.map(typeDe).filter(Boolean))]; return ts.length > 1 ? `<p class="legende-biens">${ts.map(t => `<span><span class="pastille" style="--pc:${COUL_TYPE[t]}" aria-hidden="true"></span>${esc(LIB_COUL[t])}</span>`).join('')}</p>` : ''; };
  const BIEN_ICO = { parking: '🅿️', rp: '🏡', rs: '🌴', nu: '🏢', meuble_ld: '🛋️', meuble_tc: '🧳', meuble_tnc: '🧳' };
  function teteBien(b) {
    const nature = (TYPES_BIEN.find(t => t[0] === b.type) || ['', b.type])[1], loc = estLocatif(b.type), tenant = b.type === 'rp' && b.occupation === 'locataire';
    let montant;
    if (loc) { const l = num(b.loyers) + num(b.chargesPercues); montant = `<strong>${eur(l)}</strong><small>de loyers par an · ${eur(l / 12)} par mois</small>`; }
    else if (tenant) { const l = num(b.loyerRP); montant = `<strong>${eur(l)}</strong><small>de loyer par an · ${eur(l / 12)} par mois</small>`; }
    else montant = num(b.valeur) > 0 ? `<strong>${eur(num(b.valeur))}</strong><small>prix de vente estimé</small>` : `<strong>—</strong><small>prix de vente à estimer</small>`;
    return `<span class="bc-ico" aria-hidden="true">${BIEN_ICO[b.type] || '🏠'}</span>
      <div class="bc-main"><strong class="bc-lib">${esc(b.nom || 'Bien')}</strong><small>${b.actif === false ? '<span class="bc-off">mis de côté</span> · ' : ''}${esc(nature)}${tenant ? ' · locataire' : ''}${libDetention(b) ? ' · ' + esc(libDetention(b)) : ''}</small></div><div class="bc-amt">${montant}</div>`;
  }
  function sectionOptions() {
    const auto = S.opt.changementAuto !== false;
    return `<div class="bascule-opt">
      ${gp('opt.changementAuto', { t: 'chk', rs: 1, label: 'Changement de régime automatique selon les seuils légaux', help: 'Activé : le statut de loueur en meublé professionnel (LMP) s’applique dès que les deux conditions de l’article 155, IV du CGI sont réunies, avec toutes ses conséquences (cotisations, déficits, IFI). Le micro-foncier et le micro-BIC cèdent la place au régime réel au-delà de leurs plafonds. Désactivé : vos choix sont maintenus tels quels, un avertissement signale l’écart avec la loi.' })}
      ${gp('opt.lmpDepuis', { label: 'Loueur en meublé professionnel (LMP) depuis l’année', step: 1, min: 1980, max: 2100, empty: 1, ph: 'jamais jusqu’ici', help: 'Sert seulement à l’exonération de plus-value du meublé professionnel : 5 ans d’activité exercée à titre professionnel (article 151 septies du CGI). Les années en LMNP ne comptent pas.' })}
      <div id="opt-statut"${auto ? ' hidden' : ''}>${gp('opt.statutMeuble', { t: 'sel', label: 'Statut meublé maintenu', opts: [['LMNP', 'Loueur en meublé non professionnel (LMNP)'], ['LMP', 'Loueur en meublé professionnel (LMP)']] })}</div>
    </div>
    <div class="grid2">
      ${gp('opt.regimeFoncier', { t: 'sel', label: 'Régime des revenus fonciers', opts: [['auto', 'Le plus favorable'], ['micro', 'Micro-foncier'], ['reel', 'Régime réel']] })}
      ${gp('opt.regimeBic', { t: 'sel', label: 'Régime de la location meublée', opts: [['auto', 'Le plus favorable'], ['micro', 'Micro-BIC'], ['reel', 'Régime réel']] })}
      ${gp('opt.plafondMicroAnnee', { t: 'sel', label: 'Plafonds du micro-BIC', opts: [['2026', 'Revenus 2026 à 2028'], ['2025', 'Revenus 2025']] })}
      ${gp('opt.tauxCS', { label: 'Taux de cotisations LMP', u: '%', step: 0.5, min: 10, max: 50 })}
      ${gp('opt.cotMin', { label: 'Cotisation minimale LMP', u: '€', step: 50, min: 0 })}
      ${gp('opt.ardAnt', { label: 'Amortissements réputés différés reportés', u: '€', step: 500, min: 0 })}
      ${gp('opt.defFoncierAnt', { label: 'Déficits fonciers antérieurs reportables', u: '€', step: 500, min: 0 })}
      ${gp('opt.defBicAnt', { label: 'Déficits meublés antérieurs (LMNP)', u: '€', step: 500, min: 0 })}
    </div>
    ${gp('opt.depassement2ans', { t: 'chk', label: 'Plafond du micro-BIC dépassé deux années consécutives' })}
    ${gp('opt.csgCroisiere', { t: 'chk', label: 'Déduire la CSG déductible (régime de croisière)', help: 'La CSG déductible de l’année précédente vient en déduction du revenu global. Case décochée : elle est seulement affichée.' })}
    ${gp('opt.ifiLmpExo', { t: 'chk', label: 'Exonérer de l’IFI les biens meublés du foyer en statut LMP' })}`;
  }
  function sectionAutres() {
    return `<div class="grid2">
      ${gp('autres.dividendes', { label: 'Autres dividendes', u: '€', step: 100, min: 0, dual: 1, help: 'Seulement ceux qui ne sont pas déjà saisis dans Banque, Épargne ou Patrimoine.' })}
      ${gp('autres.interets', { label: 'Autres intérêts de placements', u: '€', step: 100, min: 0, dual: 1, help: 'Les intérêts des comptes saisis dans Banque sont déjà comptés.' })}
      ${couple() ? gp('autres.capitalTitulaire', { t: 'sel', label: 'Titulaire de ces autres dividendes et intérêts', opts: [['1', nomT(1)], ['2', nomT(2)], ['commun', 'Les deux, à parts égales']], help: 'Les dividendes et intérêts, leurs prélèvements et leur impôt sont attribués au titulaire.' }) : ''}
      ${gp('autres.optionCapital', { t: 'sel', label: 'Imposition des revenus du capital', opts: [['auto', 'La plus favorable'], ['pfu', 'Prélèvement forfaitaire'], ['bareme', 'Barème progressif']] })}
      ${gp('autres.nonImposablesMensuel', { label: 'Revenus non imposables (allocations…)', u: '€/mois', step: 10, min: 0 })}
      ${gp('autres.per', { label: 'Versements sur un PER', u: '€', step: 100, min: 0, dual: 1 })}
      ${gp('autres.perPlafond', { label: 'Plafond d’épargne retraite disponible', u: '€', step: 500, min: 0, help: 'Reporté sur votre avis d’impôt ; vide ou zéro : aucun plafond appliqué.' })}
      ${gp('autres.pensionAlim', { label: 'Pensions alimentaires versées', u: '€', step: 50, min: 0, dual: 1 })}
      ${gp('autres.reductions', { label: 'Réductions d’impôt (dons, Pinel, emploi à domicile…)', u: '€', step: 100, min: 0, help: 'Montant calculé selon chaque dispositif, plafonné à 10 000 €.' })}
      ${gp('autres.credits', { label: 'Crédits d’impôt', u: '€', step: 100, min: 0 })}
    </div>`;
  }
  function sectionIFI() {
    return `<div class="grid2">${gp('ifi.autresActifs', { label: 'Autres actifs immobiliers taxables (SCPI, parts de SCI…)', u: '€', step: 5000, min: 0 })}
      ${gp('ifi.autresDettes', { label: 'Autres dettes déductibles', u: '€', step: 1000, min: 0 })}</div>
      <p class="note">Le prix de vente estimé et la dette de chaque bien sont saisis dans la section Biens immobiliers.</p>`;
  }
  const CAT_ICO = { 'Logement': '🏠', 'Énergie et communications': '⚡', 'Alimentation': '🛒', 'Transports': '🚗', 'Santé et assurances': '🩺', 'Enfants et éducation': '🧒', 'Loisirs et abonnements': '🎭', 'Épargne et projets': '🐷', 'Autres': '📦' };
  const ASSUR_ICO = { rc: '🛡️', habitation: '🏠', auto: '🚗', moto: '🏍️', bateau: '⛵', mutuelle: '🩺', prevoyance: '❤️', scolaire: '🎒', voyage: '✈️', animal: '🐾', autre: '📄' };
  const assurLib = k => (ASSURANCES.find(a => a[0] === k) || [k, ''])[1];
  const contenuDe = l => (l.cat === 'Santé et assurances' && Array.isArray(l.contenu)) ? l.contenu : [];
  const itemLib = it => it.type === 'autre' ? (it.libelle || 'Autre garantie') : (assurLib(it.type) || 'Garantie') + (it.libelle ? ' · ' + it.libelle : '');
  function inclusHtml(l) {
    const c = contenuDe(l); if (!c.length) return '';
    const somme = c.reduce((s, it) => s + num(it.montant), 0), reste = num(l.montant) - somme;
    const chips = c.map(it => `<span class="inc-chip">${ASSUR_ICO[it.type] || '📄'} ${esc(itemLib(it))}${num(it.montant) > 0 ? ` <b>${eur(num(it.montant))}</b>` : ''}</span>`).join('');
    const rest = somme > 0 ? `<small class="inc-reste">${reste >= 0 ? `Détaillé : ${eur(somme)} · non ventilé : ${eur(reste)}` : `Attention : le détail (${eur(somme)}) dépasse le forfait.`}</small>` : '';
    return `<small class="inc-titre">Ce forfait comprend</small>${chips}${rest}`;
  }
  function inclusForm(l) {
    if (l.cat !== 'Santé et assurances') return '';
    const c = contenuDe(l), nb = t => c.filter(it => it.type === t).length;
    const ico = ASSURANCES.filter(a => a[0] !== 'autre').map(a => `<button type="button" class="assur-chip${nb(a[0]) ? ' on' : ''}" data-act="add-inclus" data-id="${l.id}" data-type="${a[0]}" aria-label="Ajouter : ${esc(a[1])}${nb(a[0]) ? ' (déjà ' + nb(a[0]) + ')' : ''}">＋ ${ASSUR_ICO[a[0]]} ${esc(a[1])}${nb(a[0]) ? ` <b>×${nb(a[0])}</b>` : ''}</button>`).join('');
    const rows = c.map(it => `<div class="inc-row"><span class="inc-n">${ASSUR_ICO[it.type] || '📄'} ${it.type === 'autre' ? '' : `<span class="inc-t">${esc(assurLib(it.type))}</span>`}<input type="text" class="inc-lib" value="${esc(it.libelle || '')}" placeholder="${it.type === 'autre' ? 'Nom de la garantie' : 'Précisez (ex. nom du bien, véhicule)'}" aria-label="${it.type === 'autre' ? 'Nom de la garantie' : 'Précision : ' + esc(assurLib(it.type))}" data-ci="${l.id}" data-cj="${it.id}" data-cf="libelle"></span>
      <label class="inc-m">dont <input type="number" min="0" step="1" inputmode="decimal" value="${it.montant === '' || it.montant == null ? '' : esc(String(it.montant))}" placeholder="facultatif" aria-label="Part du forfait pour ${esc(itemLib(it))}" data-ci="${l.id}" data-cj="${it.id}" data-cf="montant"> €</label>
      <button type="button" class="btn small ghost" data-act="rm-inclus" data-id="${l.id}" data-j="${it.id}" aria-label="Retirer cette garantie">✕</button></div>`).join('');
    return `<div class="forfait"><strong>Ce que comprend ce forfait</strong>
      <p class="note">Le montant ci-dessus reste le total payé. Ajoutez autant de garanties que nécessaire, y compris plusieurs du même type (deux habitations, deux voitures…) ; indiquer la part de chacune est facultatif.</p>
      <div class="assur-chips">${ico}<button type="button" class="assur-chip" data-act="add-inclus-autre" data-id="${l.id}">＋ Autre garantie</button></div>
      ${c.length ? `<div class="inc-rows">${rows}</div>` : ''}</div>`;
  }
  const PERIODES = { mensuel: ['par mois', 12], trimestriel: ['par trimestre', 4], annuel: ['par an', 1] };
  function teteLigne(l) {
    const per = PERIODES[l.periode] || PERIODES.mensuel, an = num(l.montant) * per[1];
    return `<span class="bc-ico" aria-hidden="true">${contenuDe(l).length ? '🛡️' : (CAT_ICO[l.cat] || '📦')}</span>
      <div class="bc-main"><strong class="bc-lib">${esc(l.libelle || 'Dépense sans libellé')}</strong><small>${esc(l.cat)}</small></div>
      <div class="bc-amt"><strong>${eur(num(l.montant))}</strong><small>${per[0]}${l.periode === 'mensuel' ? '' : ' · ' + eur(an / 12) + ' par mois'}</small><small>${eur(an)} par an</small></div>`;
  }
  function ligneBudget(l) {
    const g = (k, label, extra) => gl('budget', l, Object.assign({ k, label }, extra));
    const edit = !!ui.editLignes[l.id];
    const form = edit ? `<div class="bc-edit"><div class="grid2">${g('cat', 'Catégorie', { t: 'sel', rs: 1, opts: CATEGORIES.map(c => [c, c]) }) + g('libelle', 'Libellé', { t: 'txt' }) +
      g('montant', 'Montant', { u: '€', step: 10, min: 0 }) + g('periode', 'Périodicité', { t: 'sel', opts: [['mensuel', 'Par mois'], ['trimestriel', 'Par trimestre'], ['annuel', 'Par an']] })}</div>${inclusForm(l)}</div>` : '';
    return `<div class="bcard${edit ? ' editing' : ''}" data-ligne="${l.id}" style="--kc:${catCol(l.cat)}">
      <div class="bc-head">${teteLigne(l)}</div><div class="bc-inclus">${inclusHtml(l)}</div>${form}
      <div class="bc-actions"><button type="button" class="btn small${edit ? '' : ' ghost'}" data-act="edit-ligne" data-id="${l.id}" aria-expanded="${edit}">${edit ? '✓ Terminer' : '✏️ Modifier'}</button>
        ${couple() ? payeurSeg(l) : ''}
        <button type="button" class="btn small ghost" data-act="rm" data-l="budget" data-id="${l.id}" aria-label="Supprimer cette dépense">Supprimer</button></div></div>`;
  }
  function payeurSeg(l) {
    const v = l.payeur === '1' || l.payeur === '2' ? l.payeur : 'commun';
    const b = (k, lab) => `<button type="button" data-act="payeur" data-id="${l.id}" data-v="${k}" aria-pressed="${v === k}" class="${v === k ? 'on' : ''}">${esc(lab)}</button>`;
    return `<span class="payeur" role="group" aria-label="Qui paie cette dépense">${b('1', nomT(1))}${b('commun', 'Les deux')}${b('2', nomT(2))}</span>`;
  }
  function majTotalBudget() {
    const el = $('#bc-total'); if (!el) return;
    const t = calcBudget(S).total, n = S.budget.lignes.length;
    el.innerHTML = `<span class="bt-lab">Total des dépenses saisies</span><strong>${eur(t / 12)}</strong><span class="bt-sub">par mois · ${eur(t)} par an · ${n} ${n > 1 ? 'dépenses' : 'dépense'}</span>`;
  }
  const patType = t => PATRI_TYPES.find(x => x[0] === t) || PATRI_TYPES[PATRI_TYPES.length - 1];
  const PAT_KC = { liquide: 'var(--k-ir)', financier: 'var(--k-ps)', autres: 'var(--k-pat, #b7791f)' };
  function teteActif(a) {
    const t = patType(a.type);
    const rv = a.type === 'societe' ? num(a.dividendes) + num(a.interets) : a.type === 'crowdfunding' ? num(a.interets) : a.type === 'crypto' ? num(a.plusValue) : 0;
    const tit = libTit(a);
    return `<span class="bc-ico" aria-hidden="true">${t[3]}</span><div class="bc-main"><strong class="bc-lib">${esc(a.libelle || t[1])}</strong><small>${esc(t[1])}${tit ? ' · ' + esc(tit) : ''}${rv > 0 ? ' · ' + eur(rv) + (a.type === 'crypto' ? ' de plus-value' : ' par an') : ''}</small></div><div class="bc-amt"><strong>${eur(num(a.valeur))}</strong><small>valeur estimée</small></div>`;
  }
  function actifCard(a) {
    const g = (k, label, extra) => gl('pactifs', a, Object.assign({ k, label }, extra)), edit = !!ui.editLignes[a.id], t = patType(a.type);
    let rev = '';
    if (a.type === 'societe') rev = g('dividendes', 'Dividendes reçus par an', { u: '€', step: 100, min: 0, help: 'Imposés comme les autres dividendes (prélèvement forfaitaire ou barème).' }) + g('interets', 'Intérêts de votre compte courant d’associé, par an', { u: '€', step: 100, min: 0 });
    else if (a.type === 'crowdfunding') rev = g('interets', 'Intérêts reçus par an', { u: '€', step: 50, min: 0, help: 'Imposés comme des intérêts de placement.' });
    else if (a.type === 'crypto') rev = g('plusValue', 'Plus-value réalisée sur les ventes de l’année', { u: '€', step: 100, min: 0, help: 'Gain net des cessions converties en euros ; impôt forfaitaire et prélèvements sociaux. Rien à saisir si vous n’avez rien vendu.' });
    const form = edit ? `<div class="bc-edit"><div class="grid2">${g('type', 'Type de placement', { t: 'sel', rs: 1, opts: PATRI_TYPES.map(x => [x[0], x[1]]) }) + g('libelle', 'Libellé (établissement, contrat…)', { t: 'txt' }) + g('valeur', 'Valeur actuelle', { u: '€', step: 1000, min: 0 }) + champTit(g) + rev}</div></div>` : '';
    return `<div class="bcard${edit ? ' editing' : ''}" data-pat="${a.id}" style="--kc:${PAT_KC[t[2]]}"><div class="bc-head">${teteActif(a)}</div>${form}
      <div class="bc-actions"><button type="button" class="btn small${edit ? '' : ' ghost'}" data-act="edit-pat" data-l="pactifs" data-id="${a.id}" aria-expanded="${edit}">${edit ? '✓ Terminer' : '✏️ Modifier'}</button>
        <button type="button" class="btn small ghost" data-act="rm" data-l="pactifs" data-id="${a.id}" aria-label="Supprimer cet actif">Supprimer</button></div></div>`;
  }
  function teteDette(d) {
    return `<span class="bc-ico" aria-hidden="true">💳</span><div class="bc-main"><strong class="bc-lib">${esc(d.libelle || 'Dette sans libellé')}</strong><small>Dette (hors crédits immobiliers des biens)</small></div><div class="bc-amt"><strong>${eur(num(d.montant))}</strong><small>capital restant dû</small></div>`;
  }
  function detteCard(d) {
    const g = (k, label, extra) => gl('pdettes', d, Object.assign({ k, label }, extra)), edit = !!ui.editLignes[d.id];
    const form = edit ? `<div class="bc-edit"><div class="grid2">${g('libelle', 'Libellé (crédit conso, prêt familial…)', { t: 'txt' }) + g('montant', 'Capital restant dû', { u: '€', step: 500, min: 0 })}</div></div>` : '';
    return `<div class="bcard${edit ? ' editing' : ''}" data-pat="${d.id}" style="--kc:#c0392b"><div class="bc-head">${teteDette(d)}</div>${form}
      <div class="bc-actions"><button type="button" class="btn small${edit ? '' : ' ghost'}" data-act="edit-pat" data-l="pdettes" data-id="${d.id}" aria-expanded="${edit}">${edit ? '✓ Terminer' : '✏️ Modifier'}</button>
        <button type="button" class="btn small ghost" data-act="rm" data-l="pdettes" data-id="${d.id}" aria-label="Supprimer cette dette">Supprimer</button></div></div>`;
  }
  const bqType = t => BANQUE_TYPES.find(x => x[0] === t) || BANQUE_TYPES[BANQUE_TYPES.length - 1];
  const envLib = t => (ETF_ENVELOPPES.find(x => x[0] === t) || ['', 'Enveloppe'])[1];
  const signe = (v, suf) => (v >= 0 ? '+' : '−') + eur(Math.abs(v)) + (suf || '');
  function teteCompte(c) {
    const t = bqType(c.type), int = num(c.solde) * num(c.taux) / 100, tit = libTit(c);
    const fisc = int > 0 ? (c.type === 'pro' ? ' · non compté (société)' : ['livretA', 'ldds', 'lep'].includes(c.type) ? ' · exonéré' : ' · imposé') : '';
    return `<span class="bc-ico" aria-hidden="true">${t[2]}</span><div class="bc-main"><strong class="bc-lib">${esc(c.libelle || t[1])}</strong><small>${esc(t[1])}${num(c.taux) > 0 ? ' · ' + fmtNum(num(c.taux), 2) + ' %' : ''}${fisc}${tit ? ' · ' + esc(tit) : ''}</small></div><div class="bc-amt"><strong>${eur(num(c.solde))}</strong><small>${int > 0 ? '≈ ' + eur(int) + ' d’intérêts par an' : 'solde'}</small></div>`;
  }
  function compteCard(c) {
    const g = (k, label, extra) => gl('bcomptes', c, Object.assign({ k, label }, extra)), edit = !!ui.editLignes[c.id];
    const form = edit ? `<div class="bc-edit"><div class="grid2">${g('type', 'Type de compte', { t: 'sel', rs: 1, opts: BANQUE_TYPES.map(x => [x[0], x[1]]) }) + g('libelle', 'Banque ou nom du compte', { t: 'txt' }) + g('solde', 'Solde', { u: '€', step: 500 }) + g('taux', 'Taux d’intérêt annuel (facultatif)', { u: '%', step: 0.1, min: 0, e: 1, help: 'Les intérêts sont ajoutés à vos revenus : exonérés pour le Livret A, le LDDS et le LEP, imposés pour les autres. Ceux d’un compte de société ne sont pas comptés.' }) + champTit(g)}</div></div>` : '';
    return `<div class="bcard${edit ? ' editing' : ''}" data-pat="${c.id}" style="--kc:var(--k-bank)"><div class="bc-head">${teteCompte(c)}</div>${form}
      <div class="bc-actions"><button type="button" class="btn small${edit ? '' : ' ghost'}" data-act="edit-pat" data-l="bcomptes" data-id="${c.id}" aria-expanded="${edit}">${edit ? '✓ Terminer' : '✏️ Modifier'}</button>
        <button type="button" class="btn small ghost" data-act="rm" data-l="bcomptes" data-id="${c.id}" aria-label="Supprimer ce compte">Supprimer</button></div></div>`;
  }
  function teteETF(e) {
    const v = num(e.valeur), inv = num(e.investi), pv = v - inv;
    return `<span class="bc-ico" aria-hidden="true">📈</span><div class="bc-main"><strong class="bc-lib">${esc(e.libelle || 'ETF sans nom')}</strong><small>${esc(envLib(e.enveloppe))}${e.isin ? ' · ' + esc(e.isin) : ''}${num(e.frais) > 0 ? ' · frais ' + fmtNum(num(e.frais), 2) + ' %' : ''}</small></div><div class="bc-amt"><strong>${eur(v)}</strong><small class="${inv > 0 ? (pv >= 0 ? 'pv-pos' : 'pv-neg') : ''}">${inv > 0 ? signe(pv) + ' (' + (pv >= 0 ? '+' : '−') + fmtNum(Math.abs(pv / inv * 100), 1) + ' %)' : 'valeur actuelle'}</small></div>`;
  }
  function etfCard(e) {
    const g = (k, label, extra) => gl('betf', e, Object.assign({ k, label }, extra)), edit = !!ui.editLignes[e.id];
    const form = edit ? `<div class="bc-edit"><div class="grid2">${g('libelle', 'Nom du fonds (ex. MSCI World)', { t: 'txt' }) + g('isin', 'Code ISIN ou ticker (facultatif)', { t: 'txt' }) + g('enveloppe', 'Enveloppe', { t: 'sel', rs: 1, opts: ETF_ENVELOPPES.map(x => [x[0], x[1]]) }) + g('valeur', 'Valeur actuelle', { u: '€', step: 500, min: 0 }) + g('investi', 'Montant investi (prix de revient)', { u: '€', step: 500, min: 0, help: 'Sert à calculer la plus-value latente.' }) + g('frais', 'Frais annuels du fonds (facultatif)', { u: '%', step: 0.05, min: 0, e: 1 }) + g('versement', 'Versement mensuel programmé', { u: '€', step: 50, min: 0, help: 'Informatif : à saisir aussi dans le Budget mensuel.' }) + champTit(g)
      + (e.enveloppe === 'cto' ? g('dividendes', 'Dividendes versés par an (fonds distribuant)', { u: '€', step: 50, min: 0, help: 'Ajoutés à vos revenus et imposés comme des dividendes. Laissez 0 pour un fonds capitalisant.' }) : '')}</div>
      ${e.enveloppe !== 'cto' && edit ? '<p class="note">Dans un PEA, une assurance-vie ou un PER, les dividendes restent dans l’enveloppe : ils ne sont imposés qu’au retrait.</p>' : ''}</div>` : '';
    return `<div class="bcard${edit ? ' editing' : ''}" data-pat="${e.id}" style="--kc:var(--k-ps)"><div class="bc-head">${teteETF(e)}</div>${form}
      <div class="bc-actions"><button type="button" class="btn small${edit ? '' : ' ghost'}" data-act="edit-pat" data-l="betf" data-id="${e.id}" aria-expanded="${edit}">${edit ? '✓ Terminer' : '✏️ Modifier'}</button>
        <button type="button" class="btn small ghost" data-act="rm" data-l="betf" data-id="${e.id}" aria-label="Supprimer cet ETF">Supprimer</button></div></div>`;
  }
  /* ---------- Or ---------- */
  const fmtG = v => fmtNum(v, v >= 100 ? 1 : 2) + ' g';
  function teteOr(it) {
    const p = orPreset(it.preset), cat = OR_CATS[it.cat] || OR_CATS.autre, x = orItem(S, it), ok = num(S.or.cours.eurG) > 0;
    const nom = it.libelle || (p ? p.lib : cat[0]);
    return `<span class="bc-ico" aria-hidden="true">${cat[1]}</span><div class="bc-main"><strong class="bc-lib">${esc(num(it.qte) > 1 ? num(it.qte) + ' × ' : '')}${esc(nom)}</strong><small>${esc(cat[0])} · ${fmtG(num(it.poids))} · ${fmtNum(num(it.titre), 1)} ‰ · ${fmtG(x.fin)} d’or fin</small></div><div class="bc-amt"><strong>${ok ? eur(x.valeur) : '—'}</strong><small class="${x.achat > 0 ? (x.pv >= 0 ? 'pv-pos' : 'pv-neg') : ''}">${x.achat > 0 && ok ? signe(x.pv) + ' vs achat' : 'au cours actuel'}</small></div>`;
  }
  function orCard(it) {
    const g = (k, label, extra) => gl('oritems', it, Object.assign({ k, label }, extra)), edit = !!ui.editLignes[it.id];
    const opts = OR_PRESETS.filter(p => p.cat === it.cat).map(p => [p.k, p.lib]);
    const form = edit ? `<div class="bc-edit"><div class="grid2">${g('cat', 'Catégorie', { t: 'sel', rs: 1, opts: Object.keys(OR_CATS).map(k => [k, OR_CATS[k][0]]) }) + g('preset', 'Modèle', { t: 'sel', rs: 1, opts }) + g('libelle', 'Précision (millésime, état…) — facultatif', { t: 'txt' }) + g('qte', 'Quantité', { step: 1, min: 0 }) + g('poids', 'Poids brut d’une unité', { u: 'g', step: 0.1, min: 0 }) + g('titre', 'Titre (pureté)', { u: '‰', step: 0.1, min: 0, help: '999,9 ‰ = or pur ; 900 ‰ = pièces anciennes ; 750 ‰ = 18 carats.' }) + g('achat', 'Prix d’achat total (facultatif)', { u: '€', step: 100, min: 0, e: 1, help: 'Pour la plus-value latente.' })}</div></div>` : '';
    return `<div class="bcard${edit ? ' editing' : ''}" data-pat="${it.id}" style="--kc:var(--k-or)"><div class="bc-head">${teteOr(it)}</div>${form}
      <div class="bc-actions"><button type="button" class="btn small${edit ? '' : ' ghost'}" data-act="edit-pat" data-l="oritems" data-id="${it.id}" aria-expanded="${edit}">${edit ? '✓ Terminer' : '✏️ Modifier'}</button>
        <button type="button" class="btn small ghost" data-act="rm" data-l="oritems" data-id="${it.id}" aria-label="Supprimer cet or">Supprimer</button></div></div>`;
  }
  const coursEtat = { chargement: false, erreur: false };
  function coursHtml() {
    const c = S.or.cours, ok = num(c.eurG) > 0, d = c.date ? new Date(c.date) : null;
    const quand = d && !isNaN(d) ? d.toLocaleString('fr-FR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }) : '';
    return `<div class="or-cours${coursEtat.erreur ? ' err' : ''}"><div><strong>${ok ? fmtNum(orPrixG(S), 2) + ' € le gramme' : 'Cours de l’or en cours de chargement…'}</strong>
      <small>${ok ? fmtNum(orPrixG(S) * ONCE_G, 0) + ' € l’once · ' + (coursEtat.erreur ? 'dernier cours connu du ' + esc(quand) + ' (actualisation impossible, hors connexion ?)' : 'mis à jour le ' + esc(quand) + ' · réactualisé toutes les 5 minutes') : (coursEtat.erreur ? 'Cours indisponible : vérifiez votre connexion.' : 'Récupération du cours en direct…')}</small></div>
      <button type="button" class="btn small ghost" data-act="or-refresh"${coursEtat.chargement ? ' disabled' : ''}>${coursEtat.chargement ? 'Actualisation…' : '↻ Actualiser'}</button></div>`;
  }
  function majCoursAffichage() { const el = document.getElementById('or-cours'); if (el) el.innerHTML = coursHtml(); }
  async function chargerCoursOr(manuel) {
    if (coursEtat.chargement) return;
    coursEtat.chargement = true; majCoursAffichage();
    const get = async url => { const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), 12000); try { const r = await fetch(url, { cache: 'no-store', signal: ctl.signal }); if (!r.ok) throw new Error(r.status); return await r.json(); } finally { clearTimeout(t); } };
    try {
      const o = await get('https://api.gold-api.com/price/XAU');
      const usd = Number(o.price); if (!(usd > 0)) throw new Error('cours');
      let fx = 0;
      try { const f = await get('https://api.frankfurter.dev/v1/latest?base=USD&symbols=EUR'); fx = Number(f.rates && f.rates.EUR); } catch (e) { /* source suivante */ }
      if (!(fx > 0)) { try { const f = await get('https://open.er-api.com/v6/latest/USD'); fx = Number(f.rates && f.rates.EUR); } catch (e) { /* conserve le dernier taux */ } }
      if (!(fx > 0)) fx = num(S.or.cours.fx);
      if (!(fx > 0)) throw new Error('change');
      S.or.cours = { eurG: usd * fx / ONCE_G, usdOz: usd, fx, date: o.updatedAt || new Date().toISOString() };
      coursEtat.erreur = false;
      document.querySelectorAll('#list-oritems .bcard').forEach(c => { const it = S.or.pieces.find(x => x.id === c.dataset.pat); if (it) c.querySelector('.bc-head').innerHTML = teteOr(it); });
      schedule();
    } catch (e) { coursEtat.erreur = true; }
    coursEtat.chargement = false; majCoursAffichage();
  }
  /* ---------- Épargne et assurance-vie ---------- */
  const epaType = t => EPARGNE_TYPES.find(x => x[0] === t) || EPARGNE_TYPES[EPARGNE_TYPES.length - 1];
  function teteContrat(c) {
    const t = epaType(c.type), v = num(c.valeur), inv = num(c.investi), pv = v - inv;
    return `<span class="bc-ico" aria-hidden="true">${t[2]}</span><div class="bc-main"><strong class="bc-lib">${esc(c.libelle || t[1])}</strong><small>${esc(t[1])}${libTit(c) ? ' · ' + esc(libTit(c)) : ''}${num(c.rachat) > 0 ? ' · retraits ' + eur(num(c.rachat)) + ' par an' : ''}${c.annee ? ' · ouvert en ' + esc(c.annee) : ''}${num(c.taux) > 0 ? ' · ' + fmtNum(num(c.taux), 2) + ' % par an' : ''}${num(c.versement) > 0 ? ' · ' + eur(num(c.versement)) + ' par mois' : ''}</small></div><div class="bc-amt"><strong>${eur(v)}</strong><small class="${inv > 0 ? (pv >= 0 ? 'pv-pos' : 'pv-neg') : ''}">${inv > 0 ? signe(pv) + ' vs versements' : 'valeur actuelle'}</small></div>`;
  }
  function contratCard(c) {
    const g = (k, label, extra) => gl('contrats', c, Object.assign({ k, label }, extra)), edit = !!ui.editLignes[c.id], vie = c.type === 'assurancevie' || c.type === 'capitalisation';
    const form = edit ? `<div class="bc-edit"><div class="grid2">${g('type', 'Type de contrat', { t: 'sel', rs: 1, opts: EPARGNE_TYPES.map(x => [x[0], x[1]]) }) + g('libelle', 'Établissement ou nom du contrat', { t: 'txt' }) + g('valeur', 'Valeur actuelle', { u: '€', step: 1000, min: 0 }) + g('investi', 'Total des versements (facultatif)', { u: '€', step: 1000, min: 0, e: 1, help: 'Sert à calculer la plus-value.' }) + g('versement', 'Versement mensuel programmé', { u: '€', step: 50, min: 0, help: 'Informatif : à saisir aussi dans le Budget mensuel.' }) + g('taux', 'Rendement annuel estimé (facultatif)', { u: '%', step: 0.1, e: 1 }) + g('annee', 'Année d’ouverture', { t: 'txt', help: (vie || c.type === 'pea') ? 'Elle décide de l’impôt sur les retraits (8 ans pour l’assurance-vie, 5 ans pour le PEA).' : '' }) + champTit(g) +
      ((vie || c.type === 'pea') ? g('rachat', 'Retraits par an (rachats)', { u: '€', step: 500, min: 0, help: 'Ce que vous retirez du contrat dans l’année. Seule la part de gains est imposée : renseignez aussi le total des versements.' }) : '') +
      (c.type === 'cto' ? g('dividendes', 'Dividendes et coupons reçus par an', { u: '€', step: 100, min: 0 }) : '') + (vie ? g('uc', 'Part investie en unités de compte (facultatif)', { u: '%', step: 5, min: 0, e: 1, help: 'Le reste est supposé sur le fonds en euros.' }) + g('clause', 'Clause bénéficiaire rédigée', { t: 'chk' }) : '')}</div></div>` : '';
    return `<div class="bcard${edit ? ' editing' : ''}" data-pat="${c.id}" style="--kc:var(--k-epa)"><div class="bc-head">${teteContrat(c)}</div>${form}
      <div class="bc-actions"><button type="button" class="btn small${edit ? '' : ' ghost'}" data-act="edit-pat" data-l="contrats" data-id="${c.id}" aria-expanded="${edit}">${edit ? '✓ Terminer' : '✏️ Modifier'}</button>
        <button type="button" class="btn small ghost" data-act="rm" data-l="contrats" data-id="${c.id}" aria-label="Supprimer ce contrat">Supprimer</button></div></div>`;
  }
  function epargneResume(R) {
    const E = R.epargne;
    return `<div class="bcard scard k-epa"><div class="bc-head"><span class="bc-ico" aria-hidden="true">🐷</span><div class="bc-main"><strong class="bc-lib">Épargne et assurance-vie</strong><small>${E.lignes.length} ${E.lignes.length > 1 ? 'contrats' : 'contrat'}${E.versementAn > 0 ? ' · ' + eur(E.versementAn / 12) + ' versés par mois' : ''}</small></div><div class="bc-amt"><strong>${eur(E.valeur)}</strong><small>${E.investi > 0 ? 'plus-value ' + signe(E.pv) : 'valeur actuelle'}</small></div></div></div>`;
  }
  function sectionEpargne() {
    return `      <div id="list-contrats" class="bcards"></div>
      <div class="or-add"><label for="epa-add-type"><strong>Ajouter un contrat</strong></label><select id="epa-add-type" aria-label="Type de contrat">${EPARGNE_TYPES.map(t => `<option value="${t[0]}">${t[2]} ${esc(t[1])}</option>`).join('')}</select><button type="button" class="btn small" data-act="add-contrat">＋ Ajouter</button></div>
      <p class="note">Livrets et comptes sont à saisir plus haut. Si vous détaillez vos ETF plus haut, ne les recomptez pas dans un PEA ou un compte-titres ici. Valeurs reprises dans le Patrimoine, sans effet sur l’impôt de ce simulateur.</p>`;
  }
  /* ---------- Œuvres d'art ---------- */
  const artType = t => ART_TYPES.find(x => x[0] === t) || ART_TYPES[ART_TYPES.length - 1];
  function teteOeuvre(o) {
    const t = artType(o.type), v = num(o.valeur), a = num(o.achat);
    return `<span class="bc-ico" aria-hidden="true">${t[2]}</span><div class="bc-main"><strong class="bc-lib">${esc(o.libelle || t[1])}</strong><small>${esc(t[1])}${o.artiste ? ' · ' + esc(o.artiste) : ''}${o.annee ? ' · ' + esc(o.annee) : ''}${o.assuree ? ' · <span class="pv-pos">assurée</span>' : ''}${o.expertisee ? ' · <span class="pv-pos">expertisée</span>' : ''}</small></div><div class="bc-amt"><strong>${eur(v)}</strong><small class="${a > 0 ? (v - a >= 0 ? 'pv-pos' : 'pv-neg') : ''}">${a > 0 ? signe(v - a) + ' vs achat' : 'valeur estimée'}</small></div>`;
  }
  function oeuvreCard(o) {
    const g = (k, label, extra) => gl('oeuvres', o, Object.assign({ k, label }, extra)), edit = !!ui.editLignes[o.id];
    const form = edit ? `<div class="bc-edit"><div class="grid2">${g('type', 'Nature', { t: 'sel', rs: 1, opts: ART_TYPES.map(x => [x[0], x[1]]) }) + g('libelle', 'Titre ou désignation', { t: 'txt' }) + g('artiste', 'Artiste ou auteur (facultatif)', { t: 'txt' }) + g('annee', 'Année ou époque (facultatif)', { t: 'txt' }) + g('valeur', 'Valeur estimée', { u: '€', step: 500, min: 0, help: 'Expertise, valeur d’assurance ou estimation récente.' }) + g('achat', 'Prix d’achat (facultatif)', { u: '€', step: 500, min: 0, e: 1 }) + g('assuree', 'Assurée (contrat spécifique ou extension)', { t: 'chk' }) + g('expertisee', 'Expertisée ou certificat d’authenticité', { t: 'chk' })}</div></div>` : '';
    return `<div class="bcard${edit ? ' editing' : ''}" data-pat="${o.id}" style="--kc:var(--k-art)"><div class="bc-head">${teteOeuvre(o)}</div>${form}
      <div class="bc-actions"><button type="button" class="btn small${edit ? '' : ' ghost'}" data-act="edit-pat" data-l="oeuvres" data-id="${o.id}" aria-expanded="${edit}">${edit ? '✓ Terminer' : '✏️ Modifier'}</button>
        <button type="button" class="btn small ghost" data-act="rm" data-l="oeuvres" data-id="${o.id}" aria-label="Supprimer cette œuvre">Supprimer</button></div></div>`;
  }
  function artResume(R) {
    const A = R.art;
    return `<div class="bcard scard k-art"><div class="bc-head"><span class="bc-ico" aria-hidden="true">🎨</span><div class="bc-main"><strong class="bc-lib">Œuvres d’art</strong><small>${A.lignes.length} ${A.lignes.length > 1 ? 'œuvres et objets' : 'œuvre ou objet'}${A.lignes.some(x => x.o.assuree) ? ' · ' + A.lignes.filter(x => x.o.assuree).length + ' assurée' + (A.lignes.filter(x => x.o.assuree).length > 1 ? 's' : '') : ''}${A.lignes.some(x => x.o.expertisee) ? ' · ' + A.lignes.filter(x => x.o.expertisee).length + ' expertisée' + (A.lignes.filter(x => x.o.expertisee).length > 1 ? 's' : '') : ''}</small></div><div class="bc-amt"><strong>${eur(A.valeur)}</strong><small>${A.achat > 0 ? 'plus-value latente ' + signe(A.pv) : 'valeur estimée'}</small></div></div></div>`;
  }
  function sectionArt() {
    return `<div id="art-resume"></div>
      <div id="list-oeuvres" class="bcards"></div>
      <div class="or-add"><label for="art-add-type"><strong>Ajouter une œuvre</strong></label><select id="art-add-type" aria-label="Nature de l’œuvre">${ART_TYPES.map(t => `<option value="${t[0]}">${t[2]} ${esc(t[1])}</option>`).join('')}</select><button type="button" class="btn small" data-act="add-oeuvre">＋ Ajouter</button></div>
      <p class="note">Valeur estimée à saisir vous-même (expertise, assurance, cote). Reprise dans le Patrimoine ; sans effet sur l’impôt de ce simulateur, les œuvres d’art étant exclues de l’IFI.</p>`;
  }
  function orResume(R) {
    const O = R.or;
    return `<div class="bcard scard k-or"><div class="bc-head"><span class="bc-ico" aria-hidden="true">🥇</span><div class="bc-main"><strong class="bc-lib">Or</strong><small>${fmtG(O.fin)} d’or fin · ${O.lignes.length} ${O.lignes.length > 1 ? 'pièces et lingots' : 'pièce ou lingot'}</small></div><div class="bc-amt"><strong>${O.coursOk ? eur(O.valeur) : '—'}</strong><small>${O.achat > 0 && O.coursOk ? 'plus-value latente ' + signe(O.pv) : 'au cours actuel'}</small></div></div></div>`;
  }
  function sectionOr() {
    const groupes = Object.keys(OR_CATS).map(c => `<optgroup label="${OR_CATS[c][0]}s">${OR_PRESETS.filter(p => p.cat === c).map(p => `<option value="${p.k}">${esc(p.lib)}</option>`).join('')}</optgroup>`).join('');
    return `<div id="or-cours"></div><div id="or-resume"></div>
      <div id="list-oritems" class="bcards"></div>
      <div class="or-add"><label for="or-add-type"><strong>Ajouter de l’or</strong></label><select id="or-add-type" aria-label="Type d’or à ajouter">${groupes}</select><button type="button" class="btn small" data-act="add-or">＋ Ajouter</button></div>
      ${gp('or.adj', { label: 'Écart par rapport au cours (prime ou décote, en %)', u: '%', step: 0.5, help: 'Facultatif. Les pièces et lingots se revendent souvent un peu au-dessus ou au-dessous du cours : indiquez par exemple −3 pour une décote.' })}
      <p class="note">Valeur = poids d’or fin (poids × titre) × cours du gramme, en euros. Cours en direct (or en dollars, converti au taux de change du jour), sans aucune donnée personnelle transmise.</p>`;
  }
  function banqueResume(R) {
    const B = R.banque, E = R.epargne, tot = B.soldes + B.valeurETF + E.valeur, inv = B.investi + E.investi;
    return `<div class="bcard scard k-bank"><div class="bc-head"><span class="bc-ico" aria-hidden="true">🏧</span><div class="bc-main"><strong class="bc-lib">Banque, ETF et épargne</strong><small>${eur(B.soldes)} en banque · ${eur(B.valeurETF)} en ETF · ${eur(E.valeur)} d’épargne</small></div><div class="bc-amt"><strong>${eur(tot)}</strong><small>${inv > 0 ? 'plus-value latente ' + signe(B.pv + E.pv) : 'au total'}</small></div></div></div>`;
  }
  /* ---------- Remplissage depuis une capture d'écran (texte lu par le Mac, rien n'est envoyé) ---------- */
  function blocOCR() {
    const o = ui.ocr, natif = !!pont('ocr');
    if (!o) return `<div class="ocr-drop" tabindex="0" role="button" data-act="ocr-choisir" aria-label="Remplir depuis une capture d'écran">
        <span class="ocr-ico" aria-hidden="true">📷</span><div><strong>Remplir depuis une capture d’écran</strong>
        <small>${natif ? 'Cliquez pour choisir l’image, glissez-la ici ou collez-la (⌘V) après une capture (⇧⌘4). Le texte est lu sur ce Mac : rien n’est envoyé. Vous vérifiez tout avant l’ajout.' : 'Disponible dans l’application Mac Feel Good - Immo & Patrimoine (lecture du texte par macOS, sans Internet).'}</small></div></div>
      <input type="file" id="ocr-fichier" accept="image/*" hidden>`;
    if (o.etat === 'lecture') return `<div class="ocr-panel"><p class="ocr-attente">Lecture de la capture…</p></div>`;
    if (o.etat === 'erreur') return `<div class="ocr-panel"><p class="warn">${esc(o.msg)}</p><div class="btns"><button type="button" class="btn small ghost" data-act="ocr-annuler">Fermer</button></div></div>`;
    const comptes = S.banque.comptes, types = BANQUE_TYPES.map(t => [t[0], t[1]]);
    const opt = (list, v) => list.map(([k, l]) => `<option value="${esc(k)}"${String(k) === String(v) ? ' selected' : ''}>${esc(l)}</option>`).join('');
    const cibles = p => [['', '➕ Nouveau compte']].concat(comptes.filter(c => c.type === p.type || c.id === p.cible).map(c => [c.id, '↻ Mettre à jour : ' + (c.libelle || (BANQUE_TYPES.find(t => t[0] === c.type) || [, 'Compte'])[1]) + ' (' + eur(num(c.solde)) + ')']));
    const lignes = o.props.map((p, i) => `<tr class="${p.coche ? '' : 'ocr-off'}">
        <td><input type="checkbox" data-ocr="${i}" data-ok="coche"${p.coche ? ' checked' : ''} aria-label="Retenir cette ligne"></td>
        <td data-lab="Type"><select data-ocr="${i}" data-ok="type" aria-label="Type de compte">${opt(types, p.type)}</select></td>
        <td data-lab="Nom"><input type="text" data-ocr="${i}" data-ok="libelle" value="${esc(p.libelle)}" aria-label="Nom du compte"></td>
        <td data-lab="Solde (€)"><input type="number" step="0.01" data-ocr="${i}" data-ok="solde" value="${esc(p.solde)}" aria-label="Solde en euros"></td>
        <td data-lab="Taux (%)"><input type="number" step="0.01" min="0" max="20" data-ocr="${i}" data-ok="taux" value="${esc(p.taux)}" placeholder="—" aria-label="Taux en %"></td>
        <td data-lab="Action" class="ocr-act"><select data-ocr="${i}" data-ok="cible" aria-label="Que faire">${opt(cibles(p), p.cible)}</select></td></tr>`).join('');
    const n = o.props.filter(p => p.coche).length;
    return `<div class="ocr-panel">
      <div class="ocr-head"><strong>📷 Vérifiez ce qui a été lu</strong><small>Cochez les comptes à retenir et corrigez si besoin. Les lignes décochées ressemblent à des opérations, pas à des comptes.</small></div>
      <div class="ocr-grid"><img class="ocr-img" src="${o.img}" alt="Votre capture d’écran">
      ${o.props.length ? `<div class="tbl-wrap"><table class="tbl ocr-tbl"><thead><tr><th></th><th>Type</th><th>Nom</th><th>Solde (€)</th><th>Taux (%)</th><th>Action</th></tr></thead><tbody>${lignes}</tbody></table></div>`
        : `<p class="warn">Aucun montant en euros n’a été reconnu. Essayez une capture plus nette, centrée sur la liste des comptes.</p>`}</div>
      <details class="ocr-texte"><summary>Texte lu sur l’image</summary><pre>${esc(o.texte)}</pre></details>
      <div class="btns"><button type="button" class="btn small" data-act="ocr-valider"${n ? '' : ' disabled'}>✓ Enregistrer ${n} compte${n > 1 ? 's' : ''}</button><button type="button" class="btn small ghost" data-act="ocr-annuler">Annuler</button></div></div>`;
  }
  function majOCR() { const z = document.getElementById('ocr-zone'); if (z) z.innerHTML = blocOCR(); }
  function lancerOCR(fichier) {
    if (!fichier || !/^image\//.test(fichier.type)) return;
    const br = pont('ocr');
    if (!br) { ui.ocr = { etat: 'erreur', msg: 'La lecture des captures d’écran fonctionne dans l’application Mac Feel Good - Immo & Patrimoine.' }; majOCR(); return; }
    const fr = new FileReader();
    fr.onload = () => { ui.ocr = { etat: 'lecture', img: fr.result }; majOCR(); br.postMessage({ image: fr.result }); };
    fr.readAsDataURL(fichier);
  }
  window.__ocr = res => {
    if (!ui.ocr) return;
    if (!res || res.erreur) { ui.ocr = { etat: 'erreur', msg: 'Lecture impossible : ' + ((res && res.erreur) || 'erreur inconnue') }; majOCR(); return; }
    const L = lireReleveBancaire(res.lignes || []);
    ui.ocr = { etat: 'ok', img: ui.ocr.img, texte: L.texte, props: rapprocherComptes(L.comptes, S.banque.comptes) };
    majOCR();
    const z = document.getElementById('ocr-zone'); if (z) z.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  };
  function ocrChamp(el) {
    const p = ui.ocr && ui.ocr.props && ui.ocr.props[+el.dataset.ocr]; if (!p) return;
    const k = el.dataset.ok;
    if (k === 'coche') { p.coche = el.checked; el.closest('tr').classList.toggle('ocr-off', !el.checked); const n = ui.ocr.props.filter(x => x.coche).length, b = document.querySelector('[data-act="ocr-valider"]'); if (b) { b.disabled = !n; b.textContent = `✓ Enregistrer ${n} compte${n > 1 ? 's' : ''}`; } return; }
    if (k === 'solde') p.solde = el.value === '' ? 0 : Number(el.value);
    else if (k === 'taux') p.taux = el.value === '' ? '' : Number(el.value);
    else p[k] = el.value;
    if (k === 'type' && el.tagName === 'SELECT') { if (p.cible && !S.banque.comptes.some(c => c.id === p.cible && c.type === p.type)) p.cible = ''; majOCR(); }
  }
  function validerOCR() {
    const props = (ui.ocr && ui.ocr.props || []).filter(p => p.coche);
    let maj = 0, nv = 0;
    props.forEach(p => {
      const c = p.cible && S.banque.comptes.find(x => x.id === p.cible);
      if (c) { c.solde = p.solde; if (p.taux !== '') c.taux = p.taux; if (!c.libelle && p.libelle) c.libelle = p.libelle; maj++; }
      else { const n = nouveauCompte(p.type); n.libelle = p.libelle; n.solde = p.solde; n.taux = p.taux; S.banque.comptes.push(n); nv++; }
    });
    ui.ocr = null; majOCR(); renderList('bcomptes'); schedule();
    statut(`Capture d’écran : ${nv ? nv + ' compte' + (nv > 1 ? 's' : '') + ' ajouté' + (nv > 1 ? 's' : '') : ''}${nv && maj ? ', ' : ''}${maj ? maj + ' mis à jour' : ''}.`);
  }
  function sectionBanque() {
    return `<div id="banque-resume"></div>
      <h4 class="pat-h">Comptes bancaires et livrets</h4>
      <div id="ocr-zone" data-ocr-zone>${blocOCR()}</div>
      <div id="list-bcomptes" class="bcards"></div>
      <div class="assur-chips pat-add" role="group" aria-label="Ajouter un compte">${BANQUE_TYPES.map(t => `<button type="button" class="assur-chip" data-act="add-compte" data-type="${t[0]}">＋ ${t[2]} ${esc(t[1])}</button>`).join('')}</div>
      <h4 class="pat-h">ETF (fonds indiciels cotés)</h4>
      <div id="list-betf" class="bcards"></div>
      <div class="btns"><button type="button" class="btn small" data-act="add-etf">＋ Ajouter un ETF</button></div>
      <h4 class="pat-h">Épargne et assurance-vie</h4>${sectionEpargne()}
      <p class="note">Ces montants sont repris dans le Patrimoine. Les plus-values latentes ne sont pas imposées tant que vous ne vendez pas ; les intérêts et dividendes imposables se saisissent dans « Capital ».</p>`;
  }
  function patResume(R) {
    const P = R.patri;
    return `<div class="bcard scard k-pat"><div class="bc-head"><span class="bc-ico" aria-hidden="true">🏦</span><div class="bc-main"><strong class="bc-lib">Patrimoine net</strong><small>${eur(P.brut)} d’actifs − ${eur(P.dettes)} de dettes</small></div><div class="bc-amt"><strong>${eur(P.net)}</strong><small>dont ${eur(P.immoNet)} d’immobilier net</small></div></div></div>`;
  }
  function sectionPatri() {
    const sub = (titre, corps) => `<details class="sub" open><summary>${titre}</summary><div class="sub-body">${corps}</div></details>`;
    const chips = PATRI_TYPES.filter(t => !['livret', 'pea', 'assurancevie', 'per'].includes(t[0])).map(t => `<button type="button" class="assur-chip" data-act="add-actif" data-type="${t[0]}">＋ ${t[3]} ${esc(t[1])}</button>`).join('');
    return `<div id="pat-resume"></div>
      ${sub('🥇 Or', sectionOr())}
      ${sub('🎨 Œuvres d’art', sectionArt())}
      ${sub('Autres actifs (crypto-actifs, parts de société, véhicules, objets de valeur…)', `<div id="list-pactifs" class="bcards"></div><div class="assur-chips pat-add" role="group" aria-label="Ajouter un actif">${chips}</div>`)}
      ${sub('Dettes', `<div id="list-pdettes" class="bcards"></div><div class="btns"><button type="button" class="btn small" data-act="add-dette">＋ Ajouter une dette</button></div>`)}
      <p class="note">Repris automatiquement, sans ressaisie : la valeur des biens immobiliers et le capital restant dû de leurs crédits (section Biens), les autres actifs et dettes immobiliers (IFI), vos comptes, ETF, contrats d’épargne et assurances-vie (section Banque).</p>`;
  }
  const SEC_ICO = { mensu: '🗓️', foyer: '👨‍👩‍👧', opt: '⚖️', autres: '💰', ifi: '🏛️' };
  const SEC_TIT = { mensu: 'Paiement des impôts : annuel ou mensuel', foyer: 'Foyer fiscal', opt: 'Régimes et hypothèses locatives', autres: 'Capital, déductions et réductions', ifi: 'Patrimoine immobilier (IFI)' };
  function resumeSection(id) {
    const f = S.foyer, o = S.opt, a = S.autres, i = S.ifi, lib = (opts, v) => (opts.find(x => x[0] === v) || ['', v])[1];
    if (id === 'mensu') {
      const m = modesImpots(S), lots = [['IR', m.ir], ['PS', m.ps], ['IFI', m.ifi], ['CEHR', m.cehr], ['taxes foncières', m.tf === 'octobre' ? 'annuel' : 'mensuel'], ['cotisations', m.cotis]];
      const men = lots.filter(x => x[1] === 'mensuel').map(x => x[0]), ann = lots.filter(x => x[1] === 'annuel').map(x => x[0]);
      const taux = R && R.pas ? R.pas.taux : m.tauxPAS;
      return ['Paiement des impôts', `Mensuel : ${men.join(', ') || 'aucun'} · Annuel : ${ann.join(', ') || 'aucun'}`, m.ir === 'annuel' ? '<strong>en une fois</strong><small>impôt sur le revenu</small>' : `<strong>${taux === null || taux === undefined ? 'estimé' : pct(taux)}</strong><small>taux de prélèvement${m.tauxPAS === null ? ' estimé' : ' saisi'}</small>`];
    }
    if (id === 'foyer') {
      const pf = partsFoyer(f), n = Math.max(0, Math.floor(num(f.enfants))), na = Math.max(0, Math.floor(num(f.enfantsAlt)));
      const noms = [f.prenom1, f.situation === 'couple' ? f.prenom2 : ''].map(x => String(x || '').trim()).filter(Boolean);
      return [(f.situation === 'couple' ? 'Couple marié ou pacsé' : 'Célibataire, divorcé, séparé ou veuf') + (noms.length ? ' · ' + noms.join(' et ') : ''),
        `${n} enfant${n > 1 ? 's' : ''} à charge${na ? `, ${na} en garde alternée` : ''}${pf.isole ? ' · parent isolé' : ''}`, `<strong>${fmtNum(pf.parts, 2)} parts</strong><small>${pf.forcees ? 'forcées' : 'quotient familial'}</small>`];
    }
    if (id === 'opt') return ['Régimes fiscaux des locations', `Foncier : ${lib([['auto', 'le plus favorable'], ['micro', 'micro-foncier'], ['reel', 'réel']], o.regimeFoncier)} · Meublé : ${lib([['auto', 'le plus favorable'], ['micro', 'micro-BIC'], ['reel', 'réel']], o.regimeBic)}`, `<strong>${o.changementAuto !== false ? 'Bascule automatique' : 'Statut ' + (o.statutMeuble === 'LMP' ? 'LMP' : 'LMNP') + ' maintenu'}</strong><small>${fmtNum(num(o.tauxCS), 1)} % de cotisations LMP</small>`];
    if (id === 'autres') { const c = num(a.dividendes) + num(a.interets); return ['Capital et déductions', `${eur(num(a.per))} versés au PER · ${eur(num(a.reductions))} de réductions · ${eur(num(a.nonImposablesMensuel))} par mois non imposables`, `<strong>${eur(c)}</strong><small>revenus du capital par an</small>`]; }
    return ['Patrimoine hors biens saisis', `Autres dettes déductibles : ${eur(num(i.autresDettes))}`, `<strong>${eur(num(i.autresActifs))}</strong><small>autres actifs taxables</small>`];
  }
  function carteSection(id, form) {
    const r = resumeSection(id), edit = !!ui.editSec[id];
    return `<div class="bcard scard ${SEC_CLS[id]}${edit ? ' editing' : ''}" data-sec-card="${id}">
      <div class="bc-head" data-resume="${id}">${teteSection(id)}</div>
      ${edit ? `<div class="bc-edit">${form}</div>` : ''}
      <div class="bc-actions"><button type="button" class="btn small${edit ? '' : ' ghost'}" data-act="edit-sec" data-sec="${id}" aria-expanded="${edit}">${edit ? '✓ Terminer' : '✏️ Modifier'}</button></div></div>`;
  }
  function teteSection(id) {
    const r = resumeSection(id);
    return `<span class="bc-ico" aria-hidden="true">${SEC_ICO[id]}</span><div class="bc-main"><strong class="bc-lib">${esc(r[0])}</strong><small>${esc(r[1])}</small></div><div class="bc-amt">${r[2]}</div>`;
  }
  function sectionMensu() {
    const mo = modesImpots(S), irM = mo.ir === 'mensuel';
    const duo = (men, an) => [['mensuel', men], ['annuel', an]];
    return `<div class="mensu-rapide" role="group" aria-label="Réglage rapide"><span>Réglage rapide :</span>
        <button type="button" class="btn small ghost" data-act="mensu-preset" data-v="annuel">Tout payer une fois par an</button>
        <button type="button" class="btn small ghost" data-act="mensu-preset" data-v="mensuel">Tout lisser chaque mois</button></div>
      <h4 class="pat-h">Impôt sur le revenu</h4>
      ${gp('budget.mensu.ir', { t: 'sel', rs: 1, label: 'Comment payez-vous l’impôt sur le revenu ?', opts: duo('Mensuel : prélèvement à la source', 'Annuel : en une fois, en septembre') })}
      <div id="mensu-pas"${irM ? '' : ' hidden'}>
        ${gp('budget.mensu.tauxPAS', { label: 'Taux de prélèvement à la source (sur votre avis d’impôt)', u: '%', step: 0.1, min: 0, max: 60, ph: 'calculé', help: 'Laissez vide pour utiliser le taux estimé par le simulateur.' })}
        ${gp('budget.mensu.acomptes', { t: 'sel', label: 'Acomptes sur loyers et bénéfices (fonciers, BIC)', opts: [['mensuel', 'Mensuels'], ['trimestriel', 'Trimestriels (fév., mai, août, nov.)']] })}
      </div>
      <h4 class="pat-h">Autres impôts, chacun à son rythme</h4>
      <div class="grid2">
        ${gp('budget.mensu.ps', { t: 'sel', label: 'Prélèvements sociaux (fonciers, LMNP, capital)', opts: duo('Mensuel : provision de 1/12 chaque mois', 'Annuel : en une fois, en septembre') })}
        ${gp('budget.mensu.ifi', { t: 'sel', label: 'Impôt sur la fortune immobilière', opts: duo('Mensuel : provision de 1/12 chaque mois', 'Annuel : en une fois, en septembre') })}
        ${gp('budget.mensu.cehr', { t: 'sel', label: 'Contribution sur les hauts revenus', opts: duo('Mensuel : provision de 1/12 chaque mois', 'Annuel : en une fois, en septembre') })}
        ${gp('budget.mensu.tf', { t: 'sel', label: 'Taxes foncières (et taxe d’habitation d’une résidence secondaire)', help: 'Annuel : taxe foncière en octobre, taxe d’habitation en décembre.', opts: [['octobre', 'Annuel : en une fois, en octobre'], ['mensuel', 'Mensuel : 10 prélèvements, de janvier à octobre'], ['provision', 'Mensuel : provision de 1/12 chaque mois']] })}
        ${gp('budget.mensu.cotis', { t: 'sel', label: 'Cotisations sociales (LMP, micro-entreprise)', opts: duo('Mensuel : chaque mois', 'Annuel : en une fois, en décembre') })}
      </div>
      <p class="note">Le total annuel de chaque impôt ne change pas : seul le calendrier de la trésorerie change. « Mensuel » signifie un prélèvement ou une mise de côté chaque mois ; « annuel » une seule échéance. Pour l’impôt sur le revenu, l’écart entre le prélèvement à la source et l’impôt réel est régularisé en septembre ; en « annuel », tout l’impôt (hors prélèvement forfaitaire déjà retenu par votre banque) est payé en septembre. La « provision » est une épargne mensuelle que vous vous imposez pour les impôts qui se paient en une fois. Les réglages se retrouvent dans la Synthèse (mois type) et dans l’onglet Budget (échéancier).</p>`;
  }
  function majBascule() { const d = document.getElementById('opt-statut'); if (d) d.hidden = S.opt.changementAuto !== false; }
  function majMensuPAS() { const d = document.getElementById('mensu-pas'); if (d) d.hidden = modesImpots(S).ir !== 'mensuel'; }
  const SEC_FORM = { mensu: () => sectionMensu(), foyer: () => sectionFoyer(), opt: () => sectionOptions(), autres: () => sectionAutres(), ifi: () => sectionIFI() };
  const corpsSection = id => carteSection(id, SEC_FORM[id]());
  function sectionBudget() {
    return `<div class="bc-bar"><div class="bc-total" id="bc-total" aria-live="polite"></div>
        <button type="button" class="btn" data-act="add-ligne">＋ Ajouter une dépense</button></div>
      ${corpsSection('mensu')}
      <div id="list-budget" class="bcards"></div>
      <button type="button" class="btn small" data-act="add-ligne">＋ Ajouter une dépense</button>
      <p class="note">Les dépenses d’un bien (crédit, taxe foncière, charges) se saisissent dans le bien, pas ici.</p>`;
  }
  const SEC_CLS = { transmission: 'k-ifi', mensu: 'k-ir', foyer: 'k-ink', revenus: 'k-res', biens: 'k-immo', opt: 'k-ir', autres: 'k-ps', ifi: 'k-ifi', budget: 'k-bud', banque: 'k-bank', epargne: 'k-epa', or: 'k-or', art: 'k-art', patri: 'k-pat' };
  const SEC_LAB = { foyer: 'Foyer', revenus: 'Revenus', biens: 'Biens', banque: 'Banque', budget: 'Budget', patri: 'Patrimoine', transmission: 'Transmission', opt: 'Régimes', autres: 'Capital', ifi: 'IFI' };
  function panelNav() {
    return `<nav class="pnav" aria-label="Sections de la saisie">${Object.keys(SEC_LAB).map(k => `<button type="button" class="chip ${SEC_CLS[k]}" data-act="goto" data-sec="${k}">${SEC_LAB[k]}</button>`).join('')}<button type="button" class="chip plain" data-act="fold-all">▴ Tout replier</button><button type="button" class="chip plain" data-act="open-all">▾ Tout ouvrir</button></nav>`;
  }
  function details(id, titre, corps, open) {
    return `<details class="sec ${SEC_CLS[id] || ''}" id="sec-${id}"${open ? ' open' : ''}><summary>${titre}</summary><div class="body">${corps}</div></details>`;
  }
  function renderPanel() {
    $('#panel-body').innerHTML = panelNav() +
      details('foyer', 'Foyer fiscal', corpsSection('foyer'), true) +
      details('revenus', 'Salaires, pensions et activité indépendante', '<div id="list-revenus" class="bcards"></div><div class="btns"><button type="button" class="btn small" data-act="add-revenu">Ajouter un revenu</button> <button type="button" class="btn small" data-act="add-prime">Ajouter une prime</button></div>', true) +
      details('biens', 'Biens immobiliers', '<div id="list-biens" class="bcards"></div><div class="btns" id="biens-btns"></div>', true) +
      details('banque', 'Banque, ETF et épargne', sectionBanque()) +
      details('budget', 'Budget mensuel', sectionBudget(), true) +
      details('patri', 'Patrimoine', sectionPatri()) +
      details('transmission', 'Transmission : petits-enfants, donations passées', sectionTransmission()) +
      details('opt', 'Régimes et hypothèses locatives', corpsSection('opt')) +
      details('autres', 'Capital, déductions et réductions', corpsSection('autres')) +
      details('ifi', 'Patrimoine immobilier (IFI)', corpsSection('ifi'));
    renderList('revenus'); renderList('biens'); renderList('budget'); renderList('pactifs'); renderList('pdettes'); renderList('bcomptes'); renderList('betf'); renderList('oritems'); renderList('oeuvres'); renderList('contrats'); renderList('enfants'); renderList('pEnfants'); renderList('dons');
    majTotalBudget();
  }
  function renderList(name) {
    const el = $('#list-' + name);
    if (!el) return;
    const items = listOf(name);
    const fn = { enfants: enfantCard, pEnfants: petitEnfantCard, dons: donationCard, revenus: revenuRow, biens: bienCard, pactifs: actifCard, pdettes: detteCard, bcomptes: compteCard, betf: etfCard, oritems: orCard, oeuvres: oeuvreCard, contrats: contratCard }[name] || ligneBudget;
    const pan = $('#panel'), pt = pan.scrollTop;
    el.innerHTML = items.length ? items.map(fn).join('') : `<p class="note">${name === 'enfants' ? 'Aucun enfant saisi.' : 'Aucun élément saisi.'}</p>`;
    pan.scrollTop = pt;
    if (name === 'budget') majTotalBudget();
    if (name === 'biens') majBoutonsBiens();
  }
  /* Une seule résidence principale : le bouton disparaît dès qu'elle est saisie et revient si elle est supprimée. */
  function majBoutonsBiens() {
    const el = $('#biens-btns'); if (!el) return;
    const aRP = S.biens.some(b => b.type === 'rp');
    el.innerHTML = (aRP ? '' : '<button type="button" class="btn small" data-act="add-rp">Ajouter la résidence principale</button> ') + '<button type="button" class="btn small" data-act="add-rs">Ajouter une résidence secondaire</button> <button type="button" class="btn small" data-act="add-bien">Ajouter un bien locatif</button>';
  }

  /* ---------- Événements du panneau ---------- */
  function setPath(o, path, v) {
    const ks = path.split('.'); const last = ks.pop();
    ks.reduce((x, k) => x[k], o)[last] = v;
  }
  function listOf(name) { if (name === 'enfants') return (S.foyer.enfantsListe = S.foyer.enfantsListe || []); if (name === 'pEnfants' || name === 'dons') { S.transmission = Object.assign({ petitsEnfants: [], donations: [], projet: {}, avApres70: {} }, S.transmission || {}); return name === 'pEnfants' ? S.transmission.petitsEnfants : S.transmission.donations; } return name === 'revenus' ? S.revenus : name === 'biens' ? S.biens : name === 'pactifs' ? S.patrimoine.actifs : name === 'pdettes' ? S.patrimoine.dettes : name === 'bcomptes' ? S.banque.comptes : name === 'betf' ? S.banque.etf : name === 'oritems' ? S.or.pieces : name === 'oeuvres' ? S.art.oeuvres : name === 'contrats' ? S.epargne.contrats : S.budget.lignes; }
  let pending = false;
  function schedule() { if (pending) return; pending = true; setTimeout(() => { pending = false; render(); }, 0); }
  function lire(el) {
    if (el.dataset.p) return el.dataset.p.split('.').reduce((o, k) => o[k], S);
    const it = listOf(el.dataset.l).find(x => x.id === el.dataset.id); return it ? it[el.dataset.k] : '';
  }
  function onField(e) {
    const el = e.target;
    if (el.dataset && el.dataset.ocr !== undefined) { if (e.type === 'change' || el.type === 'text' || el.type === 'number') ocrChamp(el); return; }
    if (el.id === 'ocr-fichier') { if (e.type === 'change') { lancerOCR(el.files && el.files[0]); el.value = ''; } return; }
    if (el.dataset && el.dataset.modefor) {
      ui.modes[el.dataset.modefor] = el.value;
      const inp = document.getElementById(el.dataset.modefor);
      if (inp) { const v = lire(inp); inp.value = v === '' ? '' : (el.value === 'mois' ? Math.round(num(v) / (num(inp.dataset.nm) || 12) * 100) / 100 : v); }
      return;
    }
    if (el.dataset && el.dataset.cj) {
      const li = S.budget.lignes.find(x => x.id === el.dataset.ci), it = li && contenuDe(li).find(x => x.id === el.dataset.cj);
      if (it) { it[el.dataset.cf] = el.dataset.cf === 'montant' ? (el.value === '' ? '' : Number(el.value)) : el.value; const carte = el.closest('.bcard'); if (carte) carte.querySelector('.bc-inclus').innerHTML = inclusHtml(li); schedule(); }
      return;
    }
    if (!el.matches || !el.matches('[data-p],[data-k]')) return;
    const t = el.dataset.t;
    let v;
    if (el.type === 'checkbox') v = el.checked;
    else if (t === 'num') {
      v = el.value === '' ? (el.dataset.e ? '' : 0) : Number(el.value);
      if (el.dataset.dual && ui.modes[el.id] === 'mois' && v !== '') v = Math.round(v * (num(el.dataset.nm) || 12) * 100) / 100;
    } else v = el.value;
    if (el.dataset.p && el.dataset.p !== 'foyer.annee') setPath(S, el.dataset.p, v);
    else if (el.dataset.l === 'revenus' && ['moisDebut', 'moisFin', 'anDebut', 'anFin'].includes(el.dataset.k)) {
      // période de versement : un montant saisi « par mois » garde sa valeur mensuelle (le total de l'année suit)
      const it = listOf('revenus').find(x => x.id === el.dataset.id);
      if (it) {
        const k = el.dataset.k, Y = anneeSimulee(S), avant = periodeRevenu(it, Y).n;
        if (avant > 0) it.mensuelRef = num(it.montant) / avant;
        it[k] = k.startsWith('an') ? (v === '' ? '' : Math.round(Number(v))) : Number(v);
        const aD = Math.round(num(it.anDebut)) || Y, aF = Math.round(num(it.anFin)) || Y;
        if (aD === aF) {
          if (k === 'moisDebut' && num(it.moisFin || 12) < it.moisDebut) it.moisFin = it.moisDebut;
          if (k === 'moisFin' && num(it.moisDebut || 1) > it.moisFin) it.moisDebut = it.moisFin;
        }
        const apres = periodeRevenu(it, Y).n;
        if (apres > 0 && avant !== apres && (ui.modes[`f-${it.id}-montant`] === 'mois' || avant === 0) && num(it.mensuelRef) > 0) it.montant = Math.round(num(it.mensuelRef) * apres * 100) / 100;
      }
    }
    else if (el.dataset.p === 'foyer.annee') {
      // autre année simulée : les revenus datés gardent leur montant mensuel (le total de l'année suit)
      const Y0 = anneeSimulee(S);
      setPath(S, 'foyer.annee', v === '' ? '' : Math.round(Number(v)));
      const Y1 = anneeSimulee(S);
      S.revenus.forEach(r => {
        if (r.type === 'prime' || r.type === 'interessement') return;
        const a = periodeRevenu(r, Y0).n, b = periodeRevenu(r, Y1).n;
        if (a > 0) r.mensuelRef = num(r.montant) / a;
        if (b > 0 && a !== b && num(r.mensuelRef) > 0) r.montant = Math.round(num(r.mensuelRef) * b * 100) / 100;
      });
    }
    else if (el.dataset.l === 'revenus' && el.dataset.k === 'type') {
      // nature changée : un libellé laissé par défaut (« Salaire 3 ») est vidé pour afficher la nouvelle nature
      const it = listOf('revenus').find(x => x.id === el.dataset.id);
      if (it) { if (/^Salaire \d+$/.test(it.libelle || '')) it.libelle = ''; it.type = v; }
    }
    else if (el.dataset.k === 'sansCredit') { const it = listOf(el.dataset.l).find(x => x.id === el.dataset.id); if (it) it.credit = !v; }   // case inverse de « credit »
    else { const it = listOf(el.dataset.l).find(x => x.id === el.dataset.id); if (it) it[el.dataset.k] = v; }
    if (el.dataset.l === 'budget') {
      const carte = el.closest('.bcard'), li = S.budget.lignes.find(x => x.id === el.dataset.id);
      if (carte && li) { carte.querySelector('.bc-head').innerHTML = teteLigne(li); majTotalBudget(); }
    }
    if (el.dataset.l === 'budget' && el.dataset.k === 'cat') { const rw = el.closest('.bcard'); if (rw) rw.style.setProperty('--kc', catCol(el.value)); }
    if (el.dataset.l === 'oritems' && (el.dataset.k === 'preset' || el.dataset.k === 'cat')) {
      const li = S.or.pieces.find(x => x.id === el.dataset.id);
      if (li) {
        if (el.dataset.k === 'cat') { const premier = OR_PRESETS.find(p => p.cat === v); if (premier) li.preset = premier.k; }
        const p = orPreset(li.preset); if (p) { li.cat = p.cat; li.poids = p.poids; li.titre = p.titre; }
      }
    }
    if (el.dataset.l === 'contrats') {
      const carte = el.closest('.bcard'), li = S.epargne.contrats.find(x => x.id === el.dataset.id);
      if (carte && li) carte.querySelector('.bc-head').innerHTML = teteContrat(li);
    }
    if (el.dataset.l === 'oeuvres') {
      const carte = el.closest('.bcard'), li = S.art.oeuvres.find(x => x.id === el.dataset.id);
      if (carte && li) carte.querySelector('.bc-head').innerHTML = teteOeuvre(li);
    }
    if (el.dataset.l === 'oritems') {
      const carte = el.closest('.bcard'), li = S.or.pieces.find(x => x.id === el.dataset.id);
      if (carte && li) carte.querySelector('.bc-head').innerHTML = teteOr(li);
    }
    if (el.dataset.l === 'bcomptes' || el.dataset.l === 'betf') {
      const carte = el.closest('.bcard'), li = listOf(el.dataset.l).find(x => x.id === el.dataset.id);
      if (carte && li) carte.querySelector('.bc-head').innerHTML = el.dataset.l === 'bcomptes' ? teteCompte(li) : teteETF(li);
    }
    if (el.dataset.l === 'pactifs' || el.dataset.l === 'pdettes') {
      const carte = el.closest('.bcard'), li = listOf(el.dataset.l).find(x => x.id === el.dataset.id);
      if (carte && li) carte.querySelector('.bc-head').innerHTML = el.dataset.l === 'pactifs' ? teteActif(li) : teteDette(li);
    }
    if (el.dataset.l === 'biens' || el.dataset.l === 'revenus') {
      const carte = el.closest('.bcard'), li = (el.dataset.l === 'biens' ? S.biens : S.revenus).find(x => x.id === el.dataset.id);
      if (carte && li) carte.querySelector('.bc-head').innerHTML = el.dataset.l === 'biens' ? teteBien(li) : teteRevenu(li);
    }
    if (el.dataset.p) { const sc = el.closest('.scard'); if (sc) sc.querySelector('.bc-head').innerHTML = teteSection(sc.dataset.secCard); }
    if (e.type === 'change' && el.dataset.rs) {
      const id = el.id;
      if (el.dataset.l) renderList(el.dataset.l);
      else if (el.dataset.p === 'foyer.situation') majFoyerDependants(true);
      else if (el.dataset.p === 'foyer.annee') renderList('revenus');
      else if (el.dataset.p === 'budget.mensu.ir') majMensuPAS();
      else if (el.dataset.p === 'opt.changementAuto') majBascule();
      const again = document.getElementById(id); if (again) again.focus({ preventScroll: true });
    }
    if (e.type === 'change' && /^foyer\.prenom[12]$/.test(el.dataset.p || '')) majFoyerDependants(false);   // sans toucher au curseur
    if (el.dataset.l === 'enfants') syncEnfants();
    if (e.type === 'change' && (el.dataset.l === 'enfants' || el.dataset.l === 'pEnfants') && (el.dataset.k === 'prenom' || el.dataset.k === 'naissance')) { renderList('dons'); if (el.dataset.l === 'enfants') renderList('pEnfants'); const again = document.getElementById(el.id); if (again) again.focus({ preventScroll: true }); }
    schedule();
  }
  /* La situation et les prénoms changent les libellés et les champs « titulaire » / « propriétaire » : on recompose ces cartes. */
  function majFoyerDependants(avecFoyer) {
    for (const id of avecFoyer ? ['foyer', 'autres'] : ['autres']) { const c = document.querySelector(`[data-sec-card="${id}"]`); if (c) c.outerHTML = corpsSection(id); }
    ['revenus', 'biens', 'bcomptes', 'betf', 'contrats', 'pactifs', 'enfants', 'dons'].forEach(renderList);
    const st = document.getElementById('sec-transmission'); if (st) { st.querySelector('.body').innerHTML = sectionTransmission(); ['pEnfants', 'dons'].forEach(renderList); }
  }
  function ajouter(list, item) { list.push(item); }
  function onClick(e) {
    const bo = e.target.closest && e.target.closest('[data-act^="ocr-"]');
    if (bo) {
      if (bo.dataset.act === 'ocr-choisir') { const f = document.getElementById('ocr-fichier'); if (f && pont('ocr')) f.click(); }
      else if (bo.dataset.act === 'ocr-annuler') { ui.ocr = null; majOCR(); }
      else if (bo.dataset.act === 'ocr-valider') validerOCR();
      return;
    }
    const b = e.target.closest('[data-act]'); if (!b) return;
    const act = b.dataset.act;
    if (act === 'veille-verifier') { const br = pont('veille'); if (br) { br.postMessage({ action: 'verifier' }); statut('Vérification des actualités officielles en cours…'); } verifierOpenFisca(true); }
    else if (act === 'of-verifier') verifierOpenFisca(true);
    else if (act === 'achat-profil') {
      const a = Object.assign({}, etatVide().opt.achat, S.opt.achat || {}); if (!(num(a.prix) > 0)) return;
      const S2 = JSON.parse(JSON.stringify(S)), nb = bienAchat(S2, a); nb.id = uid('b'); nb.nom = 'Achat envisagé'; S2.biens.push(nb);
      const nom = (profilActif().nom + ' · avec l’achat envisagé').slice(0, 80);
      creerProfil(nom, S2, JSON.parse(JSON.stringify(ui.modes || {})));
      statut('Nouveau profil « ' + nom + ' » créé : comparez-le avec votre profil d’origine dans la Synthèse.');
    }
    else if (act === 'piste-profil') {
      const p = ui.pistes && ui.pistes.pistes.find(x => x.id === b.dataset.id); if (!p) return;
      const nom = (profilActif().nom + ' · ' + p.titre).slice(0, 80);
      creerProfil(nom, JSON.parse(JSON.stringify(p.S)), JSON.parse(JSON.stringify(ui.modes || {})));
      statut('Nouveau profil « ' + nom + ' » créé avec cette piste : comparez-le à votre profil d’origine.');
    }
    else if (act === 'of-appliquer' || act === 'of-ignorer' || act === 'of-retablir') ofAction(act, b.dataset.cle);
    else if (act === 'veille-lu') veilleMarquerLu();
    else if (act === 'add-revenu') { const nr = nouveauRevenu('salaire', { libelle: 'Salaire ' + (S.revenus.length + 1) }); ui.editRevenus[nr.id] = true; ajouter(S.revenus, nr); renderList('revenus'); schedule(); }
    else if (act === 'add-prime') { const nr = nouveauRevenu('prime', { libelle: 'Prime', saisie: 'brut' }); ui.editRevenus[nr.id] = true; ajouter(S.revenus, nr); renderList('revenus'); schedule(); }
    else if (act === 'add-inclus' || act === 'add-inclus-autre' || act === 'rm-inclus') {
      const li = S.budget.lignes.find(x => x.id === b.dataset.id);
      if (li) {
        if (!Array.isArray(li.contenu)) li.contenu = [];
        if (act === 'add-inclus') li.contenu.push({ id: uid('i'), type: b.dataset.type, libelle: '', montant: '' });
        else if (act === 'add-inclus-autre') li.contenu.push({ id: uid('i'), type: 'autre', libelle: '', montant: '' });
        else li.contenu = li.contenu.filter(x => x.id !== b.dataset.j);
        renderList('budget'); schedule();
        if (act !== 'rm-inclus') { const f = document.querySelector(`[data-ligne="${li.id}"] .inc-rows .inc-row:last-child .inc-lib`); if (f) f.focus(); }
      }
    }
    else if (act === 'edit-revenu') { ui.editRevenus[b.dataset.id] = !ui.editRevenus[b.dataset.id]; renderList('revenus'); updateDerived(); }
    else if (act === 'revenu-actif') { const rv = S.revenus.find(x => x.id === b.dataset.id); if (rv) { rv.actif = !!b.checked; renderList('revenus'); schedule(); statut(rv.actif ? `« ${rv.libelle || 'Revenu'} » est de nouveau pris en compte.` : `« ${rv.libelle || 'Revenu'} » est mis de côté : il n’entre plus dans les calculs.`); } }
    else if (act === 'bien-actif') { const bien = S.biens.find(x => x.id === b.dataset.id); if (bien) { bien.actif = !!b.checked; renderList('biens'); schedule(); statut(bien.actif ? `« ${bien.nom || 'Bien'} » est de nouveau pris en compte.` : `« ${bien.nom || 'Bien'} » est mis de côté : il n’entre plus dans les calculs.`); } }
    else if (act === 'edit-bien') { ui.openBiens[b.dataset.id] = !ui.openBiens[b.dataset.id]; renderList('biens'); updateDerived(); }
    else if (act === 'edit-sec') { const id = b.dataset.sec; ui.editSec[id] = !ui.editSec[id]; const carte = document.querySelector('[data-sec-card="' + id + '"]'), pan = $('#panel'), pt = pan.scrollTop; carte.outerHTML = corpsSection(id); pan.scrollTop = pt; if (ui.editSec[id] && R) majPartsInfo(); habiller(document.querySelector('[data-sec-card="' + id + '"]')); }
    else if (act === 'mensu-preset') {
      const v = b.dataset.v === 'annuel' ? 'annuel' : 'mensuel', m = S.budget.mensu;
      Object.assign(m, { ir: v, ps: v, ifi: v, cehr: v, cotis: v, tf: v === 'annuel' ? 'octobre' : 'mensuel' });
      ['ir', 'ps', 'ifi', 'cehr', 'cotis', 'tf'].forEach(k => { const s = document.querySelector('[data-p="budget.mensu.' + k + '"]'); if (s) s.value = m[k]; });
      majMensuPAS(); const sc = document.querySelector('[data-sec-card="mensu"]'); if (sc) sc.querySelector('.bc-head').innerHTML = teteSection('mensu');
      schedule(); statut(v === 'annuel' ? 'Tous les impôts sont payés une fois par an.' : 'Tous les impôts sont lissés chaque mois.');
    }
    else if (act === 'profil-nouveau') { creerProfil(nomLibre('Nouveau profil'), etatVide(), {}); const n = $('#profil-nom'); n.focus(); n.select(); statut('Nouveau profil créé : saisissez son nom.'); }
    else if (act === 'profil-dupliquer') { const q = profilActif(); creerProfil(nomLibre(q.nom + ' (copie)'), JSON.parse(JSON.stringify(S)), JSON.parse(JSON.stringify(ui.modes))); statut('Profil dupliqué.'); }
    else if (act === 'profil-supprimer') { supprimerProfil(); }
    else if (act === 'annexes') { const a = document.getElementById('annexes'); a.open = true; const t = document.getElementById('annexe-' + (b.dataset.cible || 'methode')); if (t) t.open = true; a.scrollIntoView({ behavior: 'smooth', block: 'start' }); }
    else if (act === 'goto') { const d = document.getElementById('sec-' + b.dataset.sec); if (d) { d.open = true; d.scrollIntoView({ behavior: 'smooth', block: 'start' }); } }
    else if (act === 'fold-all' || act === 'open-all') { $$('#panel details.sec').forEach(d => { d.open = act === 'open-all'; }); }
    else if (act === 'aide') { ouvrirTuto(0); }
    else if (act === 'sauver') { sauvegarderMaintenant(false); }
    else if (act === 'options') { ouvrirOptions(); }
    else if (act === 'toggle-panel') { const solo = $('.layout').classList.toggle('solo'); b.setAttribute('aria-pressed', solo); b.textContent = solo ? 'Afficher la saisie' : 'Masquer la saisie'; setTimeout(drawCharts, 60); }
    else if (act === 'add-bien') { const nb = nouveauBien('meuble_ld', { nom: 'Bien ' + (S.biens.length + 1), credit: false, creditMode: 'calcul' }); ui.openBiens[nb.id] = true; ajouter(S.biens, nb); renderList('biens'); schedule(); }
    else if (act === 'add-rs') { const nb = nouveauBien('rs', { nom: 'Résidence secondaire', credit: false, creditMode: 'calcul' }); ui.openBiens[nb.id] = true; ajouter(S.biens, nb); renderList('biens'); schedule(); }
    else if (act === 'add-rp') { const nb = nouveauBien('rp', { nom: 'Résidence principale', occupation: 'proprietaire', credit: false, creditMode: 'calcul' }); ui.openBiens[nb.id] = true; ajouter(S.biens, nb); renderList('biens'); schedule(); }
    else if (act === 'add-ligne') { const nl = nouvelleLigneBudget('Autres', '', 0); ui.editLignes[nl.id] = true; ajouter(S.budget.lignes, nl); renderList('budget'); schedule(); const nf = document.querySelector(`[data-ligne="${nl.id}"] input[data-k=libelle]`); if (nf) nf.focus({ preventScroll: false}); }
    else if (act === 'add-actif') { const na = nouvelActif(b.dataset.type); ui.editLignes[na.id] = true; S.patrimoine.actifs.push(na); renderList('pactifs'); schedule(); const nf = document.querySelector(`[data-pat="${na.id}"] input[data-k=valeur]`); if (nf) nf.focus(); }
    else if (act === 'add-or') { const sel = document.getElementById('or-add-type'), no = nouvelOr(sel ? sel.value : 'l100'); ui.editLignes[no.id] = true; S.or.pieces.push(no); renderList('oritems'); schedule(); const nf = document.querySelector(`[data-pat="${no.id}"] input[data-k=qte]`); if (nf) nf.focus(); }
    else if (act === 'add-contrat') { const sel = document.getElementById('epa-add-type'), nc = nouveauContrat(sel ? sel.value : 'assurancevie'); ui.editLignes[nc.id] = true; S.epargne.contrats.push(nc); renderList('contrats'); schedule(); const nf = document.querySelector(`[data-pat="${nc.id}"] input[data-k=libelle]`); if (nf) nf.focus(); }
    else if (act === 'add-oeuvre') { const sel = document.getElementById('art-add-type'), no = nouvelleOeuvre(sel ? sel.value : 'peinture'); ui.editLignes[no.id] = true; S.art.oeuvres.push(no); renderList('oeuvres'); schedule(); const nf = document.querySelector(`[data-pat="${no.id}"] input[data-k=libelle]`); if (nf) nf.focus(); }
    else if (act === 'or-refresh') { chargerCoursOr(true); }
    else if (act === 'add-compte') { const nc = nouveauCompte(b.dataset.type); ui.editLignes[nc.id] = true; S.banque.comptes.push(nc); renderList('bcomptes'); schedule(); const nf = document.querySelector(`[data-pat="${nc.id}"] input[data-k=libelle]`); if (nf) nf.focus(); }
    else if (act === 'add-etf') { const ne = nouvelETF(); ui.editLignes[ne.id] = true; S.banque.etf.push(ne); renderList('betf'); schedule(); const nf = document.querySelector(`[data-pat="${ne.id}"] input[data-k=libelle]`); if (nf) nf.focus(); }
    else if (act === 'add-dette') { const nd = nouvelleDette(); ui.editLignes[nd.id] = true; S.patrimoine.dettes.push(nd); renderList('pdettes'); schedule(); const nf = document.querySelector(`[data-pat="${nd.id}"] input[data-k=libelle]`); if (nf) nf.focus(); }
    else if (act === 'edit-pat') { ui.editLignes[b.dataset.id] = !ui.editLignes[b.dataset.id]; renderList(b.dataset.l); }
    else if (act === 'payeur') { const li = S.budget.lignes.find(x => x.id === b.dataset.id); if (li) { li.payeur = b.dataset.v === 'commun' ? '' : b.dataset.v; const g = b.parentNode; g.querySelectorAll('button').forEach(x => { const on = x === b; x.classList.toggle('on', on); x.setAttribute('aria-pressed', on); }); schedule(); } }
    else if (act === 'edit-ligne') { ui.editLignes[b.dataset.id] = !ui.editLignes[b.dataset.id]; renderList('budget'); }
    else if (act === 'rm') { const l = listOf(b.dataset.l); const i = l.findIndex(x => x.id === b.dataset.id); if (i >= 0) l.splice(i, 1); renderList(b.dataset.l); if (b.dataset.l === 'enfants') { syncEnfants(); renderList('pEnfants'); renderList('dons'); } if (b.dataset.l === 'pEnfants') renderList('dons'); schedule(); }
    else if (act === 'add-enfant') { listOf('enfants').push({ id: nid('e'), prenom: '', naissance: '', rattache: 'plein', handicap: false }); renderList('enfants'); syncEnfants(); renderList('pEnfants'); renderList('dons'); schedule(); }
    else if (act === 'add-pEnfant') { listOf('pEnfants').push({ id: nid('g'), prenom: '', naissance: '', parent: '', handicap: false }); renderList('pEnfants'); renderList('dons'); schedule(); }
    else if (act === 'add-don') { listOf('dons').push({ id: nid('d'), donateur: '1', beneficiaire: '', annee: '', montant: '', nature: 'classique' }); renderList('dons'); schedule(); }
    else if (act === 'th') { const bien = S.biens.find(x => x.id === b.dataset.id); if (bien) { bien.th = Math.round(estimTH(bien)); renderList('biens'); schedule(); } }
    else if (act === 'tf') { const bien = S.biens.find(x => x.id === b.dataset.id); if (bien) { bien.tf = Math.round(estimTF(bien)); renderList('biens'); schedule(); } }
    else if (act === 'preset') { let ok = true; try { ok = confirm('Remplacer la saisie du profil actuel par ce préréglage ? Pour conserver l’actuelle, créez ou dupliquez un profil d’abord.'); } catch (err) { ok = true; } if (ok) chargerPreset($('#preset').value); }
    else if (act === 'export-json') { telecharger('simulation-' + (profilActif().nom.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-zA-Z0-9]+/g, '-').replace(/^-|-$/g, '').toLowerCase() || 'foyer') + '.json', JSON.stringify(S, null, 2), 'application/json'); statut('Simulation exportée au format JSON.'); }
    else if (act === 'export-csv') { telecharger('detail-simulation.csv', '﻿' + exportCSV(), 'text/csv;charset=utf-8'); statut('Détail exporté au format CSV.'); }
    else if (act === 'import') { $('#file-import').click(); }
    else if (act === 'share') { partager(); }
    else if (act === 'print') { preparerRapport(); if (pont('imprimer')) pont('imprimer').postMessage('imprimer'); else window.print(); }
    else if (act === 'pdf') {
      preparerRapport();
      const d = new Date(), nom = `Feel Good Patrimoine - ${profilActif().nom || 'Synthèse'} - ${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}.pdf`;
      if (pont('pdf')) pont('pdf').postMessage({ nom });
      else { statut('Dans la fenêtre d’impression, choisissez « Enregistrer au format PDF ».'); window.print(); }
    }
    schedule();
  }
  function chargerPreset(k) {
    if (!PRESETS[k]) return;
    S = PRESETS[k].build(); ui.openBiens = {}; ui.modes = {};
    renderPanel(); schedule(); statut('Préréglage chargé : ' + PRESETS[k].label + '.');
  }

  /* ---------- Import, export, partage (aucun stockage persistant) ---------- */
  const pont = nom => window.webkit && window.webkit.messageHandlers && window.webkit.messageHandlers[nom];
  function telecharger(nom, texte, mime) {
    if (pont('exporter')) { pont('exporter').postMessage({ nom, texte }); return; }
    const blob = new Blob([texte], { type: mime });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = nom;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  }
  function fusion(def, src) {
    const out = JSON.parse(JSON.stringify(def));
    for (const k of Object.keys(out)) {
      if (src[k] === undefined) continue;
      if (Array.isArray(out[k])) out[k] = Array.isArray(src[k]) ? src[k] : out[k];
      else if (out[k] && typeof out[k] === 'object') out[k] = k === 'budget' ? Object.assign(out[k], src[k]) : Object.assign(out[k], src[k]);
      else out[k] = src[k];
    }
    return out;
  }
  function chargerEtat(obj) {
    S = normaliserEtat(obj); ui.openBiens = {};
    let maxId = 0;
    [].concat(S.revenus, S.biens, S.budget.lignes, S.patrimoine.actifs, S.patrimoine.dettes, S.banque.comptes, S.banque.etf, S.or.pieces, S.art.oeuvres, S.epargne.contrats).forEach(x => { const m = /(\d+)$/.exec(String(x.id || '')); if (m && +m[1] > maxId) maxId = +m[1]; });
    if (maxId > _uid) _uid = maxId;
    renderPanel(); render();
  }
  function normaliserEtat(obj) {
    const e = fusion(etatVide(), obj);
    e.revenus = (e.revenus || []).map(r => Object.assign(nouveauRevenu(r.type), r));
    e.biens = (e.biens || []).map(b => Object.assign(nouveauBien(b.type), b));
    e.biens.forEach(b => { if (num(b.prixVente) > 0) { b.valeur = num(b.prixVente); b.prixVente = ''; } });   // un seul prix de vente estimé : l'ancien « prix envisagé » devient la valeur du bien
    e.patrimoine.actifs = (e.patrimoine.actifs || []).map(a => Object.assign(nouvelActif(a.type), a));
    e.patrimoine.dettes = (e.patrimoine.dettes || []).map(d => Object.assign(nouvelleDette(), d));
    e.banque.comptes = (e.banque.comptes || []).map(c => Object.assign(nouveauCompte(c.type), c));
    e.banque.etf = (e.banque.etf || []).map(x => Object.assign(nouvelETF(), x));
    e.or.pieces = (e.or.pieces || []).map(x => Object.assign(nouvelOr(x.preset), x));
    e.art.oeuvres = (e.art.oeuvres || []).map(x => Object.assign(nouvelleOeuvre(x.type), x));
    e.epargne.contrats = (e.epargne.contrats || []).map(x => Object.assign(nouveauContrat(x.type), x));
    e.budget.lignes = (e.budget.lignes || []).map(l => Object.assign(nouvelleLigneBudget('Autres', '', 0), l));
    if (!(e.foyer.enfantsListe || []).length && (num(e.foyer.enfants) > 0 || num(e.foyer.enfantsAlt) > 0)) {   // anciens profils : compteurs → fiches enfants
      e.foyer.enfantsListe = [];
      for (let i = 0; i < Math.floor(num(e.foyer.enfants)); i++) e.foyer.enfantsListe.push({ id: nid('e'), prenom: '', naissance: '', rattache: 'plein', handicap: false });
      for (let i = 0; i < Math.floor(num(e.foyer.enfantsAlt)); i++) e.foyer.enfantsListe.push({ id: nid('e'), prenom: '', naissance: '', rattache: 'alterne', handicap: false });
    }
    e.transmission.projet = Object.assign({}, etatVide().transmission.projet, e.transmission.projet || {});
    e.transmission.avApres70 = Object.assign({ 1: '', 2: '' }, e.transmission.avApres70 || {});
    const mm = modesImpots(e);                                   // rend explicite le calendrier de chaque impôt (ancien réglage commun repris)
    e.budget.mensu = Object.assign({}, e.budget.mensu, { ir: mm.ir, ps: mm.ps, ifi: mm.ifi, cehr: mm.cehr, cotis: mm.cotis, tf: mm.tf });
    return e;
  }
  /* ---------- Profils enregistrés automatiquement ---------- */
  const CLE = 'simulateur-fiscal-brouillon-v1';
  const CLE2 = 'simulateur-fiscal-profils-v2';
  let store = { v: 2, actif: null, profils: [] };
  let tSauve = null;
  // ---------------------------------------------------------------------------
  // Rapport PDF / impression : document A4 dédié, synthétique (et non la page entière)
  // ---------------------------------------------------------------------------
  // Points de vigilance (à afficher partout où l'app chiffre un projet : pied de page, rapport, simulateur d'achat, pistes)
  const VIGILANCE = ['L’application ne donne pas de conseil en investissement personnalisé.', 'Aucune promesse de rendement ni de défiscalisation : les résultats sont des estimations établies sur vos saisies et les règles fiscales en vigueur.', 'Elle ne remplace pas un expert-comptable, un notaire, un conseiller en gestion de patrimoine ni l’administration fiscale.'];
  const vigilanceCourte = () => `<p class="note vigilance-c"><strong>Outil pédagogique :</strong> ${VIGILANCE.map(esc).join(' ')}</p>`;
  const LOGO_RAPPORT = '<svg viewBox="0 0 64 64" width="34" height="34" aria-hidden="true"><rect width="64" height="64" rx="15" fill="#14b8a6"/><g transform="translate(8.5,9) scale(.73)"><path d="M20 4H44A16 16 0 0 1 60 20V36A16 16 0 0 1 44 52H25L13.5 60.5C12.2 61.4 10.6 60.4 10.9 58.9L12.2 50.6A16 16 0 0 1 4 36V20A16 16 0 0 1 20 4Z" fill="#fff"/><g fill="none" stroke="#0b7c72" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"><path d="M18 28L32 16L46 28"/><path d="M22 25V40H42V25"/><path d="M29 40V32H35V40"/></g></g></svg>';
  function rapportHTML(R) {
    const T = R.taxes, A = R.A, S = R.S, P = R.patri, d = new Date();
    const m = v => eur(v / 12), neg = v => (v < 0 ? '−' + NBSP + eur(-v) : eur(v));
    const fo = S.foyer || {}, couple = !!(R.parPersonne && R.parPersonne.couple);
    const nbBiens = A.biens.length;
    const descr = [couple ? 'Couple' : 'Personne seule', (num(fo.enfants) + num(fo.enfantsAlt)) > 0 ? (num(fo.enfants) + num(fo.enfantsAlt)) + ' enfant' + ((num(fo.enfants) + num(fo.enfantsAlt)) > 1 ? 's' : '') : '', fmtNum(R.IR.parts, 2).replace(/,00$/, '') + ' parts', nbBiens ? nbBiens + (nbBiens > 1 ? ' biens' : ' bien') : ''].filter(Boolean).join(' · ');
    const statutM = A.meuble && A.meuble.length ? (R.lmp ? 'LMP' : 'LMNP') : '';
    const tauxPrel = R.ressources > 0 ? T.total / R.ressources : 0;
    const tuile = (lab, val, sub, c) => `<div class="rp-kpi" style="--c:${c}"><span>${lab}</span><strong>${val}</strong><small>${sub}</small></div>`;
    const kpis = `<div class="rp-kpis">
      ${tuile('Ressources de l’année', eur(R.ressources), m(R.ressources) + ' par mois', 'var(--k-res)')}
      ${tuile('Impôts et prélèvements', eur(T.total), pct(tauxPrel) + ' des ressources', 'var(--k-ir)')}
      ${tuile('Reste après budget', m(R.reste) + '<em> / mois</em>', neg(R.reste) + ' sur l’année', R.reste < 0 ? 'var(--red)' : 'var(--k-reste)')}
      ${tuile('Patrimoine net', eur(P.net), 'brut ' + eur(P.brut) + (P.dettes > 0.5 ? ' · dettes ' + eur(P.dettes) : ''), 'var(--k-pat)')}
      ${tuile('Tranche marginale', pct(R.IR.tmi, 0), 'taux moyen ' + pct(R.revFinal > 0 ? R.irNet / R.revFinal : 0), 'var(--k-ps)')}
      ${tuile('Immobilier', statutM || (nbBiens ? nbBiens + (nbBiens > 1 ? ' biens' : ' bien') : '—'), R.F && R.F.libelle && A.nu && A.nu.length ? esc(R.F.libelle) : (statutM ? (R.M && R.M.libelle ? 'meublé : ' + esc(R.M.libelle) : 'location meublée') : (R.ifi.assujetti ? 'redevable de l’IFI' : 'non redevable de l’IFI')), 'var(--k-immo)')}
    </div>`;
    // où va chaque euro
    const seg = [['Impôts', Math.max(0, T.ir) + T.cehr + T.ifi, 'var(--k-ir)'], ['Prélèvements sociaux et cotisations', T.ps + T.cotisLMP + T.cotisMicro, 'var(--k-ps)'], ['Immobilier : charges, taxes, crédits', R.chargesImmo, 'var(--k-immo)'], ['Budget courant', R.budget.total, 'var(--k-bud)'], ['Reste', Math.max(0, R.reste), 'var(--k-reste)']].filter(x => x[1] > 0.5);
    const totSeg = seg.reduce((a, x) => a + x[1], 0) || 1;
    const euro = `<div class="rp-bar">${seg.map(x => `<span style="width:${(x[1] / totSeg * 100).toFixed(2)}%;background:${x[2]}"></span>`).join('')}</div>
      <ul class="rp-leg">${seg.map(x => `<li><i style="background:${x[2]}"></i>${x[0]}<b>${m(x[1])}</b><small>${pct(x[1] / totSeg, 0)}</small></li>`).join('')}</ul>`;
    // impôts
    const imp = [['Impôt sur le revenu', T.ir], ['Contribution sur les hauts revenus', T.cehr], ['Prélèvements sociaux', T.ps], ['Cotisations sociales (LMP, tourisme)', T.cotisLMP], ['Cotisations micro-entrepreneur', T.cotisMicro], ['Impôt sur la fortune immobilière', T.ifi], ['Taxes foncières', T.tf], ['Taxe d’habitation (résidence secondaire)', T.th]].filter(x => Math.abs(x[1]) > 0.5);
    const tImp = `<table class="rp-t"><thead><tr><th>Impôt</th><th>Par an</th><th>Par mois</th></tr></thead><tbody>${imp.map(x => `<tr><td>${x[0]}</td><td>${eur(x[1])}</td><td>${m(x[1])}</td></tr>`).join('')}<tr class="tot"><td>Total</td><td>${eur(T.total)}</td><td>${m(T.total)}</td></tr></tbody></table>
      <p class="rp-n">Revenu net imposable ${eur(R.revFinal)} · ${fmtNum(R.IR.parts, 2).replace(/,00$/, '')} parts · tranche ${pct(R.IR.tmi, 0)}.</p>`;
    // mois type
    const mois = `<table class="rp-t"><tbody>
      <tr><td>Ressources</td><td>${m(R.ressources)}</td></tr>
      <tr><td>Impôts et prélèvements</td><td>−${NBSP}${m(T.total)}</td></tr>
      <tr><td>Charges immobilières et crédits (hors taxes)</td><td>−${NBSP}${m(Math.max(0, R.chargesImmo - T.tf - T.th))}</td></tr>
      <tr><td>Budget courant</td><td>−${NBSP}${m(R.budget.total)}</td></tr>
      <tr class="tot"><td>Reste après budget</td><td>${R.reste < 0 ? '−' + NBSP + m(-R.reste) : m(R.reste)}</td></tr></tbody></table>`;
    // immobilier
    let immo = '';
    if (nbBiens) {
      const lignes = A.biens.map(dd => {
        const cash = dd.loyers - dd.cashCharges - dd.mensualites, crd = dd.cr && dd.cr.dette > 0 ? eur(dd.cr.dette) : '—';
        return `<tr><td><i class="rp-p" style="background:${coulBien(dd.b.id)}"></i>${esc(dd.b.nom || 'Bien')}${(LIB_COUL[typeDe(dd.b.id)] || '') !== (dd.b.nom || '') ? `<small>${esc(LIB_COUL[typeDe(dd.b.id)] || '')}</small>` : ''}</td><td>${num(dd.b.valeur) > 0 ? eur(num(dd.b.valeur)) : '—'}</td><td>${dd.loyers > 0 ? eur(dd.loyers) : '—'}</td><td>${eur(dd.cashCharges + dd.mensualites)}</td><td class="${cash < 0 ? 'neg' : ''}">${neg(cash)}</td><td>${crd}</td></tr>`;
      }).join('');
      const tv = A.biens.reduce((a, dd) => a + num(dd.b.valeur), 0), tc = A.biens.reduce((a, dd) => a + dd.loyers - dd.cashCharges - dd.mensualites, 0), td = A.biens.reduce((a, dd) => a + (dd.cr && dd.cr.dette > 0 ? dd.cr.dette : 0), 0);
      const reg = [A.nu && A.nu.length && R.F ? 'Location nue : ' + esc(R.F.libelle || '') : '', statutM ? 'Location meublée : ' + statutM + (R.M && R.M.libelle ? ', ' + esc(R.M.libelle) : '') : '', R.ifi.assujetti ? 'IFI : ' + eur(T.ifi) : ''].filter(Boolean).join(' · ');
      immo = `<section class="rp-s"><h2>Immobilier</h2><table class="rp-t rp-immo"><thead><tr><th>Bien</th><th>Valeur</th><th>Loyers / an</th><th>Charges et crédit / an</th><th>Solde / an</th><th>Reste dû</th></tr></thead><tbody>${lignes}<tr class="tot"><td>Total</td><td>${eur(tv)}</td><td>${eur(A.loyers)}</td><td>${eur(A.cashCharges + A.mensualites)}</td><td>${neg(tc)}</td><td>${td > 0 ? eur(td) : '—'}</td></tr></tbody></table>${reg ? `<p class="rp-n">${reg}. Solde avant impôt sur les loyers.</p>` : ''}</section>`;
    }
    // patrimoine
    const don = donutPatrimoine(R);
    const patri = don ? `<section class="rp-s"><h2>Patrimoine</h2><div class="rp-donut">${don}</div></section>` : '';
    // chacun
    let chacun = '';
    const PP = R.parPersonne;
    if (PP && PP.couple && PP.personnes.length > 1) {
      const pp = PP.personnes, row = (l, f, cls) => `<tr${cls ? ` class="${cls}"` : ''}><td>${l}</td>${pp.map(p => `<td>${f(p)}</td>`).join('')}</tr>`;
      chacun = `<section class="rp-s"><h2>Chacun</h2><table class="rp-t"><thead><tr><th>Par mois</th>${pp.map(p => `<th>${esc(p.nom)}</th>`).join('')}</tr></thead><tbody>
        ${row('Ressources', p => m(p.ressources))}${row('Impôts et prélèvements', p => m(p.impots && p.impots.total || 0))}${row('Immobilier : charges, taxes et crédits', p => m(Math.max(0, p.ressources - (p.impots && p.impots.total || 0) - p.disponible)))}${row('Budget à sa charge', p => m(p.budget || 0))}${row('Reste après budget', p => (p.reste < 0 ? '−' + NBSP + m(-p.reste) : m(p.reste)), 'tot')}</tbody></table></section>`;
    }
    // projection
    let proj = '';
    try {
      const PJ = projection(S, 10), an = PJ.annees;
      if (an.length) {
        const pts = [0, 2, 4, 6, 9].filter(i => an[i]).map(i => an[i]);
        const ev = an.filter(a => a.evenements && a.evenements.length).slice(0, 5).map(a => `<li><b>${a.annee}</b> ${esc(a.evenements.join(', '))}</li>`).join('');
        proj = `<section class="rp-s"><h2>Dans 10 ans</h2><table class="rp-t"><thead><tr><th></th>${pts.map(a => `<th>${a.annee}</th>`).join('')}</tr></thead><tbody>
          <tr><td>Reste après budget / mois</td>${pts.map(a => `<td>${a.reste < 0 ? '−' + NBSP + m(-a.reste) : m(a.reste)}</td>`).join('')}</tr>
          <tr><td>Dettes</td>${pts.map(a => `<td>${eur(a.dettes)}</td>`).join('')}</tr>
          <tr class="tot"><td>Patrimoine net</td>${pts.map(a => `<td>${eur(a.net)}</td>`).join('')}</tr></tbody></table>
          ${ev ? `<ul class="rp-ev">${ev}</ul>` : ''}
          <p class="rp-n">Hypothèses par an : revenus ${fmtNum(num(PJ.hypotheses.revenus), 1)} %, loyers ${fmtNum(num(PJ.hypotheses.loyers), 1)} %, dépenses ${fmtNum(num(PJ.hypotheses.depenses), 1)} %, valeur des biens ${fmtNum(num(PJ.hypotheses.valeurs), 1)} % ; barème fiscal ${CFG.millesime.bareme} conservé.</p></section>`;
      }
    } catch (e) { proj = ''; }
    // points d'attention
    const pts = [];
    (R.bascule && R.bascule.alertes || []).forEach(a => pts.push(typeof a === 'string' ? a : (a.texte || a.titre || '')));
    (R.avertissements || []).forEach(a => pts.push(typeof a === 'string' ? a : (a.texte || a.msg || '')));
    const propre = t => String(t).replace(/<[^>]+>/g, '').trim();
    // ---- l'essentiel, en phrases ----
    const credit = A.mensualites || 0, effort = R.ressources > 0 ? credit / R.ressources : 0;
    const ess = [
      R.reste >= 0 ? `Après impôts, charges immobilières et budget, il reste <b>${m(R.reste)} par mois</b> (${eur(R.reste)} sur l’année).`
                   : `Les dépenses dépassent les ressources de <b>${m(-R.reste)} par mois</b> (${eur(-R.reste)} sur l’année).`,
      `Les impôts et prélèvements atteignent <b>${eur(T.total)}</b> par an, soit ${pct(tauxPrel)} des ressources ; tranche marginale ${pct(R.IR.tmi, 0)}.`,
      `Le patrimoine net est estimé à <b>${eur(P.net)}</b>${P.dettes > 0.5 ? `, après ${eur(P.dettes)} de dettes` : ''}.`,
      nbBiens ? `L’immobilier (${nbBiens} ${nbBiens > 1 ? 'biens' : 'bien'}) rapporte ${eur(A.loyers)} de loyers par an pour ${eur(A.cashCharges + A.mensualites)} de charges et de crédits.` : '',
      credit > 0 ? `Les mensualités de crédit représentent ${pct(effort, 0)} des ressources (repère des banques : 35 %).` : ''
    ].filter(Boolean);
    const essentiel = `<section class="rp-s rp-ess"><h2>L’essentiel</h2><ul>${ess.map(t => `<li>${t}</li>`).join('')}</ul></section>`;
    // ---- bilan : projections, possibilités, vigilances ----
    let projLignes = [];
    try {
      const PJ = projection(S, 10), an = PJ.annees, a0 = an[0], a9 = an[an.length - 1];
      if (a0 && a9) {
        projLignes.push(`Patrimoine net : ${eur(a0.net)} en ${a0.annee}, <b>${eur(a9.net)}</b> en ${a9.annee} (${a9.net >= a0.net ? '+' : '−'}${NBSP}${eur(Math.abs(a9.net - a0.net))}).`);
        projLignes.push(`Reste après budget : ${m(a0.reste)} par mois en ${a0.annee}, ${a9.reste < 0 ? '−' + NBSP + m(-a9.reste) : m(a9.reste)} en ${a9.annee}.`);
        if (a0.dettes > 0.5) projLignes.push(`Dettes : ${eur(a0.dettes)} aujourd’hui, ${eur(a9.dettes)} en ${a9.annee}.`);
        an.filter(x => x.evenements && x.evenements.length).slice(0, 4).forEach(x => projLignes.push(`<b>${x.annee}</b> : ${esc(x.evenements.join(', '))}.`));
      }
    } catch (e) { projLignes = []; }
    const poss = [];
    try {
      const PI = (A.nu.length || A.meuble.length) ? pistesImmo(S, R) : null;
      (PI && PI.gagnantes || []).slice(0, 3).forEach(p => poss.push(`${esc(p.titre)} : <b>+${NBSP}${eur(p.gain)}</b> par an après impôts (estimation, voir l’onglet Immobilier).`));
    } catch (e) { /* pistes indisponibles */ }
    const X = R.transmission;
    if (X && X.abattements && X.abattements.length) {
      const libre = X.abattements.filter(a => a.benef.lien !== 'conjoint').reduce((t, a) => t + a.reste + a.argentReste, 0);
      if (libre > 0) poss.push(`Transmission : jusqu’à <b>${eur(libre)}</b> peuvent être donnés cette année ${X.beneficiaires.some(b => b.lien === 'petitEnfant') ? 'aux enfants et petits-enfants' : 'aux enfants'} sans droits de donation (abattements renouvelés tous les 15 ans).`);
      if (X.logementPossible) poss.push(`Jusqu’au 31 décembre ${CFG.transmission.donLogement.derniereAnnee} : don d’argent exonéré jusqu’à ${eur(CFG.transmission.donLogement.parDonateur)} par donateur pour un logement neuf ou une rénovation énergétique.`);
      if (X.economie > 100) poss.push(`La donation simulée réduirait les droits estimés de ${eur(X.economie)} pour les héritiers.`);
    }
    if (R.IR.tmi >= 0.3) poss.push(`Avec une tranche marginale de ${pct(R.IR.tmi, 0)}, chaque euro déductible (charges, déficit foncier, versements déductibles) réduit l’impôt de ${pct(R.IR.tmi, 0)} environ.`);
    const vig = [];
    if (R.reste < 0) vig.push('Le budget est déficitaire : la trésorerie baisse chaque mois.');
    if (effort > 0.35) vig.push(`Taux d’effort de ${pct(effort, 0)} : au-delà de 35 %, un nouveau crédit est en principe refusé.`);
    pts.filter(Boolean).slice(0, 5).forEach(t => vig.push(esc(propre(t))));
    if (X && X.manque && X.manque.length) vig.push('Transmission : renseigner les années de naissance pour des calculs complets.');
    if (projLignes.length) vig.push('Les projections prolongent les hypothèses de hausse saisies (revenus, loyers, dépenses, valeurs) avec le barème fiscal actuel : un écart d’un point par an change nettement le résultat à 10 ans.');
    if (poss.some(t => /meublé/.test(t))) vig.push('Passer en location meublée suppose un logement équipé (liste légale), un bail meublé et des obligations comptables ; les gains affichés supposent un loyer inchangé.');
    if (X && X.abattements && X.abattements.length) vig.push('Une donation est en principe définitive : elle se prépare avec un notaire, en gardant les ressources nécessaires au donateur.');
    const col = (titre, cls, items, vide) => `<div class="rp-col ${cls}"><h3>${titre}</h3>${items.length ? `<ul>${items.map(t => `<li>${t}</li>`).join('')}</ul>` : `<p class="rp-n">${vide}</p>`}</div>`;
    const bilan = `<section class="rp-s rp-bilan"><h2>Bilan : projections, possibilités, vigilances</h2><div class="rp-cols">
      ${col('Projections à 10 ans', 'c-proj', projLignes, 'Projection indisponible.')}
      ${col('Possibilités prévues par la loi', 'c-poss', poss, 'Aucune piste chiffrée pour cette situation.')}
      ${col('Points de vigilance', 'c-vig', vig, 'Aucun point particulier relevé.')}
    </div><p class="rp-n">Les possibilités sont des informations sur les règles en vigueur, pas des recommandations : chaque situation demande l’avis d’un professionnel.</p></section>`;
    return `<header class="rp-h">${LOGO_RAPPORT}<div class="rp-marque">Feel Good<span>Immo &amp; Patrimoine</span></div><div class="rp-date">${d.toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' })}</div></header>
      <div class="rp-titre"><h1>Bilan budget, impôts et patrimoine</h1><p><strong>${esc(profilActif().nom || 'Mon foyer')}</strong> · année ${anneeSimulee(S)} · ${esc(descr)}</p></div>
      ${essentiel}
      ${kpis}
      <div class="rp-2"><section class="rp-s"><h2>Où va chaque euro</h2>${euro}</section><section class="rp-s"><h2>Un mois type</h2>${mois}</section></div>
      <section class="rp-s"><h2>Impôts et prélèvements</h2>${tImp}</section>
      ${immo}${patri}${chacun}${proj}
      ${bilan}
      <section class="rp-s rp-vig"><h2>À savoir</h2><ul>${VIGILANCE.map(t => `<li>${esc(t)}</li>`).join('')}</ul></section>
      <footer class="rp-f">Feel Good - Immo &amp; Patrimoine · document pédagogique établi le ${d.toLocaleDateString('fr-FR')} avec les paramètres fiscaux des revenus ${CFG.millesime.revenus} (barème ${CFG.millesime.bareme}). Les montants sont des estimations.</footer>`;
  }
  function preparerRapport() {
    let el = document.getElementById('rapport');
    if (!el) { el = document.createElement('div'); el.id = 'rapport'; document.body.appendChild(el); }
    let R; try { R = simulate(S); } catch (e) { R = null; }
    el.innerHTML = R ? rapportHTML(R) : '<p>Simulation impossible.</p>';
    document.body.classList.add('mode-rapport');
  }
  window.__pdfFini = () => document.body.classList.remove('mode-rapport');
  window.addEventListener('afterprint', () => window.__pdfFini());
  function enteteImpression() {
    const el = document.getElementById('print-entete'); if (!el) return;
    const d = new Date();
    el.innerHTML = `<h1>Feel Good<span>Immo &amp; Patrimoine</span> · ${esc(profilActif().nom || 'Mon foyer')}</h1><p>Synthèse du ${d.toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' })} · année simulée ${anneeSimulee(S)} · revenus ${CFG.millesime.revenus}, barème ${CFG.millesime.bareme}. Estimation indicative, à faire confirmer par un professionnel.</p>`;
  }
  const profilActif = () => store.profils.find(q => q.id === store.actif) || store.profils[0];
  const idProfil = () => 'p' + Date.now().toString(36) + Math.floor(Math.random() * 1296).toString(36);
  function nomLibre(base) {
    const noms = store.profils.map(q => q.nom);
    if (noms.indexOf(base) < 0) return base;
    let i = 2; while (noms.indexOf(base + ' ' + i) >= 0) i++;
    return base + ' ' + i;
  }
  function ecrireStore() {
    const q = profilActif();
    if (q) { q.S = S; q.modes = ui.modes; q.date = new Date().toISOString(); }
    const payload = JSON.stringify(store);
    if (pont('sauvegarde')) pont('sauvegarde').postMessage(payload); else localStorage.setItem(CLE2, payload);
  }
  function sauvegarder() {
    clearTimeout(tSauve);
    tSauve = setTimeout(() => {
      try {
        ecrireStore(); tSauve = null;
        if (profilActif().partage) { clearTimeout(tSync); tSync = setTimeout(() => cycleSync(false), 800); }
        const d = new Date();
        statut('Profil « ' + profilActif().nom + ' » enregistré à ' + String(d.getHours()).padStart(2, '0') + ' h ' + String(d.getMinutes()).padStart(2, '0') + '.');
      } catch (err) { statut('Le profil n’a pas pu être enregistré : exportez votre saisie.'); }
    }, 400);
  }
  function lireStore() {
    let raw = null;
    try { raw = window.__BROUILLON__ || JSON.parse(localStorage.getItem(CLE2) || 'null') || JSON.parse(localStorage.getItem(CLE) || 'null'); } catch (err) { raw = null; }
    if (!raw) return null;
    if (Array.isArray(raw.profils)) {
      const liste = raw.profils.filter(q => q && q.S && q.id);
      return liste.length ? { v: 2, actif: raw.actif, profils: liste, parametres: raw.parametres || {}, openfisca: raw.openfisca || null, ofIgnores: raw.ofIgnores || {}, tutoVu: !!raw.tutoVu } : null;
    }
    if (raw.S) return { v: 2, actif: 'p1', profils: [{ id: 'p1', nom: 'Mon foyer', date: raw.date, S: raw.S, modes: raw.modes || {} }] };
    return null;
  }
  function renderProfils(force) {
    const sel = $('#profil-select'); if (!sel) return;
    sel.innerHTML = store.profils.map(q => `<option value="${esc(q.id)}"${q.id === store.actif ? ' selected' : ''}>${esc(q.nom)}</option>`).join('');
    const nom = $('#profil-nom'); if (force || document.activeElement !== nom) nom.value = profilActif().nom;
    $('[data-act=profil-supprimer]').disabled = store.profils.length < 2;
    majPartage();
  }
  function creerProfil(nom, etat, modes, vider) {
    if (vider !== false) ecrireStore();
    const q = { id: idProfil(), nom, date: new Date().toISOString(), S: etat, modes: modes || {} };
    store.profils.push(q); store.actif = q.id;
    ui.modes = q.modes; chargerEtat(q.S);
    ecrireStore(); renderProfils(true);
  }
  function changerProfil(id) {
    const q = store.profils.find(x => x.id === id);
    if (!q || q.id === store.actif) return;
    clearTimeout(tSauve); ecrireStore();
    store.actif = q.id; ui.modes = q.modes || {}; chargerEtat(q.S);
    ecrireStore(); renderProfils(true);
    statut('Profil « ' + q.nom + ' » chargé.');
  }
  function supprimerProfil() {
    if (store.profils.length < 2) { statut('Il faut conserver au moins un profil.'); return; }
    const q = profilActif(); let ok = true;
    try { ok = confirm('Supprimer le profil « ' + q.nom + ' » ? Cette action est définitive.'); } catch (err) { ok = true; }
    if (!ok) return;
    const i = store.profils.indexOf(q);
    store.profils.splice(i, 1);
    const n = store.profils[Math.min(i, store.profils.length - 1)];
    clearTimeout(tSauve);
    store.actif = n.id; ui.modes = n.modes || {}; chargerEtat(n.S);
    ecrireStore(); renderProfils(true);
    statut('Profil « ' + q.nom + ' » supprimé.');
  }
  function renommerProfil(valeur, fin) {
    const q = profilActif(); const v = String(valeur).replace(/\s+/g, ' ').trim();
    if (v) { q.nom = v.slice(0, 60); sauvegarder(); const opt = $('#profil-select').selectedOptions[0]; if (opt) opt.textContent = q.nom; }
    if (fin) renderProfils(true);
  }
  /* ---------- Veille fiscale : actualités officielles (BOFiP-Impôts) ---------- */
  const VEILLE_SUJETS = { IR: 'impôt sur le revenu', RFPI: 'revenus fonciers', BIC: 'location meublée (BIC)', BNC: 'activité indépendante', IF: 'impôts fonciers', PAT: 'patrimoine, IFI', RPPM: 'revenus du capital', RCM: 'revenus du capital' };
  let veille = window.__VEILLE__ || { items: [], vus: [] };
  const veilleVus = () => new Set((veille.vus || []).concat(JSON.parse(localStorage.getItem('simulateur-veille-vus') || '[]')));
  function veilleItems() {
    return (veille.items || []).map(i => {
      const m = /publié le (\d{2})\/(\d{2})\/(\d{4})/.exec(i.description || ''), pre = (i.titre || '').split(' - ')[0].trim(), id = ((i.lien || '').split('/').pop()) || i.titre;
      return { id, titre: (i.titre || '').replace(/^[A-Z-]+ - /, ''), serie: pre, sujet: VEILLE_SUJETS[pre], date: m ? `${m[3]}-${m[2]}-${m[1]}` : '', lien: i.lien };
    });
  }
  function renderVeille() {
    const zone = $('#tab-veille'), btn = $('#veille-btn'); if (!zone) return;
    const items = veilleItems(), vus = veilleVus(), pert = items.filter(i => i.sujet), nouv = pert.filter(i => !vus.has(i.id));
    const dt = d => d ? new Date(d).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' }) : '';
    const ligne = i => `<li class="${vus.has(i.id) ? '' : 'neuf'}"><a href="${esc(i.lien)}" target="_blank" rel="noopener">${esc(i.titre)}</a><small>${i.sujet ? `<span class="tag">${esc(i.sujet)}</span> ` : ''}${i.date ? 'publié le ' + dt(i.date) : ''}</small></li>`;
    const natif = !!pont('veille');
    const quand = veille.verifieLe ? new Date(veille.verifieLe).toLocaleString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' }) : null;
    zone.innerHTML = `<p>${natif ? 'L’application consulte automatiquement, chaque semaine (et à l’ouverture chaque lundi), les actualités officielles du <a href="https://bofip.impots.gouv.fr/bofip/ext/rss.xml?actualites=1" target="_blank" rel="noopener">BOFiP-Impôts</a>, la doctrine de l’administration fiscale. Seule une lecture du site public est faite : aucune de vos données n’est envoyée.' : 'La consultation automatique des actualités officielles est disponible dans l’application Mac. Dans le navigateur, consultez directement le <a href="https://bofip.impots.gouv.fr/" target="_blank" rel="noopener">BOFiP-Impôts</a>.'}</p>
      <p class="note">${quand ? 'Dernière vérification : ' + esc(quand) + '.' : 'Aucune vérification effectuée pour le moment.'}${veille.erreur ? ' Dernière tentative en échec : ' + esc(veille.erreur) : ''}</p>
      <div class="btns">${natif ? '<button type="button" class="btn small" data-act="veille-verifier">Vérifier maintenant</button> ' : ''}${nouv.length ? '<button type="button" class="btn small ghost" data-act="veille-lu">Tout marquer comme lu</button>' : ''}</div>
      ${items.length ? `<h4>Concernent le simulateur (${pert.length})</h4>${pert.length ? `<ul class="veille-liste">${pert.map(ligne).join('')}</ul>` : '<p class="note">Aucune actualité récente sur l’impôt sur le revenu, les revenus fonciers, la location meublée, les impôts fonciers, l’IFI ou les revenus du capital.</p>'}
        <details class="mini"><summary>Autres actualités fiscales (${items.length - pert.length})</summary><ul class="veille-liste">${items.filter(i => !i.sujet).map(ligne).join('')}</ul></details>` : ''}
      ${blocOpenFisca()}`;
    if (btn) {
      const n = nouv.length + ofAlertes().length;
      btn.hidden = !n;
      btn.textContent = `🔔 Veille fiscale : ${n} nouveauté${n > 1 ? 's' : ''}`;
    }
    habiller(zone);
  }
  /* ---------- Comparaison des paramètres avec OpenFisca ---------- */
  let ofEnCours = false;
  const ofComparaison = () => store && store.openfisca && store.openfisca.donnees ? comparerOF(store.openfisca.donnees, store.parametres) : null;
  const ofSignature = c => JSON.stringify(c.of);
  const ofAlertes = () => (ofComparaison() || []).filter(c => (c.statut === 'ecart' || c.statut === 'nouveau') && (store.ofIgnores || {})[c.cle] !== ofSignature(c));
  const tauxTxt = v => (Math.round(v * 1e4) / 100).toLocaleString('fr-FR') + NBSP + '%';
  function valOF(type, v) {
    if (v == null) return '—';
    if (type === 'taux') return tauxTxt(v);
    if (type === 'eur') return eur(v);
    return v.filter(x => x[1] > 0).map(x => `${tauxTxt(x[1])} au-delà de ${eur(x[0])}`).join(', ');
  }
  const dateTxt = d => d ? new Date(d + 'T12:00:00').toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' }) : '';
  function quandOF(c) {
    const an = Number((c.date || '').slice(0, 4));
    return c.statut === 'nouveau' && an ? (c.an === CFG.millesime.revenus ? `revenus ${an}` : `à partir du ${dateTxt(c.date)}`) : '';
  }
  async function verifierOpenFisca(force) {
    if (ofEnCours || !window.fetch || !store) return;
    const o = store.openfisca;
    if (!force && o && o.verifieLe && Date.now() - new Date(o.verifieLe).getTime() < 7 * 864e5) return;
    ofEnCours = true; renderVeille();
    const ids = ofIds(), donnees = {}; let ko = 0;
    await Promise.all(ids.map(async id => {
      const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), 20000);
      try {
        const r = await fetch(OF_API + id, { signal: ctl.signal, cache: 'no-store' });
        if (!r.ok) throw new Error(r.status);
        const d = abregerOF(await r.json(), (CFG.millesime.revenus - 3) + '-01-01'); if (!d) throw new Error('vide'); donnees[id] = d;
      } catch (err) { ko++; } finally { clearTimeout(t); }
    }));
    ofEnCours = false;
    if (ko === ids.length) store.openfisca = Object.assign({}, o || {}, { erreur: 'OpenFisca n’a pas pu être joint (connexion à internet ?).' });
    else store.openfisca = { verifieLe: new Date().toISOString(), donnees, erreur: ko ? ko + ' paramètre(s) non reçu(s).' : '' };
    try { ecrireStore(); } catch (err) { /* la comparaison sera refaite */ }
    renderVeille();
    const n = ofAlertes().length;
    if (force || n) statut(n ? `OpenFisca : ${n} paramètre${n > 1 ? 's' : ''} à examiner dans la veille fiscale.` : 'Paramètres comparés avec OpenFisca : rien à signaler.');
  }
  function ofAction(act, cle) {
    const c = (ofComparaison() || []).find(x => x.cle === cle);
    if (act === 'of-retablir') {
      const p = SUIVI_OF.find(x => x.cle === cle);
      if (!confirm(`Revenir à la valeur d’origine pour « ${p ? p.lib : cle} » ?`)) return;
      delete store.parametres[cle];
      statut('Valeur d’origine rétablie.');
    } else if (!c) return;
    else if (act === 'of-ignorer') { store.ofIgnores[cle] = ofSignature(c); statut('Écart ignoré : il sera de nouveau signalé si OpenFisca change encore.'); }
    else {
      if (!confirm(`Remplacer « ${c.lib} » ?\n\nValeur utilisée : ${valOF(c.type, c.actuel)}\nOpenFisca : ${valOF(c.type, c.of)}\n\nTous les profils seront calculés avec la nouvelle valeur. Vous pourrez revenir à la valeur d’origine à tout moment.`)) return;
      store.parametres[cle] = { valeur: c.of, date: c.date, appliqueLe: new Date().toISOString() };
      delete store.ofIgnores[cle];
      statut('Nouvelle valeur appliquée à tous les calculs.');
    }
    appliquerParametres(store.parametres);
    ecrireStore(); render(); renderVeille();
  }
  function blocOpenFisca() {
    const comp = ofComparaison(), o = (store && store.openfisca) || {};
    const quand = o.verifieLe ? new Date(o.verifieLe).toLocaleString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' }) : null;
    const alertes = ofAlertes(), ig = store ? store.ofIgnores || {} : {};
    const appliques = Object.keys((store && store.parametres) || {}).map(cle => {
      const p = SUIVI_OF.find(x => x.cle === cle); if (!p) return '';
      const s = store.parametres[cle];
      return `<li><strong>${esc(p.lib)}</strong><small>Valeur appliquée : ${valOF(p.type, valeurParametre(p))} · d’origine : ${valOF(p.type, valeurParametre(p, CFG_ORIGINE))} · acceptée le ${dateTxt((s.appliqueLe || '').slice(0, 10))}</small>
        <span><button type="button" class="btn small ghost" data-act="of-retablir" data-cle="${esc(cle)}">Revenir à la valeur d’origine</button></span></li>`;
    }).join('');
    const ligneAlerte = c => `<li class="neuf"><strong>${esc(c.lib)}</strong>
        <small>Utilisée par le simulateur : ${valOF(c.type, c.actuel)}</small>
        <small>OpenFisca${c.statut === 'nouveau' ? ' (nouvelle valeur, ' + esc(quandOF(c)) + ')' : ' (même année)'} : <strong>${valOF(c.type, c.of)}</strong></small>
        <span><button type="button" class="btn small" data-act="of-appliquer" data-cle="${esc(c.cle)}">Appliquer</button> <button type="button" class="btn small ghost" data-act="of-ignorer" data-cle="${esc(c.cle)}">Ignorer</button></span></li>`;
    const liste = (titre, l, f) => l.length ? `<details class="mini"><summary>${titre} (${l.length})</summary><ul class="veille-liste">${l.map(f).join('')}</ul></details>` : '';
    const simple = c => `<li><strong>${esc(c.lib)}</strong><small>${valOF(c.type, c.actuel)}${c.statut === 'ancien' ? ' · OpenFisca indique encore ' + valOF(c.type, c.of) + ' (valeur de ' + esc((c.date || '').slice(0, 4)) + ')' : ''}${(c.statut === 'ecart' || c.statut === 'nouveau') && ig[c.cle] === ofSignature(c) ? ' · écart ignoré : OpenFisca ' + valOF(c.type, c.of) : ''}</small></li>`;
    const ignores = (comp || []).filter(c => (c.statut === 'ecart' || c.statut === 'nouveau') && ig[c.cle] === ofSignature(c));
    return `<div class="mensu"><h4>Les paramètres du simulateur comparés à OpenFisca</h4>
      <p class="note">Barème, plafonds et taux sont ceux de la loi de finances (revenus ${CFG.millesime.revenus}, barème ${CFG.millesime.bareme}). Chaque semaine, ils sont comparés à <a href="https://openfisca.org/fr/" target="_blank" rel="noopener">OpenFisca</a>, le modèle public et ouvert de la législation française, mis à jour par ses contributeurs, parfois quelques semaines après un changement. Seule une lecture est faite : aucune de vos données n’est envoyée. <strong>Rien n’est modifié sans votre accord</strong>, et chaque valeur acceptée peut être annulée.</p>
      <p class="note">${ofEnCours ? 'Comparaison en cours…' : quand ? 'Dernière comparaison : ' + esc(quand) + '.' : 'Aucune comparaison effectuée pour le moment.'}${o.erreur ? ' ' + esc(o.erreur) : ''}</p>
      <div class="btns"><button type="button" class="btn small" data-act="of-verifier"${ofEnCours ? ' disabled' : ''}>Comparer maintenant</button></div>
      ${comp ? (alertes.length ? `<h4>À examiner (${alertes.length})</h4><ul class="veille-liste">${alertes.map(ligneAlerte).join('')}</ul>` : '<p class="note">✅ Aucun écart avec OpenFisca.</p>') : ''}
      ${appliques ? `<h4>Valeurs d’OpenFisca appliquées</h4><ul class="veille-liste">${appliques}</ul>` : ''}
      ${comp ? liste('Écarts ignorés', ignores, simple) + liste('OpenFisca pas encore à jour pour cette année (valeurs du simulateur conservées)', comp.filter(c => c.statut === 'ancien'), simple) + liste('Paramètres identiques', comp.filter(c => c.statut === 'ok'), simple) + liste('Non reçus d’OpenFisca', comp.filter(c => c.statut === 'indispo'), simple) : ''}</div>`;
  }
  window.__veille = v => { veille = v || { items: [], vus: [] }; renderVeille(); if (!veille.erreur && veille.verifieLe) statut('Veille fiscale actualisée.'); };
  function veilleMarquerLu() {
    const ids = veilleItems().map(i => i.id); veille.vus = ids;
    localStorage.setItem('simulateur-veille-vus', JSON.stringify(ids));
    const b = pont('veille'); if (b) b.postMessage({ action: 'vus', ids });
    renderVeille();
  }
  function initialiserProfils() {
    const st = lireStore();
    store = st || { v: 2, actif: 'p1', profils: [{ id: 'p1', nom: 'Mon foyer', S: S, modes: {} }] };
    store.actif = profilActif().id;
    store.parametres = store.parametres || {}; store.ofIgnores = store.ofIgnores || {};
    appliquerParametres(store.parametres);          // valeurs d'OpenFisca acceptées par l'utilisateur
    const q = profilActif();
    if (st) { ui.modes = q.modes || {}; chargerEtat(q.S); statut('Profil « ' + q.nom + ' » restauré.'); } else render();
    renderProfils(true);
    if (lireHash()) creerProfil(nomLibre('Lien partagé'), S, ui.modes, false);
  }
  function partager() {
    try {
      const code = btoa(unescape(encodeURIComponent(JSON.stringify(S))));
      const url = location.href.split('#')[0] + '#s=' + code;
      const champ = $('#lien-partage'); champ.value = url; champ.hidden = false; champ.select();
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(url).then(() => statut('Lien copié. Il contient votre saisie : ne le diffusez qu’à des personnes de confiance.'), () => statut('Le lien est affiché ci-dessous : copiez-le manuellement.'));
      else statut('Le lien est affiché ci-dessous : copiez-le manuellement.');
    } catch (err) { statut('Le lien de partage n’a pas pu être créé.'); }
  }
  function lireHash() {
    const m = /[#&]s=([^&]+)/.exec(location.hash || '');
    if (!m) return false;
    try { const obj = JSON.parse(decodeURIComponent(escape(atob(m[1])))); S = fusion(etatVide(), obj); chargerEtat(S); return true; } catch (err) { return false; }
  }
  let tStatut;
  function statut(msg) { const el = $('#statut-msg'); el.textContent = msg; clearTimeout(tStatut); tStatut = setTimeout(() => { el.textContent = ''; }, 6000); }

  /* ---------- Valeurs déduites des données saisies ---------- */
  // Les calculs dérivés s'affichent en lignes « libellé / valeur » (dl) suivies d'éventuelles remarques.
  const F = (l, v, ton) => ({ l, v, ton });
  function faitsRevenu(r) {
    if (r.type !== 'prime' && r.type !== 'interessement' && periodeRevenu(r).n === 0) return { rows: [], rem: [`Ce revenu n’est pas versé en ${anneeSimulee(S)}, l’année simulée : il n’entre ni dans l’impôt ni dans le budget. Changez l’année simulée dans Foyer pour voir une autre année.`] };
    const m = num(r.montant), mo = k => MOIS[clamp(Math.round(num(k) || 12), 1, 12) - 1].toLowerCase();
    if (r.type === 'salaire') { const d = deriveSalaire(r); return { rows: [F('Net perçu avant impôt', `${eur(d.verse / periodeRevenu(r).n)} par mois` + (periodeRevenu(r).n < 12 ? ` (${periodeRevenu(r).n} mois)` : '')), F('Net perçu par an', eur(d.verse)), F('Net imposable', eur(d.netImp)), F('Brut estimé', eur(d.brut)), F('Imposable après déduction', eur(d.imposable))] }; }
    if (r.type === 'prime') { const d = deriveSalaire(r); return { rows: [F('Net perçu en ' + mo(r.moisVersement), eur(d.verse)), F('Net imposable', eur(d.netImp)), F('Brut estimé', eur(d.brut))], rem: ['Elle s’ajoute aux salaires du déclarant et supporte la même déduction de 10 %.'] }; }
    if (r.type === 'interessement') {
      if (r.place) return { rows: [F('Versement placé', eur(m))], rem: ['Non imposable à l’impôt sur le revenu, bloqué selon le support.'] };
      return { rows: [F('Net perçu', eur(m * (1 - CFG.interessement.csgCrds))), F('Montant imposable', eur(m * (1 - CFG.ps.csgDeductible)))], rem: [`Après CSG et CRDS de ${pct(CFG.interessement.csgCrds)} ; avant déduction de 10 %.`] };
    }
    if (r.type === 'chomage') {
      const k = 1 - CFG.chomage.csgCrdsNonDeductible * CFG.chomage.assiette, n = periodeRevenu(r).n, decl = r.saisie === 'declare';
      const recu = decl ? m * k : m, imp = decl ? m : m / k;
      return { rows: [F(n < 12 ? `Reçu par mois (${n} mois)` : 'Reçu par mois', eur(recu / n)), F('Reçu par an', eur(recu)), F('Montant imposable', eur(imp))], rem: ['Imposées avec les salaires du titulaire (déduction de 10 %). CSG et CRDS déjà retenues par France Travail ; elles peuvent être réduites ou nulles pour les petites allocations. Comptées avec les salaires dans le test du statut de loueur meublé professionnel (article 79 du CGI).'] };
    }
    if (r.type === 'retraite' || r.type === 'tns_reel') return { rows: [F(periodeRevenu(r).n < 12 ? `Par mois (${periodeRevenu(r).n} mois)` : 'Par mois', eur(m / periodeRevenu(r).n)), F('Par an', eur(m))] };
    const c = r.type === 'micro_vente' ? CFG.independants.vente : r.type === 'micro_service' ? CFG.independants.service : CFG.independants.bnc;
    const ab = Math.min(m, Math.max(m * c.abattement, CFG.micro.minAbattement));
    const cot = m * (r.tauxMicro === '' || r.tauxMicro === undefined ? c.cotisations : num(r.tauxMicro) / 100);
    return { rows: [F('Chiffre d’affaires', `${eur(m / 12)} par mois`), F('Bénéfice imposable', eur(m - ab)), F('Cotisations', eur(cot)), F('Reste avant impôt', `${eur(m - cot)} (${eur((m - cot) / 12)} par mois)`)] };
  }
  function faitsCredit(b) {
    const c = infoCredit(b);
    if (!c.actif || b.creditMode !== 'calcul') return null;
    if (!c.complet) return { rows: [], rem: ['Renseignez le capital emprunté, la durée et l’année du premier remboursement : le capital restant dû et les intérêts seront calculés automatiquement.'] };
    const refAn = CFG.millesime.revenus;
    return { rows: [F('Mensualité hors assurance', eur(c.mensHA)), F('Assurance comprise', eur(c.mensHA + c.assur)),
      c.fini ? F('Crédit au 1er janvier ' + (refAn + 1), 'intégralement remboursé') : F('Capital restant dû au 1er janvier ' + (refAn + 1), eur(c.dette)),
      F('Intérêts et assurance ' + refAn, eur(c.interets)), F('Dernier remboursement', `${MOIS[c.finMois - 1].toLowerCase()} ${c.finAnnee}`)] };
  }
  function faitsBien(b) {
    const d = deriveBien(b), rows = [], rem = [];
    if (d.loc) {
      rows.push(F('Loyers hors charges', `${eur(d.loyersHC / 12)} par mois`));
      if (d.cPerc > 0 || d.cRec > 0) {
        rows.push(F('Charges perçues', `${eur(d.cPerc / 12)} par mois`), F('Charges récupérables payées', `${eur(d.cRec / 12)} par mois`));
        rem.push(d.cPerc - d.cRec > 0 ? `L’excédent de ${eur(d.cPerc - d.cRec)} par an est imposable comme un loyer.` : d.cPerc - d.cRec < 0 ? `La part non récupérée de ${eur(d.cRec - d.cPerc)} par an est déductible.` : 'Charges perçues et payées se compensent : aucun effet sur l’impôt.');
      }
      const v = num(b.valeur) || num(b.prix);
      if (v > 0 && d.loyersHC > 0) rows.push(F('Rendement brut', pct(d.loyersHC / v, 2)));
      const solde = (d.loyers - d.cashCharges - d.mensualites) / 12;
      rows.push(F('Solde avant impôt', `${eur(solde)} par mois`, solde < 0 ? 'neg' : 'pos'));
      if (estMeuble(b.type) && d.amort > 0) { rows.push(F('Amortissement annuel', eur(d.amort))); rem.push(`Bâti ${eur(d.amB)}, mobilier ${eur(d.amM)}, travaux ${eur(d.amT)}.`); }
      if (d.interEstimes) rows.push(F('Intérêts estimés', `${eur(d.inter)} par an`));
      if (d.mensualites > 0 && d.inter > 0) rows.push(F('Capital remboursé', `${eur(Math.max(0, d.mensualites - d.inter))} par an`));
    } else {
      rows.push(F('Coût mensuel', eur((d.cashCharges + d.mensualites) / 12)));
      rem.push(d.locataireRP ? 'Loyer et charges.' : 'Crédit, taxe foncière, assurance et charges.');
      if (!d.locataireRP && d.mensualites > 0) rows.push(F('dont crédit', `${eur(d.mensualites / 12)} par mois`));
    }
    if (d.ass > 0) rows.push(F('Assurance', `${eur(d.ass)} par an`));
    const forfaitHab = S.budget.lignes.some(l => num(l.montant) > 0 && contenuDe(l).some(it => it.type === 'habitation'));
    if (b.assuranceBudget) {
      rem.push(d.ass > 0 ? 'Assurance comprise dans le forfait du Budget mensuel (pas deux fois dans la trésorerie).' : 'Assurance comprise dans le forfait du Budget mensuel.');
      if (!forfaitHab) rem.push('Aucun forfait du Budget mensuel n’indique inclure l’assurance habitation : ouvrez-le et cochez « Assurance habitation » dans ce qu’il comprend.');
    } else if (forfaitHab && d.ass > 0) rem.push('Un forfait assurances du Budget mensuel inclut l’habitation : cochez la case plus haut pour ne pas la compter deux fois.');
    if (d.tfEstimee) rows.push(F('Taxe foncière estimée', eur(d.tfNet)));
    if (!num(b.valeur) && num(b.prix) > 0) rem.push('Prix de vente estimé non saisi : le prix d’achat est utilisé pour le patrimoine et l’IFI, et la plus-value ne peut pas être calculée.');
    return { rows, rem };
  }
  function htmlFaits(f) {
    if (!f || (!f.rows.length && !(f.rem || []).length)) return '';
    return (f.rows.length ? `<dl class="faits">${f.rows.map(x => `<div class="fait${x.ton ? ' ' + x.ton : ''}"><dt>${esc(x.l)}</dt><dd>${esc(x.v)}</dd></div>`).join('')}</dl>` : '') +
      (f.rem || []).map(t => `<p class="remarque">${esc(t)}</p>`).join('');
  }
  function updateDerived() {
    $$('[data-der]').forEach(el => {
      const [t, id] = el.dataset.der.split(':');
      const it = (t === 'r' ? S.revenus : S.biens).find(x => x.id === id);
      if (it && it.actif === false) { el.innerHTML = t === 'b' || t === 'r' ? `<p class="remarque">${t === 'r' ? 'Revenu' : 'Bien'} mis de côté : il reste enregistré mais n’entre dans aucun calcul. Cochez « Pris en compte » pour le réintégrer.</p>` : ''; return; }
      el.innerHTML = it ? htmlFaits(t === 'r' ? faitsRevenu(it) : t === 'c' ? faitsCredit(it) : t === 'pv' ? faitsPV(it) : faitsBien(it)) : '';
    });
  }

  /* ---------- Sigles expliqués ---------- */
  const SIGLES = {
    ARD: 'Amortissements réputés différés : amortissements non déduits une année, reportables sans limite de durée sur les bénéfices meublés suivants',
    BIC: 'Bénéfices industriels et commerciaux (catégorie fiscale des revenus de la location meublée)',
    BNC: 'Bénéfices non commerciaux (professions libérales, prestations de service non commerciales)',
    CEHR: 'Contribution exceptionnelle sur les hauts revenus',
    CGI: 'Code général des impôts',
    CRDS: 'Contribution pour le remboursement de la dette sociale (0,5 %)',
    CSG: 'Contribution sociale généralisée',
    IFI: 'Impôt sur la fortune immobilière : dû si le patrimoine immobilier net dépasse 1,3 million d’euros',
    IR: 'Impôt sur le revenu',
    LMNP: 'Loueur en meublé non professionnel',
    LMP: 'Loueur en meublé professionnel',
    PEE: 'Plan d’épargne entreprise',
    PER: 'Plan d’épargne retraite',
    PFU: 'Prélèvement forfaitaire unique, ou flat tax : 30 % sur les revenus du capital',
    PS: 'Prélèvements sociaux',
    QF: 'Quotient familial',
    SCPI: 'Société civile de placement immobilier',
    SSI: 'Sécurité sociale des indépendants',
    TEOM: 'Taxe d’enlèvement des ordures ménagères : incluse dans la taxe foncière, elle peut être refacturée au locataire',
    TF: 'Taxe foncière',
    TMI: 'Tranche marginale d’imposition : taux appliqué à la dernière tranche de revenu',
    TNS: 'Travailleur non salarié (indépendant)',
    VLC: 'Valeur locative cadastrale : base de calcul de la taxe foncière'
  };
  const RE_SIGLES = new RegExp('(?<![A-Za-zÀ-ÿ0-9])(' + Object.keys(SIGLES).join('|') + ')(?![A-Za-zÀ-ÿ0-9])', 'g');
  function habiller(racine) {
    if (!racine) return;
    const w = document.createTreeWalker(racine, NodeFilter.SHOW_TEXT, {
      acceptNode: n => {
        const p = n.parentElement;
        if (!p || p.closest('abbr, script, style, option, select, textarea, canvas, input, a, button')) return NodeFilter.FILTER_REJECT;
        RE_SIGLES.lastIndex = 0;
        return RE_SIGLES.test(n.nodeValue) ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT;
      }
    });
    const noeuds = []; while (w.nextNode()) noeuds.push(w.currentNode);
    noeuds.forEach(n => {
      const txt = n.nodeValue, frag = document.createDocumentFragment(); let i = 0, m;
      RE_SIGLES.lastIndex = 0;
      while ((m = RE_SIGLES.exec(txt))) {
        if (m.index > i) frag.appendChild(document.createTextNode(txt.slice(i, m.index)));
        const a = document.createElement('abbr'); a.textContent = m[1]; a.title = SIGLES[m[1]]; frag.appendChild(a);
        i = m.index + m[1].length;
      }
      if (i < txt.length) frag.appendChild(document.createTextNode(txt.slice(i)));
      n.parentNode.replaceChild(frag, n);
    });
  }
  const lexique = () => `<section class="blk"><h3>Lexique des sigles</h3><dl class="lex">${Object.keys(SIGLES).map(k => `<dt>${k}</dt><dd>${esc(SIGLES[k])}</dd>`).join('')}</dl></section>`;

  /* ---------- Briques de rendu ---------- */
  const kpi = (label, value, sub, cls) => `<div class="kpi ${cls || ''}"><span class="k" title="${esc(label)}">${label}</span><strong>${value}</strong>${sub ? `<span class="s" title="${esc(String(sub).replace(/<[^>]*>/g, ''))}">${sub}</span>` : ''}</div>`;
  function tbl(head, rows, o) {
    o = o || {};
    const right = o.right === undefined ? 1 : o.right;
    return `<div class="tw"><table class="${o.cls || ''}"><thead><tr>${head.map((h, i) => `<th scope="col"${i >= right ? ' class="r"' : ''}>${h}</th>`).join('')}</tr></thead><tbody>${rows.join('')}</tbody></table></div>`;
  }
  const CAT_COL = { 'Logement': '#e8590c', 'Énergie et communications': '#d4a017', 'Alimentation': '#2f9e44', 'Transports': '#0c8599', 'Santé et assurances': '#e03131', 'Enfants et éducation': '#7048e8', 'Loisirs et abonnements': '#d6336c', 'Épargne et projets': '#0a7d5a', 'Autres': '#6b7a90' };
  const catCol = c => CAT_COL[c] || '#6b7a90';
  const tr = (cells, cls, right, style) => `<tr${cls ? ` class="${cls}"` : ''}${style ? ` style="${style}"` : ''}>${cells.map((c, i) => i === 0 ? `<th scope="row">${c}</th>` : `<td class="${i >= (right === undefined ? 1 : right) ? 'r' : ''}">${c}</td>`).join('')}</tr>`;
  const sec = (key, titre, corps, open) => `<details class="acc" data-key="${key}"${ui.openDetails[key] === undefined ? (open ? ' open' : '') : (ui.openDetails[key] ? ' open' : '')}><summary>${titre}</summary><div class="acc-body">${corps}</div></details>`;
  const monthly = v => eur(v / 12);

  function blocBascule(R) {
    const b = R.bascule; if (!b) return '';
    const A = R.A, S0 = R.S;
    const li = (cls, ic, txt) => `<li class="${cls}"><span class="ic" aria-hidden="true">${ic}</span><span>${esc(txt)}</span></li>`;
    const ev = b.evenements.map(e => li('ok', e.k === 'lmnp' ? '＝' : '↗', e.t)).join(''), al = b.alertes.map(a => li('ko', '!', a)).join('');
    const cs = b.consequences.map(c => li('', '→', c.t)).join('');
    // jauges : où en est-on par rapport à chaque seuil légal
    const jauge = (titre, val, seuil, detail) => {
      const r = seuil > 0 ? val / seuil : 0, franchi = r > 1, w = Math.max(2, Math.min(100, r * 100));
      return `<div class="jauge${franchi ? ' franchi' : r >= 0.8 ? ' proche' : ''}"><div class="j-t">${titre}</div>
        <div class="j-v"><strong>${eur(val)}</strong><span>sur ${eur(seuil)}</span></div>
        <div class="j-bar" role="img" aria-label="${pct(r, 0)} du seuil"><i style="width:${w}%"></i></div>
        <div class="j-d">${franchi ? 'Seuil franchi' : 'Seuil non atteint'}${detail ? ' · ' + detail : ''}</div></div>`;
    };
    const js = [];
    if (A.meuble.length) js.push(jauge('Statut LMP', A.rec.total, CFG.lmp.seuil, 'autres revenus d’activité : ' + eur(R.act.activiteTest)));
    if (A.nu.length) js.push(jauge('Micro-foncier', A.nuRec, CFG.foncier.microPlafond, 'loyers nus'));
    if (A.meuble.length) {
      const types = [['ld', 'longue durée'], ['tc', 'tourisme classé'], ['tnc', 'tourisme non classé']].filter(x => A.rec[x[0]] > 0);
      const w = types.map(x => [x, A.rec[x[0]] / plafondMicro(S0, x[0])]).sort((p, q) => q[1] - p[1])[0];
      if (w) js.push(jauge('Micro-BIC', A.rec[w[0][0]], plafondMicro(S0, w[0][0]), 'meublé ' + w[0][1]));
    }
    const etat = b.auto ? '<span class="pill on">Activé</span>' : `<span class="pill off">Désactivé · ${b.retenu ? 'LMP' : 'LMNP'} maintenu</span>`;
    const intro = b.auto ? 'Les seuils légaux décident du statut et des régimes.' : 'Le statut et vos choix de régime sont maintenus, même au-delà des seuils.';
    return `<section class="blk k-immo bascule" id="blk-bascule"><div class="bsc-tete"><h3>Changement de régime automatique</h3>${etat}</div>
      <p class="note">${intro}</p>
      ${js.length ? `<div class="jauges">${js.join('')}</div>` : ''}
      ${ev || al ? `<ul class="bsc-list">${ev}${al}</ul>` : '<p class="note">Aucun seuil légal n’est franchi : les régimes choisis s’appliquent.</p>'}
      ${cs ? `<div class="bsc-cons"><h4>Conséquences du statut LMP</h4><ul class="bsc-list">${cs}</ul></div>` : ''}
      <div class="btns"><button type="button" class="btn small ghost" data-act="goto" data-sec="opt">Modifier cette option</button></div></section>`;
  }

  /* ---------- Synthèse ---------- */
  function alertes(R) {
    const out = [];
    const A = R.A;
    R.avertissements.forEach(a => out.push({ t: a, k: 'info' }));
    if (A.meuble.length) {
      const rec = A.rec.total, s = CFG.lmp.seuil;
      if (R.lmp && R.bascule && !R.bascule.auto) out.push({ t: `Changement de régime automatique désactivé : le statut LMP est maintenu à votre demande.`, k: 'seuil' });
      else if (R.lmp) out.push({ t: `Les recettes meublées (${eur(rec)}) dépassent le seuil de ${eur(s)} et les autres revenus d’activité (${eur(R.act.activiteTest)}) : le foyer relève du statut LMP, avec cotisations sociales des indépendants et exonération d’IFI le cas échéant.`, k: 'seuil' });
      else if (rec >= s * 0.8) out.push({ t: `Les recettes meublées atteignent ${pct(rec / s, 0)} du seuil de ${eur(s)}. Le statut LMP suppose aussi que ces recettes dépassent les autres revenus d’activité (${eur(R.act.activiteTest)}).`, k: 'seuil' });
    }
    if (R.bascule && R.bascule.auto) R.bascule.evenements.filter(e => e.k === 'foncier' || e.k === 'bic' || e.k === 'social').forEach(e => out.push({ t: e.t, k: 'seuil' }));
    if (A.nuRec > 0 && A.nuRec <= CFG.foncier.microPlafond && A.nuRec >= CFG.foncier.microPlafond * 0.9) out.push({ t: `Les loyers fonciers (${eur(A.nuRec)}) approchent le plafond du micro-foncier de ${eur(CFG.foncier.microPlafond)}.`, k: 'info' });
    const PL = R.placements, detail = PL.lignes.filter(x => x.dansCapital).length;
    if (detail && (num(R.S.autres.dividendes) + num(R.S.autres.interets)) > 0) out.push({ t: `Vos dividendes et intérêts détaillés (Banque, Épargne, Patrimoine) s’ajoutent à ceux de la section « Capital » (${eur(num(R.S.autres.dividendes) + num(R.S.autres.interets))}). Vérifiez qu’ils ne sont pas comptés deux fois.`, k: 'info' });
    if (PL.incomplets.length) out.push({ t: `Retraits sans total des versements (${PL.incomplets.join(', ')}) : la part de gains n’est pas connue, aucun impôt n’est calculé sur ces retraits. Renseignez le total des versements.`, k: 'info' });
    const sansAge = PL.lignes.filter(x => x.ageInconnu).map(x => x.lib);
    if (sansAge.length) out.push({ t: `Année d’ouverture manquante (${sansAge.join(', ')}) : les retraits sont imposés comme ceux d’un contrat récent, sans abattement. Renseignez l’année d’ouverture.`, k: 'info' });
    if (R.ifi.net >= CFG.ifi.seuil * 0.9 && !R.ifi.assujetti) out.push({ t: `Le patrimoine immobilier net taxable (${eur(R.ifi.net)}) approche le seuil d’assujettissement à l’IFI de ${eur(CFG.ifi.seuil)}.`, k: 'info' });
    if (R.ifi.assujetti) out.push({ t: `Le patrimoine immobilier net taxable (${eur(R.ifi.net)}) dépasse ${eur(CFG.ifi.seuil)} : l’IFI s’élève à ${eur(R.ifi.montant)}.`, k: 'info' });
    if (R.M && R.M.ard > 0) out.push({ t: `${eur(R.M.ard)} d’amortissement non déduit sont reportés sans limite de durée sur les résultats futurs du même bien.`, k: 'info' });
    if (R.F && R.F.applicable && R.F.reportDeficit > 0) out.push({ t: `${eur(R.F.reportDeficit)} de déficit foncier sont reportables pendant ${CFG.foncier.reportAns} ans sur les revenus fonciers.`, k: 'info' });
    if (R.F && R.F.applicable && R.F.defGlobal > 0) out.push({ t: `Un déficit foncier de ${eur(R.F.defGlobal)} s’impute sur le revenu global. La location doit être maintenue au moins trois ans.`, k: 'info' });
    if (R.cehr > 0) out.push({ t: `La contribution exceptionnelle sur les hauts revenus s’élève à ${eur(R.cehr)}.`, k: 'info' });
    if (R.IR.plafonne) out.push({ t: `Le plafonnement du quotient familial s’applique : l’avantage est limité à ${eur(R.IR.plafond)}.`, k: 'info' });
    if (R.reste < 0) out.push({ t: `Les dépenses du budget dépassent les ressources après impôts de ${eur(-R.reste / 12)} par mois.`, k: 'deficit' });
    if (R.S.revenus.length === 0) out.push({ t: 'Aucun revenu n’est saisi. Ajoutez vos salaires, pensions ou revenus indépendants.', k: 'info' });
    if (R.IR.tmi > 0) out.push({ t: `À la tranche marginale de ${pct(R.IR.tmi, 0)}, une déduction de 1 000 € réduit l’impôt d’environ ${eur(1000 * R.IR.tmi)}.`, k: 'info' });
    return out;
  }
  function pistes(R) {
    const out = [];
    const f = R.fAlts.filter(x => x.applicable);
    if (f.length === 2) { const d = f[1].net - f[0].net; out.push(`Revenus fonciers : le régime réel laisse ${eur(Math.abs(d), 2)} de ${d >= 0 ? 'plus' : 'moins'} que le micro-foncier (retenu : ${R.F.libelle.toLowerCase()}).`); }
    if (R.M) {
      const autres = R.cartes.filter(c => c.applicable && c.id !== R.M.id).sort((a, b) => b.net - a.net)[0];
      if (autres) out.push(`Location meublée : ${R.M.libelle} l’emporte de ${eur(R.M.net - autres.net, 2)} sur ${autres.libelle}.`);
    }
    if (R.capital.total > 0) out.push(`Revenus du capital : ${R.capital.mode === 'pfu' ? 'le prélèvement forfaitaire' : 'le barème progressif'} est retenu ; impôt sur le revenu correspondant ${eur(R.capital.ir, 2)}, contre ${eur(R.capital.mode === 'pfu' ? R.capital.irBareme : R.capital.irPFU, 2)} avec l’autre option.`);
    return out;
  }
  /* Revenus mensuels cumulés : chaque source, son montant mensuel moyen et le cumul courant */
  function blocRevenus(R) {
    const L = [];
    R.act.sources.filter(s => s.v > 0).forEach(s => L.push({ l: s.l + (s.type === 'prime' || s.type === 'interessement' ? ` (versé en ${MOIS[s.mois - 1].toLowerCase()}, lissé sur l’année)` : ''), v: s.v, c: s.type === 'salaire' || s.type === 'prime' || s.type === 'interessement' ? 'k-res' : 'k-ir' }));
    if (R.nonImposables > 0) L.push({ l: 'Revenus non imposables', v: R.nonImposables, c: 'k-reste' });
    R.A.biens.filter(d => d.loyersHC > 0).forEach(d => L.push({ l: 'Loyers : ' + (d.b.nom || 'Bien'), v: d.loyersHC, c: 'k-immo' }));
    R.A.biens.filter(d => d.cPerc > 0).forEach(d => L.push({ l: 'Charges perçues : ' + (d.b.nom || 'Bien'), v: d.cPerc, c: 'k-immo' }));
    if (R.capital.div > 0) L.push({ l: 'Dividendes', v: R.capital.div, c: 'k-ps' });
    if (R.capital.inte > 0) L.push({ l: 'Intérêts de placements', v: R.capital.inte, c: 'k-ps' });
    R.placements.lignes.filter(x => !x.dansCapital).forEach(x => L.push({ l: x.lib + ({ exo: ' (intérêts exonérés)', pel: ' (intérêts)', av: ' (retraits)', pea: ' (retraits)', crypto: '' }[x.nature] || ''), v: x.brut, c: 'k-ps' }));
    let cum = 0;
    const rows = L.map(x => { cum += x.v; return tr([`<span class="sw ${x.c}"></span>${esc(x.l)}`, eur(x.v / 12), eur(cum / 12), eur(x.v)], 'row-k ' + x.c); });
    const corps = L.length
      ? tbl(['Source de revenu', 'Par mois', 'Cumulé par mois', 'Par an'], rows.concat([tr(['Total des revenus', eur(R.ressources / 12), eur(R.ressources / 12), eur(R.ressources)], 'tot')]))
      : '<p class="note">Saisissez vos salaires et autres revenus dans la colonne de gauche : ils s’additionnent ici automatiquement.</p>';
    return `<section class="blk k-res"><h3>Revenus mensuels cumulés</h3>${corps}</section>`;
  }
  function blocMensuel(R) {
    const M = R.mensuel, mo = modesImpots(R.S), nom = i => MOIS[i - 1].toLowerCase(), moins = v => '−' + NBSP + eur(v);
    const modeLib = l => (l.id === 'tf' || l.id === 'th') ? (mo.tf === 'mensuel' ? '10 prélèvements, janvier à ' + nom(CFG.calendrier.moisTaxeFonciere) : mo.tf === 'provision' ? 'provision de 1/12' : 'une fois par an')
      : l.id === 'ir' ? (mo.ir === 'mensuel' ? 'prélèvement à la source' : 'prélèvement forfaitaire') : (l.mode === 'mensuel' ? 'provision de 1/12' : 'une fois par an');
    const kp = `<div class="kpis">
      ${kpi('Budget mensuel', eur(M.budget), M.immo > 0.5 ? '+ ' + eur(M.immo) + ' de charges immobilières et crédits' : 'dépenses saisies', 'k-bud')}
      ${kpi('Impôts prélevés chaque mois', eur(M.mensuelTot), M.nbMensuels ? M.nbMensuels + (M.nbMensuels > 1 ? ' impôts payés chaque mois' : ' impôt payé chaque mois') : 'aucun impôt mensuel', 'k-ir')}
      ${kpi('Total prélevé chaque mois', eur(M.sortiesMois), 'budget, charges et impôts mensuels', 'k-immo')}
      ${kpi('Reste chaque mois', eur(M.resteHors), 'avant les impôts payés en une fois', 'k-reste ' + (M.resteHors < 0 ? 'neg' : 'pos'))}
    </div>`;
    const rows = [tr([`<span class="sw k-res"></span>Revenus mensuels moyens`, 'encaissés', eur(M.entrees)], '', 2), tr([`<span class="sw k-bud"></span>Budget mensuel`, 'dépenses saisies', moins(M.budget)], '', 2)];
    if (M.immo > 0.5) rows.push(tr([`<span class="sw k-immo"></span>Charges immobilières et crédits`, 'hors taxes foncières', moins(M.immo)], '', 2));
    M.lignes.filter(l => l.mensuel > 0.5).forEach(l => rows.push(tr([`<span class="sw ${l.cls}"></span>${l.lib}`, modeLib(l), moins(l.mensuel)], '', 2)));
    rows.push(tr(['Reste chaque mois', 'avant les impôts payés en une fois', eur(M.resteHors)], 'tot', 2));
    let une = '';
    if (M.ponctLignes.length) {
      const r2 = [];
      M.ponctLignes.forEach(l => l.ponct.forEach(x => r2.push(tr([`<span class="sw ${l.cls}"></span>${l.lib}${x.lib ? ' <small>(' + x.lib + ')</small>' : ''}`, nom(x.m), x.v < 0 ? '+' + NBSP + eur(-x.v) : eur(x.v)], '', 2))));
      r2.push(tr(['Total payé en une fois', '', eur(M.ponctuelTot)], 'tot', 2));
      une = `<h4 class="pat-h">Impôts payés en une fois</h4>${tbl(['Impôt', 'Quand', 'Montant'], r2, { right: 2 })}
        <p class="note">À mettre de côté pour y faire face : <strong>${eur(M.aProvisionner)} par mois</strong>. Une fois cette provision déduite, il reste <strong>${eur(M.resteLisse)} par mois</strong> en moyenne sur l’année (c’est le « Reste après budget » ci-dessus).</p>`;
    } else une = `<p class="note">Aucun impôt n’est payé en une fois : tout est prélevé ou provisionné chaque mois. Reste moyen sur l’année : <strong>${eur(M.resteLisse)} par mois</strong>.</p>`;
    const bas = M.reserve > 0 ? `Sur l’année, la trésorerie passe à ${eur(M.pointBas.v)} en ${nom(M.pointBas.m)} : prévoyez au moins ${eur(M.reserve)} d’avance au 1er janvier.` : `La trésorerie reste positive toute l’année (point bas : ${eur(M.pointBas.v)} en ${nom(M.pointBas.m)}).`;
    return `<section class="blk k-reste"><h3>Votre mois type : budget et impôts prélevés</h3>${kp}${tbl(['Poste', 'Rythme', 'Par mois'], rows, { right: 2 })}${une}
      <p class="note">${bas}${M.tfDixMois ? ' La taxe foncière mensualisée est prélevée de janvier à ' + nom(CFG.calendrier.moisTaxeFonciere) + ' : le mois type ci-dessus est un mois de cette période.' : ''}</p>
      <div class="btns"><button type="button" class="btn small ghost" data-act="goto" data-sec="budget">Changer le rythme de paiement des impôts (annuel ou mensuel)</button></div></section>`;
  }
  /* Revenus de chacun : ce que chaque déclarant gagne, paie et garde ; ce que l'immobilier rapporte à son propriétaire. */
  function blocImmoPersonne(R, p, solo) {
    if (!p.biens.length) return '';
    const vue = ['net', 'tresorerie'].includes(R.S.opt.vueImmo) ? R.S.opt.vueImmo : 'les2', voirNet = vue !== 'tresorerie', voirTre = vue !== 'net';
    const moins = v => Math.abs(v) < 0.005 ? eur(0) : (v > 0 ? '−' + NBSP : '+' + NBSP) + eur(Math.abs(v));
    const head = ['Bien', 'Loyers encaissés', 'Charges et taxe foncière', 'Intérêts d’emprunt', 'Impôts et prélèvements'].concat(voirNet ? ['Gain net'] : []).concat(voirTre ? ['Capital remboursé', 'Trésorerie'] : []);
    const ligne = (x, cls) => tr([(x.id ? pastille(x.id) : '') + esc(x.nom) + (x.part === undefined || x.part >= 1 ? '' : ` <small>(${fmtNum(x.part * 100, 0)} %)</small>`), eur(x.loyers), moins(x.charges), moins(x.interets), moins(x.ps + x.cotis + x.ir)]
      .concat(voirNet ? [`<strong>${eur(x.gainNet)}</strong>`] : []).concat(voirTre ? [moins(x.capitalRembourse), `<strong>${eur(x.tresorerie)}</strong>`] : []), cls);
    const I = p.immo;
    const kp = `<div class="kpis">
      ${voirNet ? kpi('Gain net de l’immobilier', monthly(I.gainNet) + ' / mois', eur(I.gainNet) + ' par an, après charges, intérêts et impôts', 'k-immo ' + (I.gainNet < 0 ? 'neg' : 'pos')) : ''}
      ${voirTre ? kpi('Trésorerie de l’immobilier', monthly(I.tresorerie) + ' / mois', eur(I.tresorerie) + ' par an, mensualités de crédit comprises', 'k-immo ' + (I.tresorerie < 0 ? 'neg' : 'pos')) : ''}
      ${kpi('Impôts et prélèvements dus aux loyers', eur(I.ps + I.cotis + I.ir), 'dont ' + eur(I.ir) + ' d’impôt sur le revenu en plus', 'k-ir')}
      ${I.ifi > 0.5 ? kpi('IFI lié à ces biens', eur(I.ifi), 'compté à part, avec le patrimoine', 'k-ifi') : ''}
    </div>`;
    const rows = p.biens.map(x => ligne(x)).concat(p.biens.length > 1 ? [ligne(Object.assign({ nom: 'Total' }, I), 'tot')] : []);
    return `<h4 class="pat-h">${solo ? 'Ce que vous rapporte l’immobilier' : 'Ce que l’immobilier rapporte à ' + esc(p.nom)}</h4>${kp}${tbl(head, rows, { right: 1 })}`;
  }
  function noteImmo(R) {
    const vue = R.S.opt.vueImmo, deux = vue !== 'net' && vue !== 'tresorerie';
    return `<p class="note">Impôt sur le revenu compté ici : l’impôt supplémentaire réellement causé par les loyers (différence avec et sans ces revenus), au taux marginal du foyer.${deux ? ' Le capital remboursé chaque mois diminue votre dette : c’est de l’épargne, d’où l’écart entre gain net et trésorerie.' : ''}</p>`;
  }
  function blocPersonnes(R) {
    const PP = R.parPersonne, P = PP.personnes;
    if (!PP.couple) return P[0] && P[0].biens.length ? `<section class="blk k-immo">${blocImmoPersonne(R, P[0], true)}${noteImmo(R)}</section>` : '';
    if (!(R.ressources > 0)) return '';
    const moins = v => Math.abs(v) < 0.005 ? eur(0) : (v > 0 ? '−' + NBSP : '+' + NBSP) + eur(Math.abs(v));
    const ff = (lib, f, signe, cls) => ({ lib, f, signe, cls });
    const L = [
      ff('Salaires, pensions et activité', p => p.activite, 1, 'k-res'),
      ff('Revenus non imposables (partagés)', p => p.nonImposables, 1, 'k-reste'),
      ff('Loyers encaissés', p => p.immo.loyers, 1, 'k-immo'),
      ff('Revenus du capital et des placements', p => p.capital.brut + p.plac.cash, 1, 'k-ps'),
      ff('Charges des biens loués, taxe foncière et crédit', p => p.chargesLocatives, -1, 'k-immo'),
      ff('Impôt sur le revenu', p => p.impots.ir, -1, 'k-ir'),
      ff('Contribution hauts revenus', p => p.impots.cehr, -1, 'k-ifi'),
      ff('Prélèvements sociaux', p => p.impots.ps, -1, 'k-ps'),
      ff('Cotisations sociales (micro, LMP)', p => p.impots.cotis, -1, 'k-ps'),
      ff('IFI', p => p.impots.ifi, -1, 'k-ifi')
    ].filter(l => P.some(p => Math.abs(l.f(p)) > 0.5));
    const cell = (l, p) => l.signe > 0 ? eur(l.f(p)) : moins(l.f(p));
    const tot = (f) => P.reduce((s, p) => s + f(p), 0);
    const rows = L.map(l => tr([`<span class="sw ${l.cls}"></span>${l.lib}`].concat(P.map(p => cell(l, p))).concat([l.signe > 0 ? eur(tot(l.f)) : moins(tot(l.f))]), 'row-k ' + l.cls));
    rows.push(tr(['Revenu net après impôts'].concat(P.map(p => eur(p.net))).concat([eur(tot(p => p.net))]), 'tot'));
    rows.push(tr(['par mois'].concat(P.map(p => eur(p.net / 12))).concat([eur(tot(p => p.net) / 12)])));
    if (P.some(p => p.residences > 0.5)) {
      rows.push(tr(['<span class="sw k-immo"></span>Résidences (charges, taxes locales, crédit)'].concat(P.map(p => moins(p.residences))).concat([moins(tot(p => p.residences))]), 'row-k k-immo'));
      rows.push(tr(['Disponible avant budget'].concat(P.map(p => eur(p.disponible))).concat([eur(tot(p => p.disponible))]), 'tot'));
    }
    if (PP.couple && tot(p => p.budget) > 0.5) {
      rows.push(tr(['<span class="sw k-bud"></span>Dépenses du budget à sa charge'].concat(P.map(p => moins(p.budget))).concat([moins(tot(p => p.budget))]), 'row-k k-bud'));
      rows.push(tr(['Reste après budget'].concat(P.map(p => eur(p.reste))).concat([eur(tot(p => p.reste))]), 'tot'));
      rows.push(tr(['par mois'].concat(P.map(p => eur(p.reste / 12))).concat([eur(tot(p => p.reste) / 12)])));
    }
    const part = p => { const t = tot(q => q.net); return t > 0 ? ' · ' + pct(p.net / t, 0) + ' du revenu net du foyer' : ''; };
    const kp = `<div class="kpis">${P.map(p => kpi(esc(p.nom) + ' : revenu net', monthly(p.net) + ' / mois', eur(p.net) + ' par an' + part(p) + ' · impôts : ' + pct(p.tauxImpot, 0) + ' de ses revenus', 'k-res ' + (p.net < 0 ? 'neg' : 'pos'))).join('')}
      ${kpi('Foyer : revenu net', monthly(tot(p => p.net)) + ' / mois', eur(tot(p => p.net)) + ' par an', 'k-reste')}</div>`;
    const meth = (PARTAGES_IR.find(x => x[0] === PP.mode) || PARTAGES_IR[0])[1];
    const expl = PP.mode === 'marginal' ? 'L’impôt sur les salaires et pensions est partagé selon le taux individualisé du prélèvement à la source : la personne aux revenus les plus faibles est imposée comme si elle était seule, avec la moitié des parts ; l’autre paie le reste. L’impôt supplémentaire causé par les loyers et les placements revient à leur propriétaire.'
      : PP.mode === 'prorata' ? 'L’impôt sur le revenu et la contribution hauts revenus sont partagés au prorata du revenu imposable de chacun.' : 'L’impôt sur le revenu, le prélèvement forfaitaire et la contribution hauts revenus sont partagés à parts égales.';
    return `<section class="blk k-res"><h3>Revenus de chacun</h3>${kp}${tbl(['Par an', ...P.map(p => esc(p.nom)), 'Foyer'], rows)}
      <p class="note"><strong>Partage de l’impôt : ${esc(meth)}.</strong> ${expl} Les prélèvements sociaux, l’IFI et la taxe foncière suivent toujours le propriétaire du bien ou du revenu. Dépenses du budget : selon « qui paie » choisi sur chaque dépense (les deux : moitié chacun).</p>
      ${P.map(p => blocImmoPersonne(R, p, false)).join('')}${P.some(p => p.biens.length) ? noteImmo(R) : ''}
      <div class="btns"><button type="button" class="btn small ghost" data-act="goto" data-sec="foyer">Prénoms et mode de partage</button> <button type="button" class="btn small ghost" data-act="goto" data-sec="biens">À qui appartient chaque bien</button></div></section>`;
  }
  // Comparer le profil affiché avec un autre profil enregistré (chacun simulé en entier, rien n'est modifié)
  function blocComparer(R) {
    const autres = store.profils.filter(q => q.id !== store.actif);
    if (!autres.length) return `<section class="blk k-ink"><h3>Comparer deux profils</h3><p class="note">Créez un second profil (bouton « Dupliquer » en haut de la saisie), modifiez-le, puis comparez-le ici avec celui-ci : impôts, reste à vivre, patrimoine, côte à côte.</p></section>`;
    if (!autres.some(q => q.id === ui.comparer)) ui.comparer = autres[0].id;
    const q = autres.find(x => x.id === ui.comparer);
    let R2; try { R2 = simulate(normaliserEtat(JSON.parse(JSON.stringify(q.S)))); } catch (e) { return ''; }
    const statut = X => X.A.meuble.length ? (X.lmp ? 'LMP' : 'LMNP') + (X.M && X.M.applicable ? (X.M.regime === 'micro' ? ', micro-BIC' : ', réel') : '') : '—';
    const L = [
      ['Ressources annuelles', X => X.ressources, 1],
      ['Impôt sur le revenu', X => X.taxes.ir, -1],
      ['Prélèvements sociaux et cotisations', X => X.taxes.ps + X.taxes.cotisLMP + X.taxes.cotisMicro, -1],
      ['IFI', X => X.taxes.ifi, -1],
      ['Taxes foncière et d’habitation', X => X.taxes.tf + X.taxes.th, -1],
      ['Total des impôts et prélèvements', X => X.taxes.total, -1, 'tot'],
      ['Disponible après impôts et charges immobilières', X => X.apresImpots, 1],
      ['Dépenses du budget', X => X.budget.total, -1],
      ['Reste après budget', X => X.reste, 1, 'tot'],
      ['par mois', X => X.reste / 12, 1],
      ['Patrimoine net', X => X.patri.net, 1, 'tot']
    ];
    const ecart = (a, b, sens) => { const d = b - a; if (Math.abs(d) < 0.5) return '<span class="cmp-eq">=</span>'; const bon = d * sens > 0; return `<span class="cmp-d ${bon ? 'bon' : 'moins'}">${d > 0 ? '+' : '−'}${NBSP}${eur(Math.abs(d))}</span>`; };
    const rows = L.map(([lib, f, sens, cls]) => tr([lib, eur(f(R)), eur(f(R2)), ecart(f(R), f(R2), sens)], cls || ''));
    rows.push(tr(['Tranche marginale', pct(R.IR.tmi, 0), pct(R2.IR.tmi, 0), R.IR.tmi === R2.IR.tmi ? '<span class="cmp-eq">=</span>' : '']));
    rows.push(tr(['Statut des meublés', statut(R), statut(R2), statut(R) === statut(R2) ? '<span class="cmp-eq">=</span>' : '<span class="cmp-d alerte">change</span>']));
    const nomA = esc(profilActif().nom || 'Ce profil'), d = R2.reste - R.reste;
    const verdict = Math.abs(d) < 0.5 ? 'Les deux profils laissent le même reste après budget.' : `« ${esc(q.nom)} » laisse <strong>${eur(Math.abs(d) / 12)} par mois ${d > 0 ? 'de plus' : 'de moins'}</strong> après impôts et budget (${d > 0 ? '+' : '−'}${eur(Math.abs(d))} par an).`;
    return `<section class="blk k-ink"><h3>Comparer deux profils</h3>
      <p class="cmp-choix"><label>Comparer « ${nomA} » avec <select data-comparer aria-label="Profil à comparer">${autres.map(x => `<option value="${esc(x.id)}"${x.id === q.id ? ' selected' : ''}>${esc(x.nom)}</option>`).join('')}</select></label></p>
      <p class="cmp-verdict">${verdict}</p>
      ${tbl(['Par an', nomA, esc(q.nom), 'Écart'], rows)}
      <p class="note">Écart en vert : favorable au second profil ; en terre cuite : défavorable. Chaque profil est simulé en entier avec ses propres biens, revenus et dépenses ; rien n'est modifié.</p></section>`;
  }
  function renderSynthese(R) {
    const T = R.taxes;
    const tauxPrel = R.ressources > 0 ? (T.total) / R.ressources : 0;
    const hero = `<div class="kpis hero">
      ${kpi('Ressources annuelles', eur(R.ressources), monthly(R.ressources) + ' par mois', 'k-res')}
      ${kpi('Impôts et prélèvements', eur(T.total), pct(tauxPrel) + ' des ressources ; ' + monthly(T.total) + ' par mois', 'k-ir')}
      ${kpi('Disponible après impôts et charges immobilières', monthly(R.apresImpots), eur(R.apresImpots) + ' par an', 'k-immo')}
      ${kpi('Total des dépenses saisies', monthly(R.budget.total), eur(R.budget.total) + ' par an · ' + R.S.budget.lignes.length + (R.S.budget.lignes.length > 1 ? ' dépenses' : ' dépense'), 'k-bud')}
      ${kpi('Reste après budget', monthly(R.reste), eur(R.reste) + ' par an', 'k-reste ' + (R.reste < 0 ? 'neg' : 'pos'))}
    </div>`;
    // répartition
    const seg = [
      ['Impôt sur le revenu', Math.max(0, T.ir), 'k-ir'],
      ['Prélèvements sociaux et cotisations', T.ps + T.cotisLMP + T.cotisMicro, 'k-ps'],
      ['IFI et contribution hauts revenus', T.ifi + T.cehr, 'k-ifi'],
      ['Charges immobilières, taxe foncière et crédits', R.chargesImmo, 'k-immo'],
      ['Budget courant', R.budget.total, 'k-bud'],
      ['Reste disponible', Math.max(0, R.reste), 'k-reste']
    ];
    const tot = seg.reduce((s, x) => s + x[1], 0) || 1;
    const bar = `<div class="stack" role="img" aria-label="Répartition des ressources annuelles : ${seg.map(s => s[0] + ' ' + eur(s[1])).join(', ')}">${seg.filter(s => s[1] > 0).map(s => `<span class="${s[2]}" style="width:${(s[1] / tot * 100).toFixed(2)}%"></span>`).join('')}</div>`;
    const legend = tbl(['Poste', 'Par an', 'Par mois', 'Part'], seg.map(s => tr([`<span class="sw ${s[2]}"></span>${s[0]}`, eur(s[1]), monthly(s[1]), pct(s[1] / (R.ressources || tot))])).concat([tr(['Ressources annuelles', eur(R.ressources), monthly(R.ressources), pct(1)], 'tot')]));
    const rep = blocRevenus(R) + `<section class="blk"><h3>Où va chaque euro</h3>${bar}${legend}${R.reste < 0 ? `<p class="note">Le budget dépasse les ressources de ${eur(-R.reste)} par an : la répartition ci-dessus est établie sur le total des dépenses.</p>` : ''}</section>`;
    // impôts
    const lignes = [
      ['Impôt sur le revenu (après réductions et crédits, avec prélèvement forfaitaire)', T.ir, 'k-ir'],
      ['Contribution exceptionnelle sur les hauts revenus', T.cehr, 'k-ifi'],
      ['Prélèvements sociaux (fonciers, LMNP, capital)', T.ps, 'k-ps'],
      ['Cotisations sociales LMP ou meublé de tourisme', T.cotisLMP, 'k-ps'],
      ['Cotisations micro-entrepreneur', T.cotisMicro, 'k-ps'],
      ['Impôt sur la fortune immobilière', T.ifi, 'k-ifi'],
      ['Taxes foncières (nettes de TEOM récupérée)', T.tf, 'k-immo'],
      ['Taxe d’habitation (résidence secondaire)', T.th, 'k-immo']
    ].filter(l => l[0].indexOf('habitation') < 0 || l[1] > 0);
    const imp = `<section class="blk k-ir"><h3>Impôts et prélèvements</h3>${tbl(['Impôt', 'Par an', 'Par mois', 'Part des ressources'],
      lignes.map(l => tr([`<span class="sw ${l[2]}"></span>${l[0]}`, eur(l[1]), monthly(l[1]), pct(R.ressources ? l[1] / R.ressources : 0)])).concat([tr(['Total', eur(T.total), monthly(T.total), pct(tauxPrel)], 'tot')]))}
      <p class="note">Les cotisations salariales sont déjà déduites des salaires nets saisis ; elles ne figurent pas dans ce total.</p></section>`;
    const ir = R.IR;
    const irb = `<section class="blk k-ir"><h3>Impôt sur le revenu du foyer</h3><div class="kpis">
      ${kpi('Revenu net imposable', eur(R.revFinal), fmtNum(ir.parts, 2) + ' parts, quotient de ' + eur(ir.quotient), 'k-ir')}
      ${kpi('Tranche marginale', pct(ir.tmi, 0), 'taux moyen ' + pct(R.revFinal > 0 ? R.irNet / R.revFinal : 0), 'k-ir')}
      ${kpi('Impôt à payer', eur(R.taxes.ir), monthly(R.taxes.ir) + ' par mois, barème et prélèvement forfaitaire compris', 'k-ir')}
    </div></section>`;
    const al = alertes(R);
    const alb = `<section class="blk"><h3>Points d’attention</h3><ul class="al">${al.map(a => `<li class="${a.k}">${esc(a.t).replace(/&amp;nbsp;/g, NBSP)}</li>`).join('')}</ul></section>`;
    const pi = pistes(R);
    const pib = pi.length ? `<section class="blk"><h3>Comparaisons de régimes</h3><ul class="al">${pi.map(a => `<li>${esc(a)}</li>`).join('')}</ul></section>` : '';
    return hero + blocPersonnes(R) + blocMensuel(R) + rep + `<section class="blk k-pat"><h3>Patrimoine</h3><div class="kpis">${kpi('Patrimoine brut', eur(R.patri.brut), '', 'k-pat')}${kpi('Dettes', eur(R.patri.dettes), '', 'k-ifi')}${kpi('Patrimoine net', eur(R.patri.net), 'détail dans l’onglet Patrimoine', 'k-res ' + (R.patri.net < 0 ? 'neg' : 'pos'))}</div>${R.patri.brut > 0 ? donutPatrimoine(R) : ''}</section>` + blocComparer(R) + imp + irb + alb + pib;
  }

  /* ---------- Budget ---------- */
  function detailAssurances(R) {
    const mult = { mensuel: 12, trimestriel: 4, annuel: 1 };
    const lignes = R.S.budget.lignes.filter(l => l.cat === 'Santé et assurances' && num(l.montant) > 0);
    const biens = R.A.biens.filter(d => d.ass > 0);
    if (!lignes.length && !biens.length) return '';
    const an = l => num(l.montant) * (mult[l.periode] || 12);
    const rows = [];
    lignes.forEach(l => {
      rows.push(tr([`<span class="sw" style="--kc:${catCol(l.cat)}"></span><strong>${esc(l.libelle || 'Assurances')}</strong>`, contenuDe(l).length ? 'Forfait' : 'Santé', eur(an(l)), monthly(an(l))], 'row-k', 2, `--kc:${catCol(l.cat)}`));
      const c = contenuDe(l), m = mult[l.periode] || 12;
      c.forEach(it => rows.push(tr([`<span class="inc-sub">↳ ${ASSUR_ICO[it.type] || '📄'} ${esc(itemLib(it))}</span>`, 'Inclus', num(it.montant) > 0 ? eur(num(it.montant) * m) : '—', num(it.montant) > 0 ? monthly(num(it.montant) * m) : '—'], '', 2)));
      const somme = c.reduce((s, it) => s + num(it.montant), 0);
      if (somme > 0 && num(l.montant) - somme > 0) rows.push(tr(['<span class="inc-sub">↳ Non ventilé</span>', '', eur((num(l.montant) - somme) * m), monthly((num(l.montant) - somme) * m)], '', 2));
    });
    const tot = lignes.reduce((s, l) => s + an(l), 0);
    if (lignes.length) rows.push(tr(['Total des assurances du budget', '', eur(tot), monthly(tot)], 'tot', 2));
    biens.forEach(d => rows.push(tr([`<span class="sw k-immo"></span>🏠 ${esc(d.b.nom || 'Bien')}`, d.b.assuranceBudget ? 'Dans le forfait ci-dessus' : 'Comptée dans le bien', eur(d.ass), monthly(d.ass)], 'row-k k-immo', 2)));
    return `<section class="blk k-bud"><h3>Détail des assurances</h3>${tbl(['Assurance', 'Type', 'Par an', 'Par mois'], rows)}
      ${biens.some(d => d.b.assuranceBudget) ? '<p class="note">Les assurances de bien marquées « déjà comprises dans mon forfait » ne sont pas ajoutées une seconde fois à la trésorerie.</p>' : ''}</section>`;
  }
  function libModes(R) {
    const m = modesImpots(R.S), mo = i => MOIS[i - 1].toLowerCase(), sept = mo(CFG.calendrier.moisPrelevementsEtIFI);
    const ir = m.ir === 'mensuel' ? `impôt sur le revenu par prélèvement à la source (taux ${pct(R.pas.taux)}${R.pas.auto ? ', estimé' : ''}${m.acomptes === 'trimestriel' ? ', acomptes trimestriels sur loyers et bénéfices' : ''}, régularisation en ${sept})` : `impôt sur le revenu en une fois en ${sept}`;
    const tf = m.tf === 'mensuel' ? `taxes foncières en 10 prélèvements (janvier à ${mo(CFG.calendrier.moisTaxeFonciere)})` : m.tf === 'provision' ? 'taxes foncières provisionnées chaque mois' : `taxes foncières en ${mo(CFG.calendrier.moisTaxeFonciere)}`;
    const un = (lib, mode, mois) => `${lib} ${mode === 'mensuel' ? 'provisionnés chaque mois' : 'en ' + mois}`;
    return [ir, tf, un('prélèvements sociaux', m.ps, sept), un('IFI', m.ifi, sept), un('contribution hauts revenus', m.cehr, sept), `cotisations ${m.cotis === 'mensuel' ? 'chaque mois' : 'en ' + mo(MOIS_COTISATIONS_ANNUELLES)}`].join(' ; ');
  }
  function echeancierImpots(R) {
    const M = R.mois, tot = k => M.reduce((s, x) => s + x[k], 0);
    if (tot('impots') <= 0) return `<section class="blk k-ir"><h3>Échéancier des impôts</h3><p class="note">Aucun impôt à payer avec les données saisies.</p></section>`;
    const irA = R.pas.mode === 'annuel';
    const cols = [['irPas', irA ? 'IR : prélèvement forfaitaire' : 'IR : prélèvement à la source', 'k-ir'], ['irSolde', irA ? 'IR : solde en une fois' : 'Régularisation de l’IR', 'k-ifi'], ['tf', 'Taxes foncières', 'k-immo'], ['th', 'Taxe d’habitation', 'k-immo'], ['psM', 'Prélèvements sociaux', 'k-ps'], ['ifiM', 'IFI', 'k-ifi'], ['cehrM', 'Contribution hauts revenus', 'k-ifi'], ['lissees', 'Cotisations (LMP, micro)', 'k-bud']].filter(c => Math.abs(tot(c[0])) > 0.5);
    const max = M.reduce((a, x) => x.impots > a.impots ? x : a, M[0]), min = M.reduce((a, x) => x.impots < a.impots ? x : a, M[0]);
    const lignes = M.map(x => `<tr${x === max && max.impots > min.impots * 1.5 ? ' class="pic"' : ''}><th scope="row">${MOIS[x.m - 1]}</th>${cols.map(c => `<td class="r kc ${c[2]}">${Math.abs(x[c[0]]) > 0.5 ? eur(x[c[0]]) : '–'}</td>`).join('')}<td class="r"><strong>${eur(x.impots)}</strong></td></tr>`).join('');
    const total = `<tr class="tot"><th scope="row">Total de l’année</th>${cols.map(c => `<td class="r">${eur(tot(c[0]))}</td>`).join('')}<td class="r">${eur(tot('impots'))}</td></tr>`;
    return `<section class="blk k-ir"><h3>Échéancier des impôts, mois par mois</h3>
      <p class="lead">${irA ? `Impôt sur le revenu payé en une fois : ${eur(R.pas.solde)} en ${MOIS[R.pas.moisSolde - 1].toLowerCase()} (aucune retenue à la source mensuelle).` : `Prélèvement à la source : taux ${pct(R.pas.taux)}${R.pas.auto ? ' (estimé par le simulateur)' : ''}, soit ${eur((R.pas.sal + R.pas.fonc) / 12)} par mois en moyenne. ${R.pas.solde > 1 ? `Il reste ${eur(R.pas.solde)} à régulariser en ${MOIS[R.pas.moisSolde - 1].toLowerCase()} (taux inférieur à l’impôt réel, ou revenus non soumis au prélèvement à la source comme des dividendes au barème).` : R.pas.solde < -1 ? `Vous aurez ${eur(-R.pas.solde)} à vous faire rembourser lors de la régularisation de ${MOIS[R.pas.moisSolde - 1].toLowerCase()}.` : ''}`} ${eur(tot('impots') / 12)} d’impôts par mois en moyenne, tous impôts confondus. Mois le plus chargé : ${MOIS[max.m - 1].toLowerCase()} (${eur(max.impots)}) ; le plus léger : ${MOIS[min.m - 1].toLowerCase()} (${eur(min.impots)}).</p>
      <div class="tw"><table class="tbl echeancier"><thead><tr><th scope="col">Mois</th>${cols.map(c => `<th scope="col" class="r kc ${c[2]}">${c[1]}</th>`).join('')}<th scope="col" class="r">Total du mois</th></tr></thead><tbody>${lignes}${total}</tbody></table></div>
      <p class="note">Pour changer le rythme de chaque impôt (annuel ou mensuel) : saisie, section Budget, « Paiement des impôts ».</p></section>`;
  }
  function barreCategories(R, cats) {
    const segs = cats.map(c => [c, R.budget.cats[c], catCol(c)]).concat(R.A.biens.filter(d => d.cashCharges + d.mensualites > 0).map(d => [(d.b.nom || 'Bien'), d.cashCharges + d.mensualites, 'var(--k-immo)'])).filter(s => s[1] > 0);
    const tot = segs.reduce((s, x) => s + x[1], 0);
    if (!tot) return '';
    return `<div class="stack" role="img" aria-label="Répartition des dépenses : ${segs.map(s => s[0] + ' ' + eur(s[1])).join(', ')}">${segs.map(s => `<span title="${esc(s[0])} : ${eur(s[1])}" style="width:${(s[1] / tot * 100).toFixed(2)}%;--kc:${s[2]}"></span>`).join('')}</div>`;
  }
  function renderBudget(R) {
    const cats = Object.keys(R.budget.cats).sort((a, b) => R.budget.cats[b] - R.budget.cats[a]);
    const kp = `<div class="kpis hero">
      ${kpi('Revenus mensuels cumulés', monthly(R.ressources), eur(R.ressources) + ' par an, avant impôts', 'k-res')}
      ${kpi('Revenu mensuel après impôts et charges immobilières', monthly(R.apresImpots), eur(R.apresImpots) + ' par an', 'k-res')}
      ${kpi('Dépenses budgétées', monthly(R.budget.total), eur(R.budget.total) + ' par an', 'k-bud')}
      ${kpi('Reste en fin de mois', monthly(R.reste), eur(R.reste) + ' par an', 'k-reste ' + (R.reste < 0 ? 'neg' : 'pos'))}
      ${kpi('Taux d’épargne', pct(R.ressources > 0 ? Math.max(0, R.reste) / R.ressources : 0), 'part des ressources non dépensée', 'k-reste')}
    </div>`;
    const flux = [
      ['Salaires, pensions et activité indépendante (net avant impôt)', R.act.cash, 'k-res'],
      ['Revenus non imposables', R.nonImposables, 'k-reste'],
      ['Loyers et charges perçues du locataire', R.A.loyers, 'k-immo'],
      ['Revenus du capital', R.capital.total, 'k-ps']
    ];
    const sorties = [
      ['Charges des biens et taxes foncières', R.A.cashCharges, 'k-immo'],
      ['Mensualités de crédit', R.A.mensualites, 'k-immo'],
      ['Impôt sur le revenu et contributions', R.taxes.ir + R.taxes.cehr, 'k-ir'],
      ['Prélèvements sociaux et cotisations', R.taxes.ps + R.taxes.cotisLMP + R.taxes.cotisMicro, 'k-ps'],
      ['Impôt sur la fortune immobilière', R.taxes.ifi, 'k-ifi'],
      ['Budget courant', R.budget.total, 'k-bud']
    ];
    const bil = `<section class="blk k-res"><h3>Budget mensuel et annuel</h3>${tbl(['Poste', 'Par an', 'Par mois'],
      flux.map(f => tr([`<span class="sw ${f[2]}"></span>${f[0]}`, eur(f[1]), monthly(f[1])], 'row-k ' + f[2])).concat([tr(['Total des entrées', eur(R.ressources), monthly(R.ressources)], 'tot')],
        sorties.map(f => tr([`<span class="sw ${f[2]}"></span>${f[0]}`, eur(-f[1]), monthly(-f[1])], 'row-k ' + f[2])), [tr(['Reste', eur(R.reste), monthly(R.reste)], 'tot')]))}</section>`;
    const cat = `<section class="blk k-bud"><h3>Dépenses par catégorie</h3>${barreCategories(R, cats)}${cats.length || R.chargesImmo > 0 ? tbl(['Catégorie', 'Par an', 'Par mois', 'Part du budget'], cats.map(c => tr([`<span class="sw" style="--kc:${catCol(c)}"></span>${esc(c)}`, eur(R.budget.cats[c]), monthly(R.budget.cats[c]), pct(R.budget.total ? R.budget.cats[c] / R.budget.total : 0)], 'row-k', undefined, `--kc:${catCol(c)}`)).concat(R.A.biens.filter(d => d.cashCharges + d.mensualites > 0).map(d => tr([`<span class="sw k-immo"></span>${d.b.type === 'rp' ? 'Résidence principale' : 'Bien'} : ${esc(d.b.nom || 'Bien')} (${d.locataireRP ? 'loyer et charges' : 'crédit, charges, taxe foncière'}, saisis dans le bien)`, eur(d.cashCharges + d.mensualites), monthly(d.cashCharges + d.mensualites), ''], 'row-k k-immo')))) : '<p class="note">Aucune dépense saisie.</p>'}</section>`;
    const ech = echeancierImpots(R);
    const mois = `<section class="blk k-reste"><h3>Trésorerie mois par mois</h3>
      <canvas id="cv-mois" class="chart" role="img" aria-label=""></canvas>
      ${tbl(['Mois', 'Entrées', 'Sorties', 'dont impôts', 'Solde du mois', 'Trésorerie cumulée'], R.mois.map(m => tr([MOIS[m.m - 1], eur(m.entrees), eur(m.entrees - m.net), eur(m.impots), eur(m.net), eur(m.cumul)])))}
      <p class="note">Calendrier des impôts choisi dans la saisie, section Budget (paiement des impôts) : ${libModes(R)}. Autres postes lissés sur douze mois. Point bas de l’année : ${eur(R.mensuel.pointBas.v)} en ${MOIS[R.mensuel.pointBas.m - 1].toLowerCase()}${R.mensuel.reserve > 0 ? ` : prévoyez au moins ${eur(R.mensuel.reserve)} de trésorerie au 1er janvier pour ne jamais passer en négatif` : ''}.</p></section>`;
    return kp + blocRevenus(R) + bil + cat + detailAssurances(R) + ech + mois;
  }
  const MOIS = ['Janvier', 'Février', 'Mars', 'Avril', 'Mai', 'Juin', 'Juillet', 'Août', 'Septembre', 'Octobre', 'Novembre', 'Décembre'];

  /* ---------- Impôts ---------- */
  function bandeauBareme(R) {
    const ir = R.IR, T = CFG.ir.tranches;
    let prev = 0;
    const cells = T.map((t, i) => {
      const lab = i === 0 ? `jusqu’à ${eur(t.jusqua)}` : t.jusqua === Infinity ? `au-delà de ${eur(prev)}` : `de ${eur(prev)} à ${eur(t.jusqua)}`;
      prev = t.jusqua;
      return `<li class="${i === ir.tranche ? 'on' : ''}"><strong>${pct(t.taux, 0)}</strong><span>${lab}</span></li>`;
    }).join('');
    return `<ol class="bareme" aria-label="Barème de l’impôt sur le revenu">${cells}</ol>
      <p class="note">Quotient de ${eur(ir.quotient)} pour ${fmtNum(ir.parts, 2)} parts, tranche marginale ${pct(ir.tmi, 0)}.</p>`;
  }
  function renderImpots(R) {
    const ir = R.IR, a = R.act, ded = R.ded;
    const etapes = [
      ['Salaires imposables (après déduction de 10 % ou frais réels)', a.salairesImp],
      ['Pensions imposables (après abattement de 10 %)', a.pensionsImp],
      ['Micro-entrepreneurs, bénéfice imposable', a.microImp],
      ['Indépendants au réel, bénéfice', a.tnsImp],
      ['Revenus fonciers imposables', R.F && R.F.applicable ? R.F.imp : 0],
      ['Résultat de la location meublée', R.M ? R.M.imp : 0],
      ['Revenus du capital au barème', R.capital.mode === 'bareme' ? R.capital.impBareme : 0],
      ['Versements PER déduits', -ded.per],
      ['Pensions alimentaires déduites', -ded.pension]
    ];
    const lignes = etapes.map(e => tr([e[0], eur(e[1], 2)])).concat([
      tr(['Revenu net imposable', eur(R.revFinal, 2)], 'tot'),
      tr(['Nombre de parts', fmtNum(ir.parts, 2)]),
      tr(['Quotient familial', eur(ir.quotient, 2)]),
      tr([`Impôt avec ${fmtNum(ir.parts, 2)} parts`, eur(ir.brutParts, 2)]),
      tr([`Impôt avec ${fmtNum(ir.base, 2)} part${ir.base > 1 ? 's' : ''}`, eur(ir.brutBase, 2)]),
      tr([`Avantage du quotient familial${ir.plafonne ? ` (plafonné à ${eur(ir.plafond)})` : ''}`, eur(ir.plafonne ? ir.plafond : ir.avantage, 2)]),
      tr(['Impôt après plafonnement', eur(ir.impotQF, 2)]),
      tr(['Décote', eur(-ir.decote, 2)]),
      tr(['Réductions d’impôt imputées', eur(-R.redUtilisee, 2)]),
      tr(['Crédits d’impôt', eur(-R.credits, 2)]),
      tr(['Impôt sur le revenu au barème', eur(R.irNet, 2)], 'tot'),
      tr(['Prélèvement forfaitaire sur les revenus du capital', eur(R.irPFU, 2)]),
      tr(['Impôt sur le revenu à payer', eur(R.taxes.ir, 2)], 'tot')
    ]);
    const ci = `<section class="blk k-ir"><h3>Calcul de l’impôt sur le revenu</h3>${bandeauBareme(R)}${tbl(['Étape', 'Montant'], lignes)}</section>`;
    const psl = [
      ['Revenus fonciers', R.F && R.F.applicable ? R.F.base : 0, CFG.ps.foncier, R.F && R.F.applicable ? R.F.ps : 0],
      ['Résultat meublé soumis aux prélèvements sociaux', R.M && R.M.ps > 0 ? R.M.base : 0, CFG.ps.lmnp, R.M ? R.M.ps : 0],
      ['Revenus du capital', R.capital.total, CFG.ps.capital, R.capital.ps]
    ];
    const ps = `<section class="blk k-ps"><h3>Prélèvements sociaux et cotisations</h3>${tbl(['Revenu', 'Assiette', 'Taux', 'Montant'], psl.map(l => tr([l[0], eur(l[1], 2), pct(l[2]), eur(l[3], 2)]), 1).concat([
      tr(['Cotisations LMP ou meublé de tourisme', '', '', eur(R.taxes.cotisLMP, 2)]), tr(['Cotisations micro-entrepreneur', '', '', eur(R.taxes.cotisMicro, 2)])]))}
      <p class="note">CSG déductible générée : ${eur((R.F && R.F.applicable ? R.F.csgDed : 0) + (R.M ? R.M.csgDed : 0) + (R.capital.mode === 'bareme' ? R.capital.csgDed : 0), 2)}, ${S.opt.csgCroisiere ? 'déduite du revenu global' : 'non déduite (case de régime de croisière décochée)'}.</p></section>`;
    const cehr = `<section class="blk k-ifi"><h3>Contribution exceptionnelle sur les hauts revenus</h3><p>Revenu fiscal de référence estimé : ${eur(R.rfr)}. Contribution : ${eur(R.cehr, 2)}.</p></section>`;
    const i = R.ifi;
    const ifi = `<section class="blk k-ifi"><h3>Impôt sur la fortune immobilière</h3>${i.lignes.length || i.actifs ? tbl(['Élément', 'Valeur nette taxable'], i.lignes.map(l => tr([esc(l.l), eur(l.v)])).concat([
      tr(['Autres actifs, nets des autres dettes', eur(num(S.ifi.autresActifs) - num(S.ifi.autresDettes))]), tr(['Patrimoine net taxable', eur(i.net)], 'tot'),
      tr(['IFI avant décote', eur(i.brut, 2)]), tr(['Décote', eur(-i.decote, 2)]), tr(['IFI à payer', eur(i.montant, 2)], 'tot')])) : '<p class="note">Aucun bien saisi.</p>'}
      <p class="note">${i.assujetti ? 'Le patrimoine dépasse le seuil de ' + eur(CFG.ifi.seuil) + '.' : 'Le patrimoine est inférieur au seuil de ' + eur(CFG.ifi.seuil) + ' : aucun IFI n’est dû.'}</p></section>`;
    const cap = R.capital.total > 0 ? `<section class="blk k-ps"><h3>Revenus du capital</h3>${tbl(['Option', 'Impôt sur le revenu', 'Prélèvements sociaux', 'Total'], [
      tr(['Prélèvement forfaitaire' + (R.capital.mode === 'pfu' ? ' (retenu)' : ''), eur(R.capital.irPFU, 2), eur(R.capital.ps, 2), eur(R.capital.irPFU + R.capital.ps, 2)]),
      tr(['Barème progressif' + (R.capital.mode === 'bareme' ? ' (retenu)' : ''), eur(R.capital.irBareme, 2), eur(R.capital.ps, 2), eur(R.capital.irBareme + R.capital.ps, 2)])])}</section>` : '';
    return ci + ps + cap + cehr + ifi;
  }

  /* ---------- Immobilier ---------- */
  function noteScenario(c) {
    if (c.regime === 'micro') return `L’abattement forfaitaire de ${pct(c.abattement / c.rec, 0)} remplace les charges réelles : elles ne sont pas déduites du résultat imposable.`;
    if (c.statut === 'LMP') {
      return c.deficitImputable > 0 ? `Le déficit de ${eur(c.deficitImputable)} est imputable sur le revenu global ; l’excédent éventuel est reportable pendant 6 ans.` : `L’amortissement de ${eur(c.amortDeduit)} est déduit en totalité, sans plafonnement par le résultat.`;
    }
    if (c.resAvantAmort < 0) return `Le résultat avant amortissement est négatif : aucun amortissement n’est déduit et le déficit de ${eur(c.deficit)} se reporte sur les résultats meublés suivants.`;
    if (c.ard > 0) return `L’amortissement est plafonné au résultat avant amortissement : ${eur(c.amortDeduit)} sont déduits, ${eur(c.ard)} sont reportés sans limite de durée.`;
    return `L’amortissement de ${eur(c.amortDeduit)} est intégralement déduit.`;
  }
  function carte(c, retenu, maxNet) {
    const col = c.statut === 'LMP' ? 'lmp' : 'lmnp';
    if (!c.applicable) return `<article class="card na ${col}"><h4>${c.libelle}</h4><p class="motif"><strong>Non applicable.</strong> ${esc(c.motif)}</p></article>`;
    const w = maxNet > 0 ? clamp(c.net / maxNet, 0, 1) * 100 : 0;
    return `<article class="card ${col}${retenu ? ' on' : ''}"><h4>${c.libelle}${retenu ? ' <span class="tag">Retenu</span>' : ''}</h4>
      <p class="big">${eur(c.net)}<small> net par an</small></p>
      <div class="prop" role="img" aria-label="Revenu net : ${pct(w / 100, 0)} du meilleur scénario"><span style="width:${w.toFixed(1)}%"></span></div>
      <dl><dt>Résultat imposable</dt><dd>${eur(c.base)}</dd><dt>Impôt sur le revenu en plus</dt><dd>${eur(c.irSupp)}</dd>
      <dt>${c.cotis > 0 ? 'Cotisations sociales' : 'Prélèvements sociaux'}</dt><dd>${eur(c.prelevements)}</dd>
      <dt>Total prélevé</dt><dd>${eur(c.totalPreleve)}</dd><dt>Taux global</dt><dd>${pct(c.tauxGlobal)}</dd></dl><p class="note">${noteScenario(c)}</p></article>`;
  }
  // Anneau du patrimoine brut : l'immobilier détaillé par type de bien (couleurs des biens), puis les autres catégories
  function donutPatrimoine(R) {
    const P = R.patri, segs = [];
    const parType = {};
    for (const d of R.A.biens) { if (d.locataireRP) continue; const v = num(d.b.valeur) > 0 ? num(d.b.valeur) : num(d.b.prix); if (v > 0) parType[d.b.type] = (parType[d.b.type] || 0) + v; }
    Object.keys(COUL_TYPE).forEach(t => { if (parType[t] > 0) segs.push({ lib: LIB_COUL[t], v: parType[t], c: COUL_TYPE[t] }); });
    const autresImmo = P.classes.immobilier - Object.values(parType).reduce((a, b) => a + b, 0);
    if (autresImmo > 0.5) segs.push({ lib: 'SCPI, parts de SCI', v: autresImmo, c: '#6fae9c' });
    const CC = { financier: 'var(--k-ps)', liquide: 'var(--k-bank)', or: 'var(--k-or)', art: 'var(--k-art)', autres: 'var(--k-pat)' };
    Object.keys(CC).forEach(k => { if (P.classes[k] > 0) segs.push({ lib: PATRI_CLASSES[k][0], v: P.classes[k], c: CC[k] }); });
    const tot = segs.reduce((a, x) => a + x.v, 0); if (!(tot > 0)) return '';
    const r = 70, C = 2 * Math.PI * r; let acc = 0;
    const arcs = segs.map(x => { const l = x.v / tot * C, gap = segs.length > 1 ? Math.min(2, l * 0.3) : 0; const a = `<circle r="${r}" cx="100" cy="100" fill="none" stroke="${x.c}" stroke-width="26" stroke-dasharray="${(l - gap).toFixed(2)} ${(C - l + gap).toFixed(2)}" stroke-dashoffset="${(-acc).toFixed(2)}" transform="rotate(-90 100 100)"><title>${esc(x.lib)} : ${eur(x.v)} (${pct(x.v / tot, 0)})</title></circle>`; acc += l; return a; }).join('');
    const net = P.net, dettes = P.dettes;
    const svg = `<svg viewBox="0 0 200 200" class="donut" role="img" aria-label="Répartition du patrimoine brut : ${esc(segs.map(x => x.lib + ' ' + pct(x.v / tot, 0)).join(', '))}">
      <circle r="${r}" cx="100" cy="100" fill="none" stroke="var(--line-2)" stroke-width="26"/>${arcs}
      <text x="100" y="88" text-anchor="middle" class="d-lab">Patrimoine net</text>
      <text x="100" y="110" text-anchor="middle" class="d-val">${eur(net)}</text>
      <text x="100" y="128" text-anchor="middle" class="d-sub">${dettes > 0 ? 'dettes ' + eur(dettes) : 'aucune dette'}</text></svg>`;
    const leg = `<ul class="donut-leg">${segs.map(x => `<li><span class="pastille" style="--pc:${x.c}"></span><span class="dl-lib">${esc(x.lib)}</span><span class="dl-v">${eur(x.v)}</span><span class="dl-p">${pct(x.v / tot, 0)}</span></li>`).join('')}
      <li class="dl-tot"><span></span><span class="dl-lib">Patrimoine brut</span><span class="dl-v">${eur(tot)}</span><span class="dl-p">100 %</span></li></ul>`;
    return `<div class="donut-wrap">${svg}${leg}</div>`;
  }
  function patBloc(R, complet) {
    const P = R.patri, cl = Object.keys(PATRI_CLASSES);
    const tot = cl.reduce((s, k) => s + P.classes[k], 0) || 1;
    const bar = `<div class="stack" role="img" aria-label="Répartition du patrimoine brut : ${cl.map(k => PATRI_CLASSES[k][0] + ' ' + eur(P.classes[k])).join(', ')}">${cl.filter(k => P.classes[k] > 0).map(k => `<span class="${PATRI_CLASSES[k][1]}" style="width:${(P.classes[k] / tot * 100).toFixed(2)}%"></span>`).join('')}</div>`;
    const leg = tbl(['Catégorie', 'Valeur', 'Part'], cl.map(k => tr([`<span class="sw ${PATRI_CLASSES[k][1]}"></span>${PATRI_CLASSES[k][0]}`, eur(P.classes[k]), pct(P.classes[k] / tot)])).concat([tr(['Patrimoine brut', eur(P.brut), '100 %'], 'tot')]));
    return bar + leg;
  }
  function blocsEpargne(R) {
    const E = R.epargne;
    const kp = `<div class="kpis">
      ${kpi('Épargne et assurance-vie', eur(E.valeur), E.lignes.length + (E.lignes.length > 1 ? ' contrats' : ' contrat'), 'k-epa')}
      ${kpi('Plus-value', E.investi > 0 ? signe(E.pv) : '—', E.perf === null ? 'renseignez les versements' : (E.perf >= 0 ? '+' : '−') + fmtNum(Math.abs(E.perf * 100), 1) + ' % sur les versements', 'k-res ' + (E.pv < 0 ? 'neg' : 'pos'))}
      ${kpi('Rendement estimé', eur(E.rendement), E.valeur > 0 ? pct(E.rendement / E.valeur) + ' par an en moyenne' : 'par an', 'k-ir')}
      ${kpi('Versements programmés', eur(E.versementAn / 12), eur(E.versementAn) + ' par an', 'k-bud')}
    </div>`;
    if (!E.lignes.length) return '';
    const rows = E.lignes.map(x => { const t = epaType(x.c.type); return tr([`${t[2]} ${esc(x.c.libelle || t[1])}`, t[1], eur(x.valeur), x.investi > 0 ? eur(x.investi) : '—', x.investi > 0 ? signe(x.pv) : '—', num(x.c.taux) > 0 ? fmtNum(num(x.c.taux), 2) + ' %' : '—', x.versementAn > 0 ? eur(x.versementAn) : '—'], '', 2); });
    rows.push(tr(['Total', '', eur(E.valeur), E.investi > 0 ? eur(E.investi) : '—', E.investi > 0 ? signe(E.pv) : '—', '', E.versementAn > 0 ? eur(E.versementAn) : '—'], 'tot', 2));
    const types = Object.keys(E.parType).filter(k => E.parType[k] > 0);
    return `<h2 class="pole-h">🐷 Épargne et assurance-vie</h2>` + kp + `<section class="blk k-epa"><h3>Contrats</h3>${tbl(['Contrat', 'Type', 'Valeur', 'Versements', 'Plus-value', 'Rendement', 'Versé par an'], rows)}
      ${types.length > 1 ? `<p class="note">Répartition : ${types.map(k => epaType(k)[1] + ' ' + eur(E.parType[k])).join(' · ')}.</p>` : ''}
      ${E.valeurUC > 0 ? `<p class="note">Dont ${eur(E.valeurUC)} investis en unités de compte (risque de perte en capital).</p>` : ''}
      ${E.sansClause > 0 ? `<p class="note"><strong>${E.sansClause}</strong> contrat${E.sansClause > 1 ? 's' : ''} d’assurance-vie sans clause bénéficiaire renseignée : pensez à la rédiger ou à la vérifier.</p>` : ''}</section>
      <section class="blk k-epa"><h3>À savoir sur la fiscalité</h3><p class="note">Assurance-vie : après 8 ans, les gains retirés bénéficient d’un abattement annuel de 4 600 € (9 200 € pour un couple). À la transmission, les capitaux issus de versements avant 70 ans sont exonérés à hauteur de 152 500 € par bénéficiaire. Les versements sur un PER sont déductibles du revenu dans la limite de votre plafond (section « Capital »). Informations générales, à confirmer selon votre contrat.</p></section>`;
  }
  function blocArt(R) {
    const A = R.art;
    const kp = `<div class="kpis">
      ${kpi('Valeur des œuvres', eur(A.valeur), A.lignes.length + (A.lignes.length > 1 ? ' œuvres et objets' : ' œuvre ou objet'), 'k-art')}
      ${kpi('Plus-value latente', A.achat > 0 ? signe(A.pv) : '—', A.perf === null ? 'renseignez les prix d’achat' : (A.perf >= 0 ? '+' : '−') + fmtNum(Math.abs(A.perf * 100), 1) + ' % depuis l’achat', 'k-res ' + (A.pv < 0 ? 'neg' : 'pos'))}
      ${kpi('Valeur assurée', eur(A.assuree), A.valeur > 0 ? pct(A.assuree / A.valeur) + ' de la valeur' : '', 'k-ir')}
      ${kpi('Valeur expertisée', eur(A.valeur - A.nonExpertisee), A.valeur > 0 ? pct((A.valeur - A.nonExpertisee) / A.valeur) + ' de la valeur' : '', 'k-res')}
    </div>`;
    if (!A.lignes.length) return '';
    const rows = A.lignes.map(x => { const t = artType(x.o.type); return tr([`${t[2]} ${esc(x.o.libelle || t[1])}${x.o.artiste ? ` <small>${esc(x.o.artiste)}</small>` : ''}`, t[1], x.o.assuree ? '<span class="pv-pos">✓ assurée</span>' : '', x.o.expertisee ? '<span class="pv-pos">✓ expertisée</span>' : '', eur(x.valeur), x.achat > 0 ? eur(x.achat) : '—', x.achat > 0 ? signe(x.pv) : '—'], '', 4); });
    rows.push(tr(['Total', '', '', '', eur(A.valeur), A.achat > 0 ? eur(A.achat) : '—', A.achat > 0 ? signe(A.pv) : '—'], 'tot', 4));
    const types = Object.keys(A.parType).filter(k => A.parType[k] > 0);
    return `<h2 class="pole-h">🎨 Œuvres d’art</h2>` + kp + `<section class="blk k-art"><h3>Détail</h3>${tbl(['Œuvre', 'Nature', 'Assurée', 'Expertisée', 'Valeur', 'Achat', 'Plus-value'], rows)}
      ${types.length > 1 ? `<p class="note">Répartition : ${types.map(k => artType(k)[1] + ' ' + eur(A.parType[k])).join(' · ')}.</p>` : ''}
</section>
      <section class="blk k-art"><h3>À savoir sur la fiscalité des œuvres d’art</h3><p class="note">Les œuvres d’art, objets de collection et antiquités sont exclus de l’IFI. À la vente, une taxe forfaitaire de 6,5 % du prix s’applique, ou le régime des plus-values sur objets précieux (abattement de 5 % par an à partir de la 3e année, exonération après 22 ans) ; elle est exonérée si la cession ne dépasse pas 5 000 €. Estimation indicative à confirmer avant toute vente.</p></section>`;
  }
  function blocOr(R) {
    const O = R.or;
    const coursBloc = `<section class="blk k-or"><h3>Cours de l’or</h3><div class="or-cours-tab">${coursHtml()}</div></section>`;
    const kp = `<div class="kpis">
      ${kpi('Valeur de l’or', O.coursOk ? eur(O.valeur) : '—', O.coursOk ? 'au cours de ' + fmtNum(O.prixG, 2) + ' € le gramme' : 'cours en attente', 'k-or')}
      ${kpi('Or fin détenu', fmtG(O.fin), fmtNum(O.fin / ONCE_G, 2) + ' once' + (O.fin / ONCE_G >= 2 ? 's' : ''), 'k-or')}
      ${kpi('Cours de l’once', O.coursOk ? eur(O.prixOnce) : '—', O.usdOz > 0 ? fmtNum(O.usdOz, 0) + ' $ · 1 $ = ' + fmtNum(O.fx, 4) + ' €' : '', 'k-ir')}
      ${kpi('Plus-value latente', O.achat > 0 && O.coursOk ? signe(O.pv) : '—', O.perf === null ? 'renseignez les prix d’achat' : (O.perf >= 0 ? '+' : '−') + fmtNum(Math.abs(O.perf * 100), 1) + ' % depuis l’achat', 'k-res ' + (O.pv < 0 ? 'neg' : 'pos'))}
    </div>`;
    if (!O.lignes.length) return '';
    const rows = O.lignes.map(x => { const p = orPreset(x.it.preset), nom = x.it.libelle || (p ? p.lib : OR_CATS[x.it.cat][0]); return tr([`${OR_CATS[x.it.cat][1]} ${esc(nom)}`, fmtNum(num(x.it.qte), 0), fmtG(num(x.it.poids)), fmtNum(num(x.it.titre), 1) + ' ‰', fmtG(x.fin), O.coursOk ? eur(x.valeur) : '—', x.achat > 0 ? eur(x.achat) : '—', x.achat > 0 && O.coursOk ? signe(x.pv) : '—'], '', 1); });
    rows.push(tr(['Total', '', '', '', fmtG(O.fin), O.coursOk ? eur(O.valeur) : '—', O.achat > 0 ? eur(O.achat) : '—', O.achat > 0 && O.coursOk ? signe(O.pv) : '—'], 'tot', 1));
    const cats = Object.keys(O.parCat).filter(k => O.parCat[k] > 0);
    return `<h2 class="pole-h">🥇 Or</h2>` + kp + coursBloc + `<section class="blk k-or"><h3>Détail</h3>${tbl(['Désignation', 'Qté', 'Poids unité', 'Titre', 'Or fin', 'Valeur', 'Achat', 'Plus-value'], rows)}
      ${cats.length > 1 ? `<p class="note">Répartition : ${cats.map(k => OR_CATS[k][0] + ' ' + eur(O.parCat[k])).join(' · ')}.</p>` : ''}</section>
      <section class="blk k-or"><h3>À savoir sur la fiscalité de l’or</h3><p class="note">La vente d’or est soumise à une taxe forfaitaire de 11,5 % du prix de cession, ou au régime des plus-values sur objets précieux (abattement de 5 % par an à partir de la 3e année, exonération après 22 ans). Elle est exonérée lorsque la cession ne dépasse pas 5 000 €. Estimation indicative, à confirmer avec le professionnel qui vous rachète l’or ; l’or n’entre pas dans l’IFI et n’a aucun effet sur les calculs d’impôt de ce simulateur.</p></section>`;
  }
  /* Ce que rapportent les placements détaillés, avec leur fiscalité propre. */
  function blocRevenusPlacements(R) {
    const PL = R.placements; if (!PL.lignes.length) return '';
    const NAT = { exo: 'Livret réglementé : exonéré', pel: 'Épargne logement : 12,8 % + ' + pct(CFG.placements.psEpargneLogement), int: 'Intérêts : prélèvement forfaitaire ou barème', div: 'Dividendes : prélèvement forfaitaire ou barème', av: 'Retrait d’assurance-vie', pea: 'Retrait de PEA', crypto: 'Plus-value de crypto-actifs' };
    const pfuTx = CFG.capital.pfuIR + CFG.ps.capital, moins = v => v > 0.5 ? '−' + NBSP + eur(v) : '—';
    const rows = PL.lignes.map(l => {
      const ir = l.dansCapital ? (R.capital.mode === 'pfu' ? l.brut * CFG.capital.pfuIR : null) : l.ir, ps = l.dansCapital ? l.brut * CFG.ps.capital : l.ps;
      let nat = NAT[l.nature] || '';
      if (l.nature === 'av') nat += l.ancien ? ` de plus de 8 ans (${pct(CFG.placements.av.tauxApres, 1)} après abattement)` : ' de moins de 8 ans (12,8 %)';
      if (l.nature === 'pea') nat += l.ancien ? ' de plus de 5 ans (prélèvements sociaux seuls)' : ' de moins de 5 ans (12,8 % en plus)';
      const tit = libTit(l);
      return tr([esc(l.lib) + (tit ? ` · ${esc(tit)}` : '') + `<br><small>${esc(nat)}</small>`, eur(l.brut), l.gain < l.brut - 0.5 ? eur(l.gain) : '', ir === null ? 'au barème' : moins(ir), moins(ps), ir === null ? '' : eur(l.brut - ir - ps)]);
    });
    const tot = PL.lignes.reduce((x, l) => x + l.brut, 0);
    rows.push(tr(['Total', eur(tot), '', '', '', ''], 'tot'));
    return `<section class="blk k-ps"><h3>Ce que rapportent vos placements</h3>${tbl(['Placement et fiscalité', 'Encaissé par an', 'dont gains', 'Impôt sur le revenu', 'Prélèv. sociaux', 'Net'], rows)}
      <p class="note">Ces montants sont comptés dans les revenus du foyer et de chacun. Intérêts et dividendes : ${pct(pfuTx, 1)} au prélèvement forfaitaire, ou barème si l’option est plus favorable (section « Capital »). Seuls les gains contenus dans un retrait d’assurance-vie ou de PEA sont imposés.</p></section>`;
  }
  function renderBanque(R) {
    const B = R.banque;
    const E = R.epargne, totalBE = B.soldes + B.valeurETF + E.valeur, pvTot = B.pv + E.pv, invTot = B.investi + E.investi;
    const kp = `<div class="kpis hero">
      ${kpi('Comptes bancaires', eur(B.soldes), B.interets > 0 ? '≈ ' + eur(B.interets) + ' d’intérêts par an' : B.comptes.length + (B.comptes.length > 1 ? ' comptes' : ' compte'), 'k-bank')}
      ${kpi('ETF', eur(B.valeurETF), B.investi > 0 ? signe(B.pv) + ' de plus-value latente' : B.etf.length + (B.etf.length > 1 ? ' lignes' : ' ligne'), 'k-ps')}
      ${kpi('Épargne et assurance-vie', eur(E.valeur), E.lignes.length + (E.lignes.length > 1 ? ' contrats' : ' contrat'), 'k-epa')}
      ${kpi('Total banque, ETF et épargne', eur(totalBE), invTot > 0 ? 'plus-value latente ' + signe(pvTot) : 'comptes, ETF et contrats', 'k-res')}
    </div>`;
    if (!B.comptes.length && !B.etf.length && !E.lignes.length) return kp + '<section class="blk k-bank"><h3>Banque, ETF et épargne</h3><p class="note">Rien de saisi pour l’instant. Ajoutez vos comptes, ETF, contrats d’épargne et assurances-vie dans la section « Banque » de la saisie.</p></section>';
    const lc = B.comptes.map(x => tr([esc(x.c.libelle || bqType(x.c.type)[1]), bqType(x.c.type)[1], eur(x.solde), num(x.c.taux) > 0 ? fmtNum(num(x.c.taux), 2) + ' %' : '—', x.interets > 0 ? eur(x.interets) : '—'], '', 2));
    lc.push(tr(['Total des comptes', '', eur(B.soldes), '', eur(B.interets)], 'tot', 2));
    const le = B.etf.map(x => tr([esc(x.e.libelle || 'ETF') + (x.e.isin ? ` <small>${esc(x.e.isin)}</small>` : ''), envLib(x.e.enveloppe), eur(x.valeur), x.investi > 0 ? eur(x.investi) : '—', x.investi > 0 ? signe(x.pv) : '—', x.perf === null ? '—' : (x.perf >= 0 ? '+' : '−') + fmtNum(Math.abs(x.perf * 100), 1) + ' %', x.fraisAn > 0 ? eur(x.fraisAn) : '—'], '', 2));
    le.push(tr(['Total des ETF', '', eur(B.valeurETF), B.investi > 0 ? eur(B.investi) : '—', B.investi > 0 ? signe(B.pv) : '—', B.perf === null ? '—' : (B.perf >= 0 ? '+' : '−') + fmtNum(Math.abs(B.perf * 100), 1) + ' %', eur(B.fraisAn)], 'tot', 2));
    const envs = Object.keys(B.parEnv).filter(k => B.parEnv[k] > 0);
    return kp + blocRevenusPlacements(R) + (B.comptes.length ? `<section class="blk k-bank"><h3>Comptes bancaires et livrets</h3>${tbl(['Compte', 'Type', 'Solde', 'Taux', 'Intérêts par an'], lc)}<p class="note">Intérêts estimés avec le taux saisi et comptés dans vos revenus. Livret A, LDDS et LEP sont exonérés d’impôt.</p></section>` : '')
      + (B.etf.length ? `<section class="blk k-ps"><h3>ETF</h3>${tbl(['Fonds', 'Enveloppe', 'Valeur', 'Investi', 'Plus-value', 'Perf.', 'Frais par an'], le)}
        ${envs.length ? `<p class="note">Répartition par enveloppe : ${envs.map(k => envLib(k) + ' ' + eur(B.parEnv[k])).join(' · ')}.</p>` : ''}
        ${B.versementAn > 0 ? `<p class="note">Versements programmés : ${eur(B.versementAn / 12)} par mois, ${eur(B.versementAn)} par an.</p>` : ''}</section>` : '') + blocsEpargne(R);
  }
  // Projection sur 10 ans (onglet Patrimoine)
  function blocProjection(R) {
    let P; try { P = projection(R.S, 10); } catch (e) { return ''; }
    const A = P.annees; if (!A.length) return '';
    const H = P.hypotheses;
    const hyp = [['revenus', 'Revenus d’activité'], ['loyers', 'Loyers et charges'], ['depenses', 'Dépenses du budget'], ['valeurs', 'Valeur des biens']]
      .map(([k, l]) => `<label>${l} <span class="inp"><input type="number" step="0.5" min="-10" max="15" data-proj="${k}" value="${esc(num(H[k]))}"><span class="u">% / an</span></span></label>`).join('');
    // graphique : patrimoine net (barres) et reste après budget par mois (ligne)
    const W = 640, Hh = 240, m = { l: 8, r: 8, t: 20, b: 26 }, n = A.length, bw = (W - m.l - m.r) / n;
    const maxN = Math.max(1, ...A.map(a => Math.abs(a.net))), rm = A.map(a => a.reste / 12), minR = Math.min(...rm), maxR = Math.max(...rm);
    const y0 = Hh - m.b, hBar = (Hh - m.t - m.b) * 0.62, bandeL = m.t + 12, hL = 44;     // barres en bas, ligne du reste dans une bande au-dessus
    const topBar = a => y0 - Math.abs(a.net) / maxN * hBar;
    const bars = A.map((a, i) => { const x = m.l + i * bw + bw * 0.18, yt = topBar(a); return `<rect x="${x.toFixed(1)}" y="${yt.toFixed(1)}" width="${(bw * 0.64).toFixed(1)}" height="${(y0 - yt).toFixed(1)}" rx="4" class="pj-bar${a.net < 0 ? ' neg' : ''}"><title>${a.annee} : patrimoine net ${eur(a.net)}</title></rect><text x="${(m.l + i * bw + bw / 2).toFixed(1)}" y="${Hh - 8}" text-anchor="middle" class="pj-an">${a.annee}</text>`; }).join('');
    const pts = A.map((a, i) => [m.l + i * bw + bw / 2, bandeL + (maxR > minR ? (1 - (rm[i] - minR) / (maxR - minR)) * hL : hL / 2)]);
    const line = `<polyline points="${pts.map(p => p.map(v => v.toFixed(1)).join(',')).join(' ')}" class="pj-line"/>` + pts.map((p, i) => `<circle cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="3.5" class="pj-pt"><title>${A[i].annee} : reste après budget ${eur(rm[i])} par mois</title></circle>`).join('');
    const lab = (i, txt, y, cls) => `<text x="${(m.l + i * bw + bw / 2).toFixed(1)}" y="${y.toFixed(1)}" text-anchor="middle" class="${cls}">${txt}</text>`;
    const ends = lab(0, eur(A[0].net), topBar(A[0]) - 6, 'pj-val') + lab(n - 1, eur(A[n - 1].net), topBar(A[n - 1]) - 6, 'pj-val')
      + lab(0, eur(rm[0]) + '/mois', pts[0][1] - 8, 'pj-valr') + lab(n - 1, eur(rm[n - 1]) + '/mois', pts[n - 1][1] - 8, 'pj-valr');
    const svg = `<svg viewBox="0 0 ${W} ${Hh}" class="pj-svg" role="img" aria-label="Patrimoine net de ${eur(A[0].net)} en ${A[0].annee} à ${eur(A[n - 1].net)} en ${A[n - 1].annee}">${bars}${line}${ends}</svg>
      <p class="pj-leg"><span><i class="pj-k bar"></i>Patrimoine net</span><span><i class="pj-k line"></i>Reste après budget par mois</span></p>`;
    const rows = A.map(a => tr([String(a.annee), eur(a.ressources), eur(a.impots), eur(a.reste / 12), eur(a.cumul), eur(a.dettes), `<strong>${eur(a.net)}</strong>`, a.statut ? a.statut + (a.regime ? (a.regime === 'micro' ? ' micro' : ' réel') : '') : '—', a.evenements.length ? `<small>${esc(a.evenements.join(' · '))}</small>` : ''], ''));
    const d = A[n - 1].net - A[0].net;
    return `<section class="blk k-pat"><h3>Projection sur 10 ans</h3>
      <p class="pj-resume">Patrimoine net : <strong>${eur(A[0].net)}</strong> en ${A[0].annee} → <strong>${eur(A[n - 1].net)}</strong> en ${A[n - 1].annee} (${d >= 0 ? '+' : '−'}${eur(Math.abs(d))}). Reste après budget cumulé sur 10 ans : <strong>${eur(A[n - 1].cumul)}</strong>, non placé dans ce calcul.</p>
      ${svg}
      <div class="pj-hyp">${hyp}</div>
      ${tbl(['Année', 'Ressources', 'Impôts et prélèvements', 'Reste / mois', 'Reste cumulé', 'Dettes', 'Patrimoine net', 'Meublés', 'Ce qui change'], rows, { right: 1 })}
      <p class="note">Chaque année est simulée en entier : les revenus datés s’arrêtent à leur date (fin d’allocations, par exemple), les crédits suivent leur échéancier, le statut LMNP / LMP est réévalué. Les barèmes et seuils fiscaux de ${CFG.millesime.bareme} sont conservés (ils sont en réalité revalorisés chaque année) : à revenus en hausse, l’impôt est un peu surestimé. Les placements et les comptes restent à leur valeur actuelle. Estimation indicative.</p></section>`;
  }
  function renderPatrimoine(R) {
    const P = R.patri;
    const kp = `<div class="kpis hero">
      ${kpi('Patrimoine brut', eur(P.brut), P.lignes.filter(l => l.valeur > 0).length + ' actifs recensés', 'k-pat')}
      ${kpi('Dettes', eur(P.dettes), 'crédits et autres dettes', 'k-ifi')}
      ${kpi('Patrimoine net', eur(P.net), 'actifs moins dettes', 'k-res ' + (P.net < 0 ? 'neg' : 'pos'))}
      ${kpi('Dont immobilier net', eur(P.immoNet), pct(P.net > 0 ? P.immoNet / P.net : 0) + ' du patrimoine net', 'k-immo')}
    </div>`;
    if (!P.lignes.length) return kp + '<section class="blk k-pat"><h3>Patrimoine</h3><p class="note">Rien à compiler pour l’instant. Saisissez vos biens, vos comptes, ETF et contrats d’épargne (section « Banque »), l’or, les œuvres d’art et vos autres actifs (section « Patrimoine »).</p></section>';
    const rows = P.lignes.map(l => tr([`<span class="sw ${l.valeur > 0 ? PATRI_CLASSES[l.classe][1] : 'k-ifi'}"></span>${esc(l.lib)}`, l.valeur > 0 ? PATRI_CLASSES[l.classe][0] : 'Dette', l.valeur > 0 ? eur(l.valeur) : '—', l.dette > 0 ? eur(-l.dette) : '—', eur(l.valeur - l.dette)], '', 2));
    rows.push(tr(['Patrimoine net', '', eur(P.brut), eur(-P.dettes), eur(P.net)], 'tot', 2));
    const sansFin = P.classes.financier + P.classes.liquide === 0;
    return kp + `<section class="blk k-pat"><h3>Répartition du patrimoine</h3>${donutPatrimoine(R)}<details class="mini"><summary>Par grande catégorie</summary>${patBloc(R)}</details></section>
      <section class="blk k-pat"><h3>Détail des actifs et des dettes</h3>${tbl(['Élément', 'Catégorie', 'Valeur', 'Dette', 'Net'], rows)}
        ${sansFin ? '<p class="note">Aucun placement financier saisi : ajoutez vos livrets, assurances-vie, PEA ou PER dans la section « Banque » pour compléter la vue.</p>' : ''}</section>
      ${blocProjection(R)}${blocTransmission(R)}${blocOr(R)}${blocArt(R)}
      <section class="blk k-ifi"><h3>Lien avec l’IFI</h3><p>Patrimoine immobilier net taxable : <strong>${eur(P.ifiNet)}</strong> (seuil d’assujettissement : ${eur(CFG.ifi.seuil)}). ${P.ifiAssujetti ? 'Vous êtes assujetti à l’IFI.' : 'Vous n’êtes pas assujetti à l’IFI.'}</p>
        <p class="note">La base IFI applique l’abattement de 30 % sur la résidence principale et exclut les placements financiers : elle diffère donc du patrimoine immobilier net ci-dessus.</p></section>`;
  }
  // « Si vous vendiez vos biens » : une ligne par bien (hors logement loué), avec l'impôt et ce qui resterait
  function blocVentes(R) {
    const pvs = (R.plusValues || []).filter(v => v.exo !== 'locataire'); if (!pvs.length) return '';
    let tImp = 0, tNet = 0, tPrix = 0;
    const moins = v => Math.abs(v) < 0.005 ? eur(0) : '−' + NBSP + eur(Math.abs(v));
    const lignes = pvs.map(v => {
      const nom = pastille(v.id) + esc(v.nom || 'Bien');
      const prix = v.prixVente > 0 ? eur(v.prixVente) : '<small>à estimer</small>';
      if (v.prixVente > 0) tPrix += v.prixVente;
      if (v.exo === 'rp') { if (!(v.prixVente > 0)) return tr([nom, prix, '', 'exonérée (résidence principale)', eur(0), '<small>prix de vente estimé à saisir</small>']); tNet += v.netVendeur; return tr([nom, prix, '', 'exonérée (résidence principale)', eur(0), eur(v.netVendeur)]); }
      if (!v.complet) return tr([nom, prix, '', `<small>à compléter : ${esc(v.manque.join(', '))}</small>`, '', '']);
      tImp += v.impot; tNet += v.netVendeur;
      const pvTxt = v.moinsValue > 0 ? 'moins-value ' + eur(v.moinsValue) : eur(v.brute) + (v.exo === 'duree' ? ' (exonérée)' : v.exo === 'lmp151' ? ' (exonérée, art. 151 septies)' : v.exo === 'petitprix' ? ' (exonérée)' : '');
      return tr([nom, prix, `${v.ans} an${v.ans > 1 ? 's' : ''}`, pvTxt, moins(v.impot), eur(v.netVendeur)]);
    });
    lignes.push(tr(['Total', eur(tPrix), '', '', moins(tImp), eur(tNet)], 'tot'));
    return `<section class="blk k-immo"><h3>Et si vous vendiez vos biens ?</h3>${tbl(['Bien', 'Prix de vente estimé', 'Détention', 'Plus-value', 'Impôt et prélèvements', 'Il resterait (après crédit)'], lignes)}
      <p class="note">Vente supposée ${R.plusValues[0] ? 'en ' + MOIS[R.plusValues[0].vente.mois - 1].toLowerCase() + ' ' + R.plusValues[0].vente.annee : ''} au prix de vente estimé de chaque bien, sauf date précisée dans la carte du bien (« Et si je vendais ce bien ? »). Impôt de 19 % et prélèvements sociaux de 17,2 % après abattements pour durée de détention, taxe sur les plus-values élevées au-delà de 50 000 € par vendeur. L’impôt est prélevé par le notaire ; il ne change pas votre impôt sur le revenu de l’année.</p></section>`;
  }
  function renderImmo(R) {
    const A = R.A;
    // biens
    const lignes = A.biens.map(d => {
      const cash = d.loyers - d.cashCharges - d.mensualites;
      const rend = num(d.b.valeur) > 0 && d.loc ? d.loyersHC / num(d.b.valeur) : null;
      const val = num(d.b.valeur) > 0 ? eur(num(d.b.valeur)) : '<small>à estimer</small>';
      return tr([pastille(d.b.id) + esc(d.b.nom || 'Bien'), val, esc(TYPES_BIEN.find(t => t[0] === d.b.type)[1]), eur(d.loyers), eur(-d.cashCharges), eur(-d.mensualites), eur(cash), rend === null ? '' : pct(rend)], '', 3);
    });
    const sum = A.biens.reduce((s, d) => s + d.loyers - d.cashCharges - d.mensualites, 0);
    const vend = blocVentes(R);
    const biens = `<section class="blk k-immo"><h3>Trésorerie des biens, avant impôt</h3>${A.biens.length ? tbl(['Bien', 'Valeur estimée', 'Nature', 'Loyers et charges perçues', 'Charges et taxe foncière', 'Crédit', 'Solde', 'Rendement brut'], lignes.concat([tr(['Total', eur(A.biens.reduce((s, d) => s + num(d.b.valeur), 0)), '', eur(A.loyers), eur(-A.cashCharges), eur(-A.mensualites), eur(sum), ''], 'tot', 3)]), { right: 3 }) + legendeBiens(A.biens.map(d => d.b.id)) : '<p class="note">Aucun bien saisi.</p>'}</section>`;
    // foncier
    let fonc = '';
    if (A.nu.length) {
      fonc = `<section class="blk k-immo"><h3>Revenus fonciers, location nue</h3><div class="cards2">${R.fAlts.map(f => {
        if (!f.applicable) return `<article class="card na"><h4>${f.libelle}</h4><p class="motif"><strong>Non applicable.</strong> ${esc(f.motif)}</p></article>`;
        const on = R.F === f;
        return `<article class="card${on ? ' on' : ''}"><h4>${f.libelle}${on ? ' <span class="tag">Retenu</span>' : ''}</h4><p class="big">${eur(f.net)}<small> net par an</small></p>
        <dl><dt>Résultat imposable</dt><dd>${eur(f.imp)}</dd><dt>Impôt sur le revenu en plus</dt><dd>${eur(f.irSupp)}</dd><dt>Prélèvements sociaux</dt><dd>${eur(f.ps)}</dd><dt>Total prélevé</dt><dd>${eur(f.totalPreleve)}</dd><dt>Taux global</dt><dd>${pct(f.tauxGlobal)}</dd></dl>
        <p class="note">${f.regime === 'micro' ? 'L’abattement forfaitaire de 30 % remplace les charges réelles.' : f.defGlobal > 0 ? `Le déficit hors intérêts, ${eur(f.defGlobal)}, s’impute sur le revenu global dans la limite du plafond ; le reste, ${eur(f.reportDeficit)}, se reporte sur les revenus fonciers.` : f.reportInterets > 0 ? `Les intérêts excédentaires, ${eur(f.reportInterets)}, sont reportés sur les revenus fonciers des dix années suivantes.` : 'Les charges réelles et les intérêts sont déduits des loyers.'}</p></article>`;
      }).join('')}</div></section>`;
    }
    // meublé
    let meu = '';
    if (A.meuble.length) {
      const seuil = CFG.lmp.seuil;
      const c1 = A.rec.total > seuil, c2 = A.rec.total > R.act.activiteTest;
      const ctl = (ok, txt) => `<li class="${ok ? 'ok' : 'ko'}"><span class="ic" aria-hidden="true">${ok ? '✓' : '✗'}</span><span><span class="sr">${ok ? 'Condition remplie : ' : 'Condition non remplie : '}</span>${txt}</span></li>`;
      const fige = R.bascule && !R.bascule.auto;
      const verdict = `<div class="verdict ${R.lmp ? 'lmp' : 'lmnp'}"><h3>Statut : ${R.lmp ? 'LMP' : 'LMNP'}${fige ? ' (maintenu)' : ''}</h3>
        <p>${fige ? `Le changement de régime automatique est désactivé : le statut ${R.lmp ? 'LMP' : 'LMNP'} est maintenu à votre demande. Au regard des seuils légaux, le foyer serait ${R.bascule.legal ? 'loueur en meublé professionnel' : 'loueur en meublé non professionnel'}.` : R.lmp ? 'Les deux conditions de l’article 155, IV du CGI sont remplies : le foyer est loueur en meublé professionnel.' : 'Les deux conditions de l’article 155, IV du CGI ne sont pas réunies : le foyer est loueur en meublé non professionnel.'}</p>
        <ul class="ctl">${ctl(c1, `Recettes de ${eur(A.rec.total)}, ${c1 ? 'supérieures' : 'inférieures ou égales'} au seuil de ${eur(seuil)}`)}${ctl(c2, `Recettes de ${eur(A.rec.total)}, ${c2 ? 'supérieures' : 'inférieures ou égales'} aux autres revenus d’activité de ${eur(R.act.activiteTest)}`)}</ul></div>`;
      const maxNet = Math.max.apply(null, R.cartes.filter(c => c.applicable).map(c => c.net).concat([0]));
      const cartes = `<div class="cards4">${R.cartes.map(c => carte(c, R.M && c.id === R.M.id, maxNet)).join('')}</div>`;
      const appl = R.cartes.filter(c => c.applicable).sort((a, b) => b.net - a.net);
      const phrase = appl.length > 1 ? `Le scénario retenu, ${appl[0].libelle}, laisse ${eur(appl[0].net, 2)} nets par an. Il l’emporte de ${eur(appl[0].net - appl[1].net, 2)} sur ${appl[1].libelle}.` : appl.length === 1 ? `Un seul scénario est applicable : ${appl[0].libelle}, avec ${eur(appl[0].net, 2)} nets par an.` : 'Aucun scénario n’est applicable.';
      const rows = R.cartes.map(c => c.applicable ? tr([`<span class="${c.statut === 'LMP' ? 'tl' : 'tg'}">${c.libelle}</span>`, eur(c.base), eur(c.irSupp), eur(c.prelevements), eur(c.totalPreleve), pct(c.tauxGlobal), eur(c.net)]) : `<tr class="na"><th scope="row">${c.libelle}</th><td colspan="6">${esc(c.motif)}</td></tr>`);
      const comp = tbl(['Scénario', 'Résultat imposable', 'IR en plus', 'Social', 'Total prélevé', 'Taux global', 'Revenu net'], rows);
      meu = `<section class="blk" id="blk-meuble"><h2>Location meublée : LMNP ou LMP</h2>${verdict}<h3>Quatre scénarios</h3>${cartes}<p class="synth">${phrase}</p>${comp}
        <h3>Revenu net selon les recettes</h3><canvas id="cv-courbe" class="chart" role="img" aria-label=""></canvas><p class="note">L’encadré donne le revenu net de chaque scénario à vos recettes actuelles (★ : le plus favorable) ; survolez le graphique pour lire une autre valeur. Courbes établies en faisant varier les recettes meublées, toutes choses égales par ailleurs ; une courbe qui s’arrête signale un scénario qui n’est plus applicable (plafond du micro-BIC, conditions du statut LMP).</p></section>`;
    }
    if (!A.nu.length && !A.meuble.length) return biens + vend + '<p class="note">Ajoutez un bien en location nue ou meublée pour comparer les régimes.</p>';
    return biens + vend + blocBascule(R) + fonc + meu + blocPistes(R) + blocAchat(R);
  }

  /* ---------- Pistes pour améliorer le revenu de l'immobilier (moteur : pistesImmo) ---------- */
  // Transmission (onglet Patrimoine) : ce que la loi permet de donner, donation simulée, succession estimée, assurance-vie
  function blocTransmission(R) {
    const X = R.transmission, TR = CFG.transmission;
    const tete = '<h3>Transmission : ce que la loi permet</h3>';
    if (!X) return '';
    if (!X.beneficiaires.length) return `<section class="blk k-ifi" id="bloc-transmission">${tete}<p class="note">Ajoutez vos enfants (et, si vous le souhaitez, vos petits-enfants) pour voir ce que vous pouvez leur transmettre sans droits, simuler une donation et estimer une succession.</p><div class="btns"><button type="button" class="btn small" data-act="goto" data-sec="foyer">Ajouter mes enfants</button></div>${vigilanceCourte()}</section>`;
    const Y = X.annee, cpl = X.couple, sg = v => eur(Math.round(v));
    const manque = X.manque.length ? `<p class="note warn">À compléter pour des calculs justes : ${esc(X.manque.join(', '))} (section Foyer).</p>` : '';
    // 1. ce que l'on peut donner sans droits cette année
    const benefsAff = X.beneficiaires.concat(cpl ? [{ id: 'conjoint', nom: 'Le conjoint', lien: 'conjoint' }] : []);
    let totalLibre = 0;
    const cell = a => {
      if (!a) return '—';
      if (a.benef.lien !== 'conjoint') totalLibre += a.reste + a.argentReste;
      const arg = a.argentReste > 0 ? `<small>+ ${sg(a.argentReste)} en don d’argent</small>` : a.benef.lien === 'conjoint' ? '' : a.donateurTropAge ? '<small>don d’argent : donateur de 80 ans ou plus</small>' : a.argentMajeurEn ? `<small>don d’argent possible dès ${a.argentMajeurEn} (18 ans)</small>` : '<small>don d’argent déjà utilisé</small>';
      const rec = a.utilise > 0 && a.reconstitue ? `<small>abattement entier de nouveau en ${a.reconstitue}</small>` : '';
      return `<strong>${sg(a.reste)}</strong>${arg}${rec}`;
    };
    const lienLib = b => b.lien === 'enfant' ? 'enfant' : b.lien === 'petitEnfant' ? 'petit-enfant' : 'conjoint';
    const rows = benefsAff.map(b => {
      const cells = X.donateurs.map(d => cell(X.abattements.find(a => a.donateur === d.t && a.benef.id === b.id && !(b.lien === 'conjoint' && a.benef.lien !== 'conjoint')) || (b.id === 'conjoint' ? X.abattements.find(a => a.donateur === d.t && a.benef.lien === 'conjoint') : null)));
      return `<tr><td>${esc(b.nom)}<small>${lienLib(b)}${b.naissance ? ' · ' + (Y - b.naissance) + ' ans' : ''}${b.handicap ? ' · handicap' : ''}</small></td>${cells.map(c => `<td>${c}</td>`).join('')}</tr>`;
    }).join('');
    const libres = `<h4 class="pat-h">Ce que vous pouvez donner sans droits en ${Y}</h4>
      <table class="tr-t"><thead><tr><th>Bénéficiaire</th>${X.donateurs.map(d => `<th>De ${esc(d.nom)}${d.age !== null ? ` <small>${d.age} ans</small>` : ''}</th>`).join('')}</tr></thead><tbody>${rows}</tbody></table>
      <p class="tr-total">Au total, <strong>${sg(totalLibre)}</strong> peuvent être transmis cette année à vos ${X.beneficiaires.some(b => b.lien === 'petitEnfant') ? 'enfants et petits-enfants' : 'enfants'} sans droits de donation. Chaque abattement se reconstitue 15 ans après la première donation.</p>
      ${X.logementPossible ? `<p class="note tr-alerte"><strong>Jusqu’au 31 décembre ${TR.donLogement.derniereAnnee} seulement :</strong> un don d’argent pour acheter un logement neuf (ou en construction) ou financer une rénovation énergétique est exonéré jusqu’à ${eur(TR.donLogement.parDonateur)} par donateur (${eur(TR.donLogement.parDonataire)} par bénéficiaire), en plus des abattements (art. 790 A bis). Le logement doit devenir la résidence principale pendant 5 ans.</p>` : ''}`;
    // 2. donation simulée
    const P = X.projet.P;
    const biensOpts = R.A.biens.filter(d => !d.locataireRP).map(d => [d.b.id, (d.b.nom || 'Bien') + ' · ' + eur(num(d.b.valeur) > 0 ? num(d.b.valeur) : num(d.b.prix))]);
    const sel = (k, opts, v) => `<select data-tr="${k}">${opts.map(o => `<option value="${esc(o[0])}"${String(v) === String(o[0]) ? ' selected' : ''}>${esc(o[1])}</option>`).join('')}</select>`;
    const inp = (k, v, u, extra) => `<span class="inp"><input type="number" data-tr="${k}" value="${esc(v === '' || v === undefined ? '' : v)}" ${extra || 'step="any" min="0"'}><span class="u">${u}</span></span>`;
    const chkB = benefsAff.map(b => `<label class="tr-chk"><input type="checkbox" data-tr="benef" value="${esc(b.id)}"${(P.benef || []).includes(b.id) ? ' checked' : ''}> ${esc(b.nom)}</label>`).join('');
    const form = `<div class="ac-form tr-form">
      <label class="ac-f"><span>Qui donne ?</span>${sel('donateur', (cpl ? [['les2', 'Les deux parents']] : []).concat(X.donateurs.map(d => [String(d.t), d.nom])), P.donateur)}</label>
      <label class="ac-f"><span>Que donne-t-on ?</span>${sel('nature', [['argent', 'Une somme d’argent'], ['pleine', 'Un bien, en pleine propriété'], ['nue', 'Un bien, en gardant l’usufruit (nue-propriété)']], P.nature)}</label>
      ${P.nature === 'argent' ? `<label class="ac-f"><span>Montant par bénéficiaire${P.donateur === 'les2' ? ' et par parent' : ''}</span>${inp('montant', P.montant, '€', 'step="1000" min="0"')}</label>` : `<label class="ac-f"><span>Bien donné</span>${sel('bienId', [['', '— choisir —']].concat(biensOpts), P.bienId)}</label><label class="ac-f"><span>Part du bien donnée</span>${inp('part', P.part, '%', 'step="5" min="0" max="100"')}</label>`}
      <label class="ac-f"><span>Succession supposée dans</span>${inp('horizon', P.horizon, 'ans', 'step="1" min="0" max="60"')}</label>
      <fieldset class="ac-f tr-benefs"><legend>À qui ?</legend>${chkB}</fieldset>
      ${P.nature === 'argent' && X.logementPossible ? `<label class="tr-chk tr-wide"><input type="checkbox" data-tr="logement"${P.logement ? ' checked' : ''}> Pour acheter un logement neuf ou financer une rénovation énergétique (exonération temporaire jusqu’au 31/12/${TR.donLogement.derniereAnnee})</label>` : ''}
    </div>`;
    let simu = '';
    const L = X.projet.lignes;
    if (L.length) {
      const lr = L.map(l => `<tr><td>${esc(l.donateurNom)} → ${esc(l.benef.nom)}</td><td>${sg(l.valeur)}</td><td>${l.nue ? sg(l.assiette) + `<small>nue-propriété ${pct(l.nue, 0)}</small>` : sg(l.assiette)}</td><td>${sg(l.logement + l.argent)}</td><td>${sg(l.abatt)}</td><td><strong>${sg(l.droits)}</strong></td></tr>`).join('');
      const tv = L.reduce((a, l) => a + l.valeur, 0), td = X.projet.droits;
      simu = `<table class="tr-t"><thead><tr><th>Donation</th><th>Valeur transmise</th><th>Valeur taxée</th><th>Exonérations</th><th>Abattement utilisé</th><th>Droits</th></tr></thead><tbody>${lr}<tr class="tot"><td>Total</td><td>${sg(tv)}</td><td></td><td></td><td></td><td>${sg(td)}</td></tr></tbody></table>
        <p class="note">Droits de ${pct(tv > 0 ? td / tv : 0)} de la valeur transmise.${P.nature !== 'argent' ? ' Frais de notaire et taxe de publicité foncière en plus (de l’ordre de 1 à 2 % pour un bien immobilier).' : ''}${P.nature === 'nue' ? ' L’usufruit s’éteindra au décès sans droits supplémentaires : la pleine propriété revient alors aux bénéficiaires.' : ''}</p>`;
    } else simu = '<p class="note">Choisissez au moins un bénéficiaire' + (P.nature === 'argent' ? ' et un montant' : ' et un bien') + ' pour voir les droits.</p>';
    // 3. succession estimée
    let succ = '';
    if (X.enfants.length) {
      const sans = X.sans, avec = X.avec;
      const kp = `<div class="kpis">
        ${kpi('Sans rien faire', sg(sans.total), 'droits de succession' + (sans.droitsAV > 0.5 ? ' (dont ' + sg(sans.droitsAV) + ' sur l’assurance-vie)' : ''), 'k-ifi')}
        ${avec ? kpi('Avec la donation simulée', sg(avec.totalAvecDonation), sg(X.projet.droits) + ' de donation + ' + sg(avec.total) + ' de succession', 'k-ir') : ''}
        ${avec ? kpi('Écart', (X.economie >= 0 ? '−' + NBSP : '+' + NBSP) + sg(Math.abs(X.economie)), X.economie >= 0 ? 'de droits en moins pour vos héritiers' : 'de droits en plus', 'k-res ' + (X.economie >= 0 ? 'pos' : 'neg')) : ''}
      </div>`;
      const det = sans.det.map((l, i) => { const a = avec ? avec.det[i] : null; return `<tr><td>${esc(l.nom)}</td><td>${sg(l.actif)}</td><td>${sg(l.droits)}</td><td>${l.av > 0.5 ? sg(l.droitsAV) : '—'}</td>${avec ? `<td>${sg(a.actif)}</td><td>${sg(a.droits + a.droitsAV)}</td>` : ''}</tr>`; }).join('');
      succ = `<h4 class="pat-h">Succession estimée en ${X.anneeDeces}</h4>${kp}
        <table class="tr-t"><thead><tr><th>Succession de</th><th>Part transmise</th><th>Droits</th><th>Assurance-vie</th>${avec ? '<th>Part après donation</th><th>Droits après donation</th>' : ''}</tr></thead><tbody>${det}</tbody></table>
        <p class="note">Hypothèses simples : valeurs actuelles constantes, ${cpl ? 'patrimoine du couple partagé selon la détention des biens (le reste à parts égales), ' : ''}enfants héritiers à parts égales${cpl ? ', conjoint survivant exonéré et non compté (on regarde ce que reçoivent les enfants)' : ''}, assurance-vie au profit des enfants. ${X.horizon < TR.rappelAns ? `<strong>La succession supposée tombe moins de 15 ans après la donation : les abattements utilisés ne sont pas encore reconstitués.</strong>` : 'La donation a plus de 15 ans au décès supposé : les abattements sont de nouveau entiers.'}</p>`;
    }
    // 4. bon à savoir
    const np = X.donateurs.filter(d => d.age !== null).map(d => `${esc(d.nom)} (${d.age} ans) : nue-propriété = ${pct(1 - partUsufruit(d.age), 0)} de la valeur`).join(' · ');
    const savoir = `<details class="mini"><summary>Bon à savoir sur la transmission</summary><ul class="tr-savoir">
      <li><strong>15 ans :</strong> chaque parent peut donner ${eur(TR.abattement.enfant)} à chaque enfant, et chaque grand-parent ${eur(TR.abattement.petitEnfant)} à chaque petit-enfant, tous les 15 ans. Donner tôt permet de réutiliser ces abattements plusieurs fois.</li>
      <li><strong>Don familial d’argent :</strong> ${eur(TR.donArgent.plafond)} de plus, si le donateur a moins de 80 ans et le bénéficiaire au moins 18 ans (art. 790 G).</li>
      <li><strong>Démembrement :</strong> en donnant la nue-propriété et en gardant l’usufruit (l’usage ou les loyers), seule la nue-propriété est taxée, selon l’âge du donateur (art. 669)${np ? ' : ' + np : ''}. Au décès, la pleine propriété revient au bénéficiaire sans droits.</li>
      <li><strong>Assurance-vie :</strong> ${eur(TR.assuranceVie.abattement)} par bénéficiaire pour les versements faits avant 70 ans, puis 20 % jusqu’à 700 000 € taxables et 31,25 % au-delà ; après 70 ans, abattement global de ${eur(TR.assuranceVie.abattementApres70)} sur les versements, mais les gains sont exonérés.</li>
      <li><strong>Conjoint ou partenaire de PACS :</strong> exonéré de droits de succession ; une donation entre époux bénéficie d’un abattement de ${eur(TR.abattement.conjointDonation)}.</li>
      <li><strong>Handicap :</strong> abattement supplémentaire de ${eur(TR.abattement.handicap)}, cumulable.</li>
      <li><strong>Présents d’usage :</strong> les cadeaux faits pour une occasion (anniversaire, mariage, réussite à un examen), d’un montant raisonnable par rapport à vos revenus, ne sont pas taxés.</li>
      <li><strong>Égalité entre enfants :</strong> une donation simple à un seul enfant est en principe « rapportée » à la succession (réévaluée au jour du décès) pour rétablir l’égalité ; la donation-partage, elle, fige les valeurs. Le simulateur ne calcule que les droits, pas ce partage civil.</li>
      <li><strong>Démarches :</strong> les dons manuels se déclarent en ligne depuis le 1er janvier 2026 ; une donation de bien immobilier passe par un notaire (la donation-partage fige les valeurs entre les enfants).</li>
    </ul></details>`;
    return `<section class="blk k-ifi" id="bloc-transmission">${tete}<p class="note">Ce bloc montre les possibilités prévues par la loi pour transmettre de votre vivant, et leur effet sur les droits. Il ne dit pas ce qu’il faut faire : chaque famille a ses priorités (garder des revenus, protéger le conjoint, traiter les enfants à égalité).</p>${manque}${libres}<h4 class="pat-h">Simuler une donation</h4>${form}${simu}${succ}${savoir}${vigilanceCourte()}</section>`;
  }
  // Simulateur d'achat : « Et si j'achetais un bien ? »
  function blocAchat(R) {
    const a = Object.assign({}, etatVide().opt.achat, S.opt.achat || {});
    const meuble = estMeuble(a.type), loc = estLocatif(a.type);
    const ch = (k, lab, u, extra) => `<label class="ac-f"><span>${lab}</span><span class="inp"><input type="number" data-achat="${k}" value="${esc(a[k] === '' || a[k] === undefined ? '' : a[k])}" ${extra || 'step="any" min="0"'}><span class="u">${u}</span></span></label>`;
    const types = TYPES_BIEN.filter(t => t[0] !== 'rp').map(t => `<option value="${t[0]}"${t[0] === a.type ? ' selected' : ''}>${esc(t[1])}</option>`).join('');
    const form = `<div class="ac-form">
      <label class="ac-f ac-type"><span>Type de bien</span><select data-achat="type">${types}</select></label>
      ${ch('prix', 'Prix d’achat', '€', 'step="5000" min="0"')}${ch('notaire', 'Frais de notaire', '%', 'step="0.5" min="0" max="15"')}${meuble ? ch('mobilier', 'Mobilier', '€', 'step="500" min="0"') : ''}
      ${ch('apport', 'Apport personnel', '€', 'step="5000" min="0"')}${ch('taux', 'Taux du crédit', '%', 'step="0.05" min="0" max="15"')}${ch('duree', 'Durée', 'ans', 'step="1" min="1" max="30"')}${ch('assurance', 'Assurance emprunteur', '€ / mois', 'step="5" min="0"')}
      ${loc ? ch('loyer', 'Loyer hors charges', '€ / mois', 'step="25" min="0"') : ''}${ch('charges', 'Charges non récupérables', '€ / an', 'step="100" min="0"')}${ch('tf', 'Taxe foncière', '€ / an', 'step="50" min="0"')}
    </div>`;
    let r = null; try { r = simulerAchat(S, a); } catch (e) { r = null; }
    if (!r) return `<section class="blk k-immo" id="bloc-achat"><h3>Et si j’achetais un bien ?</h3><p class="note">Indiquez le prix et le loyer envisagés : l’application ajoute ce bien à votre situation (crédit compris), recalcule tout, et vous signale les seuils à surveiller (statut LMP, micro-BIC, micro-foncier, IFI, endettement).</p>${form}</section>`;
    const sg = v => (v >= 0 ? '+' : '−') + NBSP + eur(Math.abs(v));
    const kp = `<div class="kpis">
      ${kpi('Coût total', eur(r.cout), 'emprunt ' + eur(r.emprunt) + (r.emprunt > 0 ? ' · ' + eur(r.mensualite) + ' par mois' : ''), 'k-immo')}
      ${loc ? kpi('Trésorerie du bien', sg(r.cash / 12) + ' / mois', 'après crédit, charges et impôts en plus', 'k-res ' + (r.cash < 0 ? 'neg' : 'pos')) : ''}
      ${loc ? kpi('Rendement', r.rendBrut === null ? '—' : pct(r.rendBrut), 'brut · ' + (r.rendNet === null ? '' : pct(r.rendNet) + ' net d’impôts, hors crédit'), 'k-ir') : ''}
      ${kpi('Effet sur vos impôts', sg(r.impSupp), 'par an', 'k-ir')}
      ${kpi('Reste après budget', sg(r.dReste / 12) + ' / mois', eur(r.R1.reste / 12) + ' par mois au lieu de ' + eur(r.R0.reste / 12), 'k-reste ' + (r.dReste < 0 ? 'neg' : 'pos'))}
    </div>`;
    const ICO = { ok: '✓', info: 'ℹ︎', attention: '⚠︎' };
    const cs = `<ul class="ac-conseils">${r.conseils.map(c => `<li class="ac-${c.niveau}"><span class="ac-ico" aria-hidden="true">${ICO[c.niveau]}</span><div><strong>${esc(c.titre)}</strong><p>${esc(c.texte)}</p></div></li>`).join('')}</ul>`;
    return `<section class="blk k-immo" id="bloc-achat"><h3>Et si j’achetais un bien ?</h3>${form}${kp}<h4 class="pat-h">Seuils et conseils</h4>${cs}
      <div class="btns"><button type="button" class="btn small" data-act="achat-profil">Créer un profil avec cet achat</button></div>
      <p class="note">Crédit amortissable à mensualités constantes, première année pleine ; loyer supposé perçu toute l’année. Seuils de ${CFG.millesime.bareme} : statut LMP (recettes meublées au-delà de ${eur(CFG.lmp.seuil)} et de vos autres revenus d’activité, article 155 IV du CGI), micro-BIC, micro-foncier (${eur(CFG.foncier.microPlafond)}), IFI (${eur(CFG.ifi.seuil)}), endettement (35 %, recommandation du HCSF). Estimation indicative, à confirmer avec votre banque et votre conseil.</p>${vigilanceCourte()}</section>`;
  }
  function blocPistes(R) {
    const A = R.A; if (!A.nu.length && !A.meuble.length) return '';
    const P = pistesImmo(S, R); ui.pistes = P;
    const o = S.opt.pistes || {}, gain = v => (v >= 0 ? '+ ' : '− ') + eur(Math.abs(v));
    const opt = `<div class="pistes-opt"><label class="chk"><input type="checkbox" data-pistes="tourisme"${o.tourisme ? ' checked' : ''}> <span>Envisager aussi la <strong>location saisonnière</strong> (meublé de tourisme)</span></label>
      ${o.tourisme ? `<div class="pistes-hyp"><label>Recettes saisonnières par rapport au loyer actuel <span class="inp"><input type="number" step="5" data-pistes="hausseSaison" value="${esc(num(o.hausseSaison))}"><span class="u">%</span></span></label>
      <label>Frais en plus (plateformes, ménage, conciergerie) <span class="inp"><input type="number" step="5" min="0" max="80" data-pistes="fraisSaison" value="${esc(num(o.fraisSaison))}"><span class="u">% des recettes</span></span></label></div>` : '<small>Désactivé par défaut : contraintes de gestion et de réglementation importantes.</small>'}</div>`;
    const carte = (p, i) => `<article class="piste${i === 0 ? ' top' : ''}"><div class="piste-tete"><h4>${i === 0 ? '<span class="tag">La plus rentable</span> ' : ''}${esc(p.titre)}</h4>
      <p class="piste-gain"><strong>${gain(p.gain)}</strong><small> par an · ${gain(p.gain / 12)} par mois</small></p></div>
      <p>${esc(p.quoi)}</p>
      <p class="piste-fisc">Impôts et cotisations : ${p.impots <= 0 ? 'en baisse de ' + eur(-p.impots) : 'en hausse de ' + eur(p.impots)} par an${p.statut ? ' · statut ' + p.statut : ''}.</p>
      ${p.notes.length ? `<ul class="piste-notes">${p.notes.map(n => `<li>${esc(n.charAt(0).toUpperCase() + n.slice(1))}.</li>`).join('')}</ul>` : ''}
      ${p.contraintes && p.contraintes.length ? `<details class="mini"><summary>Ce que cela implique</summary><ul>${p.contraintes.map(c => `<li>${esc(c)}</li>`).join('')}</ul></details>` : ''}
      <div class="btns"><button type="button" class="btn small ghost" data-act="piste-profil" data-id="${esc(p.id)}">Essayer dans un nouveau profil</button></div></article>`;
    const liste = P.gagnantes.length ? P.gagnantes.map(carte).join('')
      : `<p class="piste-ok">✓ Parmi les pistes étudiées, votre organisation actuelle est déjà la plus favorable.</p>`;
    const autres = P.autres.length ? `<details class="mini"><summary>Pistes étudiées sans gain (${P.autres.length})</summary><table class="tbl-pistes"><tbody>${P.autres.map(p => `<tr><th scope="row">${esc(p.titre)}</th><td>${gain(p.gain)} par an</td></tr>`).join('')}</tbody></table></details>` : '';
    return `<section class="blk k-immo pistes" id="blk-pistes"><h3>💡 Pistes pour améliorer votre revenu</h3>
      <p class="note">Chaque piste est recalculée en entier (impôt, prélèvements ou cotisations, statut LMNP ou LMP, plafonds) et comparée à votre revenu net actuel de <strong>${eur(P.net0)}</strong> par an. Rien n’est modifié dans votre saisie.</p>
      ${opt}${liste}${autres}
      <details class="mini"><summary>Autres leviers, non simulés ici</summary><ul>
        <li>Location nue au réel : des travaux d’entretien ou d’amélioration créent un déficit foncier imputable sur le revenu global jusqu’à 10 700 € par an (21 400 € pour une rénovation énergétique permettant de sortir d’une passoire thermique, dépenses payées de 2023 à 2025).</li>
        <li>Conventionnement avec l’Anah (Loc’Avantages) : réduction d’impôt en échange d’un loyer plafonné et de locataires sous conditions de ressources.</li>
        <li>Détention par une société (SCI à l’impôt sur les sociétés, SARL de famille) : fiscalité et transmission différentes, à étudier avec un professionnel.</li>
        <li>Répartition du crédit et des charges entre les biens, renégociation du taux ou de l’assurance emprunteur.</li>
      </ul></details>
      <p class="note">Estimations à faire valider par un expert-comptable ou un notaire avant toute décision. Hypothèses : loyer inchangé en passant en meublé (souvent plus élevé en pratique), mobilier de ${eur(MOBILIER_DEFAUT)} si rien n’est saisi.</p>${vigilanceCourte()}</section>`;
  }
  /* ---------- Détail des calculs ---------- */
  function detailMeuble(c) {
    if (!c.applicable) return `<p class="note">${esc(c.motif)}</p>`;
    const L = [['Recettes', c.rec], ['Charges (hors amortissement)', -c.charges]];
    if (c.regime === 'micro') { L.push(['Abattement forfaitaire', -c.abattement]); }
    else {
      L.push(['Résultat avant amortissement', c.resAvantAmort], ['Amortissement du bâti', -c.amB], ['Amortissement du mobilier', -c.amM], ['Amortissement des travaux', -c.amT],
        ['Amortissement effectivement déduit', -c.amortDeduit]);
      if (c.statut === 'LMNP') L.push(['Amortissement reporté (ARD)', c.ard], ['Déficit reportable', c.deficit]);
      else L.push(['Déficit imputable sur le revenu global', c.deficitImputable]);
    }
    L.push(['Résultat fiscal imposable', c.base]);
    if (c.cotis > 0) L.push(['Cotisations sociales', c.cotis]); else L.push(['Prélèvements sociaux', c.ps]);
    L.push(['Impôt sur le revenu supplémentaire', c.irSupp], ['CSG déductible', c.csgDed], ['Total prélevé', c.totalPreleve], ['Revenu net', c.net]);
    return tbl(['Ligne', 'Montant'], L.map(l => tr([l[0], eur(l[1], 2)], l[0] === 'Revenu net' ? 'tot' : '')));
  }
  function detailFoncier(f) {
    if (!f.applicable) return `<p class="note">${esc(f.motif)}</p>`;
    const L = [['Loyers', f.rec]];
    if (f.regime === 'micro') L.push(['Abattement de 30 %', -f.abattement]);
    else L.push(['Charges hors intérêts', -(R.A.nuChargesHI)], ['Intérêts d’emprunt', -R.A.nuInt], ['Déficit imputé sur le revenu global', f.defGlobal], ['Déficit et intérêts reportables', f.reportDeficit + f.reportInterets]);
    L.push(['Résultat foncier imposable', f.base], ['Prélèvements sociaux', f.ps], ['CSG déductible', f.csgDed], ['Impôt sur le revenu supplémentaire', f.irSupp], ['Total prélevé', f.totalPreleve], ['Revenu net', f.net]);
    return tbl(['Ligne', 'Montant'], L.map(l => tr([l[0], eur(l[1], 2)], l[0] === 'Revenu net' ? 'tot' : '')));
  }
  function renderDetail(R) {
    let h = '<p class="note">Les montants sont affichés au centime. Chaque bloc s’ouvre pour détailler le calcul.</p>';
    if (R.A.meuble.length) h += R.cartes.map(c => sec('d-' + c.id, c.libelle + (R.M && c.id === R.M.id ? ' (retenu)' : ''), detailMeuble(c), R.M && c.id === R.M.id)).join('');
    if (R.A.nu.length) h += R.fAlts.map(f => sec('d-' + f.id, f.libelle + (R.F === f ? ' (retenu)' : ''), detailFoncier(f), R.F === f)).join('');
    const act = R.act;
    h += sec('d-act', 'Revenus d’activité et pensions', tbl(['Ligne', 'Montant'], [
      tr(['Salaires nets avant abattement', eur(act.brutSal, 2)]), tr(['Déduction de 10 % ou frais réels', eur(-act.abattSal, 2)]), tr(['Salaires imposables', eur(act.salairesImp, 2)]),
      tr(['Pensions après abattement', eur(act.pensionsImp, 2)]), tr(['Micro-entrepreneurs, bénéfice imposable', eur(act.microImp, 2)]), tr(['Cotisations micro-entrepreneur', eur(act.cotisMicro, 2)]),
      tr(['Indépendants au réel', eur(act.tnsImp, 2)]), tr(['Revenus d’activité retenus pour le test LMP', eur(act.activiteTest, 2)], 'tot')]));
    if (!R.A.meuble.length && !R.A.nu.length) h += '<p class="note">Aucun bien locatif saisi.</p>';
    return h;
  }

  /* ---------- Méthode et sources ---------- */
  function renderMethode() {
    const groupes = {};
    PARAMS.forEach(p => (groupes[p.g] = groupes[p.g] || []).push(p));
    const tp = tbl(['Paramètre', 'Valeur', 'Millésime', 'Source', 'État'], PARAMS.map(p => tr([esc(p.l), p.v(), esc(p.m), p.u ? `<a href="${p.u}" target="_blank" rel="noopener">${esc(p.s)}</a>` : esc(p.s), p.e === 'verifier' ? '<span class="tag chk">À vérifier</span>' : 'Source citée'], '', 1)), { right: 99 });
    const urls = []; PARAMS.forEach(p => { if (p.u && urls.indexOf(p.u) < 0) urls.push(p.u); });
    return `<section class="blk"><h3>Méthode</h3><ol class="meth">
      <li>Les revenus d’activité sont ramenés à un revenu imposable : déduction de 10 % (ou frais réels) pour les salaires, abattement pour les pensions, abattement forfaitaire pour les micro-entrepreneurs.</li>
      <li>Les revenus locatifs sont calculés par régime. Location nue : micro-foncier ou réel, avec imputation du déficit foncier. Location meublée : statut LMNP ou LMP selon les deux conditions de l’article 155, IV du CGI, puis micro-BIC ou réel avec amortissements.</li>
      <li>Changement de régime automatique (option, activée par défaut) : les seuils légaux décident du statut LMP (recettes meublées supérieures à ${eur(CFG.lmp.seuil)} et aux autres revenus d’activité du foyer) et écartent le micro-foncier (au-delà de ${eur(CFG.foncier.microPlafond)} de loyers) ou le micro-BIC (au-delà de ses plafonds). Désactivée, le statut choisi et les régimes imposés sont maintenus, avec un avertissement.</li>
      <li>L’impôt de chaque revenu locatif est la différence entre l’impôt du foyer avec ce revenu et l’impôt sans lui. L’impôt déjà dû sur les salaires n’est donc pas attribué à la location.</li>
      <li>Le barème s’applique au quotient familial, puis le résultat est multiplié par le nombre de parts. L’avantage du quotient est plafonné, puis la décote s’applique.</li>
      <li>Les régimes les plus favorables sont retenus lorsque l’option « le plus favorable » est choisie : ils sont comparés sur le revenu net après impôt et prélèvements.</li>
      <li>La trésorerie annuelle part des ressources perçues, retranche les charges immobilières, les crédits, les impôts et le budget courant, puis répartit ces flux sur douze mois.</li></ol></section>
    <section class="blk"><h3>Limites</h3><ul class="lim">
      <li>La saisie est enregistrée automatiquement sur cet ordinateur : dans le stockage du navigateur, ou dans le dossier Application Support pour l’application Mac. Aucune donnée n’est envoyée à un serveur ; l’export JSON permet de la sauvegarder ou de la transférer.</li>
      <li>Le calcul est annuel et en régime de croisière : l’impôt de l’année est supposé prélevé sur la même année, sans décalage ni solde. L’impôt n’est pas arrondi à l’euro.</li>
      <li>Les parts de quotient familial couvrent les cas courants. Les autres situations (invalidité, ancien combattant, rattachement) se saisissent en parts supplémentaires ou en parts forcées. Le plafond de la garde alternée est simplifié.</li>
      <li>Les pensions de retraite sont exclues du test des autres revenus d’activité pour le statut LMP ; ce point de doctrine est à confirmer.</li>
      <li>Meublé : les plafonds du micro-BIC sont testés par type de location ; le plafond de l’article 39 C est apprécié sur l’ensemble des biens meublés agrégés. La règle des deux années de dépassement se saisit par une case. Hors périmètre : TVA, CFE, plus-values de cession et réintégration des amortissements, amortissement par composants, prorata temporis de la première année.</li>
      <li>Meublé de tourisme : au-delà de ${eur(CFG.lmp.seuil)} de recettes, les cotisations sociales remplacent les prélèvements sociaux de ${pct(CFG.ps.lmnp)} ; en présence de plusieurs types de location, ce traitement est appliqué à l’ensemble du résultat meublé.</li>
      <li>Revenus fonciers : la condition de maintien de la location pendant trois ans n’est pas vérifiée. Les dispositifs de réduction (Pinel, Denormandie, Malraux, monuments historiques, Loc’Avantages) se saisissent par le montant de réduction d’impôt calculé séparément.</li>
      <li>Revenus du capital : assurance-vie, PEA, plus-values mobilières et immobilières et revenus de source étrangère ne sont pas modélisés.</li>
      <li>Hauts revenus : la contribution exceptionnelle est calculée sur le revenu net imposable estimé ; la contribution différentielle n’est pas modélisée.</li>
      <li>IFI : la valeur vénale est saisie, le plafonnement n’est pas calculé ; seules les exonérations liées au statut LMP sont prises en compte.</li>
      <li>Les cotisations salariales sont estimées par un taux modifiable ; le net perçu avant impôt peut être saisi pour remplacer l’estimation. Le bénéfice d’un indépendant au réel est supposé net de cotisations ; le versement libératoire n’est pas modélisé.</li>
      <li>Les valeurs marquées « à vérifier » reposent sur des sources secondaires ou des textes en cours de publication.</li></ul></section>
    <section class="blk"><h3>Paramètres fiscaux utilisés</h3><p class="note">Revenus ${CFG.millesime.revenus}, barème ${CFG.millesime.bareme}. Chaque paramètre est regroupé dans l’objet CFG en tête du fichier app.js.</p>${tp}</section>
    <section class="blk"><h3>Références</h3><ul class="refs">${urls.map(u => `<li><a href="${u}" target="_blank" rel="noopener">${esc(u)}</a></li>`).join('')}</ul></section>`;
  }

  /* ---------- Graphiques (canvas) ---------- */
  function css(v) { return getComputedStyle(document.documentElement).getPropertyValue(v).trim(); }
  function prep(cv) {
    const dpr = window.devicePixelRatio || 1, w = cv.clientWidth, h = cv.clientHeight;
    if (!w || !h) return null;
    cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
    const ctx = cv.getContext('2d'); ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, w, h);
    ctx.font = '12px Satoshi, system-ui, sans-serif';
    return { ctx, w, h };
  }
  function nice(max) { const p = Math.pow(10, Math.floor(Math.log10(max || 1))); const f = max / p; return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 5 ? 5 : 10) * p; }
  function scaleY(min, max) {
    const lo = Math.min(0, min), hi = Math.max(0, max), step = nice(((hi - lo) || 1) / 5);
    const ymin = Math.floor(lo / step) * step, ymax = Math.ceil(hi / step) * step;
    return { ymin, ymax, ticks: Math.max(1, Math.round((ymax - ymin) / step)), step };
  }
  function axes(ctx, w, h, pad, ymin, ymax, ticks) {
    ctx.strokeStyle = css('--line'); ctx.fillStyle = css('--ink-3'); ctx.lineWidth = 1; ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
    for (let i = 0; i <= ticks; i++) {
      const v = ymin + (ymax - ymin) * i / ticks, y = pad.t + (h - pad.t - pad.b) * (1 - i / ticks);
      ctx.beginPath(); ctx.moveTo(pad.l, y); ctx.lineTo(w - pad.r, y); ctx.stroke();
      ctx.fillText(fmtNum(v / 1000, Math.abs(v) % 1000 ? 1 : 0) + ' k€', pad.l - 6, y);
    }
  }
  /* Revenu net selon les recettes meublées : quatre scénarios, zones LMNP / LMP, encadré des montants
     (à vos recettes par défaut, au point survolé sinon) et étiquettes au bout des courbes */
  const SCEN_COURBE = [['LMNP-micro', 'LMNP micro-BIC', '#0f766e', [7, 5]], ['LMNP-reel', 'LMNP réel', '#2563eb', []], ['LMP-micro', 'LMP micro-BIC', '#c2410c', [7, 5]], ['LMP-reel', 'LMP réel', '#be185d', []]];
  function drawCourbe() {
    const cv = $('#cv-courbe'); if (!cv || !R) return;
    const rec = R.A.rec.total, de = 8000, a = Math.max(100000, Math.ceil(rec * 1.4 / 10000) * 10000), pas = Math.max(500, Math.round((a - de) / 92 / 500) * 500);
    const c = courbeMeuble(R, de, a, pas); if (!c) return;
    cv._courbe = { c, de, a, rec }; cv._hover = null;
    if (!cv._ecoute) {
      cv._ecoute = 1;
      const suivre = e => { const g = cv._geo; if (!g) return; const r = cv.getBoundingClientRect(), pt = e.touches ? e.touches[0] : e; cv._hover = g.indice(pt.clientX - r.left); peindreCourbe(cv); };
      cv.addEventListener('mousemove', suivre); cv.addEventListener('touchmove', suivre, { passive: true });
      cv.addEventListener('mouseleave', () => { cv._hover = null; peindreCourbe(cv); });
    }
    peindreCourbe(cv);
    const lab = SCEN_COURBE.map(([k, l]) => { const v = c.series[k].filter(x => x !== null); return v.length ? l + ' : de ' + eur(Math.min.apply(null, v)) + ' à ' + eur(Math.max.apply(null, v)) : l + ' : non applicable'; });
    cv.setAttribute('aria-label', `Revenu net par an selon les recettes meublées, de ${eur(de)} à ${eur(a)}, quatre scénarios. Seuil LMP à ${eur(CFG.lmp.seuil)}. ` + lab.join('. ') + '.');
  }
  function peindreCourbe(cv) {
    const st = cv._courbe; if (!st) return;
    const { c, de, a, rec } = st, p = prep(cv); if (!p) return;
    const { ctx, w, h } = p, large = w >= 560, seuil = CFG.lmp.seuil;
    const pad = { l: 56, r: large ? 108 : 14, t: 34, b: large ? 34 : 56 };
    const all = [].concat.apply([], SCEN_COURBE.map(([k]) => c.series[k])).filter(v => v !== null);
    const sc = scaleY(Math.min.apply(null, all.concat([0])), Math.max.apply(null, all.concat([1]))), ymin = sc.ymin, ymax = sc.ymax;
    const X = x => pad.l + (x - de) / (a - de) * (w - pad.l - pad.r), Y = y => pad.t + (h - pad.t - pad.b) * (1 - (y - ymin) / (ymax - ymin));
    cv._geo = { indice: px => { const x = de + (px - pad.l) / (w - pad.l - pad.r) * (a - de); if (x < de - 1000 || x > a + 1000) return null; let b = 0; c.xs.forEach((v, i) => { if (Math.abs(v - x) < Math.abs(c.xs[b] - x)) b = i; }); return b; } };
    // zones : LMNP en dessous du seuil, LMP possible au-dessus
    const xs0 = X(Math.min(Math.max(seuil, de), a)), yT = pad.t, yB = h - pad.b;
    ctx.fillStyle = 'rgba(15, 118, 110, 0.06)'; ctx.fillRect(X(de), yT, xs0 - X(de), yB - yT);
    ctx.fillStyle = 'rgba(194, 65, 12, 0.05)'; ctx.fillRect(xs0, yT, X(a) - xs0, yB - yT);
    axes(ctx, w, h, pad, ymin, ymax, sc.ticks);
    ctx.font = '600 11px Satoshi, system-ui, sans-serif'; ctx.textBaseline = 'bottom'; ctx.textAlign = 'left';
    ctx.fillStyle = '#0f766e'; ctx.fillText('LMNP', X(de) + 6, yT - 4);
    ctx.fillStyle = '#c2410c'; ctx.fillText('LMP possible (seuil franchi)', xs0 + 6, yT - 4);
    // axe des recettes
    ctx.font = '12px Satoshi, system-ui, sans-serif'; ctx.fillStyle = css('--ink-3'); ctx.textAlign = 'center'; ctx.textBaseline = 'top';
    const pasX = a > 150000 ? 50000 : 25000;
    for (let x = 0; x <= a; x += pasX) if (x >= de) ctx.fillText(fmtNum(x / 1000) + ' k€', X(x), yB + 8);
    ctx.textAlign = 'right'; ctx.fillText('recettes meublées par an →', w - pad.r, yB + 22);
    ctx.textAlign = 'left'; ctx.textBaseline = 'bottom'; ctx.fillText('revenu net par an', 4, yT - 4 - 12);
    // ligne zéro
    if (ymin < 0) { ctx.strokeStyle = css('--ink-3'); ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(pad.l, Y(0)); ctx.lineTo(w - pad.r, Y(0)); ctx.stroke(); }
    // seuil
    ctx.strokeStyle = '#94382b'; ctx.lineWidth = 1.5; ctx.setLineDash([4, 4]); ctx.beginPath(); ctx.moveTo(xs0, yT); ctx.lineTo(xs0, yB); ctx.stroke(); ctx.setLineDash([]);
    // courbes
    for (const [k, , col, dash] of SCEN_COURBE) {
      ctx.strokeStyle = col; ctx.lineWidth = 2.5; ctx.lineJoin = 'round'; ctx.setLineDash(dash); ctx.beginPath(); let pen = false;
      c.series[k].forEach((v, i) => { if (v === null) { pen = false; return; } const x = X(c.xs[i]), y = Y(v); if (!pen) { ctx.moveTo(x, y); pen = true; } else ctx.lineTo(x, y); });
      ctx.stroke(); ctx.setLineDash([]);
    }
    // étiquettes au bout des courbes (écran large), écartées pour ne pas se chevaucher
    if (large) {
      const fins = SCEN_COURBE.map(([k, l, col]) => { let i = c.series[k].length - 1; while (i >= 0 && c.series[k][i] === null) i--; return i < 0 ? null : { l, col, bord: i === c.series[k].length - 1, x: X(c.xs[i]), y: Y(c.series[k][i]) }; }).filter(Boolean);
      // courbes qui vont jusqu'au bout : nom dans la marge de droite ; courbes qui s'arrêtent : nom juste au-dessus de leur dernier point
      const ecarter = arr => { arr.sort((u, v) => u.y - v.y); for (let i = 1; i < arr.length; i++) if (arr[i].y - arr[i - 1].y < 15) arr[i].y = arr[i - 1].y + 15; };
      const bord = fins.filter(f => f.bord), dedans = fins.filter(f => !f.bord).map(f => Object.assign(f, { y: f.y - 11 }));
      ecarter(bord); ecarter(dedans);
      ctx.font = '600 12px Satoshi, system-ui, sans-serif'; ctx.textBaseline = 'middle';
      bord.forEach(f => { ctx.fillStyle = f.col; ctx.textAlign = 'left'; ctx.fillText(f.l, w - pad.r + 6, f.y); });
      dedans.forEach(f => { ctx.fillStyle = f.col; ctx.textAlign = 'right'; ctx.fillText(f.l, f.x - 2, f.y); });
    } else {
      ctx.font = '12px Satoshi, system-ui, sans-serif'; ctx.textBaseline = 'alphabetic'; ctx.textAlign = 'left';
      let lx = pad.l, ly = h - 8;
      SCEN_COURBE.forEach(([, l, col, dash]) => {
        const tw = 26 + ctx.measureText(l).width; if (lx + tw > w - 4) { lx = pad.l; ly -= 0; }
        ctx.strokeStyle = col; ctx.lineWidth = 2.5; ctx.setLineDash(dash); ctx.beginPath(); ctx.moveTo(lx, ly - 4); ctx.lineTo(lx + 18, ly - 4); ctx.stroke(); ctx.setLineDash([]);
        ctx.fillStyle = css('--ink-2'); ctx.fillText(l, lx + 22, ly); lx += tw + 10;
      });
    }
    // point lu : survolé, sinon vos recettes
    let hi = cv._hover, vous = false;
    if (hi === null && rec >= de && rec <= a) { hi = 0; c.xs.forEach((v, i) => { if (Math.abs(v - rec) < Math.abs(c.xs[hi] - rec)) hi = i; }); vous = true; }
    if (hi === null) return;
    const xv = vous ? rec : c.xs[hi], px = X(xv);
    ctx.strokeStyle = css('--ink'); ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(px, yT); ctx.lineTo(px, yB); ctx.stroke();
    const vals = SCEN_COURBE.map(([k, l, col, dash]) => ({ l, col, dash, v: c.series[k][hi] }));
    vals.forEach(o => { if (o.v === null) return; ctx.fillStyle = '#fff'; ctx.strokeStyle = o.col; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(px, Y(o.v), 4.5, 0, 7); ctx.fill(); ctx.stroke(); });
    const tri = vals.slice().sort((u, v) => (v.v === null ? -Infinity : v.v) - (u.v === null ? -Infinity : u.v)), best = tri[0].v !== null ? tri[0] : null;
    // encadré
    ctx.font = '600 12px Satoshi, system-ui, sans-serif';
    const titre = (vous ? 'Vos recettes : ' : 'Recettes : ') + eur(xv);
    const lignes = tri.map(o => ({ o, t: o.l, v: o.v === null ? 'non applicable' : eur(o.v) }));
    const wl = Math.max.apply(null, lignes.map(x => ctx.measureText(x.t).width)), wv = Math.max.apply(null, lignes.map(x => ctx.measureText(x.v).width));
    const bw = Math.max(ctx.measureText(titre).width, 22 + wl + 14 + wv) + 20, bh = 28 + lignes.length * 18 + 4;
    let bx = px + 10; if (bx + bw > w - 4) bx = px - 10 - bw; if (bx < 4) bx = 4;
    // l'encadré se place du côté où il ne cache pas les courbes au-delà du point lu
    const ysApres = [].concat.apply([], SCEN_COURBE.map(([k]) => c.series[k].map((v, i) => (v !== null && Math.abs(X(c.xs[i]) - (bx + bw / 2)) < bw / 2 + 4) ? Y(v) : null))).filter(v => v !== null);
    const gene = by0 => ysApres.filter(y => y >= by0 - 6 && y <= by0 + bh + 6).length;
    const by = gene(yT + 4) <= gene(yB - bh - 4) ? yT + 4 : yB - bh - 4;
    ctx.fillStyle = 'rgba(255, 255, 255, 0.96)'; ctx.strokeStyle = css('--line'); ctx.lineWidth = 1;
    ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(bx, by, bw, bh, 8); else ctx.rect(bx, by, bw, bh); ctx.fill(); ctx.stroke();
    ctx.textBaseline = 'middle'; ctx.textAlign = 'left'; ctx.fillStyle = css('--ink'); ctx.fillText(titre, bx + 10, by + 14);
    lignes.forEach((x, i) => {
      const yy = by + 32 + i * 18, top = best && x.o === best;
      ctx.strokeStyle = x.o.col; ctx.lineWidth = 2.5; ctx.setLineDash(x.o.dash); ctx.beginPath(); ctx.moveTo(bx + 10, yy); ctx.lineTo(bx + 26, yy); ctx.stroke(); ctx.setLineDash([]);
      ctx.font = (top ? '700 ' : '400 ') + '12px Satoshi, system-ui, sans-serif';
      ctx.fillStyle = x.o.v === null ? css('--ink-3') : css('--ink-2'); ctx.textAlign = 'left'; ctx.fillText(x.t + (top ? ' ★' : ''), bx + 32, yy);
      ctx.textAlign = 'right'; ctx.fillStyle = x.o.v === null ? css('--ink-3') : top ? x.o.col : css('--ink'); ctx.fillText(x.v, bx + bw - 10, yy);
    });
  }
  function drawMois() {
    const cv = $('#cv-mois'); if (!cv || !R) return;
    const p = prep(cv); if (!p) return;
    const { ctx, w, h } = p, pad = { l: 56, r: 14, t: 14, b: 30 };
    const m = R.mois, vals = m.map(x => x.net).concat(m.map(x => x.cumul));
    const sc = scaleY(Math.min.apply(null, vals.concat([0])), Math.max.apply(null, vals.concat([1]))), ymin = sc.ymin, ymax = sc.ymax;
    const Y = y => pad.t + (h - pad.t - pad.b) * (1 - (y - ymin) / (ymax - ymin));
    const bw = (w - pad.l - pad.r) / 12;
    axes(ctx, w, h, pad, ymin, ymax, sc.ticks);
    ctx.fillStyle = css('--ink-3');
    m.forEach((r, i) => {
      const x = pad.l + i * bw + bw * 0.2, y0 = Y(0), y1 = Y(r.net);
      ctx.fillStyle = r.net >= 0 ? css('--k-reste') : css('--k-bud'); ctx.fillRect(x, Math.min(y0, y1), bw * 0.6, Math.abs(y1 - y0));
      ctx.fillStyle = css('--ink-3'); ctx.textAlign = 'center'; ctx.textBaseline = 'top'; ctx.fillText(bw < 42 ? MOIS[i][0] : MOIS[i].slice(0, 3) + '.', x + bw * 0.3, h - pad.b + 8);
    });
    ctx.strokeStyle = css('--k-ir'); ctx.lineWidth = 3; ctx.lineJoin = 'round'; ctx.beginPath();
    m.forEach((r, i) => { const x = pad.l + i * bw + bw / 2, y = Y(r.cumul); if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y); });
    ctx.stroke();
    ctx.strokeStyle = css('--ink-2'); ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(pad.l, Y(0)); ctx.lineTo(w - pad.r, Y(0)); ctx.stroke();
    cv.setAttribute('aria-label', 'Solde mensuel (barres) et trésorerie cumulée (ligne) sur douze mois. Trésorerie en fin d’année : ' + eur(m[11].cumul) + '. Solde mensuel moyen : ' + eur(m.reduce((s, x) => s + x.net, 0) / 12) + '.');
  }
  function drawCharts() { try { drawCourbe(); drawMois(); } catch (e) { /* le graphique est secondaire */ } }

  /* ---------- Export CSV ---------- */
  function exportCSV() {
    const rows = [['Section', 'Libellé', 'Valeur']];
    const add = (s, l, v) => rows.push([s, l, typeof v === 'number' ? v.toFixed(2).replace('.', ',') : v]);
    add('Ressources', 'Ressources annuelles', R.ressources); add('Ressources', 'Revenu net après impôts et charges immobilières', R.apresImpots); add('Ressources', 'Reste après budget', R.reste);
    const T = R.taxes;
    [['Impôt sur le revenu', T.ir], ['CEHR', T.cehr], ['Prélèvements sociaux', T.ps], ['Cotisations LMP', T.cotisLMP], ['Cotisations micro', T.cotisMicro], ['IFI', T.ifi], ['Taxes foncières', T.tf], ['Taxe d’habitation', T.th]].forEach(x => add('Impôts', x[0], x[1]));
    R.cartes.forEach(c => { if (c.applicable) { add('Meublé ' + c.libelle, 'Résultat imposable', c.base); add('Meublé ' + c.libelle, 'IR en plus', c.irSupp); add('Meublé ' + c.libelle, 'Social', c.prelevements); add('Meublé ' + c.libelle, 'Revenu net', c.net); } else add('Meublé ' + c.libelle, 'Non applicable', c.motif); });
    R.fAlts.forEach(f => { if (f.applicable) { add(f.libelle, 'Résultat imposable', f.imp); add(f.libelle, 'IR en plus', f.irSupp); add(f.libelle, 'Prélèvements sociaux', f.ps); add(f.libelle, 'Revenu net', f.net); } });
    R.mois.forEach(m => add('Trésorerie', MOIS[m.m - 1], m.net));
    R.mois.forEach(m => add('Échéancier des impôts', MOIS[m.m - 1], m.impots));
    Object.keys(R.budget.cats).forEach(c => add('Budget', c, R.budget.cats[c]));
    return rows.map(r => r.map(c => '"' + String(c).replace(/"/g, '""') + '"').join(';')).join('\r\n');
  }

  /* ---------- Rendu principal ---------- */
  function majPartsInfo() { const pi = $('#parts-info'); if (pi && R) pi.textContent = `Parts calculées : ${fmtNum(R.fo.parts, 2)}${R.fo.forcees ? ' (forcées)' : ''}. Plafond de l’avantage lié aux parts supplémentaires : ${eur(R.fo.parts > R.fo.base ? plafondQF(R.fo) : 0)}.`; }
  const dernierHtml = {};
  function maj(el, html) { if (dernierHtml[el.id] === html) return; dernierHtml[el.id] = html; el.innerHTML = html; }
  function render() {
    const res = $('#results'), pan = $('#panel');
    const sy = window.scrollY, sx = window.scrollX, pt = pan.scrollTop;
    res.style.minHeight = res.offsetHeight + 'px';   // la page ne se raccourcit pas pendant la mise à jour : pas de saut de défilement
    R = simulate(S);
    updateDerived();
    sauvegarder();
    majPartsInfo();
    maj($('#tab-synthese'), renderSynthese(R));
    maj($('#tab-budget'), renderBudget(R));
    maj($('#tab-impots'), renderImpots(R));
    maj($('#tab-immobilier'), renderImmo(R));
    maj($('#tab-banque'), renderBanque(R));
    const art = $('#art-resume'); if (art) maj(art, artResume(R));
    maj($('#tab-patrimoine'), renderPatrimoine(R));
    const orr = $('#or-resume'); if (orr) maj(orr, orResume(R));
    majCoursAffichage();
    const br = $('#banque-resume'); if (br) maj(br, banqueResume(R));
    const pr = $('#pat-resume'); if (pr) maj(pr, patResume(R));
    maj($('#tab-detail'), renderDetail(R));
    maj($('#tab-methode'), renderMethode() + lexique());
    const t = R.taxes;
    $('#verdict-live').textContent = `Impôts et prélèvements ${eur(t.total)} par an. Reste après budget ${eur(R.reste / 12)} par mois.` + (R.A.meuble.length ? ` Statut meublé : ${R.lmp ? 'LMP' : 'LMNP'}.` : '');
    $('#ent-reste').textContent = eur(R.reste / 12) + ' / mois';
    $('#ent-impots').textContent = eur(t.total) + ' / an';
    $('#ent-tmi').textContent = pct(R.IR.tmi, 0);
    habiller($('#panel')); habiller($('#results'));
    drawCharts();
    res.style.minHeight = '';
    if (Math.abs(window.scrollY - sy) > 1 || window.scrollX !== sx) window.scrollTo(sx, sy);
    if (pan.scrollTop !== pt) pan.scrollTop = pt;
  }

  /* ---------- Onglets ---------- */
  const TABS = [['synthese', 'Synthèse', '✨'], ['immobilier', 'Immobilier', '🏡'], ['banque', 'Banque', '🏧'], ['budget', 'Budget', '💶'], ['impots', 'Impôts', '🧾'], ['patrimoine', 'Patrimoine', '🏦']];
  function buildTabs() {
    $('#tabs').innerHTML = TABS.map(t => `<button type="button" role="tab" id="t-${t[0]}" aria-controls="tab-${t[0]}" data-tab="${t[0]}"><span class="ti" aria-hidden="true">${t[2]}</span>${t[1]}</button>`).join('');
  }
  function showTab(k, focus) {
    ui.tab = k;
    TABS.forEach(t => {
      const on = t[0] === k, b = $('#t-' + t[0]), p = $('#tab-' + t[0]);
      b.setAttribute('aria-selected', on); b.tabIndex = on ? 0 : -1; p.hidden = !on;
      if (on && focus) b.focus();
    });
    drawCharts();
  }
  function onTabKey(e) {
    const i = TABS.findIndex(t => t[0] === ui.tab);
    let j = null;
    if (e.key === 'ArrowRight') j = (i + 1) % TABS.length; else if (e.key === 'ArrowLeft') j = (i + TABS.length - 1) % TABS.length;
    else if (e.key === 'Home') j = 0; else if (e.key === 'End') j = TABS.length - 1;
    if (j !== null) { e.preventDefault(); showTab(TABS[j][0], true); }
  }

  /* ---------- Séparateur redimensionnable ---------- */
  const PMIN = 260, RMIN = 340;
  function maxPanel() { const lay = $('.layout'); return Math.max(PMIN, lay.clientWidth - 12 - RMIN - 2 * 24); }
  function fixerPanel(px) {
    const lay = $('.layout'), sp = $('#splitter');
    px = clamp(Math.round(px), PMIN, maxPanel());
    lay.style.setProperty('--panel-w', px + 'px');
    sp.setAttribute('aria-valuemin', PMIN); sp.setAttribute('aria-valuemax', maxPanel()); sp.setAttribute('aria-valuenow', px);
    sp.setAttribute('aria-valuetext', 'Saisie : ' + px + ' pixels de large');
  }
  function majSeparateur() { const p = $('#panel'); if (p && p.offsetWidth && getComputedStyle($('#splitter')).display !== 'none') fixerPanel(p.offsetWidth); }
  function initSeparateur() {
    const sp = $('#splitter'), panel = $('#panel');
    let drag = false;
    fixerPanel(panel.offsetWidth || 416);
    sp.addEventListener('pointerdown', e => { drag = true; sp.setPointerCapture(e.pointerId); document.body.classList.add('dragging'); e.preventDefault(); });
    sp.addEventListener('pointermove', e => { if (drag) fixerPanel(e.clientX - panel.getBoundingClientRect().left - 6); });
    const fin = () => { drag = false; document.body.classList.remove('dragging'); };
    sp.addEventListener('pointerup', fin); sp.addEventListener('pointercancel', fin);
    sp.addEventListener('keydown', e => {
      const w = panel.offsetWidth; let n = null;
      if (e.key === 'ArrowLeft') n = w - 24; else if (e.key === 'ArrowRight') n = w + 24;
      else if (e.key === 'Home') n = PMIN; else if (e.key === 'End') n = maxPanel(); else if (e.key === 'Enter') n = 416;
      if (n !== null) { e.preventDefault(); fixerPanel(n); }
    });
    sp.addEventListener('dblclick', () => fixerPanel(416));
  }

  /* ---------- Initialisation ---------- */


  // ── Bouton « Sauvegarder » : fichier daté avec tous les profils, dans un dossier choisi ─────────────
  // App Mac : dossier demandé la première fois (pont sauvegarderDossier), mémorisé, modifiable dans les Options.
  // Chrome / Edge sur ordinateur : dossier choisi (File System Access, poignée gardée dans IndexedDB).
  // Ailleurs (iPhone, Android, Safari, Firefox) : le fichier est téléchargé.
  ui.dossier = window.__DOSSIER_SAUVEGARDE__ || '';
  const nomSauvegarde = () => { const d = new Date(), p = n => String(n).padStart(2, '0'); return `Feel Good Patrimoine - sauvegarde ${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}h${p(d.getMinutes())}.json`; };
  function contenuSauvegarde() {
    const q = profilActif(); if (q) { q.S = S; q.modes = ui.modes; }
    return JSON.stringify(Object.assign({ format: 'feel-good-patrimoine-sauvegarde', date: new Date().toISOString() }, store), null, 2);
  }
  function idbReglages(mode, fn) {
    return new Promise((ok, ko) => {
      const r = indexedDB.open('fg-patrimoine', 1);
      r.onupgradeneeded = () => r.result.createObjectStore('reglages');
      r.onerror = () => ko(r.error);
      r.onsuccess = () => { const tx = r.result.transaction('reglages', mode), q = fn(tx.objectStore('reglages')); tx.oncomplete = () => ok(q && q.result); tx.onerror = () => ko(tx.error); };
    });
  }
  const choixDossierPossible = () => !!pont('sauvegarderDossier') || !!window.showDirectoryPicker;
  async function sauvegarderMaintenant(changer) {
    const nom = nomSauvegarde();
    if (pont('sauvegarderDossier')) { pont('sauvegarderDossier').postMessage(changer ? { changer: true } : { texte: contenuSauvegarde(), nom }); return; }
    if (window.showDirectoryPicker) {
      try {
        let h = changer ? null : await idbReglages('readonly', st => st.get('dossier')).catch(() => null);
        if (h && (await h.queryPermission({ mode: 'readwrite' })) !== 'granted' && (await h.requestPermission({ mode: 'readwrite' })) !== 'granted') h = null;
        if (!h) { h = await window.showDirectoryPicker({ id: 'fg-sauvegardes', mode: 'readwrite', startIn: 'documents' }); await idbReglages('readwrite', st => st.put(h, 'dossier')).catch(() => {}); }
        ui.dossier = h.name;
        if (changer) statut('Dossier de sauvegarde : « ' + h.name + ' ».');
        else { const f = await h.getFileHandle(nom, { create: true }), w = await f.createWritable(); await w.write(contenuSauvegarde()); await w.close(); statut('Sauvegarde enregistrée dans « ' + h.name + ' » : ' + nom); }
      } catch (e) {
        if (e && e.name === 'AbortError') statut('Choix du dossier annulé.');
        else if (!changer) { telecharger(nom, contenuSauvegarde(), 'application/json'); statut('Sauvegarde téléchargée : ' + nom); }
      }
      majOptions(); return;
    }
    telecharger(nom, contenuSauvegarde(), 'application/json');
    statut('Sauvegarde téléchargée : ' + nom + ' (dossier des téléchargements de cet appareil).');
  }
  window.__sauvegarderMaintenant = changer => sauvegarderMaintenant(!!changer);
  window.__sauvegardeFaite = r => {
    if (r.annule) statut('Choix du dossier annulé : rien n’a été enregistré.');
    else if (r.erreur) statut('La sauvegarde n’a pas pu être écrite : ' + r.erreur);
    else { ui.dossier = r.dossier; statut(r.fichier ? 'Sauvegarde enregistrée dans ' + r.dossier + ' : ' + r.fichier : 'Dossier de sauvegarde : ' + r.dossier); }
    majOptions();
  };

  // ── Foyer partagé : un profil synchronisé entre plusieurs appareils et personnes ─────────────────────
  // Base gratuite Supabase de Ma Petite Liste, table à part (outils/supabase-partage.sql : pat_lire, pat_ecrire, pat_supprimer).
  // Chiffrement de bout en bout (AES-GCM) : la clé n'est que dans le lien d'invitation (#foyer=<id>.<clé>) ; la base ne voit que du chiffré.
  // q.partage = { id, cle, v (version en ligne), base (dernière version commune de S, texte JSON), etat, vu }.
  // Seul le contenu (S) est synchronisé : chaque appareil garde son propre nom de profil (le nom n'est envoyé que pour l'invitation).
  const SYNC = { url: 'https://rplnndfzbauoegbjmmtd.supabase.co', cle: 'sb_publishable_3hw-WBpIFsV0Iy7tUj2Lqg_lYYwOPpE' };
  const ADRESSE_WEB = 'https://feelgood-alex.github.io/feel-good-patrimoine/';
  function rpc(fn, args) {
    return fetch(SYNC.url + '/rest/v1/rpc/' + fn, { method: 'POST', headers: { 'Content-Type': 'application/json', apikey: SYNC.cle, Authorization: 'Bearer ' + SYNC.cle }, body: JSON.stringify(args) })
      .then(r => { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); });
  }
  function b64u(buf) { const o = new Uint8Array(buf); let t = ''; for (let i = 0; i < o.length; i += 8192) t += String.fromCharCode.apply(null, o.subarray(i, i + 8192)); return btoa(t).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); }
  function deb64u(s) { s = s.replace(/-/g, '+').replace(/_/g, '/'); s += '='.repeat((4 - s.length % 4) % 4); const t = atob(s), o = new Uint8Array(t.length); for (let i = 0; i < t.length; i++) o[i] = t.charCodeAt(i); return o; }
  const cleAES = cle => crypto.subtle.importKey('raw', deb64u(cle), 'AES-GCM', false, ['encrypt', 'decrypt']);
  async function chiffrer(cle, obj) { const iv = crypto.getRandomValues(new Uint8Array(12)); const c = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await cleAES(cle), new TextEncoder().encode(JSON.stringify(obj))); return b64u(iv) + '.' + b64u(c); }
  async function dechiffrer(cle, txt) { const [iv, c] = String(txt).split('.'); const p = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: deb64u(iv) }, await cleAES(cle), deb64u(c)); return JSON.parse(new TextDecoder().decode(p)); }
  const hexAlea = n => [...crypto.getRandomValues(new Uint8Array(n))].map(b => b.toString(16).padStart(2, '0')).join('');
  const lienFoyer = P => ADRESSE_WEB + '#foyer=' + P.id + '.' + P.cle;
  const contenuPartage = q => ({ nom: q.nom, S: q.id === store.actif ? S : q.S });
  const partageDispo = () => !!(window.crypto && crypto.subtle && window.fetch);
  let syncEnVol = false, tSync = null;
  const enSaisie = () => { const a = document.activeElement; return !!(a && a.closest && a.closest('#panel, #profils, .modale') && /^(INPUT|SELECT|TEXTAREA)$/.test(a.tagName)); };
  function appliquerFoyer(q, etat) {
    if (q.id !== store.actif) { q.S = etat; return; }
    const pan = $('#panel'), y = pan ? pan.scrollTop : 0, wy = window.scrollY;
    chargerEtat(etat); renderProfils(true);
    if (pan) pan.scrollTop = y; window.scrollTo(0, wy);
  }
  async function syncFoyer(q) {
    const P = q.partage; if (!P || !P.cle) return;
    const r = await rpc('pat_lire', { p_id: P.id });
    if (!r) {      // supprimé en ligne par une autre personne : le profil reste sur cet appareil
      if (P.v > 0) { delete q.partage; statut('Le partage de « ' + q.nom + ' » a été arrêté : le profil reste sur cet appareil.'); ecrireStore(); }
      return;
    }
    if (r.v > P.v) {
      const recu = (await dechiffrer(P.cle, r.data)).S, base = JSON.parse(P.base || 'null'), ici = contenuPartage(q).S;
      const fus = JSON.stringify(ici) === P.base ? recu : fusionner3(base, ici, recu);
      appliquerFoyer(q, fus); P.v = r.v; P.base = JSON.stringify(recu);
    }
    const ici = contenuPartage(q), txt = JSON.stringify(ici.S);
    if (txt !== P.base) {
      const w = await rpc('pat_ecrire', { p_id: P.id, p_v: P.v, p_data: await chiffrer(P.cle, ici) });
      if (w && w.ok) { P.v = w.v; P.base = txt; } else { P.etat = 'envoi'; return; }     // quelqu'un a modifié entre-temps : fusion au tour suivant
    }
    P.etat = 'ok'; P.vu = Date.now();
  }
  async function cycleSync(force) {
    clearTimeout(tSync);
    const partages = store ? store.profils.filter(q => q.partage) : [];
    if (partages.length && !syncEnVol && (force || !document.hidden) && !enSaisie() && !tSauve) {
      syncEnVol = true; let change = false;
      for (const q of partages) {
        const avant = JSON.stringify(q.partage);
        try { await syncFoyer(q); } catch (e) { if (q.partage) q.partage.etat = navigator.onLine === false ? 'horsligne' : 'erreur'; }
        if (JSON.stringify(q.partage) !== avant) change = true;
      }
      syncEnVol = false;
      if (change) { try { ecrireStore(); } catch (e) { /* ignoré */ } }
      majPartage();
    }
    tSync = setTimeout(() => cycleSync(false), partages.length ? 5000 : 30000);
  }
  async function partagerProfil() {
    if (!partageDispo()) { statut('Le partage n’est pas disponible sur cet appareil.'); return; }
    const q = profilActif(); q.S = S;
    const P = { id: hexAlea(16), cle: b64u(crypto.getRandomValues(new Uint8Array(32))), v: 0, base: '' };
    try {
      const ici = contenuPartage(q), w = await rpc('pat_ecrire', { p_id: P.id, p_v: 0, p_data: await chiffrer(P.cle, ici) });
      if (!w || !w.ok) throw new Error('refus');
      P.v = w.v; P.base = JSON.stringify(ici.S); P.etat = 'ok'; P.vu = Date.now();
      q.partage = P; ecrireStore(); majOptions(); majPartage();
      statut('Profil « ' + q.nom + ' » partagé : envoyez le lien aux personnes de confiance.');
    } catch (e) { statut('Partage impossible pour l’instant (connexion internet ?). Réessayez dans un moment.'); }
  }
  async function rejoindreFoyer(texte) {
    const m = /foyer=([0-9a-f]{32})\.([A-Za-z0-9_-]{40,})/.exec(String(texte || ''));
    if (!m) { statut('Lien d’invitation non reconnu : copiez le lien complet reçu (il contient « #foyer= »).'); return false; }
    const deja = store.profils.find(q => q.partage && q.partage.id === m[1]);
    if (deja) { changerProfil(deja.id); statut('Ce foyer partagé est déjà sur cet appareil : profil « ' + deja.nom + ' ».'); return true; }
    try {
      const r = await rpc('pat_lire', { p_id: m[1] });
      if (!r) { statut('Ce foyer partagé n’existe plus (le partage a été arrêté).'); return false; }
      const recu = await dechiffrer(m[2], r.data);
      creerProfil(nomLibre(recu.nom || 'Foyer partagé'), recu.S, {});
      const q = profilActif(); q.partage = { id: m[1], cle: m[2], v: r.v, base: JSON.stringify(recu.S), etat: 'ok', vu: Date.now() };
      ecrireStore(); renderProfils(true); majOptions(); majPartage();
      statut('Foyer « ' + q.nom + ' » rejoint : il restera synchronisé avec les autres appareils.');
      return true;
    } catch (e) { statut('Impossible de rejoindre ce foyer : lien incomplet ou connexion internet absente.'); return false; }
  }
  function detacherProfil() {
    const q = profilActif(); if (!q.partage) return;
    delete q.partage; ecrireStore(); majOptions(); majPartage();
    statut('Ce profil n’est plus synchronisé sur cet appareil ; il reste ici tel quel. Les autres appareils continuent sans lui.');
  }
  async function supprimerEnLigne() {
    const q = profilActif(), P = q.partage; if (!P) return;
    let ok = true; try { ok = confirm('Arrêter le partage pour tout le monde ? La copie chiffrée en ligne est supprimée ; chaque appareil garde le profil tel qu’il est, sans synchronisation.'); } catch (e) { ok = true; }
    if (!ok) return;
    try { await rpc('pat_supprimer', { p_id: P.id }); delete q.partage; ecrireStore(); majOptions(); majPartage(); statut('Partage arrêté : la copie en ligne est supprimée, le profil reste sur cet appareil.'); }
    catch (e) { statut('Impossible de joindre la base en ligne : réessayez quand la connexion revient.'); }
  }
  function majPartage() {
    const el = $('#pf-partage'); if (!el || !store) return;
    const P = profilActif().partage;
    if (!P) { el.hidden = true; return; }
    const h = P.vu ? new Date(P.vu) : null, hm = h ? String(h.getHours()).padStart(2, '0') + ' h ' + String(h.getMinutes()).padStart(2, '0') : '';
    const txt = P.etat === 'horsligne' ? 'hors ligne : vos changements partiront au retour du réseau' : P.etat === 'erreur' ? 'synchronisation en attente' : P.etat === 'envoi' ? 'synchronisation en cours…' : (hm ? 'synchronisé à ' + hm : 'synchronisé');
    el.hidden = false; el.className = 'pf-partage ' + (P.etat || 'ok');
    el.innerHTML = '<span aria-hidden="true">🔗</span> Foyer partagé · ' + esc(txt) + ' <button type="button" class="linkbtn" data-act="options">Gérer</button>';
  }

  // ── Fenêtre « Options » : dossier de sauvegarde, partage du foyer, aide ──────────────────────────────
  let modale = null;
  function contenuOptions() {
    const q = profilActif(), P = q.partage;
    const dossier = pont('sauvegarderDossier') ? (ui.dossier ? esc(ui.dossier) : 'pas encore choisi : il vous sera demandé à la première sauvegarde') : (ui.dossier ? '« ' + esc(ui.dossier) + ' »' : 'pas encore choisi : il vous sera demandé à la première sauvegarde');
    const sauv = choixDossierPossible()
      ? `<p class="op-ligne">Dossier : <strong>${dossier}</strong></p><div class="op-btns"><button type="button" class="btn ghost" data-opt="dossier">Changer de dossier</button><button type="button" class="btn" data-opt="sauver">Sauvegarder maintenant</button></div>`
      : `<p>Sur cet appareil, la sauvegarde est <strong>téléchargée</strong> (Téléchargements, ou app Fichiers sur iPhone).</p><div class="op-btns"><button type="button" class="btn" data-opt="sauver">Sauvegarder maintenant</button></div>`;
    const part = !partageDispo() ? '<p>Le partage n’est pas disponible sur cet appareil.</p>' : P
      ? `<p>Ce profil est partagé. Toute personne qui a ce lien <strong>voit et modifie</strong> ce foyer : envoyez-le seulement aux personnes de confiance.</p>
         <div class="op-lien"><input type="text" readonly id="op-lien" value="${esc(lienFoyer(P))}" aria-label="Lien d’invitation"><button type="button" class="btn" data-opt="copier">Copier le lien</button>${navigator.share ? '<button type="button" class="btn ghost" data-opt="envoyer">Envoyer…</button>' : ''}</div>
         <p class="op-note">Sur l’autre appareil : ouvrir le lien (téléphone, PC) ou le coller ci-dessous dans « Rejoindre » (app Mac).</p>
         <div class="op-btns"><button type="button" class="btn ghost" data-opt="detacher">Ne plus synchroniser sur cet appareil</button><button type="button" class="btn ghost danger" data-opt="supprimer">Arrêter le partage pour tout le monde</button></div>`
      : `<p>Partagez le profil « <strong>${esc(q.nom)}</strong> » avec une autre personne ou un autre appareil (Mac, PC, téléphone) : chaque modification arrive chez l’autre en quelques secondes, et chacun peut modifier.</p>
         <div class="op-btns"><button type="button" class="btn" data-opt="partager">Partager ce profil</button></div>`;
    return `<h2 id="op-titre" tabindex="-1">Options</h2>
      <section><h3><span aria-hidden="true">💾</span> Sauvegardes</h3><p>« Sauvegarder » enregistre <strong>tous vos profils</strong> dans un fichier daté. Pour le reprendre : « Importer » (chaque profil est ajouté, rien n’est écrasé).</p>${sauv}</section>
      <section><h3><span aria-hidden="true">🔗</span> Partager ce foyer</h3>${part}
        <p class="op-note">🔒 Chiffré de bout en bout : vos chiffres sont brouillés sur cet appareil avant l’envoi ; la clé n’est que dans le lien. La base en ligne (gratuite, en Irlande) ne peut rien lire. Rien d’autre n’est envoyé : les profils non partagés restent sur l’appareil.</p></section>
      <section><h3><span aria-hidden="true">📥</span> Rejoindre un foyer partagé</h3><div class="op-lien"><input type="text" id="op-rejoindre" placeholder="Collez ici le lien reçu" aria-label="Lien d’invitation reçu"><button type="button" class="btn" data-opt="rejoindre">Rejoindre</button></div></section>
      <section><h3><span aria-hidden="true">❓</span> Aide</h3><div class="op-btns"><button type="button" class="btn ghost" data-opt="tuto">Revoir la visite guidée</button></div></section>`;
  }
  function ouvrirOptions() {
    if (modale) { majOptions(); return; }
    const o = document.createElement('div');
    o.className = 'modale-fond';
    o.innerHTML = `<div class="modale" role="dialog" aria-modal="true" aria-labelledby="op-titre"><button type="button" class="tuto-x op-x" data-opt="fermer" aria-label="Fermer les options">✕</button><div class="modale-corps"></div></div>`;
    document.body.appendChild(o);
    modale = { o, retour: document.activeElement };
    o.querySelector('.modale-corps').innerHTML = contenuOptions();
    o.addEventListener('click', e => {
      if (e.target === o) { fermerOptions(); return; }
      const b = e.target.closest('[data-opt]'); if (!b) return;
      const a = b.dataset.opt;
      if (a === 'fermer') fermerOptions();
      else if (a === 'sauver') sauvegarderMaintenant(false);
      else if (a === 'dossier') sauvegarderMaintenant(true);
      else if (a === 'partager') partagerProfil();
      else if (a === 'copier') { const i = $('#op-lien'); i.select(); (navigator.clipboard ? navigator.clipboard.writeText(i.value) : Promise.reject()).then(() => statut('Lien copié.'), () => { try { document.execCommand('copy'); statut('Lien copié.'); } catch (err) { statut('Sélectionnez le lien et copiez-le (⌘C).'); } }); }
      else if (a === 'envoyer') { navigator.share({ title: 'Foyer partagé · Feel Good - Immo & Patrimoine', text: 'Rejoins notre foyer dans Feel Good - Immo & Patrimoine :', url: $('#op-lien').value }).catch(() => {}); }
      else if (a === 'detacher') detacherProfil();
      else if (a === 'supprimer') supprimerEnLigne();
      else if (a === 'rejoindre') rejoindreFoyer($('#op-rejoindre').value).then(ok => { if (ok) fermerOptions(); });
      else if (a === 'tuto') { fermerOptions(); ouvrirTuto(0); }
    });
    o.addEventListener('keydown', e => {
      if (e.key === 'Escape') { e.preventDefault(); fermerOptions(); return; }
      if (e.key === 'Enter' && e.target.id === 'op-rejoindre') { e.preventDefault(); o.querySelector('[data-opt="rejoindre"]').click(); return; }
      if (e.key === 'Tab') {
        const f = [...o.querySelectorAll('button, input')].filter(x => x.offsetParent !== null);
        if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); f[f.length - 1].focus(); }
        else if (!e.shiftKey && document.activeElement === f[f.length - 1]) { e.preventDefault(); f[0].focus(); }
      }
    });
    document.body.classList.add('tuto-ouvert');
    requestAnimationFrame(() => o.classList.add('visible'));
    o.querySelector('#op-titre').focus({ preventScroll: true });
  }
  function majOptions() {
    if (!modale) return;
    const c = modale.o.querySelector('.modale-corps'), a = document.activeElement, opt = a && a.dataset ? a.dataset.opt : null, saisi = ($('#op-rejoindre') || {}).value || '';
    c.innerHTML = contenuOptions();
    $('#op-rejoindre').value = saisi;
    const b = opt && c.querySelector('[data-opt="' + opt + '"]'); (b || c.querySelector('#op-titre')).focus({ preventScroll: true });
  }
  function fermerOptions() {
    if (!modale) return;
    const { o, retour } = modale; modale = null;
    document.body.classList.remove('tuto-ouvert'); o.remove();
    if (retour && document.contains(retour)) retour.focus({ preventScroll: true });
  }
  window.__ouvrirOptions = ouvrirOptions;
  // ── Visite guidée (aide) ────────────────────────────────────────────────
  // S'ouvre seule à la première utilisation (store.tutoVu, enregistré avec les profils), puis via le bouton « ? Aide ».
  // Accessible : fenêtre modale (role="dialog"), focus gardé dans la carte, Échap pour fermer, flèches ← → pour naviguer,
  // étapes annoncées aux lecteurs d'écran ; animations coupées si « réduire les animations » est demandé.
  const TUTO = [
    { ico: '👋', t: 'Bienvenue dans Feel Good - Immo & Patrimoine', x: 'Impôts, budget, immobilier, banque, patrimoine et transmission : saisissez votre situation, l’application calcule tout et vous montre ce que changerait un projet. Visite guidée en une minute.' },
    { cible: '#profils', ico: '👤', t: 'Vos profils', x: 'Un profil par foyer ou par scénario (« si j’achète », « si je vends »). « Dupliquer » crée une copie pour tester une idée sans toucher à l’original.' },
    { cible: '#panel-body', ico: '✏️', t: 'Votre situation', x: 'Remplissez les rubriques dans l’ordre qui vous arrange : foyer, revenus, biens, banque, budget, transmission. Chaque carte s’ouvre avec « Modifier ». Les montants se saisissent par an ou par mois. Rien n’est obligatoire : commencez par ce que vous savez.' },
    { cible: '.entete', ico: '📌', t: 'Les chiffres clés', x: 'Ce qu’il vous reste après le budget, vos impôts et prélèvements, votre tranche marginale. Ils se mettent à jour à chaque saisie.' },
    { cible: '#tabs', ico: '📊', t: 'Les résultats', x: 'Six onglets : Synthèse, Immobilier, Banque, Budget, Impôts, Patrimoine. Dans Immobilier : les pistes et le simulateur d’achat ; dans Patrimoine : la projection sur 10 ans et la transmission.' },
    { cible: '#preset', avec: '[data-act="preset"]', ico: '🧪', t: 'Essayer avec un exemple', x: 'Choisissez un profil fictif puis « Charger » pour découvrir l’application sans saisir vos chiffres. Il remplace le profil affiché : créez d’abord un nouveau profil pour garder le vôtre.' },
    { cible: '[data-act="pdf"]', ico: '📄', t: 'Votre rapport PDF', x: '« PDF » crée un rapport A4 : l’essentiel en quelques phrases, le détail, puis un bilan projections, possibilités et vigilances.' },
    { cible: '[data-act="sauver"]', avec: '[data-act="export-json"]', ico: '💾', t: 'Vos données restent chez vous', x: 'Tout est enregistré automatiquement sur cet appareil. « Sauvegarder » range une copie datée de tous vos profils dans le dossier de votre choix (choisi la première fois, modifiable dans Options). « Exporter » et « Importer » transfèrent un profil vers un autre appareil.' },
    { cible: '#options-btn', ico: '🔗', t: 'Partager un foyer', x: 'Dans « Options » : « Partager ce profil » crée un lien à envoyer à une personne de confiance (ou à vous-même, sur téléphone ou PC). Chacun peut modifier, et tout reste synchronisé en quelques secondes. Les chiffres sont chiffrés sur l’appareil : en ligne, ils sont illisibles sans le lien.' },
    { cible: '#toggle-panel', ico: '↔️', t: 'Plus de place pour les résultats', x: '« Masquer la saisie » agrandit les résultats ; un second clic la fait revenir. Sur ordinateur, vous pouvez aussi faire glisser la séparation.' },
    { cible: '#aide-btn', ico: '🤝', t: 'Besoin d’aide ?', x: 'Le bouton « ? Aide » relance cette visite à tout moment. Bon à savoir : l’application est pédagogique, elle ne donne pas de conseil personnalisé, ne promet ni rendement ni défiscalisation et ne remplace pas un expert-comptable.' }
  ];
  let tuto = null;
  const tutoCalme = () => window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  function tutoVisible(el) { if (!el) return false; const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(el).visibility !== 'hidden'; }
  function tutoCible(i) {
    const e = TUTO[i]; if (!e.cible) return null;
    let el = document.querySelector(e.cible);
    return tutoVisible(el) ? el : null;
  }
  function ouvrirTuto(i) {
    if (tuto) { allerTuto(i || 0); return; }
    const o = document.createElement('div');
    o.className = 'tuto' + (tutoCalme() ? ' calme' : '');
    o.innerHTML = `<div class="tuto-trou" aria-hidden="true"></div>
      <div class="tuto-carte" role="dialog" aria-modal="true" aria-labelledby="tuto-titre" aria-describedby="tuto-texte">
        <div class="tuto-barre" aria-hidden="true"><span></span></div>
        <div class="tuto-haut"><span class="tuto-etape" id="tuto-etape"></span><button type="button" class="tuto-x" data-tuto="fermer" aria-label="Fermer la visite guidée">✕</button></div>
        <div class="tuto-corps"><span class="tuto-ico" aria-hidden="true"></span><h2 id="tuto-titre" tabindex="-1"></h2><p id="tuto-texte"></p></div>
        <div class="tuto-points" role="group" aria-label="Étapes"></div>
        <div class="tuto-bas"><button type="button" class="tuto-passer" data-tuto="fermer">Passer la visite</button><span class="tuto-nav"><button type="button" class="btn ghost" data-tuto="prec">Précédent</button><button type="button" class="btn" data-tuto="suiv">Suivant</button></span></div>
      </div>`;
    document.body.appendChild(o);
    tuto = { o, i: 0, retour: document.activeElement, carte: o.querySelector('.tuto-carte'), trou: o.querySelector('.tuto-trou') };
    document.body.classList.add('tuto-ouvert');
    o.addEventListener('click', e => {
      const b = e.target.closest('[data-tuto]'); if (!b) return;
      const a = b.dataset.tuto;
      if (a === 'fermer') fermerTuto();
      else if (a === 'prec') allerTuto(tuto.i - 1);
      else if (a === 'suiv') { if (tuto.i >= TUTO.length - 1) fermerTuto(); else allerTuto(tuto.i + 1); }
      else if (a === 'point') allerTuto(Number(b.dataset.n));
    });
    o.addEventListener('keydown', tutoClavier);
    tuto.place = () => placerTuto();
    window.addEventListener('resize', tuto.place);
    window.addEventListener('scroll', tuto.place, true);
    allerTuto(i || 0);
    requestAnimationFrame(() => o.classList.add('visible'));
  }
  function allerTuto(i) {
    if (!tuto) return;
    i = Math.max(0, Math.min(TUTO.length - 1, i)); tuto.i = i;
    const e = TUTO[i], c = tuto.carte, n = TUTO.length;
    c.querySelector('#tuto-etape').textContent = 'Étape ' + (i + 1) + ' sur ' + n;
    c.querySelector('.tuto-ico').textContent = e.ico;
    c.querySelector('#tuto-titre').textContent = e.t;
    c.querySelector('#tuto-texte').textContent = e.x;
    c.querySelector('.tuto-barre span').style.width = Math.round((i + 1) / n * 100) + '%';
    c.querySelector('.tuto-points').innerHTML = TUTO.map((t, k) => `<button type="button" data-tuto="point" data-n="${k}" aria-label="Étape ${k + 1} : ${t.t.replace(/"/g, '&quot;')}"${k === i ? ' aria-current="step"' : ''}></button>`).join('');
    const prec = c.querySelector('[data-tuto="prec"]'), suiv = c.querySelector('[data-tuto="suiv"]');
    prec.hidden = i === 0;
    suiv.textContent = i === n - 1 ? 'C’est parti' : (i === 0 ? 'Commencer la visite' : 'Suivant');
    c.querySelector('.tuto-passer').hidden = i === n - 1;
    c.classList.remove('entre'); void c.offsetWidth; c.classList.add('entre');
    const el = tutoCible(i);
    if (el) {
      const r = el.getBoundingClientRect();
      if (r.top < 0 || r.top > window.innerHeight - 80) el.scrollIntoView({ block: r.height > window.innerHeight * 0.6 ? 'start' : 'center', behavior: tutoCalme() ? 'auto' : 'smooth' });
    }
    placerTuto();
    setTimeout(placerTuto, tutoCalme() ? 0 : 380);
    c.querySelector('#tuto-titre').focus({ preventScroll: true });
  }
  function placerTuto() {
    if (!tuto) return;
    const el = tutoCible(tuto.i), c = tuto.carte, t = tuto.trou, W = window.innerWidth, H = window.innerHeight, m = 12;
    c.style.left = c.style.top = c.style.bottom = '';
    if (!el) { tuto.o.classList.add('centre'); t.style.cssText = ''; return; }
    tuto.o.classList.remove('centre');
    let r = el.getBoundingClientRect(); const pad = 6;
    const e2 = TUTO[tuto.i].avec && document.querySelector(TUTO[tuto.i].avec);   // zone élargie à un 2e élément (ex. « Charger »)
    if (tutoVisible(e2)) { const q = e2.getBoundingClientRect(); const L = Math.min(r.left, q.left), T = Math.min(r.top, q.top), R = Math.max(r.right, q.right), B = Math.max(r.bottom, q.bottom); r = { left: L, top: T, right: R, bottom: B, width: R - L, height: B - T }; }
    const x = Math.max(4, r.left - pad), y = Math.max(4, r.top - pad), w = Math.min(W - 8, r.right + pad) - x, h = Math.min(H - 8, r.bottom + pad) - y;
    t.style.cssText = `left:${x}px;top:${y}px;width:${w}px;height:${h}px`;
    const cw = c.offsetWidth, ch = c.offsetHeight;
    if (W < 640) {   // téléphone : carte en bas, ou en haut si la zone éclairée est en bas
      if (y + h / 2 > H / 2) { c.style.top = m + 'px'; } else { c.style.bottom = m + 'px'; }
      return;
    }
    let top = y + h + m;
    if (top + ch > H - m) top = y - ch - m;                     // au-dessus si pas de place en dessous
    if (top < m) top = Math.min(H - ch - m, Math.max(m, y + 24)); // sinon à côté, sur la zone
    let left = r.left + r.width / 2 - cw / 2;
    if (h > H * 0.5 && x + w + m + cw < W) left = x + w + m;     // grande zone (saisie) : carte à droite
    left = Math.max(m, Math.min(W - cw - m, left));
    c.style.left = left + 'px'; c.style.top = top + 'px';
  }
  function tutoClavier(e) {
    if (e.key === 'Escape') { e.preventDefault(); fermerTuto(); return; }
    if (e.key === 'ArrowRight') { e.preventDefault(); if (tuto.i < TUTO.length - 1) allerTuto(tuto.i + 1); return; }
    if (e.key === 'ArrowLeft') { e.preventDefault(); allerTuto(tuto.i - 1); return; }
    if (e.key === 'Tab') {       // le focus reste dans la carte
      const f = [...tuto.carte.querySelectorAll('button:not([hidden]), [tabindex="-1"]')].filter(b => b.offsetParent !== null);
      const prem = f[0], der = f[f.length - 1];
      if (e.shiftKey && document.activeElement === prem) { e.preventDefault(); der.focus(); }
      else if (!e.shiftKey && document.activeElement === der) { e.preventDefault(); prem.focus(); }
    }
  }
  function fermerTuto() {
    if (!tuto) return;
    const { o, retour, place } = tuto;
    window.removeEventListener('resize', place); window.removeEventListener('scroll', place, true);
    tuto = null;
    document.body.classList.remove('tuto-ouvert');
    o.classList.remove('visible');
    setTimeout(() => o.remove(), tutoCalme() ? 0 : 220);
    if (store && !store.tutoVu) { store.tutoVu = true; try { ecrireStore(); } catch (err) { /* ignoré */ } }
    const b = retour && document.contains(retour) && retour !== document.body ? retour : $('#aide-btn');
    if (b) b.focus({ preventScroll: true });
  }
  function init() {
    $('#preset').innerHTML = Object.keys(PRESETS).map(k => `<option value="${k}">${PRESETS[k].label}</option>`).join('');
    buildTabs();
    renderPanel();
    initialiserProfils();
    const pb = $('#profils');
    pb.addEventListener('change', e => { if (e.target.id === 'profil-select') changerProfil(e.target.value); else if (e.target.id === 'profil-nom') renommerProfil(e.target.value, true); });
    pb.addEventListener('input', e => { if (e.target.id === 'profil-nom') renommerProfil(e.target.value, false); });
    pb.addEventListener('focusout', e => { if (e.target.id === 'profil-nom') renderProfils(true); });
    pb.addEventListener('keydown', e => { if (e.target.id === 'profil-nom' && e.key === 'Enter') { e.preventDefault(); e.target.blur(); } });
    showTab('synthese');
    const panel = $('#panel');
    panel.addEventListener('input', onField); panel.addEventListener('change', onField);
    document.addEventListener('change', e => { if (e.target.matches && e.target.matches('[data-comparer]')) { ui.comparer = e.target.value; render(); } });
    document.addEventListener('change', e => { const el = e.target; if (!(el.matches && el.matches('[data-achat]'))) return; S.opt.achat = Object.assign({}, etatVide().opt.achat, S.opt.achat || {}); const k = el.dataset.achat; S.opt.achat[k] = k === 'type' ? el.value : (el.value === '' ? '' : Number(el.value)); schedule(); });
    document.addEventListener('change', e => {
      const el = e.target; if (!(el.matches && el.matches('[data-tr]'))) return;
      S.transmission = Object.assign({ petitsEnfants: [], donations: [], avApres70: {} }, S.transmission || {});
      const P = S.transmission.projet = Object.assign({}, etatVide().transmission.projet, S.transmission.projet || {});
      const k = el.dataset.tr;
      if (k === 'benef') { const set = new Set(P.benef || []); if (el.checked) set.add(el.value); else set.delete(el.value); P.benef = [...set]; }
      else if (k === 'logement') P.logement = el.checked;
      else if (['montant', 'part', 'horizon'].includes(k)) P[k] = el.value === '' ? '' : Number(el.value);
      else P[k] = el.value;
      schedule();
    });
    document.addEventListener('change', e => { const el = e.target; if (!(el.matches && el.matches('[data-proj]'))) return; S.opt.projection = Object.assign({ revenus: 1.5, loyers: 1.5, depenses: 1.5, valeurs: 1 }, S.opt.projection || {}); S.opt.projection[el.dataset.proj] = el.value === '' ? 0 : Number(el.value); schedule(); });
    document.addEventListener('change', e => {
      const el = e.target.closest && e.target.closest('[data-pistes]'); if (!el) return;
      S.opt.pistes = Object.assign({ tourisme: false, hausseSaison: 30, fraisSaison: 20 }, S.opt.pistes || {});
      S.opt.pistes[el.dataset.pistes] = el.type === 'checkbox' ? el.checked : num(el.value);
      schedule();
    });
    document.addEventListener('click', onClick);
    // capture d'écran collée (⌘V) ou glissée sur la zone de la Banque
    document.addEventListener('paste', e => {
      const it = [...((e.clipboardData && e.clipboardData.items) || [])].find(x => /^image\//.test(x.type)); if (!it) return;
      e.preventDefault(); const sec = document.getElementById('sec-banque'); if (sec) { sec.open = true; } lancerOCR(it.getAsFile());
    });
    document.addEventListener('dragover', e => { if (e.target.closest && e.target.closest('[data-ocr-zone]')) { e.preventDefault(); e.target.closest('[data-ocr-zone]').classList.add('ocr-survol'); } });
    document.addEventListener('dragleave', e => { const z = e.target.closest && e.target.closest('[data-ocr-zone]'); if (z) z.classList.remove('ocr-survol'); });
    document.addEventListener('drop', e => { const z = e.target.closest && e.target.closest('[data-ocr-zone]'); if (!z) return; e.preventDefault(); z.classList.remove('ocr-survol'); lancerOCR(e.dataTransfer.files && e.dataTransfer.files[0]); });
    panel.addEventListener('toggle', e => { const d = e.target; if (d.dataset && d.dataset.bien) ui.openBiens[d.dataset.bien] = d.open; }, true);
    $('#panel').addEventListener('toggle', e => { const d = e.target; if (d.dataset && d.dataset.key) ui.openDetails[d.dataset.key] = d.open; }, true);
    $('#results').addEventListener('toggle', e => { const d = e.target; if (d.dataset && d.dataset.key) ui.openDetails[d.dataset.key] = d.open; }, true);
    $('#tabs').addEventListener('click', e => { const b = e.target.closest('[data-tab]'); if (b) showTab(b.dataset.tab); });
    $('#tabs').addEventListener('keydown', onTabKey);
    // Version téléphone (app web installable) : copie hors ligne + mise à jour automatique à chaque publication.
    // Pas dans l'app Mac (file://) ni en essai local. La nouvelle version s'affiche au retour dans l'app (saisie déjà enregistrée).
    if ('serviceWorker' in navigator && location.protocol === 'https:') {
      const deja = !!navigator.serviceWorker.controller;
      let prete = false;
      navigator.serviceWorker.register('sw.js').catch(() => {});
      navigator.serviceWorker.addEventListener('controllerchange', () => { if (deja) { prete = true; statut('Nouvelle version téléchargée : elle s’affichera au prochain retour dans l’app.'); } });
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'hidden') { try { ecrireStore(); } catch (e) {} }
        else if (prete) location.reload();
      });
    }
    $('#file-import').addEventListener('change', e => {
      const f = e.target.files[0]; if (!f) return;
      const rd = new FileReader();
      rd.onload = () => {
        try {
          const obj = JSON.parse(rd.result);
          if (!obj || typeof obj !== 'object' || Array.isArray(obj)) throw new Error('format');
          if (Array.isArray(obj.profils)) {      // sauvegarde complète (bouton « Sauvegarder ») : chaque profil ajouté, rien n'est écrasé
            const liste = obj.profils.filter(q => q && q.S && typeof q.S === 'object');
            if (!liste.length) throw new Error('vide');
            liste.forEach(q => creerProfil(nomLibre((q.nom || 'Profil') + ' (sauvegarde)'), q.S, q.modes || {}));
            statut(liste.length + ' profil' + (liste.length > 1 ? 's ajoutés' : ' ajouté') + ' depuis la sauvegarde (vos profils actuels sont intacts).');
            return;
          }
          creerProfil(nomLibre(f.name.replace(/\.json$/i, '').slice(0, 60) || 'Import'), obj, {});
          statut('Simulation importée dans un nouveau profil.');
        } catch (err) { statut('Le fichier n’a pas pu être lu : format JSON attendu.'); }
      };
      rd.readAsText(f); e.target.value = '';
    });
    let to = null;
    const drawSoon = () => { clearTimeout(to); to = setTimeout(drawCharts, 80); };
    window.addEventListener('resize', () => { drawSoon(); majSeparateur(); });
    if (window.ResizeObserver) new ResizeObserver(drawSoon).observe($('#results'));
    initSeparateur();
    chargerCoursOr(false); setInterval(() => chargerCoursOr(false), 5 * 60 * 1000);
    renderVeille();
    setTimeout(() => verifierOpenFisca(false), 5000);   // comparaison hebdomadaire avec OpenFisca
    // le bandeau du haut reste fixe : on mesure sa hauteur pour décaler les zones collantes
    const bandeau = document.querySelector('.topbar');
    const majBandeau = () => { const grand = window.matchMedia('(min-width: 900px)').matches, onglets = document.getElementById('tabs'); document.documentElement.style.setProperty('--bandeau-h', (grand ? bandeau.offsetHeight : 0) + 'px'); document.documentElement.style.setProperty('--tabs-h', (onglets ? onglets.offsetHeight : 0) + 'px'); };
    majBandeau(); window.addEventListener('resize', majBandeau);
    if (window.ResizeObserver) { const ro = new ResizeObserver(majBandeau); ro.observe(bandeau); ro.observe(document.getElementById('tabs')); }
    // enregistrement immédiat quand la fenêtre se ferme ou se masque (aucune saisie perdue)
    window.__flush = () => { clearTimeout(tSauve); tSauve = null; try { ecrireStore(); } catch (err) { /* ignoré */ } return true; };
    document.addEventListener('visibilitychange', () => { if (document.hidden) window.__flush(); });
    window.addEventListener('pagehide', window.__flush);
    // foyer partagé : lien d'invitation ouvert (#foyer=…), puis synchronisation toutes les 5 s (et au retour sur l'app)
    const lienRecu = () => { if (!/[#&]foyer=/.test(location.hash || '')) return; const h = location.hash; try { history.replaceState(null, '', location.pathname + location.search); } catch (e) { /* ignoré */ } rejoindreFoyer(h); };
    lienRecu(); window.addEventListener('hashchange', lienRecu);   // lien ouvert alors que l'app était déjà ouverte
    document.addEventListener('visibilitychange', () => { if (!document.hidden) cycleSync(false); });
    window.addEventListener('online', () => cycleSync(false));
    setTimeout(() => cycleSync(false), 1500);
    // première utilisation : visite guidée (pas pour un lien partagé ni à l'impression)
    if (store && !store.tutoVu && !/[#&]s=/.test(location.hash || '')) setTimeout(() => { if (!document.body.classList.contains('mode-rapport')) ouvrirTuto(0); }, 700);
  }
  init();
})();
