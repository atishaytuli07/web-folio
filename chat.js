/* ----------------------------------------------------------------
   Ask me anything: a small chat with answers written in advance.
   No AI and no server. A question is matched to the PROJECTS and
   TOPICS below by its words; anything it can't place gets "email me",
   with the question already typed into the mail.

   To teach it something new, add an entry to TOPICS (or an aspect to a
   project). Text may contain [label](link). An answer is a list of
   bubbles; { c: [...], m: [...] } gives Creative and Minimal their own.
   Loaded by script.js once the page is idle, with styles/chat.css.
---------------------------------------------------------------- */
(function () {
  "use strict";
  var say = document.querySelector(".say"); // the bubble beside the photo
  if (!say || document.querySelector(".ask")) return;

  var EMAIL = "atishaytuliiaf@gmail.com";

  /* ---------------- What I know: projects ---------------- */
  var PROJECTS = {
    makemyaisite: {
      name: "MakeMyAISite",
      re: /make ?my ?ai ?site|\bmmas\b|linkedin (to|into) (a )?portfolio|portfolio (maker|builder)/,
      about: [
        "MakeMyAISite turns your LinkedIn profile or resume into a live portfolio website in about 30 seconds. Then a jobs tab matches you to real openings.",
        "I was its only designer. I designed the app’s flow, and designed and coded the landing page and all 10 templates.",
        "[Read the case study](/case-studies/makemyaisite) or [try it](https://www.makemyaisite.com/)",
      ],
      problem: [
        "People were leaving at the signup wall. We asked for an email before showing them anything, and nobody trusts a tool they haven’t seen work.",
        "So I flipped the order: watch your portfolio get built first, sign up after. Almost 70% of its users came after that change.",
      ],
      process: [
        "The big decision was to put the product first. You paste your LinkedIn, see your real portfolio build, flip through templates, and only then sign up.",
        "It wasn’t smooth. My first two landing pages got rejected for being too general, so I took the notes and went again. [More in the case study](/case-studies/makemyaisite)",
      ],
      role: [
        "I was the only designer. I designed the app’s flow, designed and coded the landing page and all 10 templates, made the logo and the social posts, and ran the SEO, AEO and growth. Two developers worked with me: one on the backend and deployment, one on the rest of the frontend.",
      ],
      result: ["40,000+ visitors, 5,000+ users. All organic, no ads.", "And a few people emailed us to say they got a job using the portfolio they made there."],
      learned: [
        "That building is the easy part and getting users is the hard part. The product worked, but many people who needed it never heard of it.",
        "If I did it again, I’d understand exactly who it’s for first, and start reaching them from day one.",
      ],
      link: ["Here: [makemyaisite.com](https://www.makemyaisite.com/), and [the case study](/case-studies/makemyaisite)"],
      templates: ["I designed and coded 10. Six are scrolling portfolios and three work like a desktop (Windows XP, Windows 11 and macOS). The tenth, a pixel-art game, is coming next."],
      free: ["Yes, it’s free to start. [Try it](https://www.makemyaisite.com/)"],
      tools: ["Next.js, React, TypeScript and Tailwind, with GSAP, Framer Motion and Lenis for the motion."],
    },
    roofbros: {
      name: "RoofBros",
      re: /roof ?bros?|roofing|roofers?|smart quote/,
      about: [
        "RoofBros is an iOS and Android app for Australian roofers. They measure a roof from aerial photos, quote the job and order materials from their phone.",
        "I was the only designer: UX, UI, the design system and a working prototype. 74 screens.",
        "[Read the case study](/case-studies/roofbros)",
      ],
      problem: [
        "The old web tool was made for a homeowner getting one estimate. I pictured a roofer quoting three to five times a day, on a roof, in the sun, often in gloves.",
        "So I made the job the centre of the app, not the quote. One address holds the measurement, quotes, photos and deliveries.",
      ],
      process: [
        "I started from a five-line brief: no flows, no wireframes. I took the real data from the old tool and left its structure behind.",
        "Then I ran the developer’s calculator against my own screens. Most of my numbers were wrong, and three inputs it needed weren’t being asked for anywhere. I fixed those, and removed five features I’d already built.",
        "[More in the case study](/case-studies/roofbros)",
      ],
      role: ["Everything on the design side: UX, UI, flows, design system and prototype. I was the only designer on it."],
      result: ["The client approved the design and flow, and it went into build. They asked for more tile details and some new wording, not changes to the structure."],
      time: ["Four days, including the prototype and the client’s approval. 74 screens in total."],
      learned: ["To check my work against the real thing. I’d made up quantities that looked right, and the actual calculator proved most of them wrong."],
      link: ["There’s no public link while it’s being built. The main screens are in [the case study](/case-studies/roofbros)."],
      removed: ["Five features I’d already built. One was a glossary of trade words, until I realised that explaining a roofer’s own words back to them is rude. Another was a Deliveries tab, because a delivery belongs to a job."],
      look: ["One accent colour, a tile maroon, so the important thing is easy to spot in the sun. And two shapes: anything square is information, anything pill-shaped you can tap."],
      tools: ["I built the screens in HTML and CSS instead of Figma, so the design system really runs and the prototype behaves like an app."],
    },
    dsol: {
      name: "DSOL",
      re: /\bd ?sol\b|\bhrm?s?\b app|internal app|attendance/,
      about: [
        "DSOL is the app Designing Solutions runs its workday on: jobs, attendance, leaves, expenses and more, on iOS and Android. An admin panel and a training app go with it.",
        "One app had to fit survey, CAD, IT and HR, who all do completely different work. I was the only product designer on it.",
        "[Read the case study](/case-studies/dsol)",
      ],
      problem: [
        "Survey, CAD, IT and HR need completely different things, and it all ran on Telegram, Excel and a paper register. Two apps would have covered it, but nobody wants to check in on one app and work in another.",
        "So it’s one app, with four tabs and one hub. Anything you can’t access is greyed out, not hidden, so the app never looks empty.",
      ],
      process: [
        "Fewer tabs, not more: Home, Jobs, Attendance, Profile. Everything else is one tap away in a quick-actions hub.",
        "I’d already designed the company’s websites, so I knew how its field teams work. [More here](/case-studies/dsol)",
      ],
      role: ["I was the only product designer on the app, the admin panel, the training app and the company’s three websites. The in-house team built the app."],
      result: ["100+ employees use it daily. Office staff open it 5 to 6 times a day, field crews 20+ times. What they mention most is how easy it is to get around."],
      time: ["About two weeks for the mobile app’s full UI, UX and flow. It went fast because I already knew the company."],
      look: ["The colours come from the company logo, and they became the app’s four themes: DS Core (blue), DS Bloom (green), DS Spark (orange) and DS Shadow (dark). [See them here](/case-studies/dsol#look)"],
      link: ["It’s an internal app, so there’s no public link. [The case study](/case-studies/dsol) shows how it works."],
    },
    hkl: {
      name: "HKL Community App",
      re: /\bhkl\b|spiritual|humility|mindful(ness)?|babaji|community app/,
      about: [
        "HKL is an app for a global community built on Humility, Kindness and Love: a short guided practice each day, and a warm place to belong.",
        "I designed it alone, end to end: research, onboarding, design system and 27 screens.",
        "[Read the case study](/case-studies/hkl)",
      ],
      problem: [
        "The community lived in scattered WhatsApp groups, and the team was afraid people would join and disappear.",
        "So I designed a two-minute daily practice, with a streak and a gentle nudge to come back.",
      ],
      process: [
        "Before any screen, I asked the team one question: if someone joined and never came back, why? Their answers gave us the streak, the global ranking and the quote notifications. None were in the brief.",
        "The brief was also for a website. I suggested an app, because a daily habit belongs on your phone. [More here](/case-studies/hkl)",
      ],
      role: ["I was the solo product designer, end to end."],
      result: ["27 screens in two weeks, signed off by the core team."],
      time: ["Two weeks, and that included a web draft before we moved to an app."],
      learned: ["That trust is the hardest thing to design for. Generic quotes felt hollow. The teacher’s own words made it feel like it belonged to them."],
      look: ["Calm and warm: forest green, olive and an off-white like stone, with a little terracotta. The quotes are set in Playfair Display, so you slow down and read them. [The style guide has it all](https://hkl-global.vercel.app/style-guide)"],
      link: ["[Try the prototype](https://hkl-global.vercel.app/prototype), or [read the case study](/case-studies/hkl)"],
    },
    woblo: {
      name: "Woblo",
      re: /\bwoblo\b|chrome extension|browser extension/,
      about: [
        "Woblo is a free Chrome extension. It grabs any website’s colors, fonts and images, ready to use in Figma, Tailwind or CSS.",
        "35,000+ downloads and 5 stars on the Chrome Web Store. It’s on Firefox too. [Take a look](https://woblo.in)",
      ],
      result: ["35,000+ downloads and 5 stars on the Chrome Web Store. It’s been featured on Refs.gallery, One Page Love and Landingfolio."],
      link: ["Here you go: [woblo.in](https://woblo.in)"],
    },
    valentine: {
      name: "Will You Be My Valentine",
      re: /valentines?/,
      about: [
        "A small playful page for asking someone to be your valentine. It went viral: 37.5k+ visitors with no ads and no budget.",
        "It also reached the Top 10 trending on Muzli. [Try it](https://willyoubmyvalentine.vercel.app)",
      ],
      result: ["37.5k+ visitors, no ads, no budget, and Top 10 trending on Muzli."],
      link: ["Here: [willyoubmyvalentine.vercel.app](https://willyoubmyvalentine.vercel.app)"],
    },
    prompts: {
      name: "AI Best Prompts",
      re: /best prompts?|prompt library|ai prompts?/,
      about: [
        "AI Best Prompts is a free library of copy-paste prompts for Claude, ChatGPT, Gemini and more.",
        "People find it through search: 79.7k+ Google impressions and 5.4k+ clicks. [Open it](https://aibestprompts.in)",
      ],
      result: ["79.7k+ Google impressions and 5.4k+ clicks, and it launched on Product Hunt and Peerlist."],
      link: ["Here: [aibestprompts.in](https://aibestprompts.in)"],
    },
    morpheus: {
      name: "Studio Morpheus",
      re: /morpheus/,
      about: [
        "Studio Morpheus is a branding and design studio in Ahmedabad. They hired me directly for their website, and I built it around an identity all its own.",
        "[See it live](https://studio-morpheus.vercel.app/)",
      ],
      role: ["The website’s design and development. It was a direct freelance project."],
      link: ["Here: [Studio Morpheus](https://studio-morpheus.vercel.app/)"],
    },
    shave: {
      name: "Shave to Pay",
      re: /shave|razorpay|razor/,
      about: [
        "A fun concept I made around Razorpay: India’s smoothest checkout, now for your face. You shave to pay.",
        "It’s my own idea, not client work. [Try it](https://payforrazor.netlify.app/) or [see it on Dribbble](https://dribbble.com/shots/27902185-Shave-to-pay-Razorpay-checkout-concept)",
      ],
      role: ["The concept and the design. It’s a personal project, not work for Razorpay."],
      link: ["[Try it here](https://payforrazor.netlify.app/)"],
    },
    baysics: {
      name: "Baysics",
      re: /baysics|restaurant/,
      about: [
        "Baysics is a bilingual training app for restaurants. Every new hire learns the restaurant’s own recipes, in English or Spanish.",
        "I was the only product designer: research, UX, UI and the brand. I also designed and coded its website, and did the SEO and marketing. It came through my agency.",
        "[Read the case study](/case-studies/baysics) or [see the site](https://www.baysics.app/)",
      ],
      problem: [
        "A restaurant’s training app is meant to keep recipes consistent, but the one our client’s team had opened on a news feed, and people avoided it.",
        "So I built the cook’s home around one question: what should I do right now? Today’s tasks come first, and promos sit below them.",
      ],
      process: [
        "I talked with the client, who works in Canadian restaurants, and his colleagues, and took five similar tools apart. Then I designed the cook’s home three times, each round simpler than the last.",
        "He pushed back on some of my ideas, and he was right about sign-in: each person needs their own training record. [More in the case study](/case-studies/baysics)",
      ],
      role: ["I was the only product designer: research, UX, UI and brand. I also designed and coded the landing page, and did the SEO and marketing. One developer built the app."],
      result: ["The employee app, admin console, brand and website have all shipped. A restaurant group in Canada is looking at it now, so there are no usage numbers yet."],
      time: ["Six weeks, from the idea to launch."],
      learned: ["That in a training app, a record that belongs to one person matters more than two seconds saved at sign-in. Next time I’d watch a cook use it on a real shift, early."],
      look: ["Maroon, tomato and cream, with Instrument Serif for the headings and Inter for everything else. [See it in the case study](/case-studies/baysics)"],
      tools: ["I designed it in Claude’s design canvas, and built the landing page in Next.js."],
      link: ["Here: [baysics.app](https://www.baysics.app/), and [the case study](/case-studies/baysics)"],
    },
    designmd: {
      name: "design.md",
      re: /design ?\. ?md|design ?md\b|token extractor|open ?source/,
      about: ["design.md is an open-source tool that pulls the design tokens out of a website. It has 76 stars on GitHub. [See the repo](https://github.com/sunil-dsb/design.md)"],
      link: ["[It’s on GitHub](https://github.com/sunil-dsb/design.md)"],
    },
    traya: {
      name: "Traya International",
      re: /\btraya\b/,
      about: ["Traya International is an export and import company in India. They hired me directly for their website. [See it](https://www.trayaexim.com/)"],
      link: ["Here: [trayaexim.com](https://www.trayaexim.com/)"],
    },
    mountain: {
      name: "Mountain Bird Bagpackers",
      re: /mountain ?bird|bag ?packers|backpackers|treks?\b/,
      about: ["Mountain Bird Bagpackers runs group trips and treks. I did the development, SEO and a CMS, so their team can update the site themselves. [See it](https://www.mountainbirdbagpackers.com)"],
      link: ["Here: [mountainbirdbagpackers.com](https://www.mountainbirdbagpackers.com)"],
    },
    roadside: {
      name: "Roadside Coder redesign",
      re: /roadside/,
      about: ["I use the Roadside Coder course app every day, so I redesigned it from scratch. It’s self-initiated, not client work.", "[Read the case study](/case-studies/roadsidecoder), or [open it in Figma](https://www.figma.com/design/w4v7jpt2IbIFyO19qCwGo3/Workspace?node-id=26-4610)"],
      problem: ["It felt like an app from the 1990s. The home screen showed me the same course twice, one I’d already bought, and my progress was hidden in a menu. Other students wanted better too, in its forum and on Discord.", "So I put your own progress first: a daily streak, this week’s numbers, and a progress bar on every section."],
      result: ["I sent it to the founder on WhatsApp, and he replied “good job, keep going”. It couldn’t ship, because an outside company manages the app."],
      time: ["Two days, in Figma."],
      role: ["All of it. Nobody asked me to, I’m just a student on the app who wanted it to be better."],
      link: ["[Open it in Figma](https://www.figma.com/design/w4v7jpt2IbIFyO19qCwGo3/Workspace?node-id=26-4610)"],
    },
    oops: {
      name: "Oops Hubby",
      re: /oops|hubby/,
      about: ["Oops Hubby is a silly little AI tool that writes creative excuses for husbands. It’s had 2,500+ visitors. [Your turn](https://oopshubby.vercel.app)"],
      link: ["Here: [oopshubby.vercel.app](https://oopshubby.vercel.app)"],
    },
    mosaic: {
      name: "Mosaic Effect Tool",
      re: /mosaic/,
      about: ["It turns any image into a mosaic of circles or squares that reacts to your mouse. [Play with it](https://www.mosaiceffect.in)"],
      link: ["Here: [mosaiceffect.in](https://www.mosaiceffect.in)"],
    },
    jufa: {
      name: "Jufa Architectures",
      re: /jufa|architecture firm/,
      about: ["Jufa is an architecture and interior-design firm. I made their marketing site through my agency. [Take a look](https://jufaarkitekt.com/)"],
      link: ["[Here it is](https://jufaarkitekt.com/)"],
    },
    prep: {
      name: "the FBA prep site",
      re: /\bfba\b|prepvia|fulfil+ment|\b3pl\b/,
      about: ["It’s the website for an automation-first FBA prep service, made through my agency. [Take a look](https://prepvia.vercel.app/)"],
      link: ["[Here it is](https://prepvia.vercel.app/)"],
    },
    chef: {
      name: "Served AI Chef",
      re: /ai ?chef|served|recipes?/,
      about: ["Served AI Chef turns a photo of your fridge into recipes you can cook right now, step by step. [Take a look](https://github.com/atishaytuli07/ai-chef)"],
      link: ["[Here it is](https://github.com/atishaytuli07/ai-chef)"],
    },
    blink: {
      name: "Blink AI",
      re: /blink|pdf summar/,
      about: ["Blink AI turns long PDFs into short, clear summaries in seconds. [Take a look](https://github.com/atishaytuli07/Blink-AI)"],
      link: ["[Here it is](https://github.com/atishaytuli07/Blink-AI)"],
    },
    meeeezy: {
      name: "Meeeezy",
      re: /mee+zy|yeezy/,
      about: ["Meeeezy is a full-stack clone of Yeezy.com, with Next.js, Headless WordPress and Stripe checkout. I built it as practice. [Take a look](https://github.com/atishaytuli/Meeeezy)"],
      link: ["[Here it is](https://github.com/atishaytuli/Meeeezy)"],
    },
    annotations: {
      name: "Annotations",
      re: /annotations?|sticky notes?/,
      about: ["Annotations is a minimal sticky-notes app: put a note anywhere, drag it, change its color. Nothing extra. [Take a look](https://annotationsdocs.vercel.app)"],
      link: ["[Here it is](https://annotationsdocs.vercel.app)"],
    },
    autographica: {
      name: "Autographica",
      re: /autographica|signature/,
      about: ["Autographica lets you draw your signature, style it and save it as an image. It’s free. [Take a look](https://atishaytuli07.github.io/autographica)"],
      link: ["[Here it is](https://atishaytuli07.github.io/autographica)"],
    },
  };

  /* What someone wants to know about a project, checked in this order. */
  var ASPECTS = [
    ["templates", /templates?\b/],
    ["free", /\bfree\b|\bpaid\b/],
    ["removed", /delet\w*|\bremoved?\b|\bcut\b|threw away/],
    ["look", /\bfonts?\b|typefaces?|typograph\w*|colou?rs?\b|palette|themes?\b|design system|style ?guide/],
    ["learned", /\blearn(ed|t|ing)?\b|mistakes?|differently|regrets?|lessons?|seekh/],
    ["time", /how long|how many (days|weeks|months)|timeline|time (did|take)|\bdays\b|\bweeks\b|kitna (time|samay)/],
    ["result", /results?\b|impact|outcomes?|numbers|metrics|\busers\b|downloads|visitors|success|how did it (go|do|perform|turn out)|traffic/],
    ["problem", /problems?\b|challeng\w*|hard(est)?\b|difficult|pain ?points?|\bwhy\b/],
    ["process", /\bresearch\b/],
    ["role", /\brole\b|your part|did you do|you did|contribut\w*|responsib\w*|\balone\b|\bteam\b|who (designed|built|made)/],
    ["tools", /tech ?stack|\bstack\b|tools?\b|\btech\b|technolog\w*|built with|made with|\bfigma\b|\breact\b|\bcode\b/],
    ["process", /process|approach|how (did|do) you|\bhow\b|decisions?|research|solv\w*|solution|steps?|kaise/],
    ["link", /links?\b|\burl\b|website|\blive\b|prototype|demo|try (it|this)|see (it|this)|show me|visit|open it/],
  ];

  /* ---------------- What I know: everything else ----------------
     "firm" topics win over a follow-up about the last project, so
     "how much do you charge?" is never read as a question about it. */
  var DIRECT = "That one is better answered directly.";
  var TOPICS = [
    {
      id: "private",
      firm: true,
      re: /salary|\bctc\b|\blpa\b|salary package|notice period|when can you (join|start)|how (fast|soon|quickly) can you (join|start)|joining date|(leave|leaving|left|quit) your|weekends?|overtime|relocat\w*|(your|ur) (phone|mobile|number)|(phone|mobile) (number|no)\b|whats ?app|call you|(your|home) address|are you (guys |also )?hiring|\bage\b|how old|married|girlfriend|boyfriend|relationship|religion|caste|politic\w*|family|parents/,
      say: [DIRECT, "Drop me an email and I’ll reply myself."],
      mail: true,
    },
    {
      id: "price",
      firm: true,
      re: /pric(e|es|ing)|\bcosts?\b|charge|\brates?\b|budget|quotation|how much (is|for|would|will|does|do i|money)|\bfees?\b|kitna (paisa|lete|loge|charge)|paise/,
      say: ["It depends on what you need, so I don’t have one fixed price.", "Send me two or three lines about the project and when you need it. I’ll tell you honestly what it takes."],
      mail: true,
    },
    {
      id: "whyme",
      firm: true,
      re: /why (should|would) (we|i|you|anyone)( \w+)? (hire|pick|choose|work)|why you\b|makes you (different|special|unique|stand)|stand out|set you apart|different from other/,
      say: {
        c: ["I question the brief before I draw anything. For RoofBros I dropped the old structure completely, because it was built for the wrong person.", "And I check my own work. I ran the real calculator against my screens, found my numbers were wrong and fixed them."],
        m: ["You get one person for both halves. I design it, then build it, so nothing is lost in a handoff.", "And I care what happens after launch. MakeMyAISite got its 40,000+ visitors without any ads."],
      },
      mail: true,
      next: ["Tell me about RoofBros", "How do you work?"],
    },
    {
      id: "hire",
      firm: true,
      re: /\bhir(e|ing)\b|full ?time|looking for (a |an |any )?(new )?(job|work|role)|(can|could|will|would) you (design|make|create|build) (me|us|my|our|an?)\b|open to (work|roles?|job)|job (offer|opening|opportunity)|opportunit\w*|contract\b|(are|when are) you (\w+ )?(available|free)|your availability|freelanc\w*|work (together|with (you|me))|collab\w*|new project|build (me|my|us|our)|(need|want|looking for) an? (\w+ )?(designer|developer|website|app|portfolio)|design (my|our|me)|\b(i|we) have an? (\w+ )?(project|opening|role|position|opportunity)\b|working with you|recruit\w*|vacanc\w*|join (us|our)|internship/,
      say: {
        c: ["Yes, I’m open to product design roles, and I take on freelance projects too.", "Tell me what you’re working on and I’ll get back to you."],
        m: ["Yes, I’m open to full-time design engineer roles, and I take on freelance projects too.", "You’d get both in one person: the design eye, and the code to back it up."],
      },
      mail: true,
      next: ["Where do you work now?", "What are you best at?"],
    },
    {
      id: "resume",
      firm: true,
      re: /resumes?\b|\bres(me|um|ueme|umee)\b|\bcv\b|bio ?data|curriculum/,
      say: ["Here you go: [my resume](https://drive.google.com/file/d/1zkd7WxHSsdg4AaMW8SZwaD2NVFrnOlsj/view). It opens as a PDF, and you can download it from there."],
      next: ["What’s your best project?", "Can I hire you?"],
    },
    {
      id: "contact",
      firm: true,
      re: /contact|e-?mail|\breach\b|get in touch|connect|linked ?in\b|twitter|dribbble|social (media|links?|handles?)|socials|message you|dm you|talk to you|github|instagram|baat karni/,
      say: [
        "Email is the fastest: [" + EMAIL + "](mailto:" + EMAIL + ")",
        "I’m also on [LinkedIn](https://www.linkedin.com/in/atishaytuli07/), [X](https://x.com/atishaytuli07), [Dribbble](https://dribbble.com/atishaytuli07) and [GitHub](https://github.com/atishaytuli07).",
      ],
    },
    {
      id: "praise",
      firm: true,
      re: /^(what an? |very )?(nice|great|cool|awesome|beautiful|amazing|good|lovely) (\w+ )?(portfolio|site|website|work|designs?)$|^(i )?(really )?(love|like) (your|this|the) (portfolio|site|website|work|designs?)$/,
      say: ["Thank you, that means a lot. Anything you’d like to know more about?"],
      next: ["What’s your best project?", "How do you work?", "Can I hire you?"],
    },
    {
      id: "call",
      firm: true,
      re: /(schedule|book|set ?up|arrange|have|hop on|get on) (a |an )?(\w+ )?(call|meeting|chat|interview)\b|calendly|\bmeet you\b/,
      say: ["Happy to talk. Send me an email with a time or two that suits you, and a line about what it’s for."],
      mail: true,
    },
    {
      id: "help",
      firm: true,
      re: /^(help|menu|options|start|what (can|should) i ask|what (do|can) you (know|answer))\b/,
      say: ["You can ask about my projects, how I work, my experience, or hiring me. Here are a few to start with:"],
      next: ["What do you do?", "Show me other projects", "How do you work?", "Can I hire you?"],
    },
    {
      id: "bot",
      firm: true,
      re: /are you (an? )?(real|bot|ai(?![- ]native)|robot|human|chat ?gpt|gpt|machine)|is this (an? )?(real|bot|ai|automated|human|chat ?gpt)|(am i|who am i) (talking|chatting)|real person/,
      say: ["Not live, and not AI either. These are answers written in advance, so nothing here is made up on the spot.", "If you want the real me, email works."],
      mail: true,
    },
    {
      id: "figma",
      firm: true,
      re: /figma (\w+ )?(projects?|files?|links?|works?|designs?|prototypes?|portfolio)\b|\b(show|see|open|share|send|view|have)\b.*\bfigma\b|(projects?|work|designs?|anything|something) (\w+ )?(in|on) figma|why (not|no) figma|don'?t (you )?use figma/,
      say: [
        "Here’s one: [my Roadside Coder redesign in Figma](https://www.figma.com/design/w4v7jpt2IbIFyO19qCwGo3/Workspace?node-id=26-4610). I use that course app every day, so I redesigned it from scratch.",
        "I’m also working on being an AI-native designer. I usually know what I want to build and how, so I often skip Figma, go straight to Claude Canvas or HTML, and code it myself. It saves a lot of time.",
      ],
      next: ["Tell me about RoofBros", "How do you work?"],
    },
    {
      id: "vibecode",
      firm: true,
      re: /ai[- ]native|claude canvas|(use|using|with|by) (ai|claude|chat ?gpt)\b|vibe ?cod\w*|\bcursor\b|ai tools?|copilot/,
      say: {
        c: ["I use it, like everyone does. But the decisions are mine: what the problem is, what to cut, what to keep."],
        m: ["I use it, like everyone does. But I’m not a vibe coder. I write the code myself and I know what it’s doing."],
      },
    },
    {
      id: "thissite",
      re: /this (site|website|portfolio|page)|your (own )?(site|website)\b|made (this|your) portfolio|(design|build|make|made|code|built) this$/,
      say: {
        c: ["It has two sides: Creative for my design work, Minimal for design and code together. You can switch at the top.", "There are small things to find too. Try dressing up the little me at the bottom of the page."],
        m: ["It’s my own: plain HTML, CSS and JavaScript, no framework, so it stays quick.", "It has two sides: Minimal for design and code together, Creative for just the design work. You can switch at the top."],
      },
      next: ["What’s your best project?"],
    },
    {
      id: "title",
      re: /your (job )?(title|designation)|are you an? (\w+ ){0,2}(designer|engineer)\b|what is (an? )?design engineer|(designer or|or a) developer/,
      say: ["I’m a design engineer. I work out what a product should be, design it, and then build the front end myself."],
      next: ["What’s your best project?", "Where do you work now?"],
    },
    {
      id: "tools",
      re: /(favou?rite|best|which|what) (\w+ )?(tools?|software)\b/,
      say: ["Figma and Claude Canvas to design, React and Next.js to build, and GSAP to make it move."],
      next: ["How do you work?"],
    },
    {
      id: "reviews",
      re: /testimonials?|clients? (say|think)|\breviews\b|references?\b/,
      say: ["I don’t have quotes to show here. What I can tell you is that the RoofBros client approved the design and flow, and HKL’s core team signed off all 27 screens."],
      next: ["Tell me about RoofBros", "Tell me about HKL"],
    },
    {
      id: "saas",
      re: /\bsaas\b|dashboards?|admin panels?|web ?apps?\b|\bb2b\b/,
      say: ["Yes. I designed the admin panel for DSOL, the owner’s console for Baysics, and the whole flow of MakeMyAISite, which is a live SaaS product."],
      next: ["Tell me about DSOL", "Tell me about Baysics"],
    },
    {
      id: "mobile",
      re: /mobile|\bios\b|android|(do|design|make|build) apps\b|app design/,
      say: ["Yes. RoofBros, DSOL and HKL are all iOS and Android apps I designed. What I build myself is for the web."],
      next: ["Tell me about RoofBros", "Tell me about HKL"],
    },
    {
      id: "branding",
      re: /brand(ing)?\b|\blogos?\b|identity/,
      say: ["A little. I made the logo for MakeMyAISite. But most of my work is products and websites."],
      next: ["Tell me about MakeMyAISite"],
    },
    {
      id: "research",
      re: /(user|ux) (research|testing|interviews?)|usability|\bresearch\b/,
      say: ["Yes, as much as the project allows. For HKL I talked to the core team before drawing a single screen, and it gave us three features nobody had asked for.", "On RoofBros I didn’t get to test with real roofers. That’s the first thing I’d do next."],
      next: ["Tell me about HKL", "Tell me about RoofBros"],
    },
    {
      id: "a11y",
      re: /accessib\w*|\ba11y\b|\bwcag\b|screen reader/,
      say: ["Yes. Proper HTML, everything works from the keyboard, readable contrast, and less motion for people who ask for it. This site is built that way too."],
    },
    {
      id: "threed",
      re: /\b3 ?d\b|three ?js|shaders?|webgl/,
      say: ["A little, for fun. I built a 3D slider with Three.js and custom shaders. It’s under Creative coding on this page."],
    },
    {
      id: "python",
      re: /\bpython\b|\bflask\b/,
      say: ["Only for small things. I once built a scraper for shopping sites with Python and Flask. Day to day I write TypeScript."],
    },
    {
      id: "team",
      re: /\bteam\b|collaborat\w* with (dev|eng)\w*|hand ?off|work with (developers|engineers|others)/,
      say: ["Yes. On DSOL I handled all the design and the in-house team built it. On MakeMyAISite I worked with a frontend and a backend developer."],
      next: ["Tell me about DSOL", "How do you work?"],
    },
    {
      id: "casestudies",
      re: /case ?stud(y|ies)/,
      say: [
        "There are six, each with the problem, the decisions and how it turned out:",
        "[MakeMyAISite](/case-studies/makemyaisite): show the product before the signup\n[RoofBros](/case-studies/roofbros): 74 screens for roofers\n[HKL](/case-studies/hkl): a daily habit people come back to\n[DSOL](/case-studies/dsol): one app for every role\n[Baysics](/case-studies/baysics): training for restaurant kitchens\n[Roadside Coder](/case-studies/roadsidecoder): a course app, redesigned",
      ],
      next: ["Tell me about RoofBros", "Tell me about DSOL"],
    },
    {
      id: "best",
      re: /(best|favou?rite|proud\w*|top|strongest|biggest) (\w+ ){0,3}(projects?|works?|thing|design|product)|proud of|start with|(challenging|hardest|toughest|difficult) project|which (project|one) should/,
      say: [
        "I’d start with RoofBros for how I think. I had a five-line brief and ended up with 74 screens, after deleting five features I’d already built.",
        "And MakeMyAISite for reach: 40,000+ visitors, all organic.",
      ],
      next: ["Tell me about RoofBros", "Tell me about MakeMyAISite"],
    },
    {
      id: "clients",
      re: /clients?\b|agency|who have you worked (with|for)|industr\w*|countr(y|ies)/,
      say: [
        "I’ve shipped 15+ client sites at Designing Solutions, for clients across the US, Canada, UAE, Australia and India.",
        "Some people hired me directly too, like [Studio Morpheus](https://studio-morpheus.vercel.app/) and [Traya International](https://www.trayaexim.com/).",
      ],
      next: ["Tell me about Studio Morpheus", "Can I hire you?"],
    },
    {
      id: "awards",
      re: /awards?|achievements?|featured|recogni[sz]\w*|nominat\w*|\bmuzli\b|\bpress\b|visitors|traffic|how many (users|people)|downloads|biggest numbers/,
      say: [
        "Four products I’ve worked on have had nearly 150,000 visitors between them.",
        "This portfolio was nominated for Muzli Picks, WD Awards and Top Design King, and my work has been featured on 10+ platforms. All organic, none of it paid for.",
        "It also scores 100 in all four Google PageSpeed categories on mobile: performance, accessibility, best practices and SEO.",
      ],
      next: ["What’s your best project?"],
    },
    {
      id: "process",
      re: /(your|design|work|working) process|how do you (work|design|start|approach|think)|approach|philosophy|methodology|kaise (kaam|design)/,
      say: [
        "I start with who it’s really for and what’s getting in their way. Usually the brief and the real problem aren’t the same thing.",
        "Then I pick one clear decision, design around it, check it against real data, and remove whatever doesn’t help.",
      ],
      next: ["Show me an example", "What’s your best project?"],
    },
    {
      id: "example",
      re: /^(show|give) me an example|\ban example\b/,
      say: [
        "On MakeMyAISite, people were leaving at the signup wall. The easy fix was a nicer form.",
        "I moved the signup to the end instead, so you watch your portfolio get built first. [Here’s how that went](/case-studies/makemyaisite)",
      ],
      about: "makemyaisite",
    },
    {
      id: "education",
      re: /educat\w*|degree|college|universit\w*|\bstudy\b|studied|b ?tech|self ?taught|how did you (learn|start|get into|become)|background|padh\w*|(a|still) student|graduat\w*/,
      say: {
        c: ["I’m self-taught as a designer. I did a B.Tech at Sardar Beant Singh State University from 2021 to 2025, and learned by taking apart websites I liked and rebuilding them."],
        m: ["I’m self-taught. I did a B.Tech at Sardar Beant Singh State University from 2021 to 2025, and got serious in my third year, by taking apart websites I liked and rebuilding them."],
      },
      next: ["Where do you work now?"],
    },
    {
      id: "experience",
      re: /experience(?! (in|with)\b)|how many years|where do you work|working on (now|right now|these days|currently)|current(ly)? (work|job|company|role)|work(ing)? (now|at|for)|designing solutions|company|kaha(n)? kaam|\bjob\b/,
      say: {
        c: ["I’m a design engineer at [Designing Solutions](https://www.designingsolutions.co.in/). I joined as an intern in January 2025.", "Since then I’ve shipped 15+ client sites and designed the app the company runs on."],
        m: ["I’m a design engineer at [Designing Solutions](https://www.designingsolutions.co.in/). I joined as an intern in January 2025.", "Since then I’ve shipped 15+ client sites and designed the app the company runs on."],
      },
      next: ["Tell me about DSOL", "Can I hire you?"],
    },
    {
      id: "where",
      re: /where (are you|do you live|in india)|mohali|\bbased\b|location|time ?zone|which (city|country)|remote(ly)?|kaha(n)? (se|rehte)|from india/,
      say: ["I’m in Mohali, India, and I’ve worked with clients in the US, Canada, UAE and Australia from here."],
      next: ["Can I hire you?"],
    },
    {
      id: "seo",
      re: /\bseo\b|\baeo\b|search (engine|ranking)|rank on google/,
      say: ["Yes, on-page SEO. MakeMyAISite is #1 on Google for “ai linkedin portfolio maker”, and Google’s AI Overview and ChatGPT name it too. All of its traffic is organic."],
      next: ["Tell me about MakeMyAISite"],
    },
    {
      id: "code",
      re: /\b(do|can|could) you (also |even )?(code|develop|program|build)|\bcoding\b|front ?end|tech ?stack|\bstack\b|\breact\b|next ?js|\bgsap\b|javascript|typescript|tailwind|framer|three ?js|\bdeveloper\b|html|\bcss\b|lenis/,
      say: {
        c: ["Yes, I can build what I design. It keeps me honest about what’s possible.", "Switch to Minimal at the top of the page to see that side of my work."],
        m: ["Yes. I build in React and Next.js with TypeScript and Tailwind, and I use GSAP, Framer Motion and Lenis for motion.", "I design it first, in Figma or Claude Canvas, then build it myself, so nothing gets lost in between."],
      },
      next: ["What’s your best project?", "Can I hire you?"],
    },
    {
      id: "skills",
      re: /skills?\b|tools?\b|\bfigma\b|good at|best at|speciali[sz]\w*|strengths?|expertise|services|what can you (do|offer|design)|what do you (offer|design)|kya (karte|kar sakte)|prototyp\w*|design systems?|\bui\b|\bux\b|animation|motion/,
      say: {
        c: ["Product design from start to finish: finding the real problem, flows, UI, design systems and prototypes people can actually tap through. Mostly in Figma.", "I’m best when the brief is messy and someone has to decide what matters."],
        m: ["I design interfaces in Figma or Claude Canvas, then build them in React and Next.js, with the motion in GSAP. One person from first sketch to live site.", "I also do design systems, prototypes and on-page SEO."],
      },
      next: ["How do you work?", "What’s your best project?"],
    },
    {
      id: "weakness",
      re: /weakness\w*|\bfail(ed|ure|ures)?\b|rejected/,
      say: [
        "My first SaaS landing page got rejected twice. An outside product designer said it was too general, not about one specific problem.",
        "That was hard to hear. I took every note and kept going, and that page is the MakeMyAISite site that’s live now.",
      ],
      about: "makemyaisite",
    },
    {
      id: "projects",
      re: /projects?\b|portfolio|your works?\b|\bworks?\b|what have you (made|built|designed|done)|products?\b|\bapps?\b|websites?\b|kaam|made this/,
      say: [
        "The ones people ask about most:",
        "MakeMyAISite: your LinkedIn, turned into a portfolio\nRoofBros: a quoting app for roofers\nDSOL: the app 100+ people run their workday on\nHKL: a daily practice app for a global community\nBaysics: a training app for restaurants\nWoblo: a Chrome extension with 35,000+ downloads",
        "Which one do you want to hear about?",
      ],
      next: ["MakeMyAISite", "RoofBros", "DSOL", "HKL", "Baysics", "Woblo"],
    },
    {
      id: "who",
      re: /who (are|r) (you|u)|who is (atishay|he|this)|about (you|yourself|atishay|him)|your story|introduce|your name|what do you do(?! for (fun|hobby))|atishay|kaun (ho|hai)|\brole\b/,
      say: {
        c: ["I’m Atishay, a design engineer at Designing Solutions. I design apps, dashboards and websites that people get on the first try.", "My work includes an app 100+ people use every day, and a product with 40,000+ visitors."],
        m: ["I’m Atishay, a design engineer at Designing Solutions. I design in Figma or Claude Canvas, then build it in React and Next.js.", "My products have drawn nearly 150,000 visitors, and I’ve shipped 15+ client sites."],
      },
      next: ["What’s your best project?", "How do you work?"],
    },
    {
      id: "thanks",
      re: /^(ok(ay)?|cool|nice|great|awesome|thanks?|thank you|thx|shukriya|dhanyavad|got it|perfect|love (it|this)|amazing|good(?! (morning|afternoon|evening|night))|badhiya|mast)\b/,
      say: ["Thank you, that’s kind of you. Ask me anything else, or email me if you’d like to talk properly."],
    },
    {
      id: "bye",
      re: /^(bye|goodbye|see (you|ya)|good ?night|alvida)\b/,
      say: ["Thanks for stopping by. See you around."],
    },
    {
      id: "hello",
      re: /^(hi+|hii*y+a?|hey+|h[ae]l+o+|hlo+|yel+o+|yo+|hola|namaste|namaskar|sat sri akal|sup|good (morning|afternoon|evening)|kaise ho|kya haal|how are you|how (is it|are things) going|what is up)\b/,
      say: ["Hello! Great to have you here. I’m Atishay, a design engineer: I design products, then build them too.", "Ask me about a project, my experience, or how to work with me."],
      next: ["What do you do?", "What’s your best project?", "Can I hire you?"],
    },
  ];

  var START = ["Who are you?", "What’s your best project?", "Can I hire you?"];
  var NO_IDEA = ["Good question, but I don’t have an answer ready for it here, and I’d rather not guess.", "Email me and I’ll answer it myself."];

  /* ---------------- Matching ---------------- */
  // Words a typo is corrected to ("projcets" -> "projects").
  var VOCAB = (
    "project projects experience resume contact email salary portfolio process available freelance hire hiring " +
    "design designer developer skills education awards achievements clients company figma problem challenge " +
    "result results research prototype timeline website learned pricing charge price github linkedin dribbble " +
    "makemyaisite roofbros dsol woblo valentine morpheus baysics razorpay mosaic roadside background favourite favorite"
  ).split(" ");
  // Real words that sit one letter from the list above: leave them alone.
  var KEEP = /^(contract|designed|designs|resumes|change|charges|charged|prince|client|skill|award|hired|fire|prices|websites|emails|contacts|learner|resulted|mobile|problems|processes|timezone|timezones)$/;

  function distance(a, b, max) {
    if (Math.abs(a.length - b.length) > max) return max + 1;
    var p2 = [], p = [], i, j;
    for (j = 0; j <= b.length; j++) p[j] = j;
    for (i = 1; i <= a.length; i++) {
      var c = [i];
      for (j = 1; j <= b.length; j++) {
        var cost = a[i - 1] === b[j - 1] ? 0 : 1;
        c[j] = Math.min(p[j] + 1, c[j - 1] + 1, p[j - 1] + cost);
        if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1])
          c[j] = Math.min(c[j], p2[j - 2] + 1); // two letters swapped
      }
      p2 = p;
      p = c;
    }
    return p[b.length];
  }

  function clean(text) {
    var s = text.toLowerCase().replace(/[’‘`]/g, "'").replace(/[^a-z0-9'.\- ]+/g, " ");
    s = s.replace(/\.(?!md)/g, " ").replace(/what'?s\b/g, "what is").replace(/who'?s\b/g, "who is").replace(/how's\b/g, "how is").replace(/\bur\b/g, "your").replace(/\bu\b/g, "you");
    return s.split(/\s+/).filter(Boolean).map(function (w) {
      if (w.length < 6 || KEEP.test(w) || VOCAB.indexOf(w) > -1) return w;
      var max = w.length > 7 ? 2 : 1, best = w, d = max + 1;
      VOCAB.forEach(function (v) {
        // short names are too easy to hit by accident
        if (v.length < 5 || v[0] !== w[0]) return;
        var n = distance(w, v, max);
        if (n < d) { d = n; best = v; }
      });
      return best;
    }).join(" ");
  }

  function aspectOf(q) {
    for (var i = 0; i < ASPECTS.length; i++) if (ASPECTS[i][1].test(q)) return ASPECTS[i][0];
    return "";
  }
  function topicOf(q, firm) {
    for (var i = 0; i < TOPICS.length; i++)
      if ((!firm || TOPICS[i].firm) && TOPICS[i].re.test(q)) return TOPICS[i];
    return null;
  }

  var FOLLOW = { problem: "What was the hard part?", process: "How did you solve it?", role: "What was your role?", result: "How did it turn out?", time: "How long did it take?", learned: "What did you learn?" };
  var last = null, asked = {};

  function projectAnswer(key, aspect) {
    var p = PROJECTS[key];
    if (last !== key) asked = {};
    last = key;
    // "how did you design it" on a small project: tell what there is
    var a = aspect && p[aspect] ? aspect : "about";
    var out = { say: p[a], next: [] };
    if (aspect && !p[aspect]) {
      if (aspect === "link" || asked.about) {
        out.say = ["I haven’t written that part of " + p.name + " down here. Email me and I’ll tell you."];
        out.mail = true;
      }
    }
    asked[a] = 1;
    Object.keys(FOLLOW).forEach(function (k) {
      if (p[k] && !asked[k] && out.next.length < 2) out.next.push(FOLLOW[k]);
    });
    if (out.next.length < 2) out.next.push("Show me other projects");
    return out;
  }

  function answer(text) {
    var q = clean(text);
    var firm = topicOf(q, true);
    var key = Object.keys(PROJECTS).filter(function (k) { return PROJECTS[k].re.test(q); })[0];
    if (firm && firm.id !== "contact" && !(key && (firm.id === "vibecode" || firm.id === "figma" || firm.id === "resume"))) return firm;
    if (key) return projectAnswer(key, aspectOf(q));
    if (firm) return firm;
    // A follow-up about the project we were just on. Questions about me
    // ("your process", "other projects") stay about me.
    var aspect = aspectOf(q);
    var aboutIt = /\b(it|this|that|the)\b/.test(q) || q.split(" ").length < 4 || /your (role|part)|did you/.test(q);
    if (last && aspect && aboutIt && !/projects\b|\bother\b|\bdo you\b|are you|case stud|example|yourself|\bcan you\b|start|experience|\bjob\b|designing solutions|this (site|website|page|portfolio)|your clients/.test(q))
      return projectAnswer(last, aspect);
    var t = topicOf(q, false);
    if (t) {
      if (t.about) { last = t.about; asked = {}; }
      return t;
    }
    if (last && /^(tell me more|more|go on|and|continue|aur|aur batao|explain)\b/.test(q)) {
      var left = Object.keys(FOLLOW).filter(function (k) { return PROJECTS[last][k] && !asked[k]; })[0];
      if (left) return projectAnswer(last, left);
    }
    return { say: NO_IDEA, mail: true, next: ["What’s your best project?", "What do you do?"] };
  }

  /* ---------------- The window ---------------- */
  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text) n.textContent = text;
    return n;
  }
  var DOTS = '<i></i><i></i><i></i>';
  var calm = window.matchMedia("(prefers-reduced-motion: reduce)");

  var root = el("div", "ask");
  var panel = el("section", "ask-panel");
  panel.id = "ask-panel";
  panel.hidden = true;
  panel.tabIndex = -1;
  panel.setAttribute("role", "dialog");
  panel.setAttribute("aria-label", "Ask Atishay");
  var head = el("header", "ask-head");
  var close = el("button", "ask-close");
  close.type = "button";
  close.setAttribute("aria-label", "Close chat");
  close.innerHTML = '<svg viewBox="0 0 12 12" aria-hidden="true"><path d="M3.5 3.5l5 5M8.5 3.5l-5 5" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>';
  head.appendChild(close);
  head.appendChild(el("strong", "", "Messages"));
  var to = el("p", "ask-to", "To: ");
  to.appendChild(el("b", "", "Atishay Tuli"));

  var log = el("div", "ask-log");
  log.setAttribute("role", "log");
  log.setAttribute("aria-label", "Conversation");
  log.tabIndex = 0;
  panel.setAttribute("data-lenis-prevent", "");
  var chips = el("div", "ask-chips");
  var form = el("form", "ask-form");
  var input = el("input", "ask-input");
  input.type = "text";
  input.name = "question";
  input.maxLength = 300;
  input.autocomplete = "off";
  input.placeholder = "Ask about me";
  input.setAttribute("aria-label", "Your question");
  input.setAttribute("enterkeyhint", "send");
  var send = el("button", "ask-send", "Send");
  send.type = "submit";

  form.appendChild(input);
  form.appendChild(send);
  form.appendChild(el("p", "ask-note", "Ready-made answers about my work. No AI."));
  [head, to, log, form].forEach(function (n) { panel.appendChild(n); });
  root.appendChild(panel);
  document.body.appendChild(root);

  // Answers may hold [label](link) and line breaks. Everything goes in as
  // text nodes, so nothing a visitor types is ever read as HTML.
  function fill(node, text) {
    var box = node;
    text.split("\n").forEach(function (line, i, all) {
      if (all.length > 1) node = box.appendChild(el("span", "ask-line"));
      line.split(/(\[[^\]]+\]\([^)]+\))/).forEach(function (part) {
        var m = /^\[([^\]]+)\]\(([^)]+)\)$/.exec(part);
        if (!m) return node.appendChild(document.createTextNode(part));
        var a = el("a", "", m[1]);
        a.href = m[2];
        // new tab, so the conversation is still here afterwards
        if (m[2].indexOf("mailto:") !== 0) { a.target = "_blank"; a.rel = "noopener"; }
        node.appendChild(a);
      });
    });
  }
  function toEnd() { log.scrollTo({ top: log.scrollHeight, behavior: calm.matches ? "auto" : "smooth" }); }
  function bubble(mine, text) {
    var b = el("p", "cb " + (mine ? "cb-you" : "cb-them"));
    if (mine) b.textContent = text; else fill(b, text);
    log.appendChild(b);
    toEnd();
    return b;
  }
  function mailCard(question) {
    var a = el("a", "chat-btn ask-mail", "Email me this question");
    a.href = "mailto:" + EMAIL + "?subject=" + encodeURIComponent("A question from your portfolio") +
      "&body=" + encodeURIComponent("Hi Atishay,\n\n" + question + "\n");
    log.appendChild(a);
    toEnd();
  }
  function setChips(list) {
    chips.textContent = "";
    (list || []).forEach(function (t) {
      var b = el("button", "ask-chip", t);
      b.type = "button";
      b.addEventListener("click", function () { ask(t, true); });
      chips.appendChild(b);
    });
    // They sit at the end of the messages, so the window never re-flows.
    if (chips.childNodes.length) log.appendChild(chips);
    else chips.remove();
    toEnd();
  }

  // One answer at a time: a new question finishes the one being "typed".
  var pending = null, timer = 0;
  function finish() {
    if (!pending) return;
    clearTimeout(timer);
    var p = pending;
    pending = null;
    if (p.dots) p.dots.remove();
    p.left.forEach(function (t) { bubble(false, t); });
    p.done();
  }
  // One pause per answer, not one per bubble: less jumping about.
  function reply(lines, done) {
    finish();
    pending = { left: lines.slice(), done: done };
    if (calm.matches) return finish();
    var p = pending;
    p.dots = el("p", "cb cb-them ask-dots");
    p.dots.innerHTML = DOTS;
    p.dots.setAttribute("aria-hidden", "true");
    log.appendChild(p.dots);
    toEnd();
    timer = setTimeout(function next() {
      if (p.dots) { p.dots.remove(); p.dots = null; }
      bubble(false, p.left.shift());
      if (p.left.length) timer = setTimeout(next, 160);
      else { pending = null; p.done(); }
    }, 550);
  }

  function ask(text, fromChip) {
    text = text.trim();
    if (!text) return;
    finish();
    setChips([]);
    bubble(true, text);
    var a = answer(text);
    var lines = a.say;
    if (!Array.isArray(lines)) lines = document.body.classList.contains("creative-mode") ? lines.c : lines.m;
    reply(lines, function () {
      if (a.mail) mailCard(text);
      setChips(a.next);
    });
    // The chip that was pressed is gone: keep the keyboard in the window.
    // Not on touch, where focusing the input would open the keyboard.
    if (fromChip) (window.matchMedia("(hover: hover)").matches ? input : panel).focus({ preventScroll: true });
  }

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    var t = input.value;
    input.value = "";
    ask(t);
  });

  /* ---------------- Open, close, move ---------------- */
  var phone = window.matchMedia("(max-width: 560px)");
  var placed = false;
  function place(x, y) {
    var maxX = window.innerWidth - panel.offsetWidth - 12, maxY = window.innerHeight - panel.offsetHeight - 12;
    panel.style.left = Math.max(12, Math.min(x, maxX)) + "px";
    panel.style.top = Math.max(12, Math.min(y, maxY)) + "px";
  }
  // The page behind holds still while the window is open.
  function hold(on) {
    document.body.classList.toggle("ask-open", on);
    if (window.lenis) window.lenis[on ? "stop" : "start"]();
  }
  // Older iPhones scroll a locked page anyway: only a conversation long
  // enough to scroll may take a swipe (two fingers still zoom).
  document.addEventListener("touchmove", function (e) {
    if (panel.hidden || e.touches.length > 1 || !e.cancelable) return;
    if (!(log.contains(e.target) && log.scrollHeight > log.clientHeight)) e.preventDefault();
  }, { passive: false });
  function open() {
    panel.hidden = false;
    hold(true);
    say.setAttribute("aria-expanded", "true");
    if (!placed) {
      // just under the bubble it came from
      var r = say.getBoundingClientRect();
      place(r.left, r.bottom + 12);
      placed = true;
    }
    fit();
    if (!log.childNodes.length) {
      bubble(false, "Hello! Great to have you here. I’m Atishay, a design engineer: I design products, then build them too.");
      bubble(false, "What would you like to know?");
      setChips(START);
    }
    if (window.matchMedia("(hover: hover)").matches) input.focus({ preventScroll: true });
    else panel.focus({ preventScroll: true });
  }
  function shut() {
    var inside = panel.contains(document.activeElement);
    panel.hidden = true;
    hold(false);
    placed = false;
    say.setAttribute("aria-expanded", "false");
    if (inside) say.focus({ preventScroll: true });
  }
  say.addEventListener("click", function () { panel.hidden ? open() : shut(); });
  close.addEventListener("click", shut);
  root.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && !panel.hidden) { e.stopPropagation(); shut(); }
  });
  // The bubble lives in Minimal, so the window leaves with it.
  document.addEventListener("folio:mode", function () { if (!panel.hidden) shut(); });

  // Drag it by the title bar (on phones it is a fixed sheet).
  var grab = null;
  head.addEventListener("pointerdown", function (e) {
    if (phone.matches || e.button || close.contains(e.target)) return;
    var r = panel.getBoundingClientRect();
    grab = { x: e.clientX - r.left, y: e.clientY - r.top };
    head.setPointerCapture(e.pointerId);
  });
  head.addEventListener("pointermove", function (e) { if (grab) place(e.clientX - grab.x, e.clientY - grab.y); });
  ["pointerup", "pointercancel"].forEach(function (t) { head.addEventListener(t, function () { grab = null; }); });
  window.addEventListener("resize", function () {
    if (!panel.hidden && !phone.matches) place(panel.offsetLeft, panel.offsetTop);
  });

  // Phones: keep the window above the on-screen keyboard.
  var vv = window.visualViewport;
  function fit() {
    if (!vv || panel.hidden) return;
    var under = Math.max(0, window.innerHeight - vv.height - vv.offsetTop);
    root.style.setProperty("--ask-kb", (vv.scale > 1.01 ? 0 : under) + "px");
    root.style.setProperty("--ask-vh", vv.height * vv.scale + "px");
    toEnd();
  }
  if (vv) {
    vv.addEventListener("resize", fit);
    vv.addEventListener("scroll", fit);
  }

  // The bubble: dots for a moment, then it grows to fit the line. Waits
  // until Minimal is showing, or there is nothing to measure.
  var said = false;
  function speak() {
    if (said || !say.offsetWidth) return;
    said = true;
    setTimeout(function () {
      var text = say.querySelector(".say-text");
      // both share one offsetParent, so this is the space to the header's right edge
      var row = say.parentNode, room = row.offsetLeft + row.offsetWidth - say.offsetLeft;
      var from = say.offsetWidth;
      var still = calm.matches || !say.animate;
      if (!still) say.classList.add("is-growing"); // hide first, then change the words
      // The longest line that fits. The bubble's width always comes from its
      // text (never a measured number), so a late font can't cut the words.
      [say.getAttribute("aria-label"), "I’m Atishay, ask me anything", "Ask me anything"].some(function (line) {
        text.textContent = line;
        return say.offsetWidth <= room;
      });
      if (still) return;
      var grow = say.animate([{ width: from + "px" }, { width: say.offsetWidth + "px" }], { duration: 220, easing: "cubic-bezier(0.23, 1, 0.32, 1)" });
      grow.onfinish = grow.oncancel = function () { say.classList.remove("is-growing"); };
    }, calm.matches ? 0 : 1300);
  }
  speak();
  document.addEventListener("folio:mode", function () { setTimeout(speak, 0); });
  // Clicked before this file arrived (see the loader in script.js).
  if ("asked" in say.dataset && say.offsetWidth) open();

  // For testing answers from the console: document.querySelector('.ask').askAnswer("...")
  root.askAnswer = answer;
})();
