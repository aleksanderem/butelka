// Filtr treści o alkoholu i piciu (App Store, wytyczna 1.4.3: aplikacja nie może zachęcać
// do nadmiernego picia alkoholu). Działa po stronie klienta na paczce z content API, więc
// usuwa takie karty niezależnie od tego, co aktualnie publikuje panel butelka-admin.
// Lista celowo jest szeroka: lepiej odrzucić niewinną kartę niż przepuścić „wypij”.

import type { Card, Category, ContentBundle } from "@/game/content-types";

/** Polskie odniesienia do alkoholu, picia i kar typu „albo bierze łyka”. */
const PL_PATTERNS: readonly RegExp[] = [
  /alkohol/iu,
  /pija(?:n|k|ck)/iu, // pijany, po pijaku, pijacki
  /\bwypij(?!\p{L}*\s+(?:pierwszą\s+)?(?:kaw|herbat|wod))/iu, // wypij, wypijesz (nie: kawę, herbatę, wodę)
  /\bile\s+wypił/iu,
  /\bnapi(?:j|ł|łe|ła)/iu, // napij się, napiłeś
  /\bpij(?:e|esz|ecie|emy|cie)?\b/iu,
  /z\s+piciem/iu,
  /\bdrink(?:a|i|u|iem|ów|ach|ami)?\b/iu,
  /\bpiw(?:o|a|em|ie|ach|ami|ko|ka)\b/iu,
  /w[oó]d(?:ka|ki|kę|ką|ce|eczk)/iu,
  /\bshot(?:a|y|ów|ami|em|ach)\b/iu,
  /\bkac(?:a|em|u|ik)?\b/iu,
  /wstawien/iu,
  /głębsz(?:ych|ym|ego)/iu,
  /kielisz(?:ek|k)/iu,
  /kielon/iu,
  /każdej\s+kolej(?:ce|ki)/iu,
  /\b(?:albo|lub|inaczej)\s+(?:bierze|bierzesz|weź|dopłaca)\s+(?:podwójnego\s+)?łyk/iu,
  /pod\s+wpływem(?!\s+chwili)/iu,
  /(?:bierze\p{L}*|weź|stawia\p{L}*|jeszcze\s+jedn\p{L}*|ostatni\p{L}*|piąt\p{L}*|kolejn\p{L}*|następn\p{L}*|dwie)\s+kolejk/iu,
  /butelk\p{L}*\s+w\s+lodówce/iu,
  /otwieracz|som+elier/iu,
  /wypici/iu,
  /koktajl|tequil|whisk|szampan|nalewk|bimber|prosecco/iu,
  /dopłaca\s+łykiem/iu,
  /(?:łyk|odrobin\p{L}*|lampk\p{L}*|kieliszek|butelk\p{L}*)\s+wina\b/iu,
  /\bmelanż/iu,
  // Upojenie jako temat lub żart (uwagi Reviewera do 8070cffe): trzeźwy, nietrzeźwy, zalany…
  /trzeźw/iu, // trzeźwy, na trzeźwo, nietrzeźwy
  /zakrapian/iu,
  /\bzalan(?:y|a|e|ego|ej|ym|ych|i)\b/iu,
  /\bupi(?:ty|ta|te|tego|tej|ci|ł|ła|łe|łem|łam|ć\s+się|ja)\b/iu,
  /nawalon|naprut|schlan|nachlan|urżnięt|\bna\s+bani\b/iu,
  /obudziłeś\s+się\s+po\s+imprezie/iu, // „obudziłeś się po imprezie, nie pamiętając…”
  /po\s+imprezie[^.?!]*nie\s+(?:wiedząc|pamiętając)/iu,
  /nic\s+nie\s+pamięta|udawać,\s+że\s+żadne\s+z\s+was\s+tego\s+nie\s+pamięta/iu,
];

/** Angielskie odniesienia do alkoholu, picia i kar typu „or takes a sip”. */
const EN_PATTERNS: readonly RegExp[] = [
  /alcohol/iu,
  /\bbooz/iu,
  /\bdrunk/iu,
  /hangover/iu,
  /\btipsy\b/iu,
  /\bbeers?\b/iu,
  /vodka|tequila|whisk(?:e)?y|cocktail|liquor|champagne/iu,
  /\b(?:a|double|another|one more)\s+shots?\b(?!\s+(?:at|of\s+(?:courage|you|me)))/iu,
  /\b(?:or|else)\s+takes?\s+a\s+(?:double\s+)?(?:sip|shot|drink)\b/iu,
  /\bdrinking\b/iu,
  /\b(?:two|three|four|five|first|second|third|fourth|fifth|next|one more|few|couple of|a few)\s+drinks?\b/iu,
  /\bwhat\s+drink\b/iu,
  /\blast\s+bottle\b/iu,
  /bottle\s+opener|sommelier/iu,
  /\bhad\s+too\s+much\b/iu,
  /how\s+much\s+they\s+drank/iu,
  /\b(?:sip|glass|splash)\s+of\s+wine\b/iu,
  /\border\s+(?:your\s+partner\s+|someone\s+|them\s+)?a\s+drink\b/iu,
  /\b(?:their|your|his|her)\s+drink\b/iu,
  /\blast\s+drink\b/iu,
  /\bbartender\b/iu,
  // Upojenie jako temat lub żart.
  /\bsober\b/iu,
  /\bheavy\s+night\b/iu,
  /\b(?:this\s+)?round['’]?s?\s+on\s+me\b/iu,
  /\bdrink\s+in\s+(?:hand|your\s+hand)\b/iu,
  /\bmore\s+gone\s+than\b/iu,
  /messed[-\s]up\s+state/iu,
  /\b(?:wasted|hammered|plastered|buzzed|smashed)\b(?=[^.?!]*\b(?:party|night|bar)\b)|\bget(?:ting)?\s+(?:wasted|hammered|smashed)\b/iu,
  /woke\s+up\s+after\s+a\s+party|after\s+a\s+party\s+with\s+no\s+memory/iu,
  /don['’]t\s+remember\s+a\s+thing|pretend\s+neither\s+of\s+you\s+remembered/iu,
];

/**
 * Karty, które pokazują upojenie lub jego skutki tylko kontekstem (bez słów z listy):
 * luki w pamięci po imprezie, kac, „stan” po powrocie nad ranem. Lista z przeglądu wszystkich 5322 kart paczki version 7.
 */
const BLOCKED_CARD_IDS: ReadonlySet<string> = new Set([
  "party_melanz_hard_r039", // taksówka nad ranem, „medal za cierpliwość” dla kierowcy
  "party_melanz_hard_r070", // poranne szukanie rzeczy i „resztek godności”
  "party_melanz_hard_r030", // „najgorszy poranek po” (kac)
  "party_melanz_hard_r054", // teoria życia o piątej nad ranem
  "party_melanz_r016", // taksówka o 4:00, nie pamiętasz, gdzie jesteś
  "party_melanz_r025", // przeprosiny za rzeczy, których nikt nie pamięta
  "party_melanz_r067", // kebab o 4:00, ledwo składasz zdanie
  "party_improv_r024", // obudziliście się razem bez pamięci
  "party_improv_r052", // numer z wczoraj, zero pamięci
  "party_secrets_r004", // noc, której nie pamiętasz
  "party_secrets_r062", // „w jakim stanie” wróciłeś nad ranem
  "party_secrets_r068", // odwożenie i „ogarnianie” kogoś nad ranem
  "party_melanz_hard_r012", // „to już ostatni” i to, co było potem
  "party_melanz_hard_r038", // „ja stawiam” i rachunek
  "party_melanz_hard_r049", // „jeszcze gdzieś iść”, gdy reszta ledwo stoi
  "party_melanz_hard_r050", // próg, po którym „jutro będzie bolało”
  "party_melanz_hard_r053", // jaki imprezowicz po przekroczeniu granicy
  "party_melanz_hard_r055", // imienia rano nie pamiętasz
  "party_melanz_hard_r064", // najdroższa runda postawiona z fantazji
  "party_melanz_hard_r066", // „świat lekko wiruje”
  "party_melanz_hard_r080", // „jeszcze tylko jeden” → „ostatni, serio”
  "party_melanz_hard_r091", // „tło i twój stan”
  "party_melanz_r024", // „jeszcze jedną i kończymy” o świcie
  "party_melanz_r036", // odprowadzanie do domu, „widowiskowe”
  "party_melanz_r063", // lustro po „naprawdę mocnej nocy”
  "party_melanz_r071", // obudziłeś się w nieoczekiwanym miejscu
  "party_melanz_hard_r029", // zgubi „telefon, klucze i godność”
  "party_melanz_hard_r089", // jedzenie „po nocy” bez zdrowego rozsądku
  "party_secrets_r003", // co „zwróciłeś” na imprezie
  "party_melanz_r078", // o świcie przekonujesz się, że pójdziesz do pracy
]);

const PL_FIELDS = ["textPl", "altSoftPl", "altHardPl"] as const;
const EN_FIELDS = ["textEn", "altSoftEn", "altHardEn"] as const;

const matches = (patterns: readonly RegExp[], text: string | null | undefined): boolean =>
  !!text && patterns.some((re) => re.test(text));

/** true, gdy tekst (PL lub EN) odnosi się do alkoholu lub picia. */
export function mentionsAlcohol(text: string | null | undefined): boolean {
  return matches(PL_PATTERNS, text) || matches(EN_PATTERNS, text);
}

/** true, gdy którakolwiek wersja językowa karty odnosi się do alkoholu lub picia. */
export function isAlcoholCard(
  card: Pick<Card, (typeof PL_FIELDS)[number] | (typeof EN_FIELDS)[number]> &
    Partial<Pick<Card, "cardId">>
): boolean {
  if (card.cardId && BLOCKED_CARD_IDS.has(card.cardId)) return true;
  return (
    PL_FIELDS.some((field) => matches(PL_PATTERNS, card[field])) ||
    EN_FIELDS.some((field) => matches(EN_PATTERNS, card[field]))
  );
}

/** Neutralne nazwy kategorii, których nazwy w panelu odwołują się do „melanżu”. */
const NEUTRAL_CATEGORY_NAMES: Record<string, { pl: string; en?: string }> = {
  party_melanz: { pl: "Impreza" },
  party_melanz_hard: { pl: "Impreza hard" },
};

function neutralizeCategory(category: Category): Category {
  const override = NEUTRAL_CATEGORY_NAMES[category.categoryId];
  const replace = (s: string, name: string) =>
    s ? s.replace(/Melanż(?:\s*\/\s*Impreza)?(?:\s+hard)?/giu, name) : s;
  if (!override) {
    return mentionsAlcohol(category.namePl)
      ? { ...category, namePl: replace(category.namePl, "Impreza") }
      : category;
  }
  return {
    ...category,
    namePl: override.pl,
    disclaimerTitlePl: replace(category.disclaimerTitlePl, override.pl),
    nameEn: override.en ?? category.nameEn,
  };
}

/**
 * Zwraca paczkę bez kart o alkoholu i z neutralnymi nazwami kategorii. Licznik kart
 * (`counts.cards`) odpowiada liczbie kart po filtrze. Wejście nie jest modyfikowane.
 */
export function sanitizeBundle(bundle: ContentBundle): ContentBundle {
  const cards = bundle.cards.filter((card) => !isAlcoholCard(card));
  return {
    ...bundle,
    cards,
    categories: bundle.categories.map(neutralizeCategory),
    modeGroups: bundle.modeGroups.map((m) =>
      mentionsAlcohol(m.namePl) ? { ...m, namePl: m.namePl.replace(/Melanż\s*\/\s*/giu, "") } : m
    ),
    counts: bundle.counts ? { ...bundle.counts, cards: cards.length } : bundle.counts,
  };
}
