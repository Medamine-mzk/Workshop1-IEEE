# Glossaire bilingue FR → EN (atelier CampusShop)

Les termes techniques restent en anglais dans le code et les commandes. Cette fiche sert à lire l'énoncé et à rédiger la conclusion en français.

| Français | English | Sens simple |
|---|---|---|
| authentification | authentication | prouver qui vous êtes (mot de passe, jeton) |
| autorisation | authorization | décider si vous avez le droit d'accéder à cette ressource |
| contrôle d'accès | access control | vérification des droits côté serveur |
| élévation de privilèges | privilege escalation | devenir admin alors qu'on est utilisateur |
| injection SQL | SQL injection | insérer du code SQL via un champ de saisie |
| requête paramétrée | parameterized query | envoyer les valeurs séparément du code SQL |
| IDOR (objet référencé directement) | Insecure Direct Object Reference | changer un id pour lire les données d'un autre |
| affectation de masse | mass assignment | faire accepter un champ sensible (ex. `role`) par l'API |
| jeton | token | preuve d'identité envoyée avec chaque requête |
| secret | secret | valeur qui ne doit jamais apparaître dans le navigateur ou git |
| clé secrète / clé publique | secret key / public key | — |
| expiration (d'un jeton) | expiry (`exp` claim) | durée de vie limitée du jeton |
| signature | signature | valeur qui prouve que le jeton n'a pas été modifié |
| hachage | hashing | transformer un mot de passe en empreinte irréversible |
| sel | salt | valeur aléatoire ajoutée avant le hachage |
| hachage lent | slow hash | bcrypt / argon2, résistant aux attempts hors ligne |
| traversée de chemin | path traversal | lire un fichier hors du dossier autorisé (`../`) |
| script inter-site | XSS (Cross-Site Scripting) | exécuter du JavaScript dans la page d'un autre |
| XSS réfléchi / stocké | reflected / stored XSS | venir de l'URL / enregistré en base |
| échappement | escaping | afficher le texte au lieu de l'interpréter comme HTML |
| assainissement | sanitization | nettoyer le HTML avec une bibliothèque (DOMPurify) |
| en-tête de sécurité | security header | directives comme CSP, `X-Content-Type-Options` |
| CSP | Content Security Policy | quelles ressources le navigateur peut charger |
| CORS | Cross-Origin Resource Sharing | quels sites peuvent appeler l'API depuis le navigateur |
| configuration défectueuse | security misconfiguration | réglage par défaut dangereux laissé en place |
| point de débogage | debug endpoint | route de développement qui fuit des informations |
| trace d'exécution | stack trace | détails internes d'une erreur |
| dépendance | dependency | bibliothèque tierce utilisée par le projet |
| chaîne d'approvisionnement | supply chain | toutes les dépendances et leur provenance |
| audit des dépendances | dependency audit | `npm audit` |
| analyseur DAST | DAST scanner | teste l'application en fonctionnement (ZAP) |
| analyseur SAST | SAST scanner | lit le code source (Semgrep) |
| faux positif | false positive | l'outil signale un problème qui n'en est pas un |
| preuve | evidence | requête + réponse ou capture d'écran |
| correction | fix | modification qui ferme la faille |
| vérification | verification | rejouer l'attaque pour prouver la correction |
| risque résiduel | residual risk | ce qui reste non testé même à 18/18 |
| projet de fin d'études | PFE (final-year project) | projet de diplôme |
| atelier | workshop | séance pratique animée |
| règles d'engagement | rules of engagement | ce qui est autorisé à tester — et quoi non |
| localhost | localhost | votre propre machine uniquement (`127.0.0.1`) |
