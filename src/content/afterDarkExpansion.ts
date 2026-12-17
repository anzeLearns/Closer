import type { GameCard } from "../types/game";

const sizes = [2];
const card = (id: string, intensity: 4 | 5 | 6 | 7 | 8, en: string, sl: string, tags: string[]): GameCard => ({
  id,
  type: "question",
  category: "afterDark",
  intensity,
  text: { en, sl },
  target: "current",
  afterDark: true,
  tags,
  groupSizes: sizes,
  coupleOnly: true,
  enabled: true,
});

// The questions deliberately move from playful attraction to more intimate
// preference and consent prompts. They remain spoken-only and skippable.
export const afterDarkExpansion: GameCard[] = [
  card("Q0411", 4, "What is the first thing you notice when I walk into a room?", "Kaj najprej opaziš, ko vstopim v prostor?", ["topic:attraction"]),
  card("Q0412", 4, "Which of my smiles is hardest to resist?", "Kateremu mojemu nasmehu se je najtežje upreti?", ["topic:attraction"]),
  card("Q0413", 4, "What kind of eye contact makes you feel wanted?", "Kakšen očesni stik ti da občutek, da si zaželen/a?", ["topic:eye-contact"]),
  card("Q0414", 4, "What would make a date feel dangerously exciting?", "Kaj bi naredilo zmenek prijetno nevarno razburljiv?", ["topic:date"]),
  card("Q0415", 4, "Which compliment would you like to hear from me tonight?", "Kateri kompliment bi nocoj rad/a slišal/a od mene?", ["topic:compliment"]),
  card("Q0416", 4, "What kind of touch feels most affectionate to you?", "Kakšen dotik se ti zdi najbolj nežen in ljubeč?", ["topic:touch"]),
  card("Q0511", 5, "Where do you like a kiss to linger?", "Kje želiš, da se poljub zadrži malo dlje?", ["body-area:kiss"]),
  card("Q0512", 5, "What should I do when you want me to slow down?", "Kaj naj naredim, ko želiš, da upočasnim?", ["topic:consent"]),
  card("Q0513", 5, "What makes you feel safe enough to be playful?", "Zaradi česa se počutiš dovolj varno, da si lahko igriv/a?", ["topic:consent"]),
  card("Q0514", 5, "What is your favourite way to be pulled closer?", "Kako najraje doživiš, da te nekdo povleče bližje?", ["action:pull-closer"]),
  card("Q0515", 5, "Which of my everyday habits becomes attractive when you look closely?", "Katera moja vsakdanja navada postane privlačna, ko jo bolje opazuješ?", ["topic:attraction"]),
  card("Q0516", 5, "What would you whisper if you knew I could not interrupt?", "Kaj bi mi zašepetal/a, če te ne bi mogel/a prekiniti?", ["topic:whisper"]),
  card("Q0613", 6, "What kind of anticipation do you enjoy most?", "Kakšno pričakovanje ti je najbolj všeč?", ["topic:anticipation"]),
  card("Q0614", 6, "Which part of a slow kiss matters most to you?", "Kateri del počasnega poljuba ti pomeni največ?", ["body-area:kiss"]),
  card("Q0615", 6, "What would make you feel completely desired without using words?", "Zaradi česa bi se počutil/a popolnoma zaželeno brez besed?", ["topic:desire"]),
  card("Q0616", 6, "What is something you would like us to try more slowly?", "Kaj bi rad/a, da poskusiva bolj počasi?", ["topic:pace"]),
  card("Q0617", 6, "Which setting makes you feel most confident and attractive?", "V katerem okolju se počutiš najbolj samozavestno in privlačno?", ["topic:confidence"]),
  card("Q0618", 6, "What do you want me to notice about your reactions?", "Kaj želiš, da opazim pri tvojih odzivih?", ["topic:communication"]),
  card("Q0713", 7, "What would you ask for if you knew the answer would be yes?", "Kaj bi prosil/a, če bi vedel/a, da bo odgovor pritrdilen?", ["topic:desire"]),
  card("Q0714", 7, "Do you prefer being teased with words, a look or a touch?", "Imaš raje draženje z besedami, pogledom ali dotikom?", ["topic:teasing"]),
  card("Q0715", 7, "What makes you want to take the lead?", "Zaradi česa si želiš prevzeti pobudo?", ["topic:lead"]),
  card("Q0716", 7, "What makes you want to let go and follow?", "Zaradi česa si želiš prepustiti pobudo in slediti?", ["topic:follow"]),
  card("Q0717", 7, "Which boundary should we check in about before trying something new?", "O kateri meji se morava pogovoriti, preden poskusiva nekaj novega?", ["topic:consent"]),
  card("Q0718", 7, "What kind of pause can make a moment more intense?", "Kakšen premor lahko naredi trenutek bolj intenziven?", ["topic:pace"]),
  card("Q0813", 8, "What fantasy would you share only with someone you deeply trust?", "Katero fantazijo bi delil/a samo z nekom, ki mu res zaupaš?", ["topic:fantasy"]),
  card("Q0814", 8, "What would make an intimate night feel unforgettable tomorrow morning?", "Zaradi česa bi bil intimen večer naslednje jutro nepozaben?", ["topic:intimacy"]),
  card("Q0815", 8, "What do you want more of when the chemistry is strongest?", "Česa si želiš več, ko je kemija med nama najmočnejša?", ["topic:desire"]),
  card("Q0816", 8, "What would you like to explore together while keeping the freedom to stop?", "Kaj bi rad/a raziskal/a skupaj, pri tem pa ohranil/a možnost, da se ustaviva?", ["topic:consent"]),
  card("Q0817", 8, "Which part of tonight would you happily replay?", "Kateri del tega večera bi z veseljem ponovil/a?", ["topic:memory"]),
  card("Q0818", 8, "What is the clearest way for you to say ‘more’, ‘slower’ or ‘stop’?", "Kako najjasneje poveš »še«, »počasneje« ali »stop«?", ["topic:consent"]),
];
