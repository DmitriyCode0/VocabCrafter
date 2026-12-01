export type ArticleKey = "a_an" | "the" | "zero";

export interface ArticleRuleItem {
  id: string;
  article: ArticleKey;
  categoryEn: string;
  categoryUk: string;
  sampleEn: string;
  exampleTagged: string;
  noteUk: string;
  isAnchor?: boolean;
  isException?: boolean;
}

export interface ArticleGroupMeta {
  key: ArticleKey;
  label: string;
  badgeLabel: string;
  scopeUk: string;
  subtitleUk: string;
  formulaSummary: string;
  accent: "emerald" | "rose" | "violet";
  rules: ArticleRuleItem[];
}

export const ARTICLES_ANCHOR_RULE_UK =
  "A / AN — вперше або один із багатьох (злічувана однина). THE — конкретне, унікальне або вже відоме. Ø — множина й незлічувані загалом, більшість власних назв, спорт, їжа, заклади за призначенням.";

export const ARTICLE_GROUPS: readonly ArticleGroupMeta[] = [
  {
    key: "a_an",
    label: "A / AN",
    badgeLabel: "A / AN",
    scopeUk: "Неозначений",
    subtitleUk: "Злічувана однина · вперше / загалом",
    formulaSummary: "A / AN + злічувана однина (вперше / один із багатьох / професія)",
    accent: "emerald",
    rules: [
      {
        id: "a-first-mention",
        article: "a_an",
        categoryEn: "First Mention / General (Singular Countable)",
        categoryUk: "Перша згадка / загалом (однина)",
        sampleEn: "a short video",
        exampleTagged: "I watched [[a]] {{short video}} on Facebook.",
        noteUk:
          "Злічуваний іменник в однині, коли згадуємо його вперше або маємо на увазі будь-який один об’єкт — A / AN.",
        isAnchor: true,
      },
      {
        id: "a-to-be-role",
        article: "a_an",
        categoryEn: "Profession / Role after 'to be'",
        categoryUk: "Професія / роль (після to be)",
        sampleEn: "She is an artist",
        exampleTagged: "She is [[an]] {{artist}}.",
        noteUk:
          "На відміну від української («Вона художниця»), в англійській перед назвою професії/ролі після to be в однині обов’язково ставимо A / AN.",
      },
      {
        id: "a-sound-rule",
        article: "a_an",
        categoryEn: "Consonant vs Vowel Sound (a / an)",
        categoryUk: "Звук: a (пригол.) / an (голосн.)",
        sampleEn: "a young artist · an interview",
        exampleTagged:
          "This morning I read [[an]] {{interview}} with [[a]] {{young artist}}.",
        noteUk:
          "Вибір між A та AN залежить від першого звуку наступного слова: приголосний звук → a young artist, голосний звук → an interview (у т.ч. an hour).",
      },
    ],
  },
  {
    key: "the",
    label: "THE",
    badgeLabel: "THE",
    scopeUk: "Означений",
    subtitleUk: "Конкретне · унікальне · вже відоме",
    formulaSummary: "THE + відоме/конкретне · унікальне · найвищий ступінь · гео-винятки",
    accent: "rose",
    rules: [
      {
        id: "the-mentioned-before",
        article: "the",
        categoryEn: "Already Mentioned Before",
        categoryUk: "Вже згадане раніше",
        sampleEn: "The girl (known)",
        exampleTagged:
          "I heard a story about [[a]] {{girl}}. [[The]] {{girl}} is only ten years old.",
        noteUk:
          "Перша згадка бере a/an, а повторна згадка того самого об’єкта в однині чи множині завжди бере THE.",
        isAnchor: true,
      },
      {
        id: "the-specific-unique",
        article: "the",
        categoryEn: "Specific or Unique",
        categoryUk: "Конкретне або унікальне",
        sampleEn: "the moon · the story",
        exampleTagged: "NASA is planning a mission to [[the]] {{moon}}.",
        noteUk:
          "Єдине у своєму роді (the moon, the sun, the sky) або конкретне, про яке співрозмовники вже знають (I liked the story) — THE.",
        isAnchor: true,
      },
      {
        id: "the-superlatives",
        article: "the",
        categoryEn: "Superlatives (the most / -est)",
        categoryUk: "Найвищий ступінь (the most / -est)",
        sampleEn: "the most exciting",
        exampleTagged:
          "I think it's [[the]] {{most exciting story}} I've read this week.",
        noteUk:
          "Найвищий ступінь порівняння прикметників і прислівників (the highest, the most exciting, the best) вживається з THE.",
      },
      {
        id: "the-venues-media",
        article: "the",
        categoryEn: "Cinemas, Hotels, Theatres, Museums, Newspapers, Ships",
        categoryUk: "Кіно, готелі, музеї, газети, кораблі",
        sampleEn: "the Times · the Louvre",
        exampleTagged:
          "This morning I read an interview in [[the]] {{Times}}.",
        noteUk:
          "Назви кінотеатрів, театрів, готелів, музеїв, газет і кораблів зазвичай вживаємо з THE.",
      },
      {
        id: "the-geo-water-ranges",
        article: "the",
        categoryEn: "Rivers, Seas, Oceans, Deserts, Mountain Ranges, Island Groups",
        categoryUk: "Річки, моря, океани, пустелі, хребти",
        sampleEn: "the Alps · the Nile",
        exampleTagged:
          "It's in [[the]] {{Alps}}, and many people go there to relax.",
        noteUk:
          "Річки, моря, океани, пустелі, гірські хребти та групи островів — з THE (на відміну від окремих гір, озер чи островів без артикля).",
      },
      {
        id: "the-geo-country-exceptions",
        article: "the",
        categoryEn: "Countries with State / Kingdom / Republic / Plural",
        categoryUk: "Країни зі State / Kingdom / Republic / множ.",
        sampleEn: "the UK · the US · the Netherlands",
        exampleTagged:
          "They visited [[the]] {{United Kingdom}} and [[the]] {{Netherlands}}.",
        noteUk:
          "Виключення для країн: якщо в назві є State, Kingdom, Republic або це назва у множині (the United States, the UK, the Netherlands, the Dominican Republic) — THE.",
        isException: true,
      },
      {
        id: "the-nationalities-families",
        article: "the",
        categoryEn: "Nationalities & Family Names",
        categoryUk: "Національності та родини",
        sampleEn: "the French · the Johnsons",
        exampleTagged:
          "[[The]] {{French}} love art, and [[The]] {{Johnsons}} hosted a festival.",
        noteUk:
          "Національність як увесь народ (the French, the Ukrainians) і прізвище родини у множині (the Johnsons) — з THE.",
      },
      {
        id: "the-fixed-places",
        article: "the",
        categoryEn: "Fixed Expressions (cinema, theatre, radio, beach, world...)",
        categoryUk: "Стійкі місця (cinema, radio, beach…)",
        sampleEn: "the cinema · the beach · the world",
        exampleTagged:
          "We listened to music on [[the]] {{radio}} at [[the]] {{beach}}.",
        noteUk:
          "Стійкі слова дозвілля й середовища: the cinema, the theatre, the radio, the countryside, the seaside, the beach, the world — з THE.",
      },
      {
        id: "the-instruments",
        article: "the",
        categoryEn: "Musical Instruments",
        categoryUk: "Музичні інструменти",
        sampleEn: "play the piano",
        exampleTagged: "She also plays [[the]] {{piano}} in her free time.",
        noteUk:
          "Гра на музичному інструменті вживається з THE (play the piano, play the guitar), але назви спорту та ігор — без артикля (play football).",
      },
    ],
  },
  {
    key: "zero",
    label: "Ø",
    badgeLabel: "Без артикля",
    scopeUk: "Без артикля (–)",
    subtitleUk: "Множина · незлічувані · власні назви",
    formulaSummary: "Ø + множина/незлічувані загалом · країни/міста · спорт/їжа · заклади за призначенням",
    accent: "violet",
    rules: [
      {
        id: "zero-plural-uncountable",
        article: "zero",
        categoryEn: "Plural & Uncountable Nouns (in General)",
        categoryUk: "Множина та незлічувані (загалом)",
        sampleEn: "– paintings · – sand",
        exampleTagged:
          "She makes [[–]] {{paintings}} using [[–]] {{sand}} from the beach.",
        noteUk:
          "Коли говоримо про незлічувані речовини (sand, water, air) або множину (paintings) загалом, а не конкретні — артикль НЕ ставимо.",
        isAnchor: true,
      },
      {
        id: "zero-geo-single",
        article: "zero",
        categoryEn: "Continents, Most Countries, Towns, Streets, Parks, Lakes, Mountains",
        categoryUk: "Континенти, країни, міста, вулиці, озера, гори",
        sampleEn: "– Italy · – Mount Kilimanjaro",
        exampleTagged:
          "I saw news about a place in [[–]] {{Italy}} near [[–]] {{Mount Kilimanjaro}}.",
        noteUk:
          "Континенти, більшість країн, міста, вулиці, парки, окремі гори, острови й озера — без артикля (якщо немає State/Kingdom/Republic чи множини).",
      },
      {
        id: "zero-sports-days-meals",
        article: "zero",
        categoryEn: "Sports, Games, Activities, Days, Months, Celebrations, Colours, Drinks, Meals",
        categoryUk: "Спорт, ігри, дні, місяці, свята, їжа, кольори",
        sampleEn: "– breakfast · – Wednesday",
        exampleTagged:
          "They serve [[–]] {{breakfast}} and [[–]] {{dinner}} on [[–]] {{Wednesday}} morning.",
        noteUk:
          "Види спорту, ігри, дні тижня, місяці, свята, кольори, напої та прийоми їжі (breakfast, lunch, dinner) вживаються без артикля.",
      },
      {
        id: "zero-institutions",
        article: "zero",
        categoryEn: "Institutions for Main Purpose (school, hospital, bed, prison, home...)",
        categoryUk: "Заклади за основним призначенням",
        sampleEn: "– hospital · – school · – home",
        exampleTagged:
          "One engineer was taken to [[–]] {{hospital}} after the test.",
        noteUk:
          "school, church, bed, hospital, college, university, court, prison, home без артикля, коли йдеться про їхнє пряме призначення (лікуватися, вчитися, спати).",
      },
    ],
  },
];

export const ALL_ARTICLE_RULES: readonly ArticleRuleItem[] =
  ARTICLE_GROUPS.flatMap((group) => group.rules);

export function getArticleGroupMeta(key: ArticleKey): ArticleGroupMeta {
  return ARTICLE_GROUPS.find((group) => group.key === key) ?? ARTICLE_GROUPS[0];
}
