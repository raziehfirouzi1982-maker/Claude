# اسکیل‌های شخصی (33 اسکیل)

هر پوشه یک اسکیل کامل است (SKILL.md + references، scripts، assets). نسخهٔ zip همان‌ها در `../skills-zip/` برای آپلود در claude.ai است. راهنمای نصب: `../INSTALL.md`.

| اسکیل | کاربرد |
|---|---|
| `amar-3d-series` | «آمار» series for روایت انسان (part 2+): user sends narration + per-scene 3D kits (Three.js HTML + reference image); build each scene as a real 3D render with orbiting camera, Kahroba titles, real SFX. |
| `apple-style` | وقتی کاربر سبک اپل، معرفی مینیمال و لوکس محصول، تیزر رونمایی، تایپوگرافی بزرگ و تمیز یا نورپردازی استودیویی محصول می خواهد. |
| `asset-library` | قبل از افزودن آیکون، تصویرسازی، لوتی، مدل سهبعدی یا فونت به ویدیو/موشن: منابع آزاد و روش کمتوکن گرفتن و استفاده از آنها |
| `blender-director` | Use when starting any Blender asset task, planning a production pipeline, coordinating multiple disciplines, or matching a reference photo/concept art. Invoke for game-ready assets, hard surface, environment, character, creature, export, or any multi-skill Blender workflow. |
| `cartoon-3d-short` | Make a ~55-70 s vertical cartoon story short: flat 2D ink-outlined characters in a colourful painted 3D world, rendered with three.js inside Remotion, with narration, synthesized SFX and music. Use when the user says use the cartoon short skill. |
| `character-rig-2d` | Use for rigging layered 2D or SVG puppet characters for video: part breakdown, pivots, hierarchy, FK/IK, faces, visemes, cycles and rig QA. |
| `character-rig-3d` | Use for rigging 3D characters in Blender: skeleton, joint placement, Rigify, IK/FK, weight painting, face rigs, deformation tests and export. |
| `character-rig-spine` | Use for Spine-format 2D skeletal rigs from part PNGs or one painting: building, validating, previewing and gating rigs and animations. |
| `content-psychology` | قبل از ساخت موشن، ویدیو، ریلز، سناریو، عنوان، کاور یا کپشن: انتخاب و اجرای تکنیک های روان شناسی توجه مثل قلاب، حلقه باز، شکستن الگو، اوج و پایان. |
| `epic-product-ad` | وقتی کاربر تیزر حماسی و سینمایی محصول می خواهد: دنیای تاریک، انرژی و گدازه، تولد محصول از سنگ، باز شدن بسته و نمایش مواد داخلش. |
| `exidal-motion-series` | Use for the Exidal (Nanonarin Teb) 3-part motion-graphic Reels series: build part 2 or 3 in the same style, scenes, captions, audio and render pipeline as approved part 1. |
| `gsap-core` | Use when writing GSAP animation: tweens, easing, stagger, timelines, ScrollTrigger, SVG/DOM animation, responsive or reduced-motion animation, in vanilla JS or React. |
| `janfada` | Use for «جانفدا» edits: user sends a speech/talk clip for a pro TV edit with Peyda font, brand palette, kinetic Persian captions, split-screen graphics and cinematic SFX. Each new clip must beat the last. |
| `mahamotion` | Produce a new part (2, 3, …) of the «مها؛ مدرسه هویت‌ساز ایرانی» vertical 9:16 motion video in the locked Part-1 V4 identity, from narration audio, intro/logo clips and per-scene PNG layers. Covers layer animation, compositing, Persian typography, music/SFX and the final render. |
| `micro-pov-medical` | وقتی کاربر برای کار پزشکی، زخم، دارو یا بهداشت یک سفر سه بعدی اول شخص در دنیای میکروسکوپی می خواهد: یک دقیقه جای باکتری، سلول یا قطره، با شمارنده زنده و صدای سینمایی. |
| `mokhataban-series` | Mokhataban series for Revayat Ensan: user sends an audience-message narration (text or real voice, any part number); build it on the approved 3D-phone chat template. |
| `motion-breakdown` | وقتی کاربر ویدیوی پشت صحنه، بریک داون، قبل و بعد تدوین یا نمایش تایم لاین می خواهد، یا ترنزیشن داخل دوربین با عکس لایه ای و لوگوموشن با یک نقطه. |
| `motion-principles` | Use for ANY animation, motion graphic, animated intro, kinetic text, video title, transition or animated UI: applies the 12 animation principles and the 4 S's for professional timing and easing. |
| `motion-reference-playbook` | Use for any motion graphic, kinetic text, video or 3D product ad: applies the studied reference techniques (one-take camera, transitions, word-by-word titles, parallax, pop elements, Blender product renders, text-behind-subject, neon keywords, logo builds) with timings. |
| `motion-setup` | Set up Remotion and Whisper in a fresh session for Persian motion projects, and transcribe narration audio to text. Use at the start of any motion/video work or when narration audio is provided. |
| `narinteb-medical-3d` | Builds a complete OFFLINE 3D medical animation (one self-contained Three.js .html) for the Narin Teb / نارین طب project from just an organ name + a problem + a product — no model upload, no drag & drop. Auto-picks the matching anatomy .glb from assets/catalog.json (leg, foot, hand, arm, head, spine, ribcage, pelvis, full body, heart, lung, liver, kidney, stomach, tumor) and embeds it as Base64; unknown organs and skin close-ups get a generated procedural organic model. Creates procedural wounds (diabetic ulcer, cut, burn, inflammation, redness, dry skin) with depth and a healing timeline, then animates the product (patch, gel, spray, ointment, applicator/cotton swab, medical gloves) in numbered STEP 1-4 with Persian/English subtitles, studio lighting, cinematic camera and Play/Pause/Reset. Use whenever the user names a body part/organ with a wound, skin problem or Narin Teb product (e.g. «پا زخم دیابتی پچ», «قلب التهاب اسپری», «دست سوختگی ژل»), or asks for a 3D medical / wound-care animation. |
| `nezami` | Use when the user sends multi-angle photos (and optionally a CAD image) of a military/hardware product and wants the «nezami» 10s vertical 3D exploded-view motion: Blender model, same cuts, SFX on cuts. |
| `noskhe-mehr` | «نسخه مهر»: ساخت موشنگرافیک عمودی MP4 از ویدیوی گفتوگوی دامپزشکی (Kham 07/08) با قالب تأییدشده؛ وقتی کاربر ویدیوی گفتوگوی جدید برای این پروژه میفرستد. |
| `occasion-gift-teaser` | تیزر مناسبتی (روز زن، روز مادر…) برای «روایت انسان»: مرد در حال خرید هدیه، نوتیف، اسکرینرکورد ثبتنام، پایان با لوگو. وقتی کاربر نریشن و ویدیوی مناسبت جدید میفرستد. |
| `openkatana-video` | Create, edit, render and inspect videos with OpenKatana's CLI or MCP, including authored 3D animation, compositions, footage edits and audio. Use when the user asks to work with OpenKatana. |
| `photo-alive` | وقتی کاربر می خواهد عکس واقعی از شهر، محصول، تابلو، دیوار یا اشیای روزمره جان بگیرد: چشم و دهان، شوخی تصویری و موشن دوبعدی روی عکس. |
| `project-assets-github` | When the user sends a project's core files (fonts, logo, brand elements) in a chat, also save a copy to their GitHub assets repo and reuse them from there in later chats. |
| `scene-3d-levelup` | وقتی کاربر صحنه سه بعدی طبیعی و سینمایی، محیط و دنیاسازی، یا ویدیوی قبل و بعد و ارتقای پله پله (از طرح خام تا نتیجه نهایی) می خواهد. |
| `skill-picker` | اول هر کار تازه موشن، ویدیو، تدوین یا سه بعدی، یا وقتی کاربر می گوید با هر اسکیلی که لازم است بساز: انتخاب حداکثر 4 اسکیل مناسب. برای اصلاح کوچک و سؤال لازم نیست. |
| `talking-head` | وقتی کاربر ویدیوی آدم رو به دوربین، گفتگو، آموزش یا سخنرانی می فرستد و تدوین جذاب با زیرنویس و گرافیک می خواهد. جانفدا و نسخه مهر اسکیل خودشان را دارند. |
| `tarh-kolli-series` | برای ساخت پیش نمایش یا ویدیوی هر قسمت مجموعه «طرح کلی» (قسمت 2 به بعد) با همان هویت، دقت و جزئیات قسمت 1 تأییدشده، و برای اصلاح قسمت های ساخته شده. |
| `vox-style` | وقتی کاربر سبک Vox، موشن توضیحی، کلاژ کاغذی، مستند خبری یا توضیح یک موضوع با نقشه، سند، آرشیو و نمودار می خواهد. |
| `web-motion-graphics` | Use when asked for a short motion graphic: kinetic typography, stat count-up, logo sting, lower third, animated headline/quote, animated chart hit or title card, built as a playable HTML/GSAP piece. |
