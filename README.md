# Breach

![Breach: run a shop, get hacked, patch the hole](og.png)

Learn how websites get hacked, by fixing one. Breach is a free browser game that teaches the [OWASP Top 10:2025](https://owasp.org/Top10/2025/), a well-known list of the ten biggest security risks for web apps.

**Play it: [tycj.dev/breach](https://tycj.dev/breach/)**. No sign-up, nothing to install.

You look after Bean There, a pretend coffee shop. In every lesson you:

1. **Break it.** Watch the attack land.
2. **Patch it.** Pick from a list of fixes. Some are popular ideas that don't work.
3. **Replay it.** The attacker tries again, and you see what still gets through.

There are 14 main lessons, then 5 on your browser's own developer tools (F12). A guide on screen always shows the next step.

## Only for learning

Everything is simulated inside the page: the shop, the server, the attacker and the customers. Nothing is sent to any other site. Never try these tricks on a website you don't own or don't have written permission to test.

Breach isn't affiliated with OWASP.

## How it was made

I'm not a software developer. Breach was built with an AI coding assistant: I set the goals and the design, played it, and sent back what confused me; the AI wrote the code.

It's plain JavaScript, HTML and CSS with no libraries. Poppins and JetBrains Mono load from Google Fonts. Progress is saved in your browser only.

| Path | What it is |
|---|---|
| `src/engine.js` | Runs a lesson: the pretend browser, the replay, the score of what got through |
| `src/levels-*.js` | The 14 main lessons |
| `src/devtools.js` | The 5 developer tools lessons |
| `src/coach.js` | The on-screen guide |
| `build.py` | Joins everything into one file, `index.html` |

## Change it

Edit the files in `src/`, then:

```
python build.py
python -m http.server 8000 --bind 127.0.0.1
```

Open http://localhost:8000. Two of the developer tools lessons need a web server, because browsers block cookies and requests on a double-clicked file.

To play every lesson automatically (needs Node and Chrome):

```
npm install
npm test
```

## Licence

[MIT](LICENSE). More projects and plain-language explainers: [tycj.dev](https://tycj.dev) and [YouTube](https://www.youtube.com/@tycjdev).
