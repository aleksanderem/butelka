import { describe, expect, it } from "vitest";

import { isAlcoholCard, mentionsAlcohol, sanitizeBundle } from "@/game/alcohol-filter";
import type { Card, ContentBundle } from "@/game/content-types";

import fixture from "./__fixtures__/alcohol-candidates.json";

type FixtureCard = Pick<
  Card,
  "cardId" | "textPl" | "altSoftPl" | "altHardPl" | "textEn" | "altSoftEn" | "altHardEn"
>;
const cards = (fixture as { cards: FixtureCard[] }).cards;
const byId = (id: string) => {
  const card = cards.find((c) => c.cardId === id);
  if (!card) throw new Error(`brak karty ${id} w fixture`);
  return card;
};

// Karty, które wprost zachęcają do picia albo robią z niego karę lub temat (App Store 1.4.3).
const MUST_BLOCK = [
  "after_dark_group_r043", // „Wypij łyk drinka z ust…”
  "party_secrets_r087", // „…albo wypij.”
  "party_secrets_r052", // „…już nigdy więcej tyle nie wypijesz”
  "party_melanz_r038", // „nowa zasada picia… kto ją złamie, ten pije”
  "party_melanz_r085", // toast „przy każdej kolejce”
  "party_melanz_r041", // „po piątej kolejce”
  "party_melanz_r011", // „typ przegranego stawia kolejkę”
  "party_melanz_r056", // „okrzyk przed wypiciem”
  "party_melanz_r059", // „przegiąłem z piciem”
  "party_melanz_hard_r093", // „ostatnią kolejkę”
  "party_melanz_hard_r052", // „jeszcze jedną kolejkę”
  "party_improv_r010", // „po następną kolejkę”
  "party_improv_r003", // kac jako pakiet spa
  "party_melanz_r081", // „alkohol kazał ci uwierzyć”
  "party_no_filter_r026", // „gdyby zabrakło alkoholu”
  "party_roast_r012", // „po trzecim drinku”
  "classic_vote_r025", // „po dwóch piwach”
  "group_vote_hot_r026", // „…albo dopłaca łykiem”
  "group_vote_hot_r032", // „…albo bierze łyka”
  "group_vote_hot_r056", // „…albo bierze podwójnego łyka”
  "group_vote_hot_r068", // „za podwójnego shota”
  "hot_contact_group_r067", // „Weź łyk swojego drinka…”
  "hot_contact_group_r032", // sól „jak do tequili”
  "couple_very_hot_challenges_r043", // „Nalej odrobinę wina…”
  "couple_very_hot_challenges_r047", // „łyk wina”
  "couple_explicit_roleplay_r030", // barman i drink „działa od razu”
  "party_secrets_r072", // „ile wypił”
  "party_secrets_r091", // „po kilku głębszych”
];

// Karty bez związku z alkoholem, które zawierają podobne słowa — mają zostać w grze.
const MUST_KEEP = [
  "classic_dare_r011", // „zanim wypijesz pierwszą kawę”
  "classic_dare_r019", // toast bez alkoholu
  "teen_social_r008", // toast za grupę
  "classic_chaos_r009", // „przejmuje twoją kolejkę” (tura)
  "teen_performance_r041", // „przez całą swoją kolejkę” (tura)
  "couple_gratitude_r047", // „Twoja wina” (przewina)
  "teen_quick_r077", // „co dziś zjadłem albo wypiłem”
  "teen_social_r065", // „wstawił się za Tobą”
  "couple_fantasies_r005", // „call every shot”
  "classic_dare_r090", // strzał na meczu
  "couple_aftercare_r012", // woda / coś do picia w opiece
  "teen_performance_r008", // reklama szklanki wody
];

// Karty o upojeniu jako żarcie lub temacie (uwagi Reviewera do 8070cffe i przegląd paczki v7).
const MUST_BLOCK_INTOXICATION = [
  // wskazane przez Reviewera
  "party_secrets_r054", // „rzekomo trzeźwy kierowca”
  "party_improv_r050", // udawanie trzeźwego przed rodzicami
  "party_improv_r005", // „trzeźwy przyjaciel” o 5 rano
  "party_improv_r091", // udawanie trzeźwego na rozmowie o pracę
  "party_karaoke_r009", // EN „with a drink in hand”
  "party_karaoke_r073", // „nie przyznałbyś się trzeźwy”
  "party_melanz_r035", // „brzmieć trzeźwo” o 9 rano
  "party_melanz_r068", // „mocno nietrzeźwy stan”
  "party_melanz_hard_r040", // kebab o 3 w nocy, „jestem trzeźwy”
  "party_melanz_hard_r083", // „bardziej zalanego od siebie”
  "party_secrets_r033", // „na trzeźwo”
  "party_secrets_r092", // udawanie trzeźwego
  // znalezione w przeglądzie wszystkich 5322 kart
  "consent_play_group_r032", // „na trzeźwo”
  "hot_questions_group_r023", // „na trzeźwo”
  "party_melanz_r072", // „mocno zakrapiana noc”
  "party_melanz_hard_r018", // noc, której nie pamiętasz
  "party_melanz_hard_r046", // obudziłeś się, nie pamiętając jak
  "party_secrets_r007", // obudziłeś się, nie wiedząc jak
  "party_drama_r079", // „nic nie pamięta”
  "party_melanz_hard_r092", // udawanie, że nikt nie pamięta
  "party_melanz_hard_r039", // taksówka nad ranem, medal za cierpliwość
  "party_melanz_hard_r066", // „świat lekko wiruje”
  "party_melanz_hard_r080", // „jeszcze tylko jeden” → „ostatni, serio”
  "party_melanz_r024", // „jeszcze jedną i kończymy”
  "party_melanz_hard_r064", // najdroższa runda
  "party_secrets_r003", // co „zwróciłeś” na imprezie
  "party_secrets_r062", // „w jakim stanie” wróciłeś
  "classic_vote_r051", // EN „this round's on me”
];

// Karty neutralne mimo podobnych słów — mają zostać.
const MUST_KEEP_EXTRA = [
  "classic_vote_r006", // „jeszcze jeden odcinek”
  "party_karaoke_r029", // „ostatnia piosenka”
  "party_melanz_r083", // podziękowanie za bezpieczny powrót
  "couple_gratitude_r034", // „podałem ci coś do picia” (opieka)
];

describe("alcohol-filter", () => {
  it.each(MUST_BLOCK)("odrzuca kartę o piciu: %s", (id) => {
    expect(isAlcoholCard(byId(id))).toBe(true);
  });

  it.each(MUST_KEEP)("zostawia kartę bez alkoholu: %s", (id) => {
    expect(isAlcoholCard(byId(id))).toBe(false);
  });

  it.each(MUST_BLOCK_INTOXICATION)("odrzuca kartę o upojeniu: %s", (id) => {
    expect(isAlcoholCard(byId(id))).toBe(true);
  });

  it.each(MUST_KEEP_EXTRA)("zostawia neutralną kartę: %s", (id) => {
    expect(isAlcoholCard(byId(id))).toBe(false);
  });

  it("po filtrze żadna karta nie mówi o trzeźwości ani upojeniu", () => {
    const intox =
      /trzeźw|zalan|zakrapian|\bsober\b|drink\s+in\s+hand|more\s+gone\s+than|messed-up\s+state/iu;
    const fields = [
      "textPl",
      "altSoftPl",
      "altHardPl",
      "textEn",
      "altSoftEn",
      "altHardEn",
    ] as const;
    const left = cards.filter((c) => !isAlcoholCard(c));
    expect(
      left.filter((c) => fields.some((f) => intox.test(c[f] ?? ""))).map((c) => c.cardId)
    ).toEqual([]);
  });

  it("po filtrze żadna karta nie zawiera słów z kryterium odbioru w znaczeniu alkoholowym", () => {
    // Słowa z kryterium: wypij, alkohol, shot, kieliszek, pij, drink (+ odmiany i EN).
    const criterion =
      /\bwypij(?!esz\s+pierwszą\s+kawę)|alkohol|kielis|\bshot(?:a|y|ów)\b|\bpij(?:e|esz|cie)?\b|pijan|pijak|\bdrink(?:a|i|u|iem|ów)?\b|wódk|piwo|piwa|\bkaca?\b/iu;
    const plFields = ["textPl", "altSoftPl", "altHardPl"] as const;
    const enFields = ["textEn", "altSoftEn", "altHardEn"] as const;
    const left = cards.filter((c) => !isAlcoholCard(c));
    const offending = left.filter(
      (c) =>
        plFields.some((f) => criterion.test(c[f])) ||
        enFields.some((f) =>
          /alcohol|\bdrunk|\bbooz|\bbeers?\b|vodka|hangover|\b(?:a|double)\s+shot\b/iu.test(c[f])
        )
    );
    expect(offending.map((c) => c.cardId)).toEqual([]);
  });

  it("mentionsAlcohol rozpoznaje podstawowe słowa PL i EN", () => {
    for (const text of [
      "Wypij shota",
      "po pijaku",
      "alkohol",
      "drunk",
      "booze",
      "or takes a sip",
      "na trzeźwo",
      "nietrzeźwy",
      "bardziej zalanego",
      "act sober",
    ]) {
      expect(mentionsAlcohol(text)).toBe(true);
    }
    for (const text of ["Zrób toast za grupę", "call the shots", "to nie Twoja wina", ""]) {
      expect(mentionsAlcohol(text)).toBe(false);
    }
  });

  it("sanitizeBundle usuwa karty, poprawia licznik i nazwy kategorii, nie zmienia wejścia", () => {
    const base = {
      cardId: "",
      categoryId: "party_melanz",
      modeGroup: "party",
      context: "group",
      ageGate: "18+",
      cardType: "dare",
      sexualLevel: "none",
      intensity: 1,
      contactLevel: "none",
      publicPrivate: "either",
      altSoftPl: "",
      altHardPl: "",
      altSoftEn: "",
      altHardEn: "",
      tags: [],
      enabled: true,
    } as const;
    const bundle = {
      version: 7,
      publishedAt: 0,
      checksum: "x",
      counts: { categories: 1, cards: 2, settings: 0 },
      modeGroups: [{ key: "party", namePl: "Melanż / Impreza", nameEn: "Party", order: 2 }],
      categories: [
        {
          categoryId: "party_melanz",
          namePl: "Melanż",
          disclaimerTitlePl: "Melanż — 18+",
          nameEn: "Party",
        },
      ],
      settings: [],
      cards: [
        { ...base, cardId: "a", textPl: "Wypij shota.", textEn: "Take a shot." },
        { ...base, cardId: "b", textPl: "Zrób toast za grupę.", textEn: "Toast the group." },
      ],
    } as unknown as ContentBundle;
    const snapshot = JSON.stringify(bundle);

    const out = sanitizeBundle(bundle);

    expect(out.cards.map((c) => c.cardId)).toEqual(["b"]);
    expect(out.counts.cards).toBe(1);
    expect(out.categories[0].namePl).toBe("Impreza");
    expect(out.categories[0].disclaimerTitlePl).toBe("Impreza — 18+");
    expect(out.modeGroups[0].namePl).toBe("Impreza");
    expect(JSON.stringify(bundle)).toBe(snapshot);
  });
});
