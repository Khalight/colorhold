# Colorhold

A free real-time strategy game in your browser. Mine gold, train an army, build towers and walls,
and play against friends or bots online. You don't need to download anything, and it works on phones and PCs.

## ▶ Play it

**https://play.colorhold.workers.dev**

To play with friends, choose **Host a game** and send them the address and the 4-letter room code.

## 🧪 Looking for testers

I'm sharing this so people can **play it and tell me what they think**, not to change the code.

- Found a bug, or something feels off? Open an [issue](../../issues) and say what happened,
  what you expected, and which device and browser you used. A screenshot helps.
- Ideas and balance feedback are welcome in issues too.
- I'm not taking pull requests. Please report problems instead of sending code changes.

## How it was made

This was a **vibe coding project**. I described what I wanted and
[Claude](https://claude.com/claude-code), Anthropic's AI, wrote the code. I didn't write it by hand.

What it uses:

- **Plain HTML, CSS and JavaScript** for the whole game (`public/index.html`, `public/config.js`)
- **Cloudflare Workers** to host the page and run online matches (`src/worker.js`)
- **Cloudflare Durable Objects** to keep the online rooms (lobbies) running
- **Wrangler**, Cloudflare's tool for uploading the game

## License

© All rights reserved. You may read the code and play the game, but you may not copy, change or
reuse the code without permission. See [LICENSE](LICENSE).
