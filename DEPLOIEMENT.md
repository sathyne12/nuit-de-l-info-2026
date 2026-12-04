# Déploiement en production (Linux)

Ce guide met en ligne **le jeu 3D Desert Oasis, avec la tablette PDA OS intégrée**, sur un serveur Linux avec Docker. Le jeu est servi en HTTP sur le port 80 : on y accède avec `http://IP_DU_SERVEUR/`.

Un seul conteneur tourne : `desert-oasis` (nginx sans droits root). Fichiers concernés :

| Fichier | Contenu |
| --- | --- |
| `docker-compose.yml` (racine) | le conteneur, le port 80, le redémarrage automatique |
| `virtual-os/Dockerfile` | build Node 24 (vérification des types puis build du jeu), puis image nginx finale |
| `virtual-os/docker/nginx.conf` | routes, cache, compression, en-têtes de sécurité, sonde `/healthz` |

Toutes les commandes se lancent depuis la **racine du dépôt**.

---

## 1. Ce qu'il faut avant de commencer

- Un serveur **Ubuntu 22.04 / 24.04** ou **Debian 12**, avec un accès SSH et un utilisateur qui a `sudo`.
- **2 Go de RAM** conseillés, car le jeu est construit sur le serveur. Avec 1 Go, ajoutez du swap (étape 3).
- Environ **3 Go d'espace disque** libre.
- L'**adresse IP publique** du serveur.

## 2. Se connecter et mettre le système à jour

```bash
ssh utilisateur@IP_DU_SERVEUR
```

```bash
sudo apt-get update && sudo apt-get upgrade -y
```

## 3. (Serveur à 1 Go de RAM) Ajouter du swap

À sauter si le serveur a 2 Go ou plus.

```bash
sudo fallocate -l 2G /swapfile && sudo chmod 600 /swapfile && sudo mkswap /swapfile && sudo swapon /swapfile
```

```bash
echo '/swapfile none swap sw 0 0' | sudo tee -a /etc/fstab
```

## 4. Installer Docker

Ces commandes utilisent le dépôt officiel de Docker et sont écrites pour **Ubuntu**. Sur **Debian**, remplacez les deux `ubuntu` par `debian`.

```bash
sudo apt-get install -y ca-certificates curl git
```

```bash
sudo install -m 0755 -d /etc/apt/keyrings && sudo curl -fsSL https://download.docker.com/linux/ubuntu/gpg -o /etc/apt/keyrings/docker.asc && sudo chmod a+r /etc/apt/keyrings/docker.asc
```

```bash
echo "deb [arch=$(dpkg --print-architecture) signed-by=/etc/apt/keyrings/docker.asc] https://download.docker.com/linux/ubuntu $(. /etc/os-release && echo "$VERSION_CODENAME") stable" | sudo tee /etc/apt/sources.list.d/docker.list > /dev/null
```

```bash
sudo apt-get update && sudo apt-get install -y docker-ce docker-ce-cli containerd.io docker-buildx-plugin docker-compose-plugin
```

Pour utiliser Docker sans `sudo`, lancez la commande suivante, puis **déconnectez-vous et reconnectez-vous** en SSH pour qu'elle soit prise en compte :

```bash
sudo usermod -aG docker $USER
```

Vérifier après reconnexion :

```bash
docker run --rm hello-world && docker compose version
```

Docker démarre automatiquement avec le serveur.

## 5. Ouvrir le pare-feu

Avec `ufw` (Ubuntu). **Autorisez SSH avant d'activer le pare-feu**, sinon vous perdez l'accès au serveur.

```bash
sudo ufw allow OpenSSH && sudo ufw allow 80/tcp
```

```bash
sudo ufw enable && sudo ufw status
```

Chez certains hébergeurs (AWS, Scaleway, OVH Public Cloud…), il faut aussi ouvrir le port 80 dans le pare-feu ou le « security group » de leur console.

## 6. Récupérer le projet

```bash
git clone https://github.com/YassiGame/nuit-de-info-2026.git && cd nuit-de-info-2026
```

Si le dépôt est **privé**, GitHub demande un identifiant. Donnez votre nom d'utilisateur GitHub et, comme mot de passe, un *personal access token* avec les droits `repo` en lecture.

## 7. Construire et lancer le jeu

```bash
docker compose up -d --build
```

La première fois, comptez 2 à 5 minutes : téléchargement des images, `npm ci`, vérification des types et build du jeu. Ensuite :

```bash
docker compose ps
```

Le conteneur `desert-oasis` doit être `Up (healthy)`.

**Vérifier depuis le serveur :**

```bash
curl -I http://localhost/healthz
```

Réponse attendue : un code `200`. Ouvrez ensuite **`http://IP_DU_SERVEUR/`** dans un navigateur et cliquez sur **Explorer l'oasis**. **T** ouvre la tablette.

## 8. Mettre à jour le jeu

Sur le serveur, dans `nuit-de-info-2026/` :

```bash
git pull && docker compose up -d --build
```

Le conteneur est remplacé en quelques secondes. Les joueurs reçoivent la nouvelle version au prochain chargement de la page.

Libérer l'espace des anciennes images :

```bash
docker image prune -f
```

Avant de mettre en ligne, lancez les tests sur votre machine (`npm test` à la racine). Le build Docker vérifie les types, mais ne lance pas les tests.

## 9. Commandes utiles

| Action | Commande |
| --- | --- |
| État du conteneur | `docker compose ps` |
| Logs (nginx) | `docker compose logs -f` |
| Redémarrer | `docker compose restart` |
| Arrêter | `docker compose down` |
| Espace disque Docker | `docker system df` |

## 10. Dépannage

| Symptôme | Cause probable | Solution |
| --- | --- | --- |
| La page ne s'ouvre pas depuis un navigateur | port 80 fermé | Vérifiez `sudo ufw status` et le pare-feu de l'hébergeur (étape 5) |
| Le build s'arrête avec `Killed` ou `JavaScript heap out of memory` | pas assez de RAM | Ajoutez du swap (étape 3) |
| `permission denied ... docker.sock` | l'utilisateur n'est pas encore dans le groupe `docker` | Déconnectez-vous et reconnectez-vous en SSH (étape 4) |
| `port is already allocated` sur le port 80 | un autre serveur web (Apache, nginx) tourne déjà sur le serveur | Trouvez-le avec `sudo ss -ltnp 'sport = :80'`, puis arrêtez-le avec `sudo systemctl disable --now apache2` (ou `nginx`) |
| Le menu s'affiche mais le décor 3D ne charge pas | modèle 3D introuvable | `curl -I http://localhost/maps/desert.glb` doit répondre `200` |

## Ce que fait l'image, en détail

- **Build** (`node:24-alpine`) : `npm ci`, puis `npm run game:build`. Ce script vérifie les types (le build échoue en cas d'erreur) puis construit le jeu et sa tablette.
- **Image finale** (`nginxinc/nginx-unprivileged`) : seulement les fichiers du jeu, sans Node ni code source. Elle tourne sous l'utilisateur `nginx`, pas root. Le port 8080 du conteneur est publié sur le port 80 du serveur.
- **Cache :**
  - `assets/` (noms avec hash) : 1 an ;
  - modèle `.glb` : 1 jour, servi en `model/gltf-binary` ;
  - `index.html` : revalidé à chaque visite.
- **En-têtes de sécurité :** `nosniff`, `Referrer-Policy`, `X-Frame-Options`.
- **Sans domaine, pas de HTTPS.** Si vous en prenez un plus tard, il suffira d'ajouter un reverse proxy (par exemple Caddy) devant le conteneur pour obtenir le HTTPS automatiquement.
