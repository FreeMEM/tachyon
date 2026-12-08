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
| youtube.com | search and play a video with sound at column width (by far the most shared) | | |
| github.com | a repository, its README, its releases and an issue | | |
| aminet.net | search and download a file | | |
| hangar.freemem.space | view and download a package | | |
| amigaworld.net | read and post in the forum | | |
| amigans.net | read and post in the forum | | |
| English Amiga Board (eab.abime.net) | read and post in the forum | | |
| arosworld.org | read and post in the forum | | |
| os4depot.net and arosarchives.os4depot.net | search and download a file | | |
| getcoffin.net | read and download | | |
| retromagazine.net | read an issue | | |
| itch.io | view a game and download it | | |
| apollo-core.com | read, and the forum | | |
| Amigatronics (amigatronics.com) | read | | |
| morph.zone and morphos-storage.net | read, search and download | | |
| gamesthatwerent.com | read | | |
| pouet.net | find a demo and download it | | |
| en.wikipedia.org and es.wikipedia.org | read, search, table of contents | | |
| dash.freemem.space, tachyon.freemem.space and trasfondo.freemem.space | read, watch the videos | | |
| commodoremalacca.club, amigafrance.com and obligement.free.fr | read | | |

The cells hold the version where it became right, or what fails.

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
