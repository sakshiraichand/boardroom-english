# BoardRoom English — your daily IELTS + C‑suite English coach

A free app for your phone. It has 5 tabs: **Speak · Listen · Write · Vocab · Profile**.
It runs from GitHub Pages and needs no server, no database and no paid service.
Your progress stays on your phone. The AI is Google Gemini on its free tier.

---

## A. Get your free Gemini API key (2 minutes)

1. On your phone or computer, open **https://aistudio.google.com/apikey**
2. Sign in with your Google account.
3. Tap the blue **Create API key** button. (If it asks, pick or create a project. Any name is fine.)
4. A long key appears. It starts with `AIza…`. Tap **Copy**.
5. Later, inside the app, open **Profile → ⚙️ gear (top right) → API key**. Paste the key and tap **Save key & model**.
6. In the same place, tap **Test connection / list models**. If you see "✓ Your key works", you are done.

**Keep the key secret.** Never put it in a GitHub file, a screenshot or a chat. The app saves it only on your phone. It is also left out of backups.

**Extra safety (optional, about 3 minutes):** lock the key so it only works from your site.
Open **https://console.cloud.google.com/apis/credentials** → tap your key →
- under **Application restrictions**, choose **Websites** and add `https://USERNAME.github.io/*`
- under **API restrictions**, choose **Restrict key** and tick **Generative Language API**
- tap **Save**

After this, a stolen key will not work on other websites.

> ⚠️ On the free tier, Google may use what you send to improve its products. Do not type secret company information into the app.

---

## B. Put the app on your personal GitHub (website only, no command line)

Do this on a **computer**. It is much easier than on a phone.

### 1. Unzip
Unzip `boardroom-english.zip`. You get a folder called `boardroom-english` with these files inside:
```
index.html   styles.css   manifest.webmanifest   sw.js   README.md
js/   (app.js, core.js, speak.js, listen.js, write.js, vocab.js, profile.js)
icons/   (icon-192.png, icon-512.png, icon-maskable-512.png, apple-touch-icon.png)
```

### 2. Make a new repository
1. Go to **https://github.com** and sign in to your **personal** account.
2. Top right, tap the **+** button → **New repository**.
3. **Repository name:** type a name, for example `boardroom-english`. (This becomes `REPO` in your web address.)
4. Choose **Public**. (Free GitHub Pages needs a public repo. That is safe: there is no secret in these files.)
5. Leave the other boxes empty. Tap the green **Create repository** button.

### 3. Upload the files
1. On the new empty repo page, click the link **uploading an existing file**. (Or **Add file → Upload files**.)
2. Open the `boardroom-english` folder on your computer. Select **everything inside it**: the 5 files plus the `js` and `icons` folders. Drag them into the GitHub page.
   - Upload the things **inside** the folder, not the folder itself. `index.html` must sit at the top level of the repo.
   - If your browser does not let you drag folders, upload the 5 top files first. Then click **Add file → Upload files** again and drag the `js` folder, then the `icons` folder.
3. Scroll down. Click the green **Commit changes** button.
4. Check: your repo now shows `index.html`, `js`, `icons` and so on at the top level.

### 4. Turn on GitHub Pages
1. In your repo, click **Settings** (top menu, gear icon).
2. In the left menu, click **Pages**.
3. Under **Build and deployment → Source**, choose **Deploy from a branch**.
4. Under **Branch**, choose **main** and **/ (root)**. Click **Save**.
5. Wait 1–3 minutes. Refresh the page. You will see: *"Your site is live at https://USERNAME.github.io/REPO/"*.

### 5. Open it
Open **https://USERNAME.github.io/REPO/** on your phone (put in your real username and repo name).

### Updating later
Upload the changed file the same way (**Add file → Upload files**, then **Commit changes**). Then open `sw.js`, click the ✏️ pencil, and change the version in the line `const CACHE = 'boardroom-english-v1.0.0';` (for example to `v1.0.1`). Commit. Phones get the new version the next time you open the app twice.

---

## C. Add it to your Home Screen (it opens like a real app)

**iPhone (Safari):**
1. Open your app link in **Safari** (not Chrome on iPhone).
2. Tap the **Share** button (the square with an arrow up) at the bottom.
3. Scroll down and tap **Add to Home Screen**. Tap **Add**.
4. Open it from the new icon. It opens full screen, with no browser bar.

**Android (Chrome):**
1. Open your app link in **Chrome**.
2. Tap the **⋮** menu (top right).
3. Tap **Add to Home screen** or **Install app**. Tap **Install**.

---

## D. First-run checklist (about 15 minutes)

Do these in order. Tick each one.

**Setup**
- [ ] Profile → ⚙️ → paste key → **Save key & model** → **Test connection / list models** shows ✓.
- [ ] If your model is not in the list, choose one from the list. A `flash` model is best. A `flash-lite` model is faster and has bigger free limits.
- [ ] Set your first name and daily goals (optional).

**Speak**
- [ ] Today's topic appears.
- [ ] Tap the big mic. Allow the microphone (and on iPhone, also Speech Recognition).
- [ ] Talk for 1 minute. Stop for 5 seconds, then talk again. The words keep coming.
- [ ] Tap **Pause**, then **Resume**. Tap **Finish & check**.
- [ ] You see a band, 4 criteria, words per minute, fillers, and mistake cards. Open one mistake and answer a practice question.

**Listen**
- [ ] Switch between 🇺🇸 US and 🇳🇿 NZ. Read the voice message. Pick a voice if you want.
- [ ] **Shadow:** tap **Listen**, then **Now you say it**. You see green/red words and a score.
- [ ] **Accent talk:** speak for 30+ seconds, then stop.
- [ ] **Daily test:** start Section 1 in **Practice mode**. Press **Play**. Answer a few questions. (A full test takes about 20 minutes and 4 AI requests.)
- [ ] After **Submit test**, open **Errors** and retry one wrong answer.

**Write**
- [ ] Type about 700 characters and tap **Check my writing**. You see the corrected version first.
- [ ] Try **Speak** (dictation) once.
- [ ] Try **Handwriting**: take a photo of a handwritten page → **Read my handwriting** → check the text → **Check my writing**.

**Vocab**
- [ ] **Learn:** swipe the 5 cards. Tap US and NZ to hear each word.
- [ ] **Say it:** say each word.
- [ ] **Night test:** do all 5 + review words. You get a score out of 100.

**Profile**
- [ ] Streak, calendar, bands and trend chart show your practice.
- [ ] **What to improve next** lists your weak areas. Tap **Practise** once.
- [ ] Settings → **Export backup**. Save the file to Files or Google Drive. Do this every week.

---

## Assumptions I made

- **App name:** "BoardRoom English", to fit your C-suite goal. Change the name in `index.html` and `manifest.webmanifest` if you like.
- **Default AI model:** `gemini-3.8-flash`. Google's pricing page lists it with a free tier (December 2026). Google renames models often, so use **Test connection / list models** to pick from what your key can use.
- **Faster AI:** for `gemini-3.x` models, the app asks for "low thinking" (faster, uses less free quota). If a model does not accept this, the app turns it off by itself.
- **Speech recognition language:** the Speak tab always listens in US English (`en-US`), because it is the most reliable. The Listen tab uses your accent (`en-US` or `en-NZ`). If `en-NZ` is not available, it falls back to `en-AU` and then `en-GB`.
- **Writing paragraph target:** about 700 characters, counted live. Full Task 2 mode counts 250+ words.
- **Daily goals** (all can be changed): Speak 10 minutes, 1 listening activity, 1 writing check, 1 vocab activity.
- **Map/plan questions** show as a simple grid plan with letters A–H, because we cannot use pictures.
- **Bands:** the Speaking and Writing bands come from the AI. The Listening band uses the usual IELTS raw-score table. "Overall" is the average of Speaking, Listening and Writing (no Reading), so it is not an official IELTS score.
- **Spaced repetition:** a mistake comes back after 1 day, then 3 days, then 7 days, and then it is "mastered". A wrong answer sends it back to 1 day.
- **Each AI item is made once per day and saved** (topics, shadowing set, listening test, words). "New topic", "New set" and similar buttons ask first, because they use extra quota.

## Known limits (honest)

- **Real accent scoring is not possible with free browser tools.** The phone turns your voice into words. The app can only compare *words*, not your sounds. "Pronunciation" bands and shadowing scores are rough estimates.
- **Speech-to-text makes mistakes.** It can mishear a word. Then the AI may think you made a grammar mistake. The AI is told to ignore words that look like hearing errors, but check anyway.
- **iPhone:** voice typing needs Safari on iOS 14.5 or newer, with the microphone and Speech Recognition allowed. On some iOS versions, voice typing may not work inside the Home Screen app. If that happens, open the same link in Safari. iPhone may also pause the mic after long silence. Tap **Resume**; nothing is lost.
- **Android Chrome:** voice typing needs internet, because Google does it online. The app restarts the mic by itself and removes repeated text.
- **New Zealand voice:** many phones do not have an NZ English voice. The app tells you and uses the closest one (Australian or British).
- **Listening test audio** uses the phone's robot voice, not real recordings. Dialogue uses two different voices only if your phone has two voices for that accent. If not, the app changes the pitch.
- **Free AI limits:** Google limits free requests per minute and per day. A full day of practice uses about 12–18 requests. If you see "Free limit reached", wait, or switch to a `flash-lite` model.
- **Data lives in one browser.** Clearing Safari/Chrome data, or using a different browser, starts fresh. Export a backup every week.
- **Old phones:** needs iOS 16.2+ or a recent Chrome for the full look.

## Security: what protects you

- **No outside code:** no CDNs, frameworks, analytics or ads. Every line runs from your own GitHub site.
- **Strict Content Security Policy:** the page may only load its own files and may only talk to Google's Gemini API. Injected scripts are blocked by the browser.
- **AI text is never treated as code.** Everything the AI or a backup file says is shown as plain text, never as HTML. A smoke test confirmed this: an injected `<img onerror>` stayed harmless text.
- **Prompt-injection guard:** your writing is sent to the AI inside `<learner_text>` tags, with an instruction to treat it only as data.
- **Your key:** stored only on your phone and sent only to Google, in a header (never in the web address). It is never put in backups. You can lock it to your site (see section A).
- **Backups:** importing a file only accepts this app's own backup format. It cannot run code.
- **No password, payment or contacts access.** The app only asks for the microphone, and the camera when you take a handwriting photo.
- A website in Safari or Chrome runs in a sandbox. It cannot install anything or reach your other apps or files. Keep your phone and browser updated, and turn on **two-factor authentication** for your GitHub account (GitHub → Settings → Password and authentication). Then nobody can change your app's files.
