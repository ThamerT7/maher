// خريطة الإتقان — عُقد المهارات وروابطها (متطلبات سابقة). الإحداثيات للرسم على لوحة 100×202: صفوف بحسب عمق المتطلبات (14 صفاً، خطوة 14)، lbl = اسم الخريطة القصير و«|» فاصل سطر.
export const SKILL_STATES = {
  unassessed: { label: 'لم تُقيَّم بعد', tone: 'ink3' },
  notStarted: { label: 'لم تبدأ', tone: 'ink3' },
  learning: { label: 'قيد التعلم', tone: 'sage' },
  needsPractice: { label: 'تحتاج إلى تدريب', tone: 'amber' },
  reinforcing: { label: 'قيد التثبيت', tone: 'gold' },
  aiMastery: { label: 'إتقان آلي مبدئي', tone: 'brand' },
  humanMastery: { label: 'إتقان مؤكد بشرياً', tone: 'brand' },
  review: { label: 'تحتاج إلى مراجعة', tone: 'rose' },
}

export const TRACKS = [
  { id: 'foundations', name: 'تأسيس القراءة', short: 'التأسيس', desc: 'من الحرف إلى الجملة القرآنية', icon: 'ا', route: '/academy/foundations', color: '#789987' },
  { id: 'makharij', name: 'مخارج الحروف', short: 'المخارج', desc: 'معمل النطق التفاعلي', icon: 'ض', route: '/academy/makharij', color: '#234D3E' },
  { id: 'sifat', name: 'صفات الحروف', short: 'الصفات', desc: 'ما يميز الحرف عن أخيه', icon: 'ص', route: '/academy/sifat', color: '#A8955F' },
  { id: 'tajweed', name: 'أحكام التجويد', short: 'التجويد', desc: 'النون، الميم، المدود، التفخيم', icon: 'نّ', route: '/academy/tajweed', color: '#3F7A64' },
  { id: 'waqf', name: 'الوقف والابتداء', short: 'الوقف', desc: 'أين تقف، ومن أين تبدأ', icon: 'ۚ', route: '/academy/waqf', color: '#B4655B' },
  { id: 'performance', name: 'أصول التلاوة والأداء', short: 'الأداء', desc: 'مراتب القراءة والطلاقة', icon: '۝', route: '/academy/performance', color: '#C98D3C' },
]

const N = (id, name, track, x, y, req = [], extra = {}) => ({ id, name, track, x, y, req, ...extra })

export const SKILLS = [
  // التأسيس
  N('letters', 'معرفة الحروف', 'foundations', 50, 194, [], { lbl: 'الحروف' }),
  N('harakat', 'الحركات القصيرة', 'foundations', 66, 180, ['letters'], { lbl: 'الحركات' }),
  N('tanween-sukoon', 'التنوين والسكون', 'foundations', 34, 180, ['letters'], { lbl: 'التنوين والسكون' }),
  N('shaddah', 'الشدة', 'foundations', 50, 166, ['harakat', 'tanween-sukoon'], { lbl: 'الشدة' }),
  N('long-vowels', 'حروف المد', 'foundations', 80, 166, ['harakat'], { lbl: 'حروف المد' }),
  N('words', 'قراءة الكلمات', 'foundations', 50, 152, ['shaddah', 'long-vowels'], { lbl: 'الكلمات' }),
  N('phrases', 'قراءة الجمل القرآنية', 'foundations', 50, 138, ['words'], { lbl: 'الجمل القرآنية' }),
  // المخارج
  N('mk-jawf', 'مخرج الجوف', 'makharij', 92, 152, ['long-vowels'], { lbl: 'الجوف' }),
  N('mk-halq', 'مخارج الحلق', 'makharij', 10, 124, ['phrases'], { lbl: 'الحلق' }),
  N('mk-lisan-aqsa', 'أقصى اللسان (ق ك)', 'makharij', 30, 124, ['phrases'], { lbl: 'أقصى اللسان' }),
  N('mk-lisan-wasat', 'وسط اللسان (ج ش ي)', 'makharij', 22, 110, ['mk-lisan-aqsa'], { lbl: 'وسط|اللسان' }),
  N('mk-dad', 'الضاد', 'makharij', 14, 96, ['mk-lisan-wasat'], { lbl: 'الضاد', letter: 'ض', hero: true }),
  N('mk-lam-nun-ra', 'اللام والنون والراء', 'makharij', 32, 96, ['mk-lisan-wasat'], { lbl: 'اللام والنون|والراء' }),
  N('mk-nat', 'النطعية (ط د ت)', 'makharij', 10, 82, ['mk-dad'], { lbl: 'النطعية' }),
  N('mk-safir', 'الصفير (ص س ز)', 'makharij', 22, 68, ['mk-nat'], { lbl: 'الصفير' }),
  N('mk-lathawi', 'اللثوية (ظ ذ ث)', 'makharij', 8, 68, ['mk-nat'], { lbl: 'اللثوية' }),
  N('mk-shafatan', 'الشفتان (ف ب م و)', 'makharij', 32, 82, ['mk-lam-nun-ra'], { lbl: 'الشفتان' }),
  // الصفات
  N('sf-hams-jahr', 'الهمس والجهر', 'sifat', 50, 124, ['phrases'], { lbl: 'الهمس والجهر' }),
  N('sf-shidda', 'الشدة والرخاوة', 'sifat', 42, 110, ['sf-hams-jahr'], { lbl: 'الشدة|والرخاوة' }),
  N('sf-istila', 'الاستعلاء والإطباق', 'sifat', 50, 82, ['sf-shidda', 'mk-dad'], { lbl: 'الاستعلاء|والإطباق' }),
  N('sf-single', 'الصفير والقلقلة واللين', 'sifat', 44, 68, ['sf-istila'], { lbl: 'الصفير والقلقلة' }),
  N('sf-istitala', 'الاستطالة والتفشي', 'sifat', 44, 54, ['sf-single', 'mk-dad'], { lbl: 'الاستطالة' }),
  // التجويد
  N('tj-nun', 'النون الساكنة والتنوين', 'tajweed', 70, 124, ['phrases'], { lbl: 'النون|الساكنة' }),
  N('tj-mim', 'الميم الساكنة', 'tajweed', 70, 110, ['tj-nun'], { lbl: 'الميم الساكنة' }),
  N('tj-ghunna', 'الغنة والمشدد', 'tajweed', 54, 110, ['tj-nun'], { lbl: 'الغنة|والمشدد' }),
  N('tj-madd-tabii', 'المد الطبيعي', 'tajweed', 68, 152, ['long-vowels'], { lbl: 'المد|الطبيعي' }),
  N('tj-madd-far', 'المدود الفرعية', 'tajweed', 80, 138, ['tj-madd-tabii'], { lbl: 'المدود|الفرعية' }),
  N('tj-tafkhim', 'التفخيم والترقيق', 'tajweed', 62, 68, ['sf-istila'], { lbl: 'التفخيم|والترقيق' }),
  N('tj-ra-lam', 'الراء ولام الجلالة', 'tajweed', 62, 54, ['tj-tafkhim'], { lbl: 'الراء واللام' }),
  N('tj-idgham', 'المتماثلان والمتجانسان', 'tajweed', 70, 82, ['tj-mim', 'tj-madd-far'], { lbl: 'المتماثلان|والمتجانسان' }),
  // الوقف
  N('wq-signs', 'علامات الوقف', 'waqf', 90, 124, ['phrases'], { lbl: 'علامات الوقف' }),
  N('wq-meaning', 'الوقف والمعنى', 'waqf', 90, 110, ['wq-signs'], { lbl: 'الوقف والمعنى' }),
  N('wq-ibtida', 'الابتداء وهمزة الوصل', 'waqf', 90, 96, ['wq-meaning'], { lbl: 'الابتداء' }),
  // الأداء
  N('pf-maratib', 'مراتب القراءة', 'performance', 78, 40, ['tj-madd-far', 'tj-ra-lam'], { lbl: 'مراتب القراءة' }),
  N('pf-timing', 'ضبط أزمنة الحروف', 'performance', 58, 26, ['pf-maratib', 'sf-istitala'], { lbl: 'أزمنة الحروف' }),
  N('pf-fluency', 'الطلاقة', 'performance', 90, 26, ['pf-maratib', 'wq-ibtida'], { lbl: 'الطلاقة' }),
  N('pf-itqan', 'الإتقان', 'performance', 74, 12, ['pf-timing', 'pf-fluency'], { lbl: 'الإتقان', crown: true }),
]
export const SKILL_BY_ID = Object.fromEntries(SKILLS.map((s) => [s.id, s]))

export const DIMENSIONS = [
  { id: 'accuracy', name: 'سلامة القراءة', short: 'السلامة' },
  { id: 'makharij', name: 'مخارج الحروف', short: 'المخارج' },
  { id: 'sifat', name: 'صفات الحروف', short: 'الصفات' },
  { id: 'tajweed', name: 'أحكام التجويد', short: 'التجويد' },
  { id: 'timing', name: 'المدود والأزمنة', short: 'الأزمنة' },
  { id: 'waqf', name: 'الوقف والابتداء', short: 'الوقف' },
  { id: 'fluency', name: 'الطلاقة', short: 'الطلاقة' },
]

export const STAGES = ['التأسيس', 'التصحيح', 'التحسين', 'التجويد', 'الترتيل', 'الإتقان']

export const LEVELS = [
  { id: 'beginner', label: 'أتعلم قراءة القرآن من البداية', sub: 'نبدأ من الحرف والحركة، خطوة خطوة', stage: 0 },
  { id: 'reader', label: 'أقرأ القرآن وأريد تصحيح تلاوتي', sub: 'نكتشف معاً ما يحتاج إلى عناية ونصلحه', stage: 1 },
  { id: 'tajweed', label: 'أعرف التجويد وأريد إتقان تطبيقه', sub: 'من المعرفة إلى الأداء الصحيح المتسق', stage: 3 },
  { id: 'advanced', label: 'متقن وأسعى إلى مزيد من الضبط', sub: 'دقائق الأداء وثبات الأزمنة', stage: 4 },
]

export const GOALS = [
  { id: 'fatiha', label: 'إتقان الفاتحة وقصار السور' },
  { id: 'daily', label: 'تلاوة يومية صحيحة' },
  { id: 'tajweed', label: 'تطبيق التجويد عملياً' },
  { id: 'teach', label: 'التهيئة للقراءة على شيخ' },
  { id: 'kids', label: 'تعليم أبنائي بنطق سليم' },
]

export const RECITERS = [
  { id: 'ar.alafasy', name: 'مشاري راشد العفاسي', style: 'تدوير' },
  { id: 'ar.husary', name: 'محمود خليل الحصري', style: 'تحقيق — معلّم' },
  { id: 'ar.minshawi', name: 'محمد صديق المنشاوي', style: 'تحقيق' },
  { id: 'ar.abdulbasitmurattal', name: 'عبد الباسط عبد الصمد', style: 'مرتل' },
]
