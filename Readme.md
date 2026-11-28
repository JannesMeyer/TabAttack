# TabAttack browser extension

## Installation

Get the extension here:

- [Firefox](https://addons.mozilla.org/firefox/addon/tabattack/)
- [Chrome](https://chrome.google.com/webstore/detail/tabattack/ginflokhdahakklidfjlogllkkhokidj)

## Building

Install the dependencies:

```sh
vp install
```

Rebuild the extension in `dist` as you edit:

```sh
vpr start
```

Build for Firefox:

```sh
vpr build:firefox
```

## Debugging with React DevTools

Install:

```sh
npm install -g electron react-devtools
```

Launch React DevTools:

```sh
electron $(npm root -g)/react-devtools/app
```

Insert the script tag on the page you want to debug:

```html
<script src="http://localhost:8097"></script>
```

Temporarily allow connections (`content_security_policy` in manifest.json).

Rebuild the manifest with the appropriate `vpr build:` command.

## Firefox keyboard shortcuts

To override builtin Firefox shortcuts such as ⌘S or ⌘P you have to clear them in `about:keyboard` first.

## Acknowledgments

Icon shape based on [Diamond by Catia Marsh Mallow from the Noun Project](https://thenounproject.com/term/star/28082/)

## License

[AGPL v3](https://spdx.org/licenses/AGPL-3.0-only.html)
