---
name: iphone
description: Try the site on the owner's real iPhone over the cable, with real touches in Safari - taps, flicks, swipes, two fingers, typing, turning the phone, a slow or cut network - and read the page, take pictures and films. Use when the owner asks for a test on the phone or has connected it, or when something can only be judged there (flicks and Back, Safari's gestures and bars, the keyboard, a phone held sideways).
---

# The site on a real iPhone

`npm run iphone` puts a small app ("Hand") on the phone that moves a finger in Safari, and passes the site on to the phone with a script in every page that answers questions. Your scripts use both through `scripts/iphone/phone.mjs`. No browser on the Mac shows what this shows: Back after a flick was right in Chrome and in the Mac's WebKit and wrong on the phone every second time.

## Before

- Everything goes through `npm run iphone`. `xcrun devicectl` finds nothing in the shell here, the simulator and Safari on the Mac show other things than the phone, and a window that opens on the owner's screen disturbs them.
- It is the owner's own phone. Use it only when they offered it for this work, and tell them first that it puts an app on the phone, which goes away at the end. One thread at a time.
- They have to: connect the cable, unlock the phone and keep it unlocked, and have the Mac in the phone's hotspot or in the same Wi-Fi. The first time also: Developer Mode on.
- When the app is new on the phone, iOS asks them to trust the developer (Settings → General → VPN & Device Management). Taking the app off takes the trust away, so they are asked again the next time. Tell them where to tap; the command waits up to 15 minutes and goes on by itself.
- Write down what you change in the phone's settings (appearance, Reduce Motion) and put it back.

## Run

```bash
command npm run latest:prod                 # the build to try, on 4001
command npm run iphone                      # in the background; wait for "Ready"
command node scripts/iphone/tries/back.mjs  # a try; copy its shape for your own
command npm run iphone -- --stop            # ends it and takes the app off the phone
command npm run iphone -- --stop --keep     # ends it and leaves the app on: only when another thread goes next
```

`--site http://localhost:4011` for a build on another port. `--page` works without the app and the cable, on any phone that opens the address (an Android too): everything but the finger, `shot` and `film`. Only a phone answers questions, so the same address can be open on the Mac meanwhile.

Put tries for one question in your scratchpad and import `phone.mjs` by its full path. One that guards something an iPhone breaks again and again belongs in `scripts/iphone/tries/`.

```js
import { flick, js, play, record, shot, tap, visit } from '…/scripts/iphone/phone.mjs';

await visit('/projects');                       // through the menu, as a visitor
await tap('main a[href^="/projects/"]');
const frames = await record(() => play(flick('down')), { watch: 'document.body.className' });
await js('return scrollY');
await shot('project');                          // .iphone/project.png
```

## Good to know

- **Get to a page with `visit` and `tap` before anything about Back.** Safari skips pages that a script opened (`load`).
- **Do it five times.** What an iPhone does with a glide differs from try to try; once is no proof. Look at the frames (`record`) and at a film, not only at the end.
- **Is it the new build?** The first pages after a new build can be loaded anew or come from before. Ask the page for something only the new code has.
- **A tab from before a new build** loads every next page anew, and Back then takes the last one out of Safari's cache. To try that, make two builds of the same code (`.next-a`, `.next-b`, served with `SERVED_BUILD`) and swap them on the port while the tab is open. Pages Next has already fetched still open without a reload, so check `performance.timeOrigin`.
- **Back skips pages that a script opened without a tap** (`location.href = …`), and now and then a swipe isn't taken. Leave a page with a real tap, and look at `location.pathname` before you measure where it stands.
- What Safari does with the strip behind its address bar no script in the page can tell: `tries/strip.mjs` looks at a film, frame by frame.
- Touches count from the corner of the screen, the page from below the clock (`TOP`). Held sideways that is different: measure on a `shot`.
- A tap that stops a glide doesn't reach the page. Wait, or tap twice.
- Scroll events can be missing for about 0.4 s after a finger goes down. Measure in every frame.
- With the network cut or very slow `js` can't answer either, unless `match` leaves the rest alone.
- The keyboard comes with the `tap` on a field, and `type` makes it go again, as if a real keyboard were connected. Look at what it covers between the two.
- The form can't be sent: the Mac holds the message back, and the captcha refuses this address.
- Pictures and films show the owner's own tabs and messages. They stay in `.iphone/`, which is not in git: never in a pull request, a document or a message. No phone or team ids in the repository either, it is public.
- `XCSynthesizedEventRecord is gone`: a new Xcode renamed what `scripts/iphone/app/Hand/Fingers.m` stands on. Look in the headers of XCTest for its new name.
