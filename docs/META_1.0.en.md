# Tachyon 1.0: what it takes

Goal proposed on 2026-12-08 and accepted by the user: **Tachyon is good enough for everyday use on an Amiga**. Someone
can use it for a week without reaching for another computer for their usual websites. That is the reason to drop
the alpha label.

1.0 ships when all four conditions hold. Each release until then ticks items off this page.

## 1. The usual websites

Each site on the list must look close to Chrome (`tools/comparar_chrome.py`) and allow the basics: reading,
searching, logging in and posting, as the site offers. Sites from the Amiga world (the user asked for it,
2026-12-08): the most shared addresses in eleven Amiga groups on Telegram (about 14,000 messages, counted by domain on
2026-12-08). Left out: twitch.tv (live streams are not realistic on an Amiga) and social networks.

| Site | What must work | Amiga | Linux |
|------|----------------|-------|-------|
| youtube.com | search and play a video with sound at column width (by far the most shared) | | front page fine; video at column width, with sound (0.13.5) |
| github.com | a repository, its README, its releases and an issue | | front page readable; the latest-commit row and the message and date columns of each file are missing (drawn by its JavaScript) |
| aminet.net | search and download a file | | front page fine |
| hangar.freemem.space | view and download a package | | front page fine |
| amigaworld.net | read and post in the forum | | front page fine |
| amigans.net | read and post in the forum | | front page fine |
| English Amiga Board (eab.abime.net) | read and post in the forum | | gets through the Anubis anti-bot check; front page and forum sections look right (test of 2026-12-08; headless Chrome doesn't get through). Posting still to try |
| arosworld.org | read and post in the forum | | front page fine |
| os4depot.net and arosarchives.os4depot.net | search and download a file | | front page fine |
| getcoffin.net | read and download | | front page fine; the background is a demo effect picked at random on each load (canvas), so a screenshot cannot be compared |
| retromagazine.net | read an issue | | front page fine since b17406a (the menu used to be scrambled) |
| itch.io | view a game and download it | | front page fine since 7a7a5b2: three-column grid as in Chrome |
| apollo-core.com | read, and the forum | | not tested: it refuses the connection from this PC (curl too) |
| Amigatronics (amigatronics.com) | read | | the header logo is missing: it vanishes when a page script moves the news bar; small test cases don't show it |
| morph.zone and morphos-storage.net | read, search and download | | front page fine since 582387b (it used to show unstyled); the forum since bc952cb (each forum title covered its description) |
| gamesthatwerent.com | read | | front page fine |
| pouet.net | find a demo and download it | | front page fine since c0f89b5 (two columns used to be missing); the right one overflows by a few pixels. A demo page, with its icons since 7a7a5b2 |
| en.wikipedia.org and es.wikipedia.org | read, search, table of contents | | front page fine |
| dash.freemem.space, tachyon.freemem.space and trasfondo.freemem.space | read, watch the videos | | front page fine |
| commodoremalacca.club, amigafrance.com and obligement.free.fr | read | | commodoremalacca.club crashes: it uses three.js and Tachyon has no WebGL; amigafrance.com fine; obligement.free.fr fine since d819281 (accents used to show as ?) |

The cells hold the version where it became right, or what fails.

First measurement, 2026-12-08: front page only, on Linux x86-64, screenshot after 20 s next to Chrome. Anything past
the front page (posting in a forum, downloading a file, searching) is untested. "Front page fine" means the layout
and the pictures look like Chrome's, not that they are identical. On the desktop, since a09e81b, text uses the
Liberation fonts; before, every page used topaz 8.

Pending on its own: `<base href>` is not applied (no site on the list uses it).

## 2. No crashes

A week of daily use without a crash, on a real Amiga or on the emulated 68040 with a graphics card (Dash's
`--emu-coffin`). Any failure counts: error requester, Guru, or a window that stops responding.

## 3. The same on the PC

The same list on Linux (x86-64 and ARM64) and Windows. Every release already ships the executables for all systems,
not only the Amiga one (the user asked for it, 2026-12-08); the notes say which ones were really tested.

## 4. It updates itself

The green update icon works on every system and only installs signed versions.

## Supporting measures

The standard browser tests (WPT, `docs/wpt/`) and Acid3 show how the engine progresses, but they are not the goal:
"it works on your websites" means more to a user than a percentage.
