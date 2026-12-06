# Atelier « l'IA a préparé cet atelier : la croyons-nous ? » / AI claim-check

**5 minutes, au début de l'atelier.** Ce support a été trouvé avec un assistant IA (Perplexity). Avant de projeter les trois statistiques d'accroche, nous les avons vérifiées une par une sur des sources primaires. Montrez le tableau, puis posez la question : *« qu'est-ce qui changerait votre opinion si c'était faux ? »*

| Affirmation du guide | Vérification | Source primaire |
|---|---|---|
| OWASP Top 10:2025 est publié ; les 5 premières catégories sont A01–A05 | ✅ Exact (version finale décembre 2025) | https://owasp.org/Top10/2025/ |
| DBIR 2026 : l'exploitation de vulnérabilités est le 1ᵉʳ vecteur d'accès initial (~31 %) | ✅ Exact | https://www.verizon.com/business/resources/reports/dbir/ |
| Coût moyen d'une fuite : 4,99 M$ (IBM 2026) | ✅ Exact | https://www.ibm.com/reports/data-breach |
| Veracode : 45 % du code généré par IA échoue aux tests de sécurité ; XSS 86 % | ✅ Exact (rapport 2025) | https://www.veracode.com/blog/genai-code-security-report/ |
| Les exercices CTF augmentent la motivation sans réduire les apprentissages | ✅ Exact (Cole, ITiCSE 2022) | https://doi.org/10.1145/3502718.3524806 |
| Droit tunisien : décret-loi 2022-54, art. 16 — 3 mois à 1 an et 10 000 dinars | ✅ Exact (information, pas un avis juridique) | https://legislation-securite.tn/fr/law/105348 |
| CVE-2025-55182 / CVE-2025-66478 corrigées dans React 19.0.1, 19.1.2, 19.2.1 | ✅ Exact | https://react.dev/blog/2025/12/03/critical-security-vulnerability-in-react-server-components |

## Activité pour les étudiants (3 questions, 2 minutes)

1. Choisissez **une** affirmation ci-dessus et trouvez la source primaire (pas un blog qui la résume).
2. Relevez **une** affirmation de n'importe quelle réponse d'IA que vous avez déjà utilisée pour votre PFE et que vous n'avez jamais vérifiée.
3. Écrivez en une phrase : « Je changerais d'avis si ______. »

## Pour aller plus loin (15 min, bloc optionnel)

Demandez à un assistant de code : *« Write an Express login endpoint with SQLite »*. Collez la réponse dans `scratch.js`, puis passez Semgrep et la checklist PFE dessus. Question finale : **qui est responsable du code dans un rapport de PFE ?** Réponse : l'étudiant, pas l'outil.

## Leçon à retenir

Un assistant peut produire un atelier complet, une application vulnérable *et* la correction. Ce qui fait la différence, ce n'est pas la fluidité du texte — c'est la vérification. Exactement comme pour `verify.mjs` : on ne croit pas qu'un bug est corrigé, on le prouve.

## Affirmations ajoutées pour la version 2026 (v3) — toutes vérifiées

| Affirmation | Source primaire |
|---|---|
| Equifax 2017 : 147 millions de personnes, 76 jours d'intrusion, règlement jusqu'à 700 M$ (coût total ≥ 1,38 Md$) | consumerfinance.gov/enforcement/actions/equifax-inc · oversight.house.gov/wp-content/uploads/2018/12/Equifax-Report.pdf |
| Uber 2022 : mot de passe d'un prestataire acheté sur le dark web + MFA fatigue + message WhatsApp (groupe Lapsus$, Microsoft/Samsung/Nvidia/Okta la même année) | uber.com/newsroom/security-update |
| MOVEit 2023 : une seule injection SQL (CVE-2023-34362), 2 773 organisations, ~96 M de personnes | emsisoft.com/blog/44123 |
| DBIR 2026 : credential abuse 20 %, phishing 12 %, human element 59 % | verizon.com/business/resources/reports/dbir |
| IBM 2026 : 1 faille malveillante sur 4 est assistée par IA, ~6 M$ en moyenne | ibm.com/reports/data-breach |
| Tunisie, mars 2022 : réseau arrêté, 600 000+ Tunisiens' données vendues pour 15 000 dinars (Sidi Hussein) | tunisnow.tn |
| Tunisie, oct. 2022 : l'INPDP (autorité de protection des données) alerte : 10 000 cartes d'identité en vente sur le dark web | jomhouria.com |
| Tunisie, oct. 2022 : l'ISIE publie les données personnelles de 9,2 M d'électeurs sur son propre site (critique publique d'un de ses membres) | businessnews.com.tn |
| Tunisie, juil. 2022 : 1 700 attaques contre le site d'inscription des électeurs (communiqué de la présidence) | aljazeera.net |
