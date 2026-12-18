export type VoiceOption = "Charon" | "Fenrir" | "Puck";
export type PacingOption = "slow-lingering" | "slow-medium" | "measured";
export type DepthOption = "quiet-intimate" | "balanced-nostalgia" | "deeply-vulnerable";

export interface StoryPreset {
  id: string;
  chapterLabel: string;
  nepaliTitle: string;
  englishTitle: string;
  setting: string;
  mood: string;
  readingTime: string;
  publishedDate: string;
  imageUrl?: string;
  imageAlt: string;
  englishSynopsis: string;
  authorNote: string;
  script: string;
}

export interface CraftEssay {
  id: string;
  kicker: string;
  title: string;
  readTime: string;
  paragraphs: string[];
}

export interface PublisherFaq {
  question: string;
  answer: string;
}

export interface NarrationTake {
  id: string;
  title: string;
  excerpt: string;
  audioUrl: string;
  voiceName: VoiceOption;
  pacing: PacingOption;
  depth: DepthOption;
  durationSec: number;
  createdAt: string;
  isPassage: boolean;
}

export const VOICE_OPTIONS: Array<{
  id: VoiceOption;
  label: string;
  character: string;
}> = [
  {
    id: "Charon",
    label: "Charon",
    character: "Deep, warm mature male",
  },
  {
    id: "Fenrir",
    label: "Fenrir",
    character: "Huskier, textured baritone",
  },
  {
    id: "Puck",
    label: "Puck",
    character: "Soft, intimate conversational",
  },
];

export const PACING_OPTIONS: Array<{
  id: PacingOption;
  label: string;
}> = [
  { id: "slow-lingering", label: "Slow & Lingering" },
  { id: "slow-medium", label: "Slow to Medium" },
  { id: "measured", label: "Measured" },
];

export const DEPTH_OPTIONS: Array<{
  id: PacingOption | DepthOption;
  label: string;
}> = [
  { id: "quiet-intimate", label: "Quiet & Intimate" },
  { id: "balanced-nostalgia", label: "Tender Nostalgia" },
  { id: "deeply-vulnerable", label: "Deeply Vulnerable" },
];

export const PERSONA_SPEC_SUMMARY = [
  {
    label: "Voice & Texture",
    detail:
      "Warm, slightly deep mature Nepali male voice with soft huskiness and quiet vulnerability suited for nocturnal prose.",
  },
  {
    label: "Emotional Arc",
    detail:
      "Begins with a reflective hook, honors natural pauses after poignant lines, and closes with peaceful stillness.",
  },
  {
    label: "Delivery Guardrails",
    detail:
      "Natural conversational Nepali pronunciation without news-anchor cadence, theatrics, or forced cheerfulness.",
  },
  {
    label: "Script Fidelity",
    detail:
      "Reads the provided Nepali Devanagari text word-for-word without translating, skipping, or adding words.",
  },
];

export const STORY_PRESETS: StoryPreset[] = [
  {
    id: "adhuro-chithi",
    chapterLabel: "Chapter 01",
    nepaliTitle: "अधुरो चिठी",
    englishTitle: "The Unsent Letter",
    setting: "Rainy midnight · Window desk",
    mood: "Longing & quiet memory",
    readingTime: "4 min read",
    publishedDate: "November 2026",
    imageUrl: "/src/assets/images/story_cover_rain_1795589011659.jpg",
    imageAlt:
      "Open handwritten journal and fountain pen under a warm lamp beside a rain-streaked window",
    englishSynopsis:
      "Set inside a quiet corner tea shop during the monsoon rains of Shrawan, The Unsent Letter reflects on two people who realize time may never cross their paths again. Rather than dramatic parting words, the story centers on what remains unspoken between clinking tea glasses, damp city streets, and years of silent remembrance.",
    authorNote:
      "When reading 'Adhuro Chithi' aloud, notice how the ellipses function as held breaths rather than interruptions. Let the transition from the rainy tea shop into the present-day reflection carry a gentler, slightly slower cadence.",
    script: `कतिपय कथाहरू कहिल्यै सकिँदैनन्... ती त केवल मनको कुनामा चुपचाप बसिरहन्छन्।

साउनको त्यो साँझ आज पनि मेरो आँखाअगाडि ताजै छ। बाहिर सिमसिम पानी परिरहेको थियो, अनि सानो चिया पसलको कुनामा हामी दुई जना आमनेसामने थियौँ। त्यतिबेला हाम्रो बीचमा शब्दहरू कम थिए... तर मौनताले नै धेरै कुरा बोलिरहेको थियो।

तिमीले चियाको गिलास हातमा लिँदै भन्यौ, "सायद समयले हामीलाई फेरि एकै बाटोमा ल्याउँदैन होला।" म केही बोल्न सकिनँ। मात्रै तिम्रो आँखामा हेरिरहेँ... जहाँ हल्का आँसु र अनगिन्ती अधुरा सपनाहरू अड्किएका थिए।

त्यो साँझ बाटोमा फर्कँदा सडकका पहेँला बत्तीहरू पानीमा हल्लिरहेका थिए। हाम्रा छाताहरू एउटै भए पनि पाइलाहरूमा अनौठो भारीपन थियो। बोल्न खोजेका धेरै वाक्यहरू ओठमै रोकिए, अनि बिदा माग्ने बेला हात हल्लाउनुको सट्टा केवल एकअर्कालाई चुपचाप हेरेर छुट्यौँ।

आज वर्षौँ बितिसक्यो। सहर उस्तै छ, साउनको पानी पनि उस्तै गरी पर्छ... तर तिम्रो खाली ठाउँ कहिल्यै भरिएन। सायद साँचो माया भनेको सँगै हुनु मात्र होइन रहेछ... टाढा भएर पनि कसैको खुसीका लागि मौन प्रार्थना गरिरहनु पो रहेछ।`,
  },
  {
    id: "patan-ko-sanjh",
    chapterLabel: "Chapter 02",
    nepaliTitle: "पाटनको साँझ",
    englishTitle: "An Evening in Patan",
    setting: "Dusk courtyard · Lantern glow",
    mood: "Nostalgia & gentle distance",
    readingTime: "4 min read",
    publishedDate: "November 2026",
    imageUrl: "/src/assets/images/story_cover_kathmandu_1795589012733.jpg",
    imageAlt:
      "Historic brick Kathmandu courtyard rooftops at dusk with a warm lantern glowing in a carved window",
    englishSynopsis:
      "Tracing twilight walks along the ancient brick lanes and carved wooden courtyards of Patan, this chapter captures an understated love built out of ordinary evenings rather than grand promises. As distance settles in and phone calls fade, the narrator discovers that losing someone's presence also quiets a part of one's own voice.",
    authorNote:
      "The imagery of Patan's brick walls and warm evening lanterns invites a conversational, nostalgic warmth. Keep the opening grounded and allow a subtle emotional drop in the third paragraph as distance enters the memory.",
    script: `केही बाटाहरू हामीले सँगै हिँड्यौँ... तर गन्तव्य भने एउटै लेखिएको रहेनछ।

पाटनको पुरानो गल्लीमा साँझ पर्न लाग्दा, इँटाका भित्ताहरूमा पहेंलो बत्तीको उज्यालो पोखिन्थ्यो। त्यही उज्यालोमा तिम्रो छाया मेरो छेउमा हिँड्दा, मलाई लाग्थ्यो यो समय यहीँ थामिए हुन्थ्यो। तिमी हाँस्थ्यौ, अनि म त्यो हाँसोलाई सधैँका लागि मनमा साँचेर राख्थेँ।

हामीले कहिल्यै ठूला वाचा गरेनौँ। न त सँगै मर्ने कसम खायौँ... तर हरेक सानो भेटमा एउटा सिंगो जीवन बाँचेजस्तो लाग्थ्यो। पछि जब दूरी बढ्दै गयो, फोनका घण्टीहरू कम हुँदै गए... तब मात्र थाहा भयो, मान्छे टाढा जाँदा आवाज मात्र होइन, आफ्नै मनको एउटा हिस्सा पनि हराउँदो रहेछ।

मन्दिरको आँगनमा बलेको दियोझैँ केही सम्झनाहरू हावामा हल्लिए पनि निभ्दा रहेनछन्। चिसो साँझमा गल्लीको त्यो पुरानो चोक काट्दा आज पनि कसैले पछाडिबाट नाम बोलाएझैँ लाग्छ, तर फर्केर हेर्दा केवल सुनसान साँझ मात्रै भेटिन्छ।

आज पनि जब साँझपख चिसो हावा चल्छ, म त्यो पुरानो गल्ली सम्झन्छु। तिमी कहाँ छौ, कस्ती छौ, थाहा छैन... तर मेरो हरेक शान्त साँझमा, तिमी अझै पनि मेरै छेउमा हिँडिरहेकी हुन्छ्यौ।`,
  },
  {
    id: "maunata",
    chapterLabel: "Chapter 03",
    nepaliTitle: "तिमी र म बिचको मौनता",
    englishTitle: "The Silence Between Us",
    setting: "Aged twine letters · Cold tea",
    mood: "Peaceful heartbreak",
    readingTime: "4 min read",
    publishedDate: "November 2026",
    imageUrl: "/src/assets/images/story_cover_letter_1795589012912.jpg",
    imageAlt:
      "Folded aged paper letters tied with twine next to a brass key and ceramic tea cup",
    englishSynopsis:
      "Years after a gentle, unangry parting, an old drawer preserves faded ink and creased paper. This meditation on memory explores the difference between forgetting and learning to carry affection peacefully, concluding that selfless love retains its quiet sweetness even when two lives diverge.",
    authorNote:
      "This piece relies on stillness and restraint rather than heartbreak theatrics. Read the final lines with steady, calm acceptance so the closing feels like a peaceful exhale.",
    script: `सबैभन्दा गहिरो चोट त्यतिबेला लाग्दो रहेछ... जब कोही नरिसाईकन नै बिस्तारै जीवनबाट टाढिन्छ।

दराजको पुरानो कुनामा अझै पनि तिम्रा अक्षरहरू सुरक्षित छन्। मसी अलि फिका भएको छ, कागज पनि खुम्चिएको छ... तर ती पानाहरू पल्टाउँदा आज पनि तिम्रो आवाज कानमा गुन्जिएजस्तो लाग्छ। पहिले म सोच्थेँ, समय बित्दै गएपछि बिर्सन सजिलो हुन्छ होला। तर समयले त केवल सहन सिकाउँदो रहेछ, बिर्सन होइन।

मलाई तिमीसँग कुनै गुनासो छैन। तिमीले आफ्नो बाटो रोज्यौ, मैले तिम्रा सम्झनाहरू। कति रात तिम्रो नाम लेखेर मेटाएँ... कति बिहानी तिम्रै यादमा चिया चिसो बनाएँ।

कहिलेकाहीँ लाग्छ, अधुरा रहेका कथाहरू नै जीवनभर सबैभन्दा धेरै बाँच्छन्। पूरा भएका सपना त दैनिकीमा बिलाउँछन्, तर नलेखिएका पानाहरूले नै मान्छेलाई भित्रभित्रै कवि बनाउँदा रहेछन्।

अब त मन पनि शान्त भइसकेको छ। पीडा अझै छ, तर त्यो पीडामा पनि एउटा अनौठो मिठास छ। किनकि कमसेकम मेरो जीवनमा कोही त्यस्तो थियो... जसलाई मैले कुनै स्वार्थबिना, पूरै हृदयले माया गर्न सकेँ।`,
  },
  {
    id: "barsatko-pahilo-sanjh",
    chapterLabel: "Chapter 04",
    nepaliTitle: "वर्षातको पहिलो साँझ",
    englishTitle: "The First Monsoon Evening",
    setting: "Tin roof · Shared veranda",
    mood: "Warmth & unspoken affection",
    readingTime: "3 min read",
    publishedDate: "December 2026",
    imageUrl: "/src/assets/images/story_cover_monsoon_1797560493271.jpg",
    imageAlt:
      "Wooden Nepalese veranda under a corrugated tin roof with a glowing lantern during warm evening monsoon rain",
    englishSynopsis:
      "Under a tin-roofed veranda as the year's first monsoon downpour arrives, two companions shelter from a sudden evening storm. In the rhythm of rain drumming overhead, everyday small talk softens into shared silence and a realization neither of them dares to voice aloud.",
    authorNote:
      "Notice the tactile sound words in Nepali—बरन्डा, टिनको छाना, बाफ। Pause briefly after the image of the cooling evening breeze so the scene settles like dusk after rain.",
    script: `वर्षको पहिलो झरी आउँदा, सहरको धुलो मात्र होइन... मनमा जमेका थुप्रै पुराना थकानहरू पनि पखालिन्छन्।

त्यो साँझ टिनको छानामा पानीको थोपा खस्न थाल्दा हामी सानो बरन्डामा उभिएका थियौँ। आँगनभरि भिजेको माटोको बास्ना फैलिएको थियो। तिमीले हात बाहिर निकालेर पानीका थोपाहरू थाप्दै भन्यौ, "हेर त, आकाश पनि आज मन खोलेर रोएजस्तो छ।"

म तिम्रो अनुहार हेरेर मुस्कुराएँ मात्र। पानीको आवाज यति चर्को थियो कि नजिकै भएर पनि हाम्रा कुराहरू आधी हावामै हराउँथे। सायद त्यसैले होला, त्यस दिन हामीले धेरै बोल्नै परेन... एउटै दृश्य हेर्नु नै एकअर्कासँग कुरा गर्नु जस्तो थियो।

जब झरी अलि मत्थर भयो, आकाशको कुनामा हल्का नीलो उज्यालो देखियो। तिमी जान तयार भयौ, तर ढोकामा पुगेर एकछिन अड्कियौ। त्यही एक पलको हिचकिचाहटमा मैले थाहा पाएँ—केही सम्बन्धहरू नाम नपाए पनि, जीवनभर मनको सबैभन्दा सुरक्षित घर बनेर बस्दा रहेछन्।`,
  },
  {
    id: "pulchok-ko-antim-bus",
    chapterLabel: "Chapter 05",
    nepaliTitle: "पुल्चोकको अन्तिम बस",
    englishTitle: "The Last Bus from Pulchowk",
    setting: "Evening bus stop · Fogged glass",
    mood: "Bittersweet farewell",
    readingTime: "3 min read",
    publishedDate: "December 2026",
    imageUrl: "/src/assets/images/story_cover_bus_1797560495393.jpg",
    imageAlt:
      "Vintage Kathmandu evening bus departing a misty bus stop in Pulchowk with warm streetlamp reflections on wet asphalt",
    englishSynopsis:
      "Capturing the everyday ache of Kathmandu evening commutes, a young writer watches the last bus pull away past misted windows and streetlamps. A brief conversation at the stop lingers long after the city settles into midnight stillness.",
    authorNote:
      "Read the dialogue quietly and naturally, keeping the tempo steady like footsteps walking home after a late evening bus pulls away.",
    script: `साँझको अन्तिम बस छुट्ने बेला, सहरको हतार अचानक धीमा भएजस्तो लाग्छ।

पुल्चोकको बस बिसौनीमा हल्का कुहिरो लागिसकेको थियो। पसलका सटरहरू एकएक गर्दै बन्द हुँदै थिए, अनि तिमी सानो झोला काँधमा भिरेर बस कुरिरहेकी थियौ। "पुगेपछि म्यासेज गर है," मैले यत्ति मात्र भन्न सकेँ। तिमीले टाउको हल्लायौ, तर तिम्रा आँखामा अझै केही भन्न बाँकी भएजस्तो भाव थियो।

बसको सिसामा बाहिरको बत्तीको उज्यालो धमिलो देखिएको थियो। तिमी झ्यालको छेउमा बस्यौ, अनि बस अगाडि बढ्दै जाँदा तिम्रो हात बिस्तारै मेरो दृष्टिबाट ओझेल पर्यो।

घर फर्कने बाटो त्यही थियो, तर त्यो रात बाटो अलि लामो लाग्यो। मान्छेहरू दिनभरि भेटिन्छन्, कुरा गर्छन्, र छुटिन्छन्... तर कोही व्यक्ति छुट्दा मात्र थाहा हुन्छ, ऊ केवल एक साँझको साथी मात्र थिएन, ऊ त पूरै दिनको अर्थ थियो।`,
  },
];

export const CRAFT_ESSAYS: CraftEssay[] = [
  {
    id: "devanagari-cadence",
    kicker: "Storytelling Craft · 01",
    title: "The Role of Silence and Punctuation in Nepali Love Prose",
    readTime: "3 min read",
    paragraphs: [
      "Nepali romantic fiction carries its emotional weight less through dramatic declarations and more through restraint. Where fast-paced dialogue rushes from beat to beat, intimate Nepali storytelling relies on the quiet breath between clauses—marked on the page by the purna biram (।) and reflective ellipses (...). Those small pauses allow a listener to picture the tea stall, the rain on a tin roof, or an evening courtyard before the narrator moves forward.",
      "When preparing a manuscript for spoken narration in Devanagari, punctuation acts as musical notation. Short, grounded opening lines establish intimacy immediately, while longer compound sentences trace the drift of memory. Placing a natural break before a turning point—such as moving from past recollection into present reflection—gives the voice space to soften without feeling theatrical.",
      "In Katha Swar, every story is presented both in clean Devanagari typography and through careful verbatim vocal pacing. Rather than altering your wording or paraphrasing sentiments, the studio preserves your exact Nepali phrasing while shaping breath, warmth, and tempo around the emotional arc of the prose.",
    ],
  },
  {
    id: "nocturnal-atmosphere",
    kicker: "Literary Voice · 02",
    title: "Why Quiet, Unhurried Narration Connects Deeper Than Melodrama",
    readTime: "3 min read",
    paragraphs: [
      "Modern audio storytelling often mistakes volume for emotion. Exaggerated sighing, theatrical sobbing, or broadcast-style announcer projection quickly breaks the illusion of a genuine confession. Real memories are rarely shouted; they are spoken quietly across a table late at night, carrying a slight tremor only when an honest memory catches the speaker off guard.",
      "Nepali conversational vocabulary—everyday words like साँझ, मौनता, चिया, and सम्झना—resonates most strongly when delivered in a warm, close-microphone tone. A slightly deeper, unhurried vocal timbre lets simple sentences feel earned and lived-in, avoiding the artificial polish of commercial voiceovers.",
      "Writers using this studio often test individual stanzas in Paragraph Focus mode first, listening for how specific Nepali idioms land aloud before recording the complete chapter as a 24 kHz WAV master.",
    ],
  },
  {
    id: "writing-for-audio",
    kicker: "Writer's Guide · 03",
    title: "Preparing Your Devanagari Manuscript for Verbatim Voice Synthesis",
    readTime: "3 min read",
    paragraphs: [
      "Clear Unicode Devanagari spelling ensures accurate pronunciation across regional expressions and poetic compounds. Always separate distinct emotional beats with blank paragraph lines so both human readers and the synthesis engine naturally take a clean breath between scenes.",
      "If a particular word should linger longer—such as a farewell line or a quiet realization—placing an ellipsis (...) right before or after the phrase cues a measured pause. Using the Additional Delivery Nuance field lets you add gentle director notes without touching a single character of your published script.",
      "Once generated, your audio take can be previewed in the interactive waveform player at 0.85x, 1.0x, or 1.1x speed and saved locally as an uncompressed WAV file for podcasts, poetry reels, personal archives, or literary readings.",
    ],
  },
];

export const PUBLISHER_FAQS: PublisherFaq[] = [
  {
    question: "Does Katha Swar alter, translate, or rewrite my Nepali script?",
    answer:
      "No. Every synthesis request enforces strict verbatim fidelity: your Nepali Devanagari script is read word-for-word exactly as written, without translating, summarizing, or inserting unrequested commentary.",
  },
  {
    question: "Can I read the stories without generating audio?",
    answer:
      "Yes. All five original chapters in the Katha Swar anthology—including full Devanagari manuscripts, English synopses, and storytelling notes by Pratham Dulal—are freely readable directly on the page.",
  },
  {
    question: "What audio format is produced for downloaded narrations?",
    answer:
      "Generated narrations are mastered as crisp 24 kHz PCM WAV audio. Multi-paragraph stories exceeding a single synthesis window are stitched seamlessly at the PCM sample level so there are no abrupt gaps.",
  },
  {
    question: "How are scripts and generated recordings handled for privacy?",
    answer:
      "Manuscripts submitted in the studio are processed solely to synthesize your requested narration and are not published publicly or saved to user accounts. Recorded takes remain strictly in your current browser session until you save them locally.",
  },
  {
    question: "Why does daily free-tier synthesis occasionally pause until midnight UTC?",
    answer:
      "Shared free-tier Gemini TTS quotas allow a limited number of generations per day. When that daily allowance is reached, the studio locks synthesis cleanly until the displayed reset time while keeping all stories, essays, and recorded session takes available.",
  },
];
