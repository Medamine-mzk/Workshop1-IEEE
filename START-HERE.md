# Atelier IEEE — CampusShop (prêt à animer)

## La version « talk » (sans installation pour les étudiants)

| Fichier | Rôle |
|---|---|
| `presentation/ieee-talk-deck.html` | Talk 2h « Is Your App Really Safe? » — 27 slides, démos faites par le formateur, **Glitch en 3D** (co-animateur dans le coin de chaque slide, Three.js hors-ligne, voix ElevenLabs incorporée, lip-sync temps réel) |
| `presentation/teacher-demo-cheatsheet.md` | Les commandes exactes des 7 démos du formateur |
| `presentation/verify-deck.py` | Test automatique du deck (voix, bouche, moteur) : `python presentation/verify-deck.py` |

## Ce qu'il faut distribuer

| Fichier | À qui | Contenu |
|---|---|---|
| `pfe-security-workshop/release/student-kit.zip` | **Étudiants uniquement** | `app/`, `verify/`, `tools/`, docs étudiants, README |
| `pfe-security-workshop/release/offline-bundle.zip` | Étudiants (si Wi-Fi faible) | `node_modules`, `gitleaks.exe`, requirements Python |
| `pfe-security-workshop/release/instructor-kit.zip` | **Vous seulement** | `solution/`, guide instructeur, corrigé, rapport de test |

L'ancien zip `CampusShop Pen-Test Workshop Kit (Node.js + React).zip` contient le corrigé : **ne le distribuez pas**.

## Avant l'atelier

1. Lisez `pfe-security-workshop/pfe-security-workshop/docs/01-instructor-guide.md` (agenda révisé, 180 min).
2. Faites le dry run : `node pfe-security-workshop/pfe-security-workshop/verify/preflight.mjs`, puis vérifiez 0/18 sur `app/` et 18/18 sur `solution/`.
3. Pré-générez le rapport ZAP (Docker ou desktop) — aucun ZAP n'est installé sur cette machine, donc cette étape reste à faire chez vous.
4. Imprimez `02-student-worksheet.md`, `06-glossaire-fr-en.md`, `07-verify-card.md`, `10-rules-of-engagement.md`.

## Ce qui a été vérifié ici

Voir `pfe-security-workshop/pfe-security-workshop/WORKSHOP-TEST-REPORT.md` : 0/18 → 18/18, 7/7 sanity, Semgrep 12 → 0, Gitleaks 4 → 0, sqlmap confirmé, XSS réel confirmé dans Chromium, et restauration complète depuis les zips.

## Pour régénérer les paquets après une modification

```powershell
powershell -ExecutionPolicy Bypass -File pfe-security-workshop\pack.ps1
```

Le dossier `pfe-security-workshop/pfe-security-workshop/` est la copie de travail extraite ; modifiez-la puis relancez `pack.ps1`.
