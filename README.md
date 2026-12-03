# SHOWTIME AWARDS

Projet Next.js + Supabase pour les inscriptions, l'approbation manuelle, les votes et les révélations contrôlées.

## Important
Ce ZIP est un projet de départ complet côté interface et base de données, mais il faut le connecter à TON projet Supabase et vérifier le déploiement. Il n'est pas encore un site public opérationnel. Aucune clé privée ni aucun mot de passe administrateur n'est inclus.

## 1. Supabase
1. Ouvre le projet Supabase déjà créé.
2. Va dans **SQL Editor** > **New query**.
3. Copie tout `supabase/schema.sql`, exécute-le une seule fois.
4. Dans **Authentication > Users**, crée ton compte administrateur via le formulaire d'inscription du site et confirme ton e-mail.
5. Dans **Table Editor > profiles**, copie l'identifiant UUID de ton compte.
6. Dans **SQL Editor**, exécute cette commande en remplaçant UUID par ton identifiant :
   `insert into public.admin_users(user_id) values ('UUID');`
   Ne partage pas cet UUID ni aucune clé dans un chat public.

## 2. Variables Vercel
Dans **Project > Settings > Environment Variables**, ajoute :
- `NEXT_PUBLIC_SUPABASE_URL` = Project URL dans Supabase
- `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` = Publishable key dans Supabase

Si tu as une ancienne variable `NEXT_PUBLIC_SUPABASE_ANON_KEY`, elle n'est pas utilisée par ce projet. Ajoute le nom exact ci-dessus. Ne mets jamais une `service_role` ou une clé secrète dans une variable `NEXT_PUBLIC_`.

## 3. Déploiement
Importe le contenu de ce dossier dans ton dépôt GitHub `showtime-awards` en conservant l'arborescence, puis dans Vercel lance un nouveau déploiement.

## Fonctionnalités incluses
- Inscription par e-mail et mot de passe, profil créé en attente via trigger Supabase.
- Connexion et déconnexion.
- Validation/refus des inscriptions par l'administrateur.
- Les catégories et membres approuvés sont visibles après connexion.
- Un vote par catégorie, pas de vote pour soi-même.
- Les votes ne sont visibles que par le votant et l'administrateur.
- L'administrateur peut consulter les décomptes, choisir le gagnant et publier la révélation.
- Les gagnants ne sont visibles aux participants qu'après révélation.
- L'administrateur définit l'horaire et contrôle manuellement l'ouverture.

## Limites à terminer avant utilisation réelle
- La photo de profil n'est pas encore téléversée dans Storage; le champ photo est prévu mais non intégré à l'interface.
- Les notifications de révélation sont affichées lors du rafraîchissement/chargement de la page; un canal temps réel et une animation plus poussée peuvent être ajoutés ensuite.
- Les options de suppression/rectification des comptes et la modération détaillée sont à définir.
- Il faut tester avec plusieurs comptes avant d'ouvrir les votes.
