/**
 * The phone's language. Arabic is written as Egyptian Arabic, the way he speaks.
 * Every string is looked up by its English text, so a string without a translation
 * still shows in English instead of disappearing.
 */
export type UiLang = 'en' | 'ar';

export const UI_LANGS: [UiLang, string][] = [['en', 'English'], ['ar', 'العربية']];

const AR: Record<string, string> = {
  // the HUD. Written the way he talks, not turned from the English word by word.
  'Linked to your PC': 'متوصل بالكمبيوتر بتاعك',
  Standalone: 'شغال لوحده',
  'Tap the core to talk': 'دوس على الدايرة واتكلم',
  Listening: 'بسمعك',
  Thinking: 'بفكر',
  Speaking: 'بتكلم',
  'Ask about what you see': 'اسألني عن اللي قدامك',
  'Pilot: I use your phone for you': 'بايلوت: أنا بستخدم موبايلك بدالك',
  'Teach me a task': 'علّمني حاجة أعملها',
  'Plan my day': 'رتّبلي يومي',
  'What’s in the news today?': 'إيه أخبار النهاردة؟',
  'Explain something new to me': 'اشرحلي حاجة جديدة',
  'What should I do?': 'أعمل إيه؟',
  'Ask about this': 'اسألني عن ده',
  'Tasks you taught me': 'الحاجات اللي علّمتنيها',
  'Do it': 'نفّذها',
  Forget: 'امسحها',
  'Your chats show up here.': 'كلامك معايا هيظهر هنا',
  Chat: 'الكلام',
  Activity: 'اللي عملته',
  'My PC': 'الكمبيوتر',
  // settings
  Settings: 'الإعدادات',
  'AI and keys': 'الذكاء والمفاتيح',
  'Your PC': 'الكمبيوتر بتاعك',
  'Voice and language': 'الصوت واللغة',
  Conversation: 'الكلام',
  'Look and theme': 'الشكل والألوان',
  'Support Ultron': 'ادعم ألترون',
  'About and help': 'عن التطبيق والمساعدة',
  'What you can say': 'تقدر تقول إيه',
  'What’s new': 'إيه الجديد',
  'Gemma on this phone': 'جيما على الموبايل',
  'Another AI': 'ذكاء تاني',
  'Add a free key': 'ضيف مفتاح مجاني',
  'Not used': 'مش مستخدم',
  Linked: 'متوصل',
  'Not answering': 'مش بيرد',
  'Not linked yet': 'لسه متوصلش',
  Short: 'قصير',
  Detailed: 'مفصّل',
  'Language you speak': 'اللغة اللي بتتكلمها',
  'Voice engine': 'الصوت طالع منين',
  'Voice character': 'شخصية الصوت',
  Voice: 'الصوت',
  Male: 'راجل',
  Female: 'ست',
  'Phone voice': 'صوت الموبايل',
  Pitch: 'حدّة الصوت',
  'Speaking speed': 'سرعة الكلام',
  Replies: 'الردود',
  replies: 'ردود',
  'App language': 'لغة التطبيق',
  'Neural orb': 'الكورة العصبية',
  'Web orb': 'كورة الشبكة',
  Humanoid: 'المجسّم',
  'Its name': 'اسمه',
  Character: 'الشخصية',
  Plain: 'عادي',
  'How it talks, in your words': 'عايزه يتكلم إزاي، بكلامك',
  'For example: short answers, and never call me sir': 'مثال: ردود قصيرة، ومتنادنيش بيه',
  'Added to the character above, in every language.': 'بيتضاف للشخصية اللي فوق، وفي أي لغة',
  'Polite and brief, with a dry joke now and then': 'مؤدب ومختصر، وبيهزر هزار ناشف كل شوية',
  'Clipped and cold, precise, a little menacing': 'كلامه مقطّع وبارد ودقيق، وفيه رهبة خفيفة',
  'Quick and warm, practical, a little playful': 'سريع ودافي وعملي، وبيلعب شوية',
  'No character: neutral and helpful': 'من غير شخصية: محايد وبيساعد',
  // voice
  'The Google voice speaks when you add a Google key in AI and keys. Without one, the phone’s own voice reads it. Pitch and speed shape the phone voice.':
    'صوت جوجل بيشتغل لما تحط مفتاح جوجل في «الذكاء والمفاتيح». من غير مفتاح، صوت الموبايل هو اللي بيقرا. الحدّة والسرعة بيظبطوا صوت الموبايل بس.',
  // listening
  'Listening, tap the core to stop': 'بسمعك، دوس على الدايرة عشان توقف',
  'Speak first when I open it': 'يتكلم هو الأول لما أفتحه',
  'A short spoken hello with the time and date, at most every few hours':
    'سلام قصير بالصوت بالساعة والتاريخ، كل كام ساعة على الأكثر',
  'Keep listening after it answers': 'يفضل سامع بعد ما يرد',
  'Like a phone call: talk again without tapping': 'زي المكالمة: اتكلم تاني من غير ما تدوس',
  'Stop listening after': 'يقفل السماع بعد',
  '1 min': 'دقيقة',
  '3 min': '٣ دقايق',
  '5 min': '٥ دقايق',
  Never: 'مش بيقفل',
  'With the mic on it keeps listening, so you can answer back without touching the phone. It closes itself after a while with nobody talking, and whenever the app leaves the screen.':
    'طول ما المايك شغال هو سامع، فتقدر ترد عليه من غير ما تلمس الموبايل. بيقفل لوحده لو محدش اتكلم فترة، وأول ما تخرج من التطبيق.',
  'Who made it, when someone asks': 'مين عمله، لو حد سأل',
  'Your default look': 'الشكل الافتراضي',
  Colour: 'اللون',
  Back: 'رجوع',
  'Close settings': 'اقفل الإعدادات',
  Close: 'اقفل',
  'Close the camera': 'اقفل الكاميرا',
  'Open the camera': 'افتح الكاميرا',
  'Switch Pilot off': 'اقفل بايلوت',
  'Switch Pilot on': 'افتح بايلوت',
  Send: 'ابعت',
  Talk: 'اتكلم',
  Stop: 'اقف',
  'Stop listening': 'بلاش تسمع',
  Interrupt: 'قاطعني',
  'Start talking': 'ابدأ الكلام',
  // his own data: memory, reminders, what the free AI has cost, and privacy
  Memory: 'الذاكرة',
  'What it knows about you, on this phone': 'اللي يعرفه عنك، على الموبايل ده',
  Reminders: 'التذكيرات',
  'Ring even when the app is closed': 'بتفضل ترن حتى لو التطبيق مقفول',
  'Free usage': 'استهلاك المجاني',
  'How much of the free AI you have used today': 'استهلكت قد إيه من المجاني النهاردة',
  'Every place your words go, in plain words': 'كلامك بيروح فين، بكلام بسيط',
  Cancel: 'إلغاء',
  'Do this on your phone?': 'أعمل ده على موبايلك؟',
  'Pilot will do this in your apps': 'بايلوت هيعمل ده جوه تطبيقاتك',
  'Cancelled.': 'خلاص، لغيتها',
  'What it remembers': 'اللي فاكره',
  Delete: 'امسح',
  'Something to remember': 'حاجة عايزني أفتكرها',
  Add: 'ضيف',
  'Delete everything it remembers': 'امسح كل اللي فاكره',
  'It doesn’t keep passwords, codes or card numbers.': 'مش بحفظ باسوردات ولا أكواد ولا أرقام كروت.',
  'Nothing yet. Tell it “remember that …”, or add it here.': 'لسه مفيش حاجة. قوله «افتكر إن…»، أو ضيفها من هنا.',
  'What it remembers about you stays on this phone and goes with each question, so it knows you without being told again. Correct or delete anything here.':
    'اللي بيفتكره عنك بيتخزن على الموبايل ده، وبيتبعت مع كل سؤال عشان يعرفك من غير ما تقوله تاني. عدّل أو امسح أي حاجة من هنا.',
  'A reminder rings as a notification at the minute you asked for, even when the app is closed. Android may hold it back if the battery saver is strict: allow Ultron in the battery settings below.':
    'التذكير بيرن كإشعار في نفس الدقيقة اللي طلبتها، حتى لو التطبيق مقفول. أندرويد ممكن يأخّره لو موفّر البطارية متشدد: اسمح لألترون من إعدادات البطارية تحت.',
  'Notifications allowed': 'الإشعارات مسموحة',
  'Yes, reminders can ring': 'أيوه، التذكيرات تقدر ترن',
  'Not yet: Android needs your yes': 'لسه: أندرويد مستني موافقتك',
  Allow: 'اسمح',
  'On the exact minute': 'في نفس الدقيقة',
  'Yes: Android rings it exactly': 'أيوه، أندرويد بيرنها بالظبط',
  'Not exactly: Android may be a few minutes late': 'مش بالظبط: ممكن يتأخر كام دقيقة',
  'Battery settings': 'إعدادات البطارية',
  'Your calendar': 'الكالندر بتاعك',
  'Read allowed: it can see what is coming up': 'مسموح: بيشوف اللي جاي',
  'Not allowed: it cannot see your events': 'مش مسموح: مش شايف مواعيدك',
  'Waiting for you': 'مستنيك',
  'None. Say “remind me in 20 minutes to …”, or “remind me 30 minutes before …” for an event in your calendar.':
    'مفيش. قول «فكرني بعد ٢٠ دقيقة إني…»، أو «فكرني قبل الموعد بنص ساعة» لموعد في الكالندر.',
  'Google does not tell an app how much of its free allowance is left, so this counts what this phone sent today. When Google refuses, the replies are spoken by the phone’s own voice until tomorrow.':
    'جوجل مش بتقول للتطبيق فاضل كام من المجاني، فالعدّ ده لللي الموبايل بعته النهاردة. لما جوجل ترفض، الردود بتتقرا بصوت الموبايل لحد بكرة.',
  'spoken replies': 'رد بالصوت',
  characters: 'حرف',
  'text turns': 'سؤال نصي',
  'Google refusals today': 'رفض جوجل النهاردة',
  'None: the free allowance answered every time': 'ولا مرة: المجاني رد كل مرة',
  'Close to the limit: after that the phone voice speaks, and it switches back by itself tomorrow.':
    'قربت من الحد: بعد كده صوت الموبايل هو اللي هيتكلم، وبيرجع لوحده بكرة.',
  'Your daily budget, in spoken replies': 'حدك اليومي، بعدد الردود بالصوت',
  'Only a warning for you: 0 means no budget, just counting.': 'ده تحذير ليك بس: ٠ معناها مفيش حد، عدّ بس.',
  Save: 'احفظ',
  Saved: 'اتحفظ',
  'Every way something leaves this phone, in plain words. Nothing else is sent.': 'كل حاجة بتطلع من الموبايل، بكلام بسيط. مفيش حاجة تانية بتتبعت.',
  'What leaves your phone': 'اللي بيطلع من موبايلك',
  Privacy: 'الخصوصية',
  'What leaves your phone, and where it goes': 'اللي بيطلع من موبايلك، ويروح فين',
};

/** `Say “X” to start` and other sentences with a name in them. */
const PATTERNS: [RegExp, (m: RegExpMatchArray) => string][] = [
  [/^Say “(.+)” to start$/, (m) => `قول «${m[1]}» عشان يبدأ`],
  [/^(.+) calls you$/, (m) => `${m[1]} بيناديك`],
  [/^Ask (.+)$/, (m) => `اسأل ${m[1]}`],
  [/^Message (.+)$/, (m) => `رسالة لـ ${m[1]}`],
  [/^Your chats with (.+) show up here\.$/, (m) => `محادثاتك مع ${m[1]} هتظهر هنا.`],
  [/^Stopped listening after (\d+) minutes of quiet\. Tap the core when you want to talk again\.$/,
    (m) => `قفلت السماع بعد ${m[1]} دقايق سكوت. دوس على الدايرة لما تحب تتكلم تاني.`],
];

export function tr(lang: UiLang, text: string): string {
  if (lang !== 'ar') return text;
  const plain = AR[text];
  if (plain) return plain;
  for (const [re, say] of PATTERNS) {
    const m = text.match(re);
    if (m) return say(m);
  }
  return text;
}

/** Arabic reads right to left: the whole phone turns around, not just the words. */
export const rtl = (lang: UiLang) => lang === 'ar';
