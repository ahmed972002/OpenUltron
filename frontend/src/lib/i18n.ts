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
