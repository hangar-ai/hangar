# Partage un kit

Un kit est un dossier, donc le partager c’est partager un dossier. GitHub ajoute les mises à jour, et la Bibliothèque ajoute des lecteurs.

## Depuis un dossier

**Ajouter depuis un dossier** lie le dossier : Hangar le lit là où il est, et tes modifications comptent tout de suite. C’est comme ça qu’on écrit un kit, et qu’une équipe se sert d’un kit gardé dans un dépôt commun.

Retirer le kit de Hangar laisse le dossier intact.

## Depuis GitHub

Pousse le dossier dans un dépôt et donne son lien.

| Lien | Ce qu’il installe |
| --- | --- |
| `https://github.com/you/my-kit` | La branche par défaut, avec le kit à la racine |
| `https://github.com/you/kits/tree/main/my-kit` | Un dossier de cette branche |
| `https://github.com/you/my-kit/tree/v1.2.0` | Ce tag. Il y reste |

- Seuls les liens `https://github.com` sont pris. Un dépôt privé marche si Git sait déjà le cloner sur cet ordinateur.
- Installer ne lance rien. Les sous-modules et les gros fichiers ne sont pas pris, et il n’y a pas de `npm install` : **commite ce dont ton extension a besoin**, ou regroupe-le dans un seul fichier.
- Augmente `version` dans le manifeste à chaque sortie. Hangar la compare pour proposer la mise à jour, et ne revient jamais à une plus ancienne.

> **Note.** Une nouvelle version d’une extension doit recevoir la confiance à nouveau. N’augmente pas la version pour rien.

## Dans la Bibliothèque

La Bibliothèque est dans **Réglages › Kits › Bibliothèque**, et montre les kits publics d’un catalogue sur GitHub, [hangar-ai/catalog](https://github.com/hangar-ai/catalog). Pour y être, ouvre une pull request qui ajoute une entrée à son `index.json`.

```json
{
  "id": "my-kit",
  "name": "My kit",
  "description": "What it does, in one sentence.",
  "repo": "you/my-kit",
  "tag": "v1.2.0",
  "commit": "cfa58b43a2a466a414985ac9fec447bee02ac2cd",
  "version": "1.2.0",
  "permissionsSummary": "Runs gh to read CI runs, shows a tab.",
  "tags": ["ci", "github"]
}
```

- `id`, `name` et `version` sont ceux du manifeste à ce tag. Le kit est à la racine du dépôt.
- `commit` est l’identifiant complet du commit du tag. Hangar n’installe le tag qu’à ce commit : un tag qui a bougé est refusé.
- `permissionsSummary` est une phrase honnête. La personne voit la vraie liste quand elle active le kit.

Une nouvelle version est une autre pull request, avec les nouveaux `tag`, `commit` et `version`. Ceux qui ont le kit la reçoivent dès que le catalogue la nomme.

Trouve le commit d’un tag :

```sh
git rev-parse 'v1.2.0^{commit}'
```

## Avant de partager

- [ ] Il marche depuis un clone propre, sur un ordinateur qui n’est pas le tien.
- [ ] `description` dit ce qu’il change et lance.
- [ ] Chaque permission sert.
- [ ] Il dit quelque chose d’utile quand il manque un programme, un compte ou un fichier.
- [ ] Il y a une licence et un README, avec une vraie image.
- [ ] `hangar` dans le manifeste nomme la version qu’il lui faut : `">=3.4.11"` pour une extension.
