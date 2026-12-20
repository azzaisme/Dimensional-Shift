# Shape Up • Dimensional Shift

An arcade shooter built with WebGL 2 and Web Audio. Shoot a vertex, recall it through enemies, and jump between dimensions as your shape changes.

[Controls, campaign and local development](game/README.md) · [Playtest results](Playtest.md)

## Deployment

Every push to main builds the game and sends only dist/index.html to itch.io. The workflow also supports manual runs on main. It verifies the completed channel version using the commit ID.

Set ITCH_KEY (or BUTLER_API_KEY) in GitHub Actions secrets and ITCH_URL (or ITCH_TARGET) to an itch.io game URL or owner/game:channel. The channel defaults to html5. On itch.io, use an HTML game project with the uploaded build enabled for browser play. Project visibility is managed separately in itch.io.
