# Block dump

A small NeoForge mod that starts a server with the pack's mods, writes down every block, and stops. The planner's
catalogue is built from what it writes, so run it again when the pack is updated.

## What it writes

| File | What is in it |
|------|---------------|
| `blocks.jsonl` | One line for each block: id, states, light, shape, and whether a FramedBlocks frame can look like it |
| `run/framed.jsonl` | The solid part of every state of the FramedBlocks pieces that slopes are built with |

## Running it

You need Java 21 and Gradle 8.8 or newer.

1. Copy the pack's `mods` folder to `tools/blockdump/run/mods`, and its `config`, `defaultconfigs` and `kubejs` folders to
   `tools/blockdump/run`.
2. Write `eula=true` in `tools/blockdump/run/eula.txt`, if you accept the [Minecraft EULA](https://aka.ms/MinecraftEULA).
3. In `tools/blockdump`, run `gradle runServer`. It takes a minute or two and ends with `BLOCKDUMP DONE`.
4. Compress the list into the project: `gzip -9 -c blocks.jsonl > ../../data/oneblock-blocks.jsonl.gz`.
5. Go on with the next step under "When the pack is updated" in the project's [README](../../README.md).

If a mod refuses to start on a server, take it out of `run/mods` and run it again; it is a client-only mod without
blocks.

The mods are not part of this project, and `run/` must stay out of the repository.
