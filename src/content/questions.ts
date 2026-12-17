import type { GameCard } from "../types/game";

const categoriesByIntensity = [
  "fun",
  "personal",
  "connection",
  "attraction",
] as const;

function classicQuestion(
  id: string,
  intensity: 0 | 1 | 2 | 3,
  en: string,
  sl: string,
): GameCard {
  return {
    id,
    type: "question",
    category: categoriesByIntensity[intensity],
    intensity,
    text: { en, sl },
    target: "current",
    afterDark: false,
    tags: [],
    groupSizes: [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12],
    coupleOnly: id === "Q0212" || intensity === 3,
    enabled: true,
  };
}

export const questions: GameCard[] = [
  classicQuestion(
    "Q0001",
    0,
    "What is something popular you just do not understand?",
    "Katere popularne stvari preprosto ne razumeš?",
  ),
  classicQuestion(
    "Q0002",
    0,
    "What is the most overrated food?",
    "Katera hrana je najbolj precenjena?",
  ),
  classicQuestion(
    "Q0003",
    0,
    "Which trend should never come back?",
    "Kateri trend se ne bi smel nikoli vrniti?",
  ),
  classicQuestion(
    "Q0004",
    0,
    "What small purchase improved your life the most?",
    "Kateri majhen nakup ti je najbolj izboljšal življenje?",
  ),
  classicQuestion(
    "Q0005",
    0,
    "Would you rather know your future or change your past?",
    "Bi raje poznal/a prihodnost ali spremenil/a preteklost?",
  ),
  classicQuestion(
    "Q0006",
    0,
    "What would your warning label say?",
    "Kaj bi pisalo na tvoji opozorilni nalepki?",
  ),
  classicQuestion(
    "Q0007",
    0,
    "Which fictional world would you live in for one year?",
    "V katerem izmišljenem svetu bi živel/a eno leto?",
  ),
  classicQuestion(
    "Q0008",
    0,
    "What is a harmless hill you are willing to die on?",
    "Pri katerem nepomembnem mnenju nikoli ne popustiš?",
  ),
  classicQuestion(
    "Q0009",
    0,
    "Which app could you delete without missing it?",
    "Katero aplikacijo bi lahko izbrisal, ne da bi jo pogrešal?",
  ),
  classicQuestion(
    "Q0010",
    0,
    "What is the worst fashion trend you have followed?",
    "Kateremu slabemu modnemu trendu si sledil/a?",
  ),
  classicQuestion(
    "Q0011",
    0,
    "If money did not matter, where would you live for a year?",
    "Kje bi živel/a eno leto, če denar ne bi bil pomemben?",
  ),
  classicQuestion(
    "Q0012",
    0,
    "What is your most irrational everyday fear?",
    "Kateri je tvoj najbolj neracionalen vsakdanji strah?",
  ),

  classicQuestion(
    "Q0101",
    1,
    "What do people often misunderstand about you?",
    "Kaj ljudje o tebi pogosto napačno razumejo?",
  ),
  classicQuestion(
    "Q0102",
    1,
    "When do you feel most confident?",
    "Kdaj se počutiš najbolj samozavestno?",
  ),
  classicQuestion(
    "Q0103",
    1,
    "Which part of your personality has changed the most?",
    "Kateri del tvoje osebnosti se je najbolj spremenil?",
  ),
  classicQuestion(
    "Q0104",
    1,
    "What instantly puts you in a better mood?",
    "Kaj te takoj spravi v boljšo voljo?",
  ),
  classicQuestion(
    "Q0105",
    1,
    "What compliment do you still remember?",
    "Katerega komplimenta se še vedno spomniš?",
  ),
  classicQuestion(
    "Q0106",
    1,
    "What do you wish you were naturally better at?",
    "V čem si želiš, da bi bil naravno boljši?",
  ),
  classicQuestion(
    "Q0107",
    1,
    "What is something you need more time for?",
    "Za kaj potrebuješ več časa?",
  ),
  classicQuestion(
    "Q0108",
    1,
    "Which childhood memory always makes you smile?",
    "Kateri spomin iz otroštva te vedno nasmeji?",
  ),
  classicQuestion(
    "Q0109",
    1,
    "What do you do when you need to reset?",
    "Kaj narediš, ko potrebuješ nov začetek?",
  ),
  classicQuestion(
    "Q0110",
    1,
    "What is one boundary you learned to set?",
    "Katero mejo si se moral naučiti postaviti?",
  ),
  classicQuestion(
    "Q0111",
    1,
    "What would your ideal ordinary day look like?",
    "Kako bi izgledal tvoj idealen običajen dan?",
  ),
  classicQuestion(
    "Q0112",
    1,
    "What are you proud of that people rarely notice?",
    "Na kaj si ponosen, pa drugi tega redko opazijo?",
  ),

  classicQuestion(
    "Q0201",
    2,
    "What was your first impression of me?",
    "Kakšen je bil tvoj prvi vtis o meni?",
  ),
  classicQuestion(
    "Q0202",
    2,
    "What surprised you most after getting to know me?",
    "Kaj te je najbolj presenetilo, ko si me bolje spoznal/a?",
  ),
  classicQuestion(
    "Q0203",
    2,
    "When do you feel most relaxed around me?",
    "Kdaj se ob meni počutiš najbolj sproščeno?",
  ),
  classicQuestion(
    "Q0204",
    2,
    "Which of my qualities do you value most?",
    "Katero mojo lastnost najbolj ceniš?",
  ),
  classicQuestion(
    "Q0205",
    2,
    "What do you think I value most about you?",
    "Kaj misliš, da pri tebi najbolj cenim jaz?",
  ),
  classicQuestion(
    "Q0206",
    2,
    "Which moment made you trust me more?",
    "Zaradi katerega trenutka si mi začel bolj zaupati?",
  ),
  classicQuestion(
    "Q0207",
    2,
    "What should we do together more often?",
    "Kaj bi morala pogosteje početi skupaj?",
  ),
  classicQuestion(
    "Q0208",
    2,
    "What is one memory of us you would relive?",
    "Kateri najin spomin bi želel/a ponovno doživeti?",
  ),
  classicQuestion(
    "Q0209",
    2,
    "What is something we are unexpectedly good at together?",
    "V čem sva skupaj nepričakovano dobra?",
  ),
  classicQuestion(
    "Q0210",
    2,
    "When have you felt most supported by me?",
    "Kdaj si se ob meni počutil/a najbolj podprto?",
  ),
  classicQuestion(
    "Q0211",
    2,
    "What tiny thing I do makes a difference to you?",
    "Katera moja majhna stvar ti veliko pomeni?",
  ),
  classicQuestion(
    "Q0212",
    2,
    "What would make our next date feel special?",
    "Zaradi česa bi bil najin naslednji zmenek poseben?",
  ),

  classicQuestion(
    "Q0301",
    3,
    "What did you physically notice first about me?",
    "Kaj si najprej fizično opazil/a na meni?",
  ),
  classicQuestion(
    "Q0302",
    3,
    "When did you first find me genuinely attractive?",
    "Kdaj sem se ti prvič zdel/a res privlačen/na?",
  ),
  classicQuestion(
    "Q0303",
    3,
    "Which outfit of mine do you remember best?",
    "Kateri moj outfit si si najbolj zapomnil?",
  ),
  classicQuestion(
    "Q0304",
    3,
    "What do I wear that you find most attractive?",
    "V katerih oblačilih se ti zdim najbolj privlačen?",
  ),
  classicQuestion(
    "Q0305",
    3,
    "When did you first want to kiss me?",
    "Kdaj si me prvič želel/a poljubiti?",
  ),
  classicQuestion(
    "Q0306",
    3,
    "What do you remember about our first kiss?",
    "Česa se spomniš glede najinega prvega poljuba?",
  ),
  classicQuestion(
    "Q0307",
    3,
    "Which of my unconscious gestures attracts you?",
    "Katera moja nezavedna gesta te privlači?",
  ),
  classicQuestion(
    "Q0308",
    3,
    "When did I last catch you looking at me?",
    "Kdaj sem te nazadnje zalotil, da me gledaš?",
  ),
  classicQuestion(
    "Q0309",
    3,
    "What colour underwear do you think I wore on our first date?",
    "Kakšne barve spodnje perilo misliš, da sem imel/a na prvem zmenku?",
  ),
  classicQuestion(
    "Q0310",
    3,
    "What did you hope would happen after our first date?",
    "Kaj si upal, da se bo zgodilo po najinem prvem zmenku?",
  ),
];

// Related questions remain optional: eligibility and no-repeat rules take priority.
const followups: Record<string, string[]> = {
  Q0201: ["Q0202"],
  Q0204: ["Q0205"],
  Q0305: ["Q0306"],
};
for (const question of questions) {
  if (followups[question.id]) question.relatedCardIds = followups[question.id];
}
