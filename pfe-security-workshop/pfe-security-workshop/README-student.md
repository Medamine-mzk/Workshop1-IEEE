# CampusShop — atelier « Break It, Fix It, Prove It »

Application web volontairement vulnérable (Express + React) pour l'atelier IEEE. **Ne la déployez jamais.** Attaquez uniquement votre copie locale.

## Démarrage

Prérequis : Node.js 20+, npm, Git. Optionnel : Docker (ZAP), Python 3 (Semgrep, sqlmap), Gitleaks.

```bash
cd app
npm run install:all     # backend + frontend
npm run build
npm start               # http://localhost:3001
```

Comptes de démonstration : `alice / alice123`, `bob / bob123`. L'administrateur est à découvrir pendant l'atelier. La base de données est en mémoire et se réinitialise à chaque redémarrage.

## Le scoreboard

```bash
cd verify && node verify.mjs      # 0/18 attendu sur l'application vulnérable
```

Pour vérifier **votre** copie corrigée, suivez la fiche `docs/07-verify-card.md`.

## Contenu

| Dossier / fichier | Rôle |
|---|---|
| `app/` | l'application vulnérable — à distribuer aux étudiants |
| `verify/` | le scoreboard (18 checks + tests de bon fonctionnement) |
| `tools/` | plan ZAP, OpenAPI, règles Semgrep personnalisées |
| `docs/02-student-worksheet.md` | votre feuille de réponses et la checklist PFE |
| `docs/03-tools-runbook-student.md` | commandes de tous les outils |
| `docs/05-fix-recipes.md` | patrons de correction (pas les solutions) |
| `docs/06-glossaire-fr-en.md` | glossaire français / anglais |
| `docs/07-verify-card.md` | comment vérifier votre copie |
| `docs/08-ai-claim-check.md` | sources des statistiques de l'atelier |
| `docs/09-pfe-clinic.md` | activité de suivi pour votre PFE |
| `docs/10-rules-of-engagement.md` | règles à lire et signer |

Le formateur garde `solution/`, le guide instructeur et le corrigé : ils ne sont **pas** dans ce paquet.
