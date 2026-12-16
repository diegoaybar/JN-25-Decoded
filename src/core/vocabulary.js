// Plaintext vocabulary of the simulated codebook.
//
// The real JN-25 books held tens of thousands of entries: words, phrases, kana
// syllables, numerals, ship names and place designators. Their actual values are not
// reproduced here; this is a small English-language stand-in with the same structure.
//
// `common: true` marks the high-frequency groups that analysts recovered first and
// learned to expect everywhere (think "STOP", "ENEMY", "REPORT"). The Depth Breaker
// tries these first when it hunts for additives.

const words = (list, extra = {}) =>
  list.trim().split(/\s*\n\s*/).map((phrase) => ({ phrase, kind: "word", ...extra }));

export const VOCABULARY = [
  ...words(
    `stop
     enemy
     fleet
     report
     will
     attack
     at
     to
     from
     and
     of
     is
     on
     in
     by
     no
     with
     for
     position
     force
     carrier
     ship
     aircraft
     arrive
     depart
     sighted
     course
     speed
     weather`,
    { common: true },
  ),
  ...words(`
    air
    air patrol
    aircraft carrier
    ammunition
    anchor
    april
    area
    battleship
    base
    bomber
    bombardment
    by order of
    cancel
    chief of staff
    combined fleet
    commander in chief
    confirm
    contact
    convoy
    cruiser
    damage
    destroyer
    distillation plant
    east
    escort
    estimate
    fighters
    fine
    first
    first air fleet
    fuel
    harbor
    heavy
    hours
    immediately
    inspect
    island
    june
    landing
    main body
    may
    medium attack plane
    north
    occupation force
    operation
    order
    patrol
    plane
    rain
    ready
    reconnaissance
    request
    return
    second
    send
    short of water
    south
    striking force
    submarine
    supply
    supply ship
    third
    transport
    troops
    urgent
    visit
    water
    west
    wind
    seaplane tender
    sunk
    damaged
    proceed
    rendezvous
    near
    after
    before
    expected
    then
    receive
    arrival
    subchaser
    zero
    one
    two
    three
    four
    five
    six
    seven
    eight
    nine
    ten`),
  // Place designators and names. "AF" is the designator the US cracked as Midway.
  ...words(`
    af
    aleutians
    ballale
    buin
    kure
    midway
    pearl harbor
    port moresby
    rabaul
    saipan
    shortland
    truk
    wake
    akagi
    kaga
    soryu
    hiryu
    yamato
    yamamoto`, { kind: "name" }),
  // Figures: numbers are sent digit by digit.
  ...Array.from({ length: 10 }, (_, d) => ({ phrase: `fig ${d}`, kind: "figure", value: String(d) })),
  // Spelling: unknown words are spelled out letter by letter between markers.
  { phrase: "spell", kind: "control" },
  { phrase: "end spell", kind: "control" },
  ...Array.from({ length: 26 }, (_, i) => {
    const letter = String.fromCharCode(97 + i);
    return { phrase: `ltr ${letter}`, kind: "letter", value: letter };
  }),
];
