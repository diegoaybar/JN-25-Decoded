// Depth-breaking scenarios. The message texts are reconstructions inspired by the
// historical record (see docs/HISTORY.md), enciphered with the simulated codebook.

import { buildAdditiveBook } from "./additive.js";
import { encipher } from "./cipher.js";

export const SCENARIOS = [
  {
    id: "dungeon",
    title: "Into the Dungeon",
    date: "February 1942",
    place: "Station HYPO, Pearl Harbor",
    briefing:
      "Your first night in the basement. Four routine messages came in with the same indicator: the clerks have already lined them up in depth. Every group in a column shares one additive. Pick a column, assume a common word, and let the rule of three tell you whether you are right.",
    additiveSeed: "hypo-training",
    start: 4120,
    messages: [
      { from: "Submarine patrol", text: "Enemy submarine sighted north of base. Report position." },
      { from: "Truk", text: "Convoy will arrive base at 0800." },
      { from: "Weather station", text: "Weather report: rain and wind from north." },
      { from: "Air patrol", text: "Air patrol report: no enemy contact. Return to base." },
    ],
    epilogue:
      "Routine traffic like this was the raw material of book-breaking. Every recovered group made the next message easier, and by spring 1942 the Allied units shared their recoveries so that a fair part of JN-25B traffic could be read.",
  },
  {
    id: "af",
    title: "AF Is Short of Water",
    date: "May 1942",
    place: "Station HYPO, Pearl Harbor",
    briefing:
      "The traffic keeps naming a target called AF. Rochefort is sure it is Midway; Washington is not. Midway has been told to complain, in plain language, that its water plant has failed. Now these five intercepts are on your desk, staggered across the additive book. Break them and settle the argument.",
    additiveSeed: "hypo-midway",
    start: 7310,
    messages: [
      { from: "Occupation force", text: "AF is short of water. Send water supply ship with occupation force.", offset: 0 },
      { from: "Combined Fleet", text: "Striking force will attack AF on 4 June. Occupation force landing after.", offset: 1 },
      { from: "First Air Fleet", text: "Akagi Kaga Soryu Hiryu ready. Fuel and ammunition fine.", offset: 0 },
      { from: "Combined Fleet", text: "Main body will depart from Kure. Rendezvous near AF.", offset: 2 },
      { from: "Reconnaissance", text: "Request seaplane tender for reconnaissance of AF area.", offset: 1 },
    ],
    epilogue:
      "\"AF is short of water.\" The Japanese report of Midway's fake water shortage confirmed that AF was Midway. Nimitz placed three carriers northeast of the island, and between 4 and 7 June 1942 the Combined Fleet lost Akagi, Kaga, Sōryū and Hiryū. A new JN-25 edition came into force in late May—too late to hide the plan.",
  },
  {
    id: "vengeance",
    title: "Vengeance",
    date: "April 1943",
    place: "FRUPAC, Pearl Harbor",
    briefing:
      "A message addressed to bases in the Solomons is unusually long and unusually urgent. It looks like an itinerary. If it is what it seems, it is the most important intercept of the year. Strip the additives and read it.",
    additiveSeed: "frupac-vengeance",
    start: 2265,
    messages: [
      { from: "Southeast Area Fleet", text: "Commander in chief Combined Fleet will inspect Ballale Shortland and Buin on 18 April.", offset: 0 },
      { from: "Southeast Area Fleet", text: "Depart Rabaul 0600 by medium attack plane. Escort six fighters.", offset: 0 },
      { from: "Southeast Area Fleet", text: "Arrive Ballale 0800 then proceed by subchaser to Shortland.", offset: 1 },
      { from: "Rabaul", text: "Weather fine. No enemy aircraft sighted in area.", offset: 2 },
      { from: "Buin", text: "Ready to receive commander in chief. Confirm hours of arrival.", offset: 0 },
    ],
    epilogue:
      "The itinerary was real. On 18 April 1943, P-38 Lightnings flying from Guadalcanal intercepted Admiral Yamamoto's aircraft over Bougainville and shot it down. The decision to act on the decrypt was weighed against the risk of revealing that JN-25 was being read.",
  },
];

/** Encipher a scenario's messages, giving each its indicator and cipher groups. */
export function buildScenario(scenario, codebook) {
  const book = buildAdditiveBook(scenario.additiveSeed);
  const messages = scenario.messages.map((m, i) => {
    const enc = encipher(m.text, { codebook, book, start: scenario.start + (m.offset ?? 0) });
    return { id: `${scenario.id}-${i + 1}`, from: m.from, plaintext: m.text, indicator: enc.indicator, groups: enc.groups, steps: enc.steps };
  });
  return { ...scenario, book, messages };
}
