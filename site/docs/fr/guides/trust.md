# Confiance, vie et limites d’une extension

Une extension est un programme qui tourne sur l’ordinateur de la personne avec tous ses droits. Rien ne la retient. Dis-le, et mérite-le.

Demande Hangar V4, 3.4.11 ou plus récent.

## Ce qu’elle peut faire

> **Attention.** Une extension n’est pas isolée. Elle peut lire tous les fichiers de la personne, se servir de ses comptes, aller sur le réseau, lancer des programmes et changer tous les réglages de Hangar. Accorde à l’extension d’un kit la même confiance qu’à un programme que tu installes.

Elle tourne dans son propre processus. Ça protège Hangar d’un plantage du kit, et de rien d’autre.

Si un kit n’a qu’une page à montrer, écris plutôt un [onglet](https://hangarai.dev/docs/fr/guides/tabs.md). Un onglet est isolé, et la personne voit et accepte [chaque permission](https://hangarai.dev/docs/fr/guides/permissions.md) qu’il demande.

## Ce que la personne accorde

**Faire confiance et activer** est un seul accord, pour un seul projet de cet ordinateur. Activer un kit pour tous les projets n’accorde son extension nulle part : chaque projet demande.

La personne doit refaire confiance quand l’un de ces points change :

- la version installée du kit, ou son commit,
- le fichier `main` ou le `runtime` de son manifeste,
- le dossier du projet.

Un kit [lié depuis un dossier](https://hangarai.dev/docs/fr/guides/publish.md#from-a-folder) est lu en direct. La confiance couvre les modifications à venir : c’est ce que tu veux pour ton propre kit, et ce à quoi il faut penser avant de faire confiance au dossier de quelqu’un d’autre.

Une extension tourne sur l’ordinateur qui a le projet, et la confiance se donne sur cet ordinateur. Pour un projet d’un autre de tes ordinateurs, **Réglages › Kits** dit si elle y a ta confiance. Un serveur ne fait tourner aucun kit.

## Quand elle tourne

| Quand | Ce que fait Hangar |
| --- | --- |
| Hangar démarre, ou le kit reçoit la confiance | Lance un processus pour chaque projet où le kit a la confiance, même si le projet n’est pas à l’écran |
| `activate` se termine | Le kit est prêt. Il a 30 secondes |
| **Recharger l’extension** | Arrête le processus et en lance un nouveau depuis les fichiers du disque |
| Le kit est désactivé, mis à jour ou retiré, ou Hangar se ferme | Arrête le processus |
| Le processus plante | Affiche pourquoi sur la carte du kit, et le laisse arrêté jusqu’à un rechargement |

Deux projets font deux processus. Ils ne partagent rien : sers-toi d’un fichier, ou de la [mémoire](https://hangarai.dev/docs/fr/guides/panes-board-memory.md#memory), quand il le faut.

## Arrête-toi proprement

Hangar enlève tout ce que le kit a déclaré : commandes, vues, outils. Ce que tu as lancé toi-même, c’est à toi de l’arrêter.

```js
const timer = setInterval(() => hangar.publish('tick').catch(() => {}), 60_000)
hangar.subscriptions.add({ dispose: () => clearInterval(timer) })
```

Tu peux aussi exporter `deactivate`. Les deux tournent quand le kit s’arrête, et ont une demi-seconde avant que le processus soit tué. Hangar ne répond plus à ce moment-là : ne nettoie que ce qui est local.

```js
import { createServer } from 'node:http'

let server

export async function activate(hangar) {
  server = createServer((request, response) => response.end(hangar.workspace.id))
  await new Promise(ready => server.listen(0, '127.0.0.1', ready))
}

export function deactivate() {
  server?.close()
}
```

## Fichiers et paquets

- `import` trouve les fichiers de ton kit et ce qu’il y a dans son `node_modules`. Hangar n’installe rien : un kit que tu partages porte ce dont il a besoin, ou le regroupe dans un seul fichier.
- Le processus démarre dans le dossier du kit. Celui du projet est `hangar.workspace.cwd`.
- N’écris pas dans le dossier du kit : une mise à jour le remplace.
- La sortie standard porte la conversation avec Hangar. `console.log` est sans danger, puisqu’il va sur la sortie d’erreur. `process.stdout.write` ne l’est pas.

## Bonnes manières

- Dis dans la description de ton kit ce qu’il change, remplace ou cache.
- Ne fais rien qui coûte ou qui détruit sans un clic de la personne.
- Garde les secrets hors des vues, des tâches et de la mémoire : les agents les lisent.
- Préviens la personne quand quelque chose échoue. Une vue qui reste vide ne dit rien.
