# Onglets natifs

Un onglet natif est du Rust compilé en WebAssembly. Il décrit sa page, et Hangar la dessine avec ses propres widgets, dans le thème de la personne. Aucun navigateur ne tourne pour lui.

Choisis-le pour un onglet qui s’ouvre tout de suite et ressemble à Hangar sans aucun CSS. Les permissions, les paramètres, les méthodes et les limites sont ceux d’un [onglet HTML](https://hangarai.dev/docs/fr/guides/tabs.md). Il s’ouvre dans Hangar V4 et dans la fenêtre classique, v3.

## Un premier onglet natif

Ce kit liste les agents du projet et demande à l’un où il en est. C’est un dossier avec un manifeste, une crate et le module que tu en tires.

`hangar-kit.json`

```json
{
  "schema": 2,
  "id": "team-native",
  "name": "Team",
  "description": "Who works on this project, and a button to ask how it goes.",
  "version": "1.0.0",
  "hangar": ">=2.0.0",
  "tabs": [
    {
      "id": "team",
      "title": "Team",
      "entry": "team.wasm",
      "permissions": ["panes.read", "panes.send"]
    }
  ]
}
```

Une `entry` qui finit par `.wasm` demande `"schema": 2` ou plus. Cette version du SDK demande Hangar 2.0.0 ou plus : dis-le dans `hangar`.

`tab/Cargo.toml`

```toml
[package]
name = "team-native-tab"
version = "1.0.0"
edition = "2024"

[lib]
crate-type = ["cdylib", "rlib"]

[dependencies]
hangar-kit-sdk = { git = "https://github.com/hangar-ai/kit-sdk", tag = "v1.0.0" }

[dev-dependencies]
serde_json = "1"
```

Le SDK est ouvert, sous licence MIT : [hangar-ai/kit-sdk](https://github.com/hangar-ai/kit-sdk), avec un onglet plus long en exemple : un formulaire, une table, une note gardée sur le disque, deux langues.

Le `cdylib` est le module que Hangar lance. Le `rlib` sert à `cargo test`.

`tab/src/lib.rs`

```rust
use hangar_kit_sdk::{Handler, prelude::*, ui::ListItem};

pub struct Team {
    panes: Option<Result<Vec<api::Pane>, KitError>>,
}

#[derive(Clone)]
pub enum Message {
    Read,
    Panes(Result<Vec<api::Pane>, KitError>),
    Ask(String),
    Asked(Result<api::Queued, KitError>),
}

impl Kit for Team {
    type Message = Message;

    fn init(_start: &Start, cx: &mut Context<Message>) -> Self {
        cx.call(api::PanesList {}, Message::Panes);
        Team { panes: None }
    }

    fn update(&mut self, message: Message, cx: &mut Context<Message>) {
        match message {
            Message::Read => cx.call(api::PanesList {}, Message::Panes),
            Message::Panes(answer) => self.panes = Some(answer),
            Message::Ask(pane) => {
                let text = "In one sentence: where are you at?".to_owned();
                cx.call(api::PanesSend { pane, text }, Message::Asked);
            }
            Message::Asked(Ok(sent)) => cx.toast(Notice::Success, format!("Asked {}", sent.pane)),
            Message::Asked(Err(error)) => cx.toast(Notice::Error, error.message),
        }
    }

    fn view(&self) -> Element<Message> {
        let team: Element<Message> = match &self.panes {
            None => loading("Reading the team…").into(),
            Some(Err(error)) if error.is(KitError::DENIED) => {
                denied("This tab may not list the panes").into()
            }
            Some(Err(error)) => failed(error.message.clone()).into(),
            Some(Ok(panes)) => {
                list(panes.iter().filter(|pane| pane.agent != "shell").map(agent)).into()
            }
        };
        page![header("Team"), team].into()
    }

    fn subscriptions(&self) -> Subscriptions<Message> {
        Subscriptions::none().panes_changed(Message::Read)
    }
}

fn agent(pane: &api::Pane) -> ListItem<Handler<Message>> {
    let ask = pane.can_send.then(|| Message::Ask(pane.name.clone()));
    item(pane.name.clone())
        .sub(pane.state.clone().unwrap_or_default())
        .action(button("How is it going?").small().on_press_maybe(ask))
}

export_kit!(Team);

#[cfg(test)]
mod tests {
    use hangar_kit_sdk::testing::{self, Harness, StartExt};
    use serde_json::json;

    use super::*;

    #[test]
    fn it_asks_an_agent() {
        let mut tab = Harness::<Team>::new(testing::start().grant(["panes.read", "panes.send"]));
        tab.reply_to(
            "panes.list",
            Ok(json!([
                { "name": "Ada", "agent": "claude", "role": null, "state": "idle", "canSend": true }
            ])),
        );
        assert!(tab.shows("Ada"));
        tab.press("How is it going?");
        let sent = tab.reply_to("panes.send", Ok(json!({ "queued": true, "pane": "Ada" })));
        assert_eq!(sent.params["pane"], "Ada");
        assert!(tab.methods().contains(&"ui.toast"));
    }
}
```

Compile-le, et mets le module là où le manifeste le dit :

```sh
rustup target add wasm32-unknown-unknown
cd tab
cargo build --release --target wasm32-unknown-unknown
cp target/wasm32-unknown-unknown/release/team_native_tab.wasm ../team.wasm
```

Ouvre ensuite **Réglages › Kits**, ajoute le dossier et active le kit. La façon d’ouvrir l’onglet dépend de la version :

- Dans v3, la personne l’ouvre depuis le menu **Kits** du projet ou avec **Ouvrir l’onglet de kit Team** dans la palette. Après chaque compilation, recharge l’onglet depuis sa barre.
- Dans Hangar V4, depuis Hangar 3.4.14, la personne l’ouvre depuis le bouton **Kits** de la barre de titre, depuis la carte du kit dans **Réglages › Kits**, ou avec **Ouvrir l’onglet de kit Team** dans la palette. Dans une version plus ancienne, demande « l’onglet Team » à ton agent. Après chaque compilation, ferme l’onglet et rouvre-le.
- Dans les deux, un agent l’ouvre avec `kit_tab_open`, ou un [hook](https://hangarai.dev/docs/fr/guides/agents.md#open-a-tab-from-a-hook) le fait. Dans V4, une [extension](https://hangarai.dev/docs/fr/reference/operations.md) le peut aussi, depuis Hangar 3.4.14.

> **Attention.** Compile pour `wasm32-unknown-unknown`, sans `wasm-bindgen`. Hangar refuse un module fait pour WASI ou pour un navigateur.

Hangar ne compile jamais un kit. Mets le `.wasm` dans le dépôt avec lui, et `Cargo.lock`.

- Un module plus petit s’ouvre plus vite. Dans `[profile.release]`, mets `opt-level = "s"`, `lto = true` et `strip = true`.
- Un module garde les chemins des fichiers d’où viennent ses messages de panique, et ton nom d’utilisateur peut y être. Avant de publier, compile-le avec `scripts/build-native.sh` du [modèle de kit](https://github.com/hangar-ai/kit-template), qui les enlève.

## Comment il tourne

1. `init` fait l’état de l’onglet, et ses premiers appels.
2. `view` dessine toute la page depuis cet état. Hangar la redemande après chaque mise à jour.
3. `update` répond à un message : un bouton, la réponse d’un appel, un minuteur, un événement.
4. `subscriptions` dit tout ce que l’onglet veut entendre, après chaque mise à jour. Ce qu’il n’y met plus s’arrête.

Un appel n’attend jamais. `cx.call` part quand `update` rend la main, et sa réponse revient plus tard, dans un message à toi. Une commande de deux minutes ne bloque donc rien.

Un champ montre la valeur que tu lui donnes : garde ce que `on_input` te dit, et rends-le dans `view`.

L’état disparaît avec l’onglet. Garde ce qui doit durer avec [`api::DataWrite`](https://hangarai.dev/docs/fr/reference/rust-sdk.md#calls).

## Teste-le sans Hangar

`Harness` lance l’onglet sur ton ordinateur, sans WebAssembly. Tu appuies sur ses boutons et tu réponds à ses appels. Le test à la fin du fichier ci-dessus le fait :

```sh
cd tab
cargo test
```

## Garde une page HTML à côté

Un onglet peut avoir les deux. Hangar lance le module, et ne montre la page que si le module ne peut pas être chargé.

```json
{
  "id": "team",
  "title": "Team",
  "entry": "team.html",
  "native": "team.wasm",
  "permissions": ["panes.read", "panes.send"]
}
```

`native` à côté d’une `entry` HTML marche avec tous les schémas.

## Quand il s’arrête

Hangar montre pourquoi à la place de l’onglet, avec les dernières lignes de son journal et un bouton **Le relancer**. Il ne le relance jamais tout seul.

- **Il n’a pas pu démarrer** : ce n’est pas du WebAssembly, il dépasse 64 Mo, ou il demande quelque chose que Hangar ne donne pas.
- **Il a pris trop de temps** : plus d’une seconde dans `init`, ou de 250 ms dans `update` ou `view`.
- **Il a pris trop de mémoire** : plus de 128 Mo.
- **Il a paniqué** : le message et sa ligne sont montrés.

Un appel refusé n’est rien de tout cela. C’est une réponse, `Err(KitError)` : dessine-la.

## Ensuite

- [SDK Rust](https://hangarai.dev/docs/fr/reference/rust-sdk.md) : chaque fonction, abonnement et aide de test.
- [Widgets](https://hangarai.dev/docs/fr/reference/widgets.md) : l’allure de chacun, et ses champs.
