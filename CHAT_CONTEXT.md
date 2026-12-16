# Chat context: Geoker

## Project
- **Name:** Geoker (formerly Atlas Run)
- **Live site:** https://geoker.vercel.app
- **GitHub repo:** https://github.com/AdrianK2013/geoker
- Static site: `index.html`, `game.js`, `data.js`, `map.js`, `flags.png` (no build step). `build/` holds the scripts that generate `data.js` and `map.js`.

## Rules and decisions
- Geography roguelike card game, as close to Balatro as possible. Country cards, land borders as combos, treaties, visas.
- Every territory in existence should be a card. More visas wanted.
- Multiplayer: 2 to 5 players, the host creates a room with a code. Player names must always be filtered so inappropriate names never get through.
- Friend challenges are shared as a code, not a link.
- The user plans to sell the game (starting a company with friends). The user will add the Stripe paywall themselves; Claude does not.
- Ask before making any changes to the project.
- This file is saved automatically on every message. It holds the visible chat word for word, so it can be pasted into a new chat if a chat is lost.

## Status
- Live on geoker.vercel.app from the AdrianK2013/geoker repo. Last deployed commit before this chat: "Menus close with a corner X" (Dec 14, 2026).
- Dec 15, 2026: passport icon (booklet with a globe) added to the main-menu Passport button and the in-run Settings Passport button. Prepared locally and checked in a browser (no errors). **Not pushed yet**: waiting for the user's OK.

## Next steps
- Push the passport icon change once the user approves.
- Ask: should the Geoker artifact (claude.ai) also get the icon? It has not been changed.
- Still on the wish list: every territory as a card, more visas, multiplayer rooms with codes, friend challenges as codes.

## Recent conversation

**User:** do you still remember our chat

**Claude:** Not the word-for-word conversation. Each chat starts fresh, but I keep notes between chats, and I have the main points about Geoker, which is the game you have open:

- It's your geography roguelike card game, made to feel as close to Balatro as possible. Country cards, borders work as combos, and there are treaties and visas. It used to be called Atlas Run.
- It's live at geoker.vercel.app, deployed from the AdrianK2013/geoker repo.
- On your list: cards for every territory that exists, more visas, multiplayer for 2–5 players where the host makes a room with a code, and friend challenges shared as a code instead of a link.
- You're starting a company around it with friends and plan to sell it. You'll add the Stripe paywall yourself.

My notes don't show how far each of those features got. What do you want to work on next? I'll check with you before I change anything in the project.

**User:** why was the chat lost

**Claude:** It probably wasn't lost. Opening a chat from an artifact, like you did with Geoker, usually starts a new conversation rather than reopening the old one. Your earlier chat should still be in your chat history in the sidebar.

I can't open past conversations from here. All I carry between chats are short notes, like the ones I listed above. If you find the old chat, you can keep going there and it'll have the full history. Or we can carry on here: I have the Geoker basics, and I can read the live game and the repo to see where things stand.

**User:** then how od i get it back

**Claude:** Look in your list of past chats on claude.ai or in the Claude app. The older Geoker chats should all be there, sorted by most recent. You can also search that list for words you remember using, like "Geoker", "Atlas Run" or "Balatro". It searches chat titles and contents.

If it doesn't show up:

- Check the account. Chats belong to the account you were signed into, so a different account won't show them.
- If you were in a Project, the chat lives inside that Project. Open the Project to find it.
- If the chat was deleted or was an incognito chat, it can't be brought back.

If you can't find it, that's okay. The game itself is safe: it's live at geoker.vercel.app and the code is in your GitHub repo. I can read those and we can carry on from here.

**User:** add a passport icon to passport button

**Claude:** I'll find the passport button in the Geoker code and get the icon ready, then check with you before anything goes live.

The main-menu Passport button is a pill-shaped chip, and there's a second Passport button in Settings during a run. I'll put a small passport-booklet icon (a globe on the cover) on both, drawn to match the game's other line icons.

Now a quick look at it in a browser to check it renders properly.

I've made the passport icon: a small booklet with a globe on the cover. It's on the main-menu Passport button, and also on the Passport button in Settings during a run. It uses the same line style as the game's other icons. I loaded the game in a browser and there were no errors; passport-button-preview.png shows how it looks on the main menu.

It isn't live yet. Chat log saved.

Want me to push the passport icon to the geoker repo so it goes live on geoker.vercel.app?

**User:** did you add to artifact

**Claude:** No. The Geoker artifact you have open is a separate copy, and I haven't changed it. So far the icon is only in my working copy of the repo. It isn't pushed to GitHub or live on geoker.vercel.app yet.

You asked me to work from the GitHub repo and Vercel instead of artifacts, so I'd normally leave the artifact alone. If you want it to match, I can update it too.

Chat log saved.

Want me to push the passport icon to the geoker repo so it goes live on geoker.vercel.app? And should I update the Geoker artifact as well?
