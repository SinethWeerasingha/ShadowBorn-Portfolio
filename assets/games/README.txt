SHADOWBORN — games
The Game Studio (Module 07) currently embeds the hosted builds on GitHub Pages (see GAMES in
assets/js/modules/game-studio.js). To host a build inside this site instead, copy its exported web build into
assets/games/<game-slug>/ (an index.html at the top of that folder) and set that game's playUrl to
../assets/games/<game-slug>/index.html (the leading ../ is needed because the page lives in modules/). Folders prepared: grid-fall, last-signal, iron-front.
