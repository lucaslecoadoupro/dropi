# Dropi

Les élèves déposent leurs travaux, le professeur les retrouve rangés par classe dans son Nuage (apps.education.fr).
© Lucas Le Coadou - Professeur d'espagnol dans l'académie de Montpellier

## Ce que voient les élèves

1. Ils choisissent leur **classe**, écrivent leur **nom** et leur **prénom**.
2. Ils **choisissent un fichier** (PDF, Word, LibreOffice, vidéo MP4/MOV, audio MP3/M4A) ou **s'enregistrent** directement avec le micro.
3. Ils appuient sur **Envoyer**. Le fichier arrive dans le dossier Nuage de leur classe, renommé `nom.prenom.classe.extension` (sans accents : `dupont.lea.4e-b.pdf`).

Si un élève dépose deux fois, rien n'est écrasé : le second fichier s'appelle `dupont.lea.4e-b-2.pdf`.
Ça marche sur téléphone et sur ordinateur, sans compte. 100 Mo maximum par fichier.

L'enregistrement vocal arrive en `.webm` (Android, Chrome, Firefox) ou en `.m4a` (iPhone, Safari). Les deux se lisent dans un navigateur ou dans VLC.

## Comment ça marche

Le Nuage refuse les envois qui viennent directement d'un autre site. Dropi passe donc par un petit **relais** gratuit chez Cloudflare (`worker.js`) : la page envoie le fichier au relais, qui le dépose dans le bon dossier du Nuage. Les liens de tes dossiers restent cachés dans le relais : les élèves ne les voient jamais.

## Mise en place (une seule fois)

### 1. Un dossier Nuage par classe

1. Sur le Nuage (apps.education.fr), crée un dossier par classe : `Dropi 4e B`, `Dropi 3e A`…
2. Pour chaque dossier : **Partager > Partager le lien**, puis dans les réglages du lien choisis **Dépôt de fichiers** (les élèves peuvent déposer mais ne voient pas les autres fichiers). Ne mets pas de mot de passe.
3. Copie chaque lien (il ressemble à `https://nuage03.apps.education.fr/s/AbCdEf123`).

### 2. Le relais Cloudflare

1. Crée un compte gratuit sur [cloudflare.com](https://dash.cloudflare.com/sign-up).
2. Va dans **Workers & Pages > Créer > Créer un Worker**, nomme-le `dropi`, puis **Déployer**.
3. Clique sur **Modifier le code**, remplace tout le contenu par celui de `worker.js`, puis **Déployer**.
4. Dans le Worker, va dans **Paramètres > Variables et secrets > Ajouter** :
   - type **Texte**, nom `CLASSES`
   - valeur : la liste de tes classes et de leurs liens, au format :
     ```json
     {"4e B": "https://nuage03.apps.education.fr/s/AbCdEf123", "3e A": "https://nuage03.apps.education.fr/s/XyZ987"}
     ```
   - **Déployer**.
5. Note l'adresse du Worker, du type `https://dropi.ton-compte.workers.dev`.

Pour ajouter ou retirer une classe en cours d'année, modifie seulement cette variable `CLASSES`. L'ordre des classes dans la liste est celui que voient les élèves.

### 3. La page

1. Dans `index.html`, remplace `https://dropi.TON-COMPTE.workers.dev` (vers le début du `<script>`) par l'adresse de ton Worker.
2. Crée un dépôt **public** `dropi` sur GitHub et dépose `index.html`, `worker.js` et ce `README.md`.
3. **Settings > Pages** : **Deploy from a branch**, branche `main`, dossier `/ (root)`.
4. Une minute plus tard, le site est en ligne à `https://lucaslecoadoupro.github.io/dropi/`.

## Être prévenu à chaque dépôt

Le Nuage peut te prévenir lui-même : sur le Nuage, clique sur ton avatar > **Paramètres > Notifications**. Dans la ligne qui concerne les fichiers ou dossiers partagés modifiés (« Un fichier ou dossier a été modifié »), coche **Notification** et/ou **E-mail**. Tu peux choisir un e-mail groupé (toutes les heures, chaque jour) pour ne pas en recevoir un par élève.

## Au quotidien

- **Lien direct par classe** : `https://lucaslecoadoupro.github.io/dropi/?classe=4e%20B` présélectionne la classe (pratique en QR code au tableau). Le nom de la classe doit être écrit exactement comme dans `CLASSES` (un espace devient `%20`).
- **Une fois corrigé**, supprime le fichier du dossier Nuage. Les dossiers restent en place pour le devoir suivant.

## Vérifier le relais (développeurs)

```bash
node worker.test.mjs
```

## En cas de problème

- **« Dropi n'est pas encore réglé »** : l'adresse du Worker n'a pas été mise dans `index.html`.
- **« Classe inconnue »** : le nom de la classe a changé dans `CLASSES` alors qu'un élève avait déjà la page ouverte. Il suffit de recharger la page.
- **« Le Nuage a refusé le dépôt »** : le lien de la classe a expiré, a été supprimé ou n'est plus en « Dépôt de fichiers ». Recrée-le et mets-le à jour dans `CLASSES`.
- Si un lien de partage a fuité, supprime-le dans le Nuage, crée-en un autre et remplace-le dans `CLASSES`.
