# Native tabs

A native tab is Rust compiled to WebAssembly. It describes its page, and Hangar draws it with its own widgets, in the person’s theme. No browser runs for it.

Choose it for a tab that opens at once and looks like Hangar without any CSS. Permissions, params, methods and limits are those of an [HTML tab](https://hangarai.dev/docs/guides/tabs.md). It opens in Hangar V4 and in the classic window, v3.

## A first native tab

This kit lists the agents of the project and asks one where it is at. It is a folder with a manifest, a crate and the module you build from it.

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

An `entry` that ends in `.wasm` needs `"schema": 2` or more. This version of the SDK needs Hangar 2.0.0 or later: say so in `hangar`.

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

The SDK is open source, under the MIT licence: [hangar-ai/kit-sdk](https://github.com/hangar-ai/kit-sdk), with a longer tab as an example: a form, a table, a note kept on disk, two languages.

The `cdylib` is the module Hangar runs. The `rlib` is for `cargo test`.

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

Build it, and put the module where the manifest says:

```sh
rustup target add wasm32-unknown-unknown
cd tab
cargo build --release --target wasm32-unknown-unknown
cp target/wasm32-unknown-unknown/release/team_native_tab.wasm ../team.wasm
```

Then open **Settings › Kits**, add the folder and enable the kit. How the tab opens depends on the version:

- In v3, the person opens it from the **Kits** menu of the project or with **Open the kit tab Team** in the palette. After each build, reload the tab from its bar.
- In Hangar V4, from Hangar 3.4.14, the person opens it from the **Kits** button of the title bar, from the kit’s card in **Settings › Kits**, or with **Open the kit tab Team** in the palette. In an earlier version, ask your agent for “the Team tab”. After each build, close the tab and open it again.
- In both, an agent opens it with `kit_tab_open`, or a [hook](https://hangarai.dev/docs/guides/agents.md#open-a-tab-from-a-hook) does. In V4, an [extension](https://hangarai.dev/docs/reference/operations.md) can too, from Hangar 3.4.14.

> **Warning.** Build for `wasm32-unknown-unknown`, without `wasm-bindgen`. Hangar refuses a module made for WASI or for a browser.

Hangar never builds a kit. Commit the `.wasm` with it, and `Cargo.lock`.

- A smaller module opens sooner. In `[profile.release]`, set `opt-level = "s"`, `lto = true` and `strip = true`.
- A module keeps the paths of the files its panic messages come from, and your user name can be in them. Before you publish, build it with `scripts/build-native.sh` of the [kit template](https://github.com/hangar-ai/kit-template), which takes them out.

## How it runs

1. `init` makes the state of the tab, and its first calls.
2. `view` draws the whole page from that state. It is asked again after every update.
3. `update` answers one message: a button, the answer to a call, a timer, an event.
4. `subscriptions` says what the tab wants to hear, all of it, after every update. What it leaves out stops.

A call never waits. `cx.call` leaves when `update` returns, and its answer comes back later as a message of yours. So a command that takes two minutes blocks nothing.

A field always shows the value you give it: keep what `on_input` tells you, and give it back in `view`. Otherwise what the person types is erased.

The state goes away with the tab. Keep what has to last with [`api::DataWrite`](https://hangarai.dev/docs/reference/rust-sdk.md#calls).

## Test it without Hangar

`Harness` runs the tab on your computer, with no WebAssembly. You press its buttons and answer its calls. The test at the end of the file above does it:

```sh
cd tab
cargo test
```

## Keep an HTML page beside it

A tab can have both. Hangar runs the module, and shows the page only when the module cannot be loaded.

```json
{
  "id": "team",
  "title": "Team",
  "entry": "team.html",
  "native": "team.wasm",
  "permissions": ["panes.read", "panes.send"]
}
```

`native` beside an HTML `entry` works with every schema.

## When it stops

Hangar shows why in place of the tab, with the last lines it logged and a **Start it again** button. It never starts it again by itself.

- **It could not start**: it is not WebAssembly, it is over 64 MB, or it asks for something Hangar does not give.
- **It took too long**: more than 1 second in `init`, or 250 ms in `update` or `view`.
- **It took too much memory**: more than 128 MB.
- **It panicked**: the message and its line are shown.

A refused call is none of these. It is an answer, `Err(KitError)`: draw it.

## Next

- [Rust SDK](https://hangarai.dev/docs/reference/rust-sdk.md): every function, subscription and test helper.
- [Widgets](https://hangarai.dev/docs/reference/widgets.md): what each one looks like, and its fields.
