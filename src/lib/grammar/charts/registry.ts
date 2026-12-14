import type { DetectorMode } from "@/lib/grammar/tense-detector-data";
import {
  isThinkingPanelEnabledForMode,
  STUDENT_RELEASED_TENSE_DETECTOR_MODES,
} from "@/lib/grammar/tense-detector-rollout";
import type {
  GrammarChartCategoryId,
  GrammarChartCategoryMeta,
  GrammarChartTopicMeta,
} from "@/lib/grammar/charts/types";

export const GRAMMAR_CHART_CATEGORIES: readonly GrammarChartCategoryMeta[] = [
  {
    id: "verbs",
    labelUk: "Часи та дієслова",
    descriptionUk: "Аспекти, час дії та активний/пасивний фокус.",
  },
  {
    id: "sentences",
    labelUk: "Побудова речень",
    descriptionUk: "Умовні конструкції, непряма мова та відносні підрядні речення.",
  },
  {
    id: "determiners",
    labelUk: "Прийменники та артиклі",
    descriptionUk: "Точність часу, місця та визначеності іменників.",
  },
];

export const GRAMMAR_CHART_TOPICS: readonly GrammarChartTopicMeta[] = [
  {
    id: "aspects",
    titleUk: "Аспекти (Часи)",
    shortTitle: "Tenses & Aspects",
    subtitleUk: "12 часів англійської на єдиній шкалі Past / Present / Future.",
    category: "verbs",
    cefrRange: "A1–C1",
    thinkingPanelEnabled: isThinkingPanelEnabledForMode("aspects"),
    placeholderUk:
      "Введіть речення українською (щоб обрати час) або англійською (для перевірки)...",
    analyzingMessageUk: "AI аналізує час, аспект і граматичну будову...",
    quickExamplesUk: [
      "Я працюю тут вже 3 роки",
      "Він вже пішов, коли я прийшов",
    ],
    keywords: [
      "tenses",
      "aspects",
      "simple",
      "continuous",
      "perfect",
      "часи",
      "аспекти",
    ],
  },
  {
    id: "be_vs_do",
    titleUk: "Present Simple: to be чи to do",
    shortTitle: "To Be vs To Do",
    subtitleUk:
      "Блок-схема «Є дієслово?»: вибір між am/is/are та do/does у + / - / ? реченнях.",
    category: "verbs",
    cefrRange: "A1–A2",
    thinkingPanelEnabled: isThinkingPanelEnabledForMode("be_vs_do"),
    placeholderUk:
      "Введіть речення у Present Simple українською чи англійською (напр. Мій друг не співак або Are you work here?)...",
    analyzingMessageUk:
      "AI перевіряє, чи є в реченні дієслово, та будує форми + / - / ?...",
    quickExamplesUk: [
      "Мій друг не співак",
      "Він ходить у школу?",
      "Я не працюю на фермі",
    ],
    keywords: [
      "to be",
      "to do",
      "am",
      "is",
      "are",
      "do",
      "does",
      "don't",
      "doesn't",
      "present simple",
      "дієслово",
      "заперечення",
      "питання",
    ],
  },
  {
    id: "past_vs_perfect",
    titleUk: "Минулий час: коли vs результат",
    shortTitle: "Past Simple vs Present Perfect",
    subtitleUk:
      "Блок-схема вибору між 2 реченнями: yesterday/last/ago/when чи усе інше.",
    category: "verbs",
    cefrRange: "A2–B1",
    thinkingPanelEnabled: isThinkingPanelEnabledForMode("past_vs_perfect"),
    placeholderUk:
      "Введіть речення у минулому українською чи англійською (напр. Я бачив цей фільм вчора або I have lost my keys)...",
    analyzingMessageUk:
      "AI визначає маркер «коли» (yesterday/last/ago/when) та порівнює 2 речення...",
    quickExamplesUk: [
      "Я бачив цей фільм минулого тижня",
      "Я вже бачив цей фільм",
      "Ти коли-небудь був у Лондоні?",
    ],
    keywords: [
      "past simple",
      "present perfect",
      "yesterday",
      "last",
      "ago",
      "when",
      "ever",
      "already",
      "минулий",
      "досвід",
      "результат",
      "порівняння",
    ],
  },
  {
    id: "passive",
    titleUk: "Пасивний стан",
    shortTitle: "Passive Voice",
    subtitleUk: "Фокус на дії чи результаті + утворення be + V3 крок за кроком.",
    category: "verbs",
    cefrRange: "A2–C1",
    thinkingPanelEnabled: isThinkingPanelEnabledForMode("passive"),
    placeholderUk:
      "Введіть пасив чи кальку українською (напр. Я хочу, щоб мені сказали...) або англійською...",
    analyzingMessageUk:
      "AI визначає пасивну конструкцію, verb pattern і кроки утворення...",
    quickExamplesUk: [
      "Я хочу, щоб мені сказали правду",
      "Я ненавиджу, коли зі мною так розмовляють",
    ],
    keywords: ["passive", "voice", "be v3", "пасив", "пасивний"],
  },
  {
    id: "conditionals",
    titleUk: "Умовні речення",
    shortTitle: "Conditionals",
    subtitleUk: "Zero, First, Second, Third та Mixed Conditionals на 2 смугах.",
    category: "sentences",
    cefrRange: "A2–C1",
    thinkingPanelEnabled: isThinkingPanelEnabledForMode("conditionals"),
    placeholderUk:
      "Введіть умовне речення українською (напр. Якби я знав...) або англійською...",
    analyzingMessageUk: "AI аналізує час, умову та результат у реченні...",
    quickExamplesUk: [
      "Якби я знав це вчора, я б не помилився",
      "Якби в мене зараз було більше часу, я б подорожував",
    ],
    keywords: [
      "conditionals",
      "if",
      "would",
      "умовні",
      "якби",
      "0",
      "1",
      "2",
      "3",
      "mixed",
    ],
  },
  {
    id: "reported",
    titleUk: "Непряма мова",
    shortTitle: "Reported Speech",
    subtitleUk: "Backshift часів, питання, накази та зміна часу/місця.",
    category: "sentences",
    cefrRange: "B1–C1",
    thinkingPanelEnabled: isThinkingPanelEnabledForMode("reported"),
    placeholderUk:
      "Введіть речення українською (напр. Вона запитала мене...) або англійською...",
    analyzingMessageUk:
      "AI перевіряє узгодження часів, порядок слів і маркери...",
    quickExamplesUk: [
      "Вона запитала мене, куди я йду завтра",
      "Він сказав, що вже закінчив роботу",
    ],
    keywords: [
      "reported",
      "indirect speech",
      "backshift",
      "непряма мова",
      "сказав",
    ],
  },
  {
    id: "relative_clauses",
    titleUk: "Відносні речення: Defining vs Non-Defining",
    shortTitle: "Relative Clauses",
    subtitleUk:
      "Порівняльна таблиця (коми, that, пропуск займенника) + живий конвертер Defining ⇄ Non-Defining.",
    category: "sentences",
    cefrRange: "B1–B2",
    thinkingPanelEnabled: isThinkingPanelEnabledForMode("relative_clauses"),
    placeholderUk:
      "Введіть речення для конвертації Defining ⇄ Non-Defining (напр. That's the mug that she likes best або Steve Jobs, that created Apple, changed technology)...",
    analyzingMessageUk:
      "AI перевіряє тип підрядного речення, коми, that та конвертує між Defining і Non-Defining...",
    quickExamplesUk: [
      "I called my brother who lives in Ontario.",
      "These bikes, which cost a fortune, are made in Japan.",
      "Мій друг, який працює в ІТ, переїхав у Варшаву",
    ],
    keywords: [
      "relative clauses",
      "defining",
      "non-defining",
      "who",
      "which",
      "that",
      "where",
      "when",
      "whose",
      "commas",
      "відносні",
      "підрядні",
      "коми",
    ],
  },
  {
    id: "prepositions",
    titleUk: "IN / ON / AT",
    shortTitle: "IN · ON · AT",
    subtitleUk: "Перевернута піраміда прийменників часу та місця з винятками.",
    category: "determiners",
    cefrRange: "A1–B2",
    thinkingPanelEnabled: isThinkingPanelEnabledForMode("prepositions"),
    placeholderUk:
      "Введіть речення з часом або місцем українською чи англійською (напр. о 8 ранку біля станції)...",
    analyzingMessageUk:
      "AI визначає прийменник (IN / ON / AT) і категорії часу та місця...",
    quickExamplesUk: [
      "Зустрінемося в понеділок о 8 ранку біля станції",
      "Курс почнеться через 2 тижні влітку",
      "На картині є кіт, а на її поверхні — пил",
    ],
    keywords: [
      "prepositions",
      "in",
      "on",
      "at",
      "прийменники",
      "час",
      "місце",
    ],
  },
  {
    id: "articles",
    titleUk: "A / AN · THE · Ø",
    shortTitle: "A / AN · THE · Ø",
    subtitleUk: "Визначеність, перша згадка, професії, географія та сталі вирази.",
    category: "determiners",
    cefrRange: "A1–B2",
    thinkingPanelEnabled: isThinkingPanelEnabledForMode("articles"),
    placeholderUk:
      "Введіть речення українською чи англійською (напр. Вона художниця або She plays piano)...",
    analyzingMessageUk:
      "AI визначає артикль (A / AN · THE · Ø) та підсвічує відповідні правила...",
    quickExamplesUk: [
      "Вона художниця, і вчора я подивився коротке відео про неї",
      "Місяць дуже красивий, а Альпи — найгарніші гори в Італії",
      "Вони подають сніданок, а ввечері вона грає на піаніно",
    ],
    keywords: [
      "articles",
      "a",
      "an",
      "the",
      "zero article",
      "артиклі",
      "артикль",
    ],
  },
];

export function getGrammarChartTopic(
  mode: DetectorMode,
): GrammarChartTopicMeta {
  return (
    GRAMMAR_CHART_TOPICS.find((topic) => topic.id === mode) ??
    GRAMMAR_CHART_TOPICS[0]
  );
}

export function getAllowedGrammarChartTopics(
  allowedModes: readonly DetectorMode[],
): GrammarChartTopicMeta[] {
  const allowedSet = new Set(allowedModes);
  return GRAMMAR_CHART_TOPICS.filter((topic) => allowedSet.has(topic.id));
}

export function isTopicReleasedToStudents(mode: DetectorMode): boolean {
  return (STUDENT_RELEASED_TENSE_DETECTOR_MODES as readonly DetectorMode[]).includes(
    mode,
  );
}

export function getCategoryMeta(
  categoryId: GrammarChartCategoryId,
): GrammarChartCategoryMeta {
  return (
    GRAMMAR_CHART_CATEGORIES.find((category) => category.id === categoryId) ??
    GRAMMAR_CHART_CATEGORIES[0]
  );
}
