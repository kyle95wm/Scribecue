# AI help

An AI model can draft a block from stills of the video, draft a whole script, answer
questions about the script, or suggest changes to it.

**AI can't write audio description on its own yet.** It misreads scenes, misses what
matters, and sometimes describes things that aren't there. Treat every draft as a
starting point. You're still the describer.

## Contents

- [What it does](#what-it-does)
  - [Chat](#chat)
- [Drafting the whole script](#drafting-the-whole-script)
  - [Pace](#pace)
  - [Scene summaries](#scene-summaries)
  - [The next episode of a series](#the-next-episode-of-a-series)
- [Reviewing the script](#reviewing-the-script)
- [Choosing where it runs](#choosing-where-it-runs)
- [Connecting a provider](#connecting-a-provider)
  - [Claude, OpenAI or Gemini](#claude-openai-or-gemini)
  - [OpenRouter](#openrouter)
  - [Ollama, on your own computer](#ollama-on-your-own-computer)
- [Choosing a model](#choosing-a-model)
  - [Online models](#online-models)
  - [Ollama models, by computer](#ollama-models-by-computer)
- [Getting the best descriptions](#getting-the-best-descriptions)
  - [Look up the cast](#look-up-the-cast)
  - [Characters](#characters)
- [Privacy](#privacy)
- [Costs](#costs)
- [If something goes wrong](#if-something-goes-wrong)

## What it does

AI help is off, and its icon hidden, until you [connect a provider](#connecting-a-provider).
Then click the **AI help** icon at the right edge, or press `Alt+Shift+A`, and a drawer slides
out beside the video.

![The AI help drawer beside the video, with a draft for a block](../docs/screenshots/ai-help.png)

- **Draft this block:** select a block and click it. Scribecue sends stills from the block,
  the script and subtitles around it, and how many words fit. **Use for block #n** puts the
  draft in the block, and **Try again** asks for another.
- **Pace:** a draft that needs a little more room may be read faster, as
  [below](#pace). Its button then shows the speed, such as **Use for block #4 at +12%**.
- **Chat:** ask about the scene or the whole script, or ask for changes. See [Chat](#chat).
- **Notes:** tell the AI what the frames can't show, such as who's who. Every draft and
  message includes them, and they're saved with the project. **Scenes**, under the notes,
  holds [scene summaries](#scene-summaries).
- **Characters:** a picture of each person from the video, with their name, so the AI knows
  who's who. See [Characters](#characters).
- **Style:** AI help follows common audio description practice: present tense, what can be
  seen rather than opinion, no names before the story gives them, and nothing said over
  dialogue that matters. Your notes can change any of it.
- **Notes for every project:** in Settings, under **AI help**. Rules for all your work go
  here, such as "don't describe the credits". Every project's drafts and messages include
  them. Where they disagree with a project's notes, the project's notes win.
- **Spelling:** AI help writes American, British or Canadian English, with its spelling and
  words, as chosen under **Spelling** in Settings, under Editing.
- **Check with AI:** in the [spelling and grammar check](GETTING-STARTED.md#checking-spelling-and-grammar).
  It suggests fixes for mistakes the offline check misses, and for clear breaks of style,
  such as "we see" or the past tense. Nothing changes until you choose a fix.

### Chat

Type in the box at the bottom of the drawer, and press Enter.

| Ask, for example | What happens |
|---|---|
| "What's on the sign behind her?" | Tick **Send the frame at the playhead** so it sees the frame you're on. |
| "What happens between 12:30 and 12:45?" | It looks at 6 stills from that stretch. |
| "Is Mara named the same way everywhere?" | It reads the whole script and the dialogue. |
| "Make the blocks in this scene shorter." | It suggests new words for those blocks. |

- It sees the selected block and the blocks around it. It asks Scribecue for more of the
  script, or for stills, when the question needs them. The drawer says what was sent.
- Suggested changes show each block's words now and the new ones, with how long they take to
  read. Click **Apply** or **Skip**, or **Apply all**.
- Nothing changes until you apply it. `Ctrl/Cmd+Z` takes back each Apply, or a whole Apply
  all.
- A block you've changed since the suggestion is left alone.
- Times and block numbers in a reply are links. Click one to go there.
- With Ollama, a long script is cut short to fit the model. Ask about part of it instead.
- **New chat** starts again.

## Drafting the whole script

**Draft the script…** in the AI help drawer, or `Alt+Shift+I`, writes a first draft for
every free gap in the dialogue. It needs a [dialogue lane](GETTING-STARTED.md#see-the-dialogue-on-the-timeline):
pick subtitles next to **Dialogue**, under the video. No subtitles?
[Find the dialogue with speech to text](GETTING-STARTED.md#no-subtitles) first.

1. Choose what to draft: the whole video, from the playhead, or between two times.
2. Leave **Listen for speech** on, if you have [speech to text](TRANSCRIBING.md#speech-to-text-with-whisper) set up.
3. Check the count and the estimate, then click **Draft**.
4. Keep working while it runs. Progress shows under the header, with **Stop**.

How it fills the gaps:

- Only gaps with no block, of 2 seconds or more. Your blocks stay as they are.
- A gap over 10 seconds gets a block for each shot, about 4–10 seconds each.
- Drafts are written in order, so each sees the ones before it.
- Drafts may be read a little faster to fit, as [below](#pace). The note in the drawer
  says how many were, and how many are still too long.
- **Stop** keeps the drafts already made. `Ctrl/Cmd+Z` takes back the whole run, if
  you haven't changed anything since.

Each new block is tagged **AI draft** in the list and dashed on the timeline, until you
check it:

| Key | What it does |
| --- | --- |
| `I` / `Shift+I` | Next / previous AI draft |
| `Y` | Accept the AI draft, or click **AI draft ✓** in the block |

Editing a draft's words accepts it too. **Export** says how many are left unchecked.

**Gaps come from the subtitles,** which can miss speech, such as a song or background talk.
Play each draft through before accepting it, or turn on **Listen for speech**:

- Speech to text listens to each gap first.
- Where it hears words, the block says **speech under it?** and shows what it heard. `U` goes
  to these, as it does to blocks over dialogue.
- With a lane from speech to text, you don't need it. It listened already.

### Pace

With text to speech on, a draft can be read a little faster when the gap is tight.

- The AI aims for what fits at the block's speed.
- It may write more only if cutting would lose something the viewer needs.
- Scribecue then speeds the block up just enough to fit, up to the **Fastest pace**, or the voice's [top speed](WRITING.md#speed) if that's lower.
- A draft too long even at that pace is sent back once to shorten.
- Drafting never slows a block down.

Set **Fastest pace** in Settings, under **AI help**:

| Choice | What it does |
|---|---|
| **normal (never faster)** | Drafts fit at the block's speed, or are shortened. |
| **fast (+15%)** | The default. Quicker, still easy to follow. |
| **very fast (+30%)** | For tight films. Hard going over long passages. |

The speed is the block's own, as if you'd set it. Change it in the editor, or with `[` and `]`.

### Scene summaries

A still or two can't tell the AI what's going on. Scene summaries can: a few sentences for
every 2–3 minutes of the programme. Drafts, **Draft this block** and chat all get the
summary for their scene, and the story so far.

1. Click **Summarise scenes**, in **Notes** → **Scenes**. The **Draft the script** dialog
   offers it too, for the stretch you chose.
2. Read each summary, and fix what it got wrong. Click a scene's time to go there.
3. Then draft.

- Summarising again only fills scenes with no summary. Your edits stay.
- Scenes that came with an [added script](GETTING-STARTED.md#adding-scripts-to-a-project) stay. Summarising makes scenes for the rest of the video.
- **Again** rewrites one scene's summary.
- Each scene costs one request with 8 stills and its subtitles.
- Summaries are saved with the project. Like notes, they aren't shared.

A two-hour film can have 400–600 gaps. With an online model that's a few dollars, and
with Ollama it can take hours; the dialog estimates both. Try a 10-minute stretch first.

### The next episode of a series

AI help only sees the project that's open. To carry what it knows into the next episode:

1. Summarise the scenes of the episode you've finished.
2. Click **File**, **New…**, then **Next episode**. It saves this episode first if it has
   changes.
3. Open the next episode's video.

The new project keeps:

- your notes, characters and spelling words;
- the story so far, at the top of the notes, under **Previously**.

AI help writes the story so far from the one before and this episode's scene summaries, in
one request. Without AI help connected, it's the summaries, shortened. Check it and fix it
like any other notes.

The blocks, scene summaries, bookmarks and comments stay with the old episode.

## Reviewing the script

**Review the script…** in the AI help drawer, or `Alt+Shift+Q`, has the AI read your script
as a QC reviewer would. Use it before you hand the script on.

- It reads each block with a still or two from it, the blocks around it, the subtitles and
  your notes.
- It comments on blocks that need another look. It changes no words.
- Choose the whole script, from the playhead, or between two times. The window shows the
  cost first.

It looks for:

| Kind | For example |
|---|---|
| Picture | The block doesn't match the stills, or leaves out something that matters. |
| Story | A name before the story gives it, or giving away what's coming. |
| Dialogue | Read over speech that matters, or repeating it. |
| Consistency | Calling someone or something by a different name. |
| Style | Opinion, "we see", the past tense, or an unclear pronoun. |

Each comment is from **AI help** and starts "AI review". Go through them in
[Comments](QC.md#how-comments-behave): fix the block if the AI is right, then resolve the
comment. `Ctrl/Cmd+Z` takes the whole review back.

- A block with an open AI review comment is left out of the next review. Resolve it to
  have it reviewed again.
- Spelling and length aren't part of it. **Check with AI**, in the spelling and grammar
  check, and the warnings in the list cover those.
- AI misses things, and sometimes flags what's fine. It doesn't replace a person's review.

## Choosing where it runs

Start with an online provider: its drafts are better and much faster. Use Ollama when frames
mustn't leave your computer, or when you work offline.

| | Online (Claude, OpenAI, Gemini, OpenRouter) | Ollama, on your computer |
| --- | --- | --- |
| **Quality** | The best available. The top models describe scenes far more accurately than anything a laptop can run. | Good with a big model on a powerful computer; rougher with the small ones. |
| **Privacy** | Frames and nearby blocks go to the provider, under its terms. | Nothing leaves your computer. |
| **Cost** | A cent or two per draft with the best models; less with smaller ones. | Free, once you have the computer. |
| **Speed** | A few seconds a draft; minutes for a whole script. | From a couple of seconds to a minute a draft; hours for a whole script. Slow without Apple silicon or a strong graphics card. |
| **Set-up** | Paste a key, or sign in. | Install Ollama and download a model. |

**For programmes under a confidentiality agreement, or not yet broadcast, use Ollama** unless
you're sure your contract allows sending frames to an AI provider.

## Connecting a provider

1. Open **Settings**, then **AI help**, and pick the provider.
2. Connect it, as below.
3. Click **Load models**, and pick a model. Only models that can look at frames are listed.
4. Click **Save and connect**. The **AI help** icon appears at the right edge.

To turn AI help off again, click **Forget this provider**. A project's notes and characters stay
saved with it.

Keys stay in your browser, and are only sent to their own provider. Tick **Remember the
key on this computer** to keep it after you close the tab.

Each provider's key is kept when you switch to another. An OpenRouter key can also
[find dialogue](GETTING-STARTED.md#no-subtitles), whichever provider you write with.

![AI help in Settings, connected to Ollama on this computer with the gemma3 model](../docs/screenshots/ai-settings.png)

### Claude, OpenAI or Gemini

Paste an API key from the provider's site:

- **Claude** (Anthropic): [console.anthropic.com](https://console.anthropic.com/settings/keys)
- **OpenAI**: [platform.openai.com](https://platform.openai.com/api-keys)
- **Gemini** (Google): [aistudio.google.com](https://aistudio.google.com/app/apikey)

API usage is billed by the provider per request, separately from any ChatGPT, Claude or
Gemini subscription. Providers usually ask you to add some credit first.

### OpenRouter

[OpenRouter](https://openrouter.ai) gives one account for models from Anthropic, OpenAI,
Google and others, paid with OpenRouter credit. Click **Sign in with OpenRouter** and approve, or
paste an OpenRouter key.

### Ollama, on your own computer

[Ollama](https://ollama.com) runs AI models on your own computer.

1. **Install it** from [ollama.com/download](https://ollama.com/download) (Mac, Windows and
   Linux). It runs in the background and waits at `localhost:11434`.
2. **Download a model that can see images** (see
   [Ollama models, by computer](#ollama-models-by-computer)). In a terminal:

   ```bash
   ollama pull gemma4:12b
   ```

3. **If you use the web version,** let it reach Ollama, then restart Ollama. Running
   Scribecue yourself with Docker, at `localhost`, needs nothing extra.
   - **Mac:** run this, then quit Ollama from the menu bar and open it again.

     ```bash
     launchctl setenv OLLAMA_ORIGINS "https://scribecue.kyleadvoice.ca"
     ```

   - **Windows:** run this in Command Prompt, then quit Ollama from the system tray and start
     it again.

     ```bash
     setx OLLAMA_ORIGINS "https://scribecue.kyleadvoice.ca"
     ```

   - **Linux:** run `sudo systemctl edit ollama.service`, add these lines, then
     `sudo systemctl restart ollama`.

     ```
     [Service]
     Environment="OLLAMA_ORIGINS=https://scribecue.kyleadvoice.ca"
     ```

   If Chrome asks whether the site may access devices on your local network, allow it: that's
   Ollama on your own computer.
4. **Connect:** in AI **Settings**, choose **Ollama (on this computer)**, keep the address,
   click **Load models**, and pick yours. Models you've downloaded that can't see images
   aren't listed.

Running Scribecue with Docker, Ollama can also run in a container next to it; see
[Ollama in Docker](INSTALL.md#ollama-in-docker). On a Mac the Ollama app is much faster,
because Docker can't use the Mac's graphics chip.

## Choosing a model

The model matters more than anything else.

### Online models

- **Claude:**
  - **Claude Opus 5.6** (`claude-opus-5-6`, the default with a Claude key): the one to start
    with, for careful, concise drafts.
  - **Claude Sonnet 5.6** (`claude-sonnet-5-6`): half the price of Opus. A sensible everyday
    choice.
  - **Claude Haiku 5.5** (`claude-haiku-5-5`): very cheap and fast, for rough first drafts.
  - **Claude Fable 5.2** (`claude-fable-5-2`): Anthropic's most capable, at twice the price
    of Opus, for busy or tricky scenes.
  - Opus 5.5, Sonnet 5.5 and Fable 5.1 are still in the list. If you already use one,
    Scribecue keeps it until you pick another.
  - Anthropic keeps what you send to Opus 5.6 and Fable for 30 days. If your organization
    has a zero data retention agreement, they may not work: pick Sonnet 5.6 or Opus 5.5.
- **OpenAI:**
  - **GPT-6.1 Sol** (`gpt-6.1-sol`): the one to start with. Good and inexpensive, for
    everyday drafting.
  - **GPT-6 Astra** (`gpt-6-astra`): OpenAI's most capable, at about five times the price,
    for busy or tricky scenes.
  - **GPT-6 Luna** (`gpt-6-luna`): very cheap and fast, for rough first drafts and quick
    questions.
- **Gemini:** pick its newest model from the list **Load models** shows. Gemini's Flash
  models are fast and inexpensive.
- **Through OpenRouter**, the same models have names like `anthropic/claude-sonnet-5.6` and
  `google/gemini-3.8-flash`. With a direct Claude key, Scribecue also sets the model's effort
  and turns on Anthropic's automatic fallback to another Claude model if a request is
  declined; through OpenRouter those extras aren't available.

### Ollama models, by computer

What you can run depends on your computer's memory: on a Mac with Apple silicon, its
memory; on a PC, mostly its graphics card's memory. Leave about half as much again as the
download size free. Try two models on the same few blocks, and keep the one you like.

| Memory | Suggested models | Download |
| --- | --- | --- |
| **8 GB** | `gemma3:4b`, `qwen3-vl:4b` | about 3.5 GB |
| **16–24 GB** | `gemma4:12b`, `qwen3-vl:8b` | 6–8 GB |
| **32 GB** | `gemma4:26b`, `gemma4:31b`, `qwen3-vl:30b` | 16–20 GB |
| **48–64 GB** | `gemma4:31b`, `qwen3-vl:32b`, `qwen3.8:27b` | 18–21 GB, with room to spare for more frames |
| **A workstation with 192 GB or more** | `qwen3-vl:235b` | about 143 GB |

Notes on them:

- **Gemma 4** (Google) is the newest Gemma, and its larger sizes are the first we'd try on
  a powerful Mac or PC. On a Mac, tags ending in `-mlx`, such as `gemma4:26b-mlx`, use
  Apple's own framework and may run faster.
- **Qwen3-VL** (Alibaba) is a family built for vision, from tiny to huge, and good at
  reading text on screen, such as signs and captions.
- **Qwen 3.8** thinks before it answers: slower, but sometimes more careful with a busy
  scene.
- **Small models** (4b and under) are fine for trying AI help out, and for questions like
  "is anyone else in the room?", but expect to rewrite most of their drafts.
- Ollama's own [list of vision models](https://ollama.com/search?c=vision) shows what's
  new. Models marked **cloud** run on Ollama's servers, not your computer.

**Make it faster:**

- Keep the model in memory between drafts: start Ollama with `OLLAMA_KEEP_ALIVE=30m` (set it
  the same way as `OLLAMA_ORIGINS` above). The first draft after a pause loads the model,
  which can take a while for a big one.
- Use a graphics card or Apple silicon: a model on the processor alone is many times
  slower.
- Fewer frames per draft are quicker; three is a good balance.

Scribecue asks Ollama to keep room for 8,192 tokens, enough for several frames and the
script around a block. A model that needs more can take a higher `OLLAMA_CONTEXT_LENGTH`.

## Getting the best descriptions

1. **Write notes.** This helps more than anything after the model. In the project's
   **Notes**, tell the AI what it can't see in a still:
   - who's who, and how to tell them apart: "Mara: woman in her 40s, short grey hair, red
     coat. Her son Theo, about 10, curly hair.";
   - where and when: "A hospital in Leeds, winter, present day."

   Put your team's style in **Notes for every project**, in Settings, so you write it once:
   "Don't describe the opening or closing credits. Spell out numbers under ten."

   To fill in the character names, use [Look up the cast](#look-up-the-cast).
2. **Add the main characters.** If the AI mixes people up, give it a picture of each, as in
   [Characters](#characters).
3. **Send enough frames.** With 3 frames, something that happens briefly in the block can be
   missed; try 5 for busy scenes. Frames are taken from inside the block, so time the block
   to the gap you're describing first.
4. **Correct it, then try again.** The drawer keeps the conversation, so tell it what it got
   wrong ("that's a man, and he's holding a phone, not a gun") and click **Try again**.
5. **Ask instead of drafting.** For a tricky shot, chat first: "what's changed since the
   last shot?", "what does the sign say?". Then draft.
6. **Keep the script tidy around the block.** The AI reads the blocks before and after, so
   good descriptions there help it match your style and not repeat itself.
7. **Mind the word count.** Each draft is told how many words fit, from the block's length
   and the voice's speed, with a little to spare. The voice's speed is learned from its
   readings, so make a few readings first. Afterwards, check the reading time: red means
   it runs over.

And always check a draft against the picture: AI is confident even when it's wrong.

### Look up the cast

1. Under the notes, click **Look up the cast**.
2. Paste the programme's IMDb link, or type its title. An episode's own link adds its guest
   cast too.
3. Click **Look up**. The characters and their actors are added below your notes.
4. Add how to tell each person apart.

The names come from [TMDB](https://www.themoviedb.org/), a free film and TV database. It needs
your own free key: the first time, Scribecue asks for it, with a link to
[get one](https://www.themoviedb.org/settings/api). Only the link or title goes to TMDB.

### Characters

A picture of each main character helps the AI keep track of who's who.

1. Pause on a clear shot of the person.
2. Press Shift+P, or click **Add a character** under the notes.
3. Drag a box round the person on the video. **Whole frame**, or Enter, takes all of it.
4. Type their name, and who they are if it helps: "Mara", "the sister".

| To | Do this |
| --- | --- |
| Add a second picture, such as in other clothes or older | Click **+** next to their picture. |
| Go to where a picture was taken | Click the picture. |
| Remove a picture | Point at it, and click **×**. |
| Remove a character | Click **Remove**. The message that follows brings them back. |

- Every draft and message sends the pictures, at the start, each with its name.
- A character is only sent once it has a name and a picture. A box with a dashed outline
  still needs a name.
- A face close up works best. Pictures are kept small, so the box needn't be exact.
- Knowing a face doesn't mean the AI names someone early. It still waits for the story to.
- Keep to the people who matter. Over 12, small Ollama models start to mix people up.
- Characters are saved with the project, and go with it to the next episode. QC packages
  and share links leave them out.

## Privacy

- Nothing is sent anywhere until you connect a provider and send a message or ask for a
  draft.
- With an online provider, each message or draft sends the frames it uses, the selected
  block and those around it, and your notes, to that provider only, under its terms.
  Scribecue's own server never sees them.
- In the chat, the AI can also ask for more of the script, with its subtitles, or for stills
  from a stretch of the video. The drawer says each time what was sent.
- **Summarise scenes** sends 8 stills from each scene, its subtitles and the summaries
  before it. Drafts and chat then send their scene's summary too.
- **Find dialogue with OpenRouter** sends the programme's audio to OpenRouter, and the company
  it picks to run Whisper.
- **Check with AI** sends the whole script and your notes, in parts.
- **Review the script** sends each block with a still or two from it, the blocks around it,
  its subtitles, its scene's summary and your notes.
- **Next episode** sends the story so far, the scene summaries and your notes.
- Every request also sends your characters' pictures and names, if you've added any.
- With Ollama, everything stays on your computer.
- Keys stay in your browser, and only go to their own provider. Your TMDB key, if you look
  up a cast, only goes to TMDB, with the IMDb link or title you looked up. Your OpenSubtitles
  key only goes to OpenSubtitles, when you search it for subtitles.
- A settings backup has your keys only if you turn on **Include API keys** when exporting.

## Costs

Online providers charge by the amount sent and received. These are estimates; your
provider's dashboard shows the real figures.

| Model | One draft, with 3 frames |
| --- | --- |
| Claude Opus 5.6 | Roughly 1–2 cents |
| Claude Sonnet 5.6 | About a cent |
| Claude Haiku 5.5 | A fraction of a cent |
| Claude Fable 5.2 | About 2–4 cents |
| GPT-6 Astra | About 2–3 cents |
| GPT-6.1 Sol | Half a cent |
| GPT-6 Luna | A tiny fraction of a cent |

- **Draft the script** makes one draft per gap, so a whole film costs a few hundred drafts.
- **Scene summaries** add about 50 requests for a two-hour film.
- **Chats** cost more as they grow. Each message resends the ones before it, with only the
  latest frames: up to about 16 with Claude. **New chat** starts small again.
  A question about the whole script of a film costs about as much as **Check with AI**.
- **Characters** add a little to every request: each picture costs about as much as a few
  lines of text.
- **Check with AI** sends the whole script, so a long script costs more than a draft.
- **Review the script** sends up to 8 blocks a request, so a film is a few dozen requests.
- **Find dialogue with OpenRouter** costs about 3 to 11 cents an hour of programme. Its window
  shows the most it should cost before you start.
- **Ollama** costs nothing to use.

## If something goes wrong

- **"didn't accept the key":** the key is wrong, expired, or has no credit. Make a new one on
  the provider's site and paste it in Settings.
- **"doesn't know that model":** pick another with **Load models**.
- **"Couldn't reach Ollama":** check Ollama is running (its icon in the menu bar or system
  tray). In the web version, check `OLLAMA_ORIGINS` (above) and that you restarted Ollama
  after setting it.
- **"The model declined to answer":** some scenes, such as violence, trip a provider's safety
  checks. Reword the request, or try another model.
- **Drafts are slow:** see [Make it faster](#ollama-models-by-computer). Online, a busy
  provider can be slow; try again in a minute.
- **Drafts are poor:** try a bigger model, write project notes, send more frames, and
  correct it in the chat; see [Getting the best descriptions](#getting-the-best-descriptions).
- **Ollama runs out of memory:** pick a smaller model, or close other apps.
