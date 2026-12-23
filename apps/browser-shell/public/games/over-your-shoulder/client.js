var __defProp = Object.defineProperty;
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};

// packages/stage-games/dist/src/board.mjs
var board_exports = {};
__export(board_exports, {
  board: () => board,
  file: () => file,
  filmSource: () => filmSource,
  gameTitle: () => gameTitle,
  help: () => help,
  prop: () => prop,
  scenePicker: () => scenePicker
});
function photo(id, label, file2, size, crop, bounds, edge, mirror = 0) {
  const [x, y, width, height] = bounds;
  return {
    id,
    label,
    x,
    y,
    width,
    height,
    src: new URL(`./green-wear-photos/${file2}.jpg`, import.meta.url).href,
    photo: { size, crop, edge, mirror }
  };
}
var photoWigs = [
  photo("regency", "Regency curls", 98176, [600, 371], "47 34 505 315", [-0.78, -0.63, 1.56, 0.96], "M52 222Q53 211 62 209Q55 193 75 181Q72 164 98 141Q100 113 147 104L188 83L165 81Q168 70 189 67Q191 51 225 54L242 44L247 51Q284 37 312 37L359 41Q379 50 388 56Q413 55 422 66Q451 45 455 92Q462 117 479 138L506 168Q523 173 536 192Q553 206 543 231Q538 262 503 249Q498 285 462 284Q424 284 418 298Q424 312 402 318Q374 315 371 290Q369 273 385 267Q360 266 360 250C355 234 311 229 288 242Q269 247 259 236Q232 228 215 256Q240 266 229 298Q227 312 198 317Q162 324 141 342Q125 341 129 316Q156 332 173 307Q141 320 124 294Q109 292 105 271Q75 295 59 243Q49 237 52 222Z"),
  photo("court", "Court sweep", 156975, [475, 625], "91 53 428 374", [-0.96, -0.55, 1.92, 1.67], "M306 59Q280 68 252 75Q215 80 172 109Q134 137 125 175Q110 197 111 245Q91 302 101 348L117 395L132 419L150 414L155 377L165 358Q188 349 193 331Q205 370 240 352Q261 330 240 317Q220 343 215 314L219 279Q233 273 244 255Q275 258 287 231Q291 210 268 220Q267 239 251 230Q234 200 280 171L306 157Z", 305),
  photo("filigree", "Silver ringlets", "metal", [960, 720], "110 11 844 663", [-1.055, -0.627, 2.11, 1.658], "M533 81L501 66L489 49L466 70L415 47L350 22L282 30L243 28L191 54Q164 74 165 117L136 138L118 178Q111 250 168 248L175 235L178 309Q142 329 161 348L199 369L181 380Q192 391 203 382L208 402L186 422Q137 439 149 483L168 492L201 475L225 481L257 459L239 448L265 446Q274 436 237 416L269 409L260 381L278 338Q267 308 298 283L333 286L347 325L343 368Q366 398 337 424L342 461L333 486L341 516L333 560L346 585L344 607L364 665L399 650L392 629L404 616L397 594L405 568L395 532L382 517L388 471L386 437L396 397L387 366L396 351L385 315Q417 303 438 286L468 295L501 265L533 254Z", 532)
];
var piece = (group, anchor, ...args) => ({ group, anchor, ...photo(...args) });
var photoPieces = [
  piece("Clothes", "neck", "scarlet", "Embroidered cape", 174306, [450, 625], "55 70 328 432", [-270, -32, 525, 691], "M58 367L107 140Q130 93 200 74Q223 99 232 99L263 80Q323 102 346 155L378 376L364 378L366 448L346 484L330 497L303 473L302 436L309 381L292 388L290 453L247 497L234 351L229 165L216 198L203 384L187 498L142 426L144 468L100 451L95 414L89 388Z"),
  piece("Clothes", "neck", "ochre", "Reboux cape", 106686, [511, 625], "24 50 458 459", [-251, -37, 502, 503], "M161 137L163 107L170 97L161 86Q173 64 210 63L222 58L230 79L260 103L282 77L317 70L345 111L340 134Q386 154 413 241L411 248L479 429Q449 419 431 421Q385 436 383 452Q375 464 332 463Q311 462 294 492Q268 515 226 475L180 470Q147 448 141 454L92 453Q72 478 48 441L29 442L97 258L98 228L119 179Z"),
  piece("Hats", "brow", "plume", "Feather bonnet", 168438, [429, 624], "182 26 216 256", [-120, -164, 256, 291], "M192 212L196 198L207 195L196 179L213 156L204 144L193 154L202 128L210 96L222 89L210 85L231 73L245 77L240 64L266 78L255 59L275 67L273 43L288 64L301 44L307 70L333 61L329 70L361 63L351 69L379 84L367 86L375 106L369 117L377 145L373 152L385 179L377 190L389 211L378 214L383 266L362 276L347 251Q333 199 302 188L241 175Q213 182 200 218Z"),
  piece("Glasses", "eyes", "lorgnon", "Loop spectacles", 117455, [600, 247], "29 49 533 161", [-121, -31, 198, 60], "M31 165Q32 126 68 130C114 143 144 162 151 127Q161 78 214 65L213 57L234 55L237 65Q284 73 300 117Q351 64 414 114Q433 65 475 61L477 53L499 55L499 61C603 87 559 217 478 201Q431 194 413 130Q402 80 333 99Q305 106 301 140C294 213 199 234 161 170Q144 131 74 181Q38 200 31 165Z M35 162Q38 126 73 137Q118 152 142 149Q111 150 70 180Q37 192 35 162Z M155 134C164 46 289 47 298 134C293 224 156 228 155 134Z M418 128C423 44 547 38 555 130C552 218 420 222 418 128Z"),
  piece("Props", "lapel", "garnet", "Bird brooch", 465244, [599, 505], "55 111 473 255", [-41, -21, 82, 44], "M61 176Q62 158 85 164L219 193Q225 177 222 146Q247 104 274 121Q249 156 296 171Q388 117 456 184Q525 181 522 243L500 240L493 262Q510 307 477 337L442 310Q447 271 403 270Q368 274 385 327Q379 365 344 361Q355 323 320 321L286 345L260 308L91 361Q70 362 67 347Z")
];
var wig = (id, label, x, y, width, height) => ({
  id,
  label,
  x,
  y,
  width,
  height,
  src: new URL(`./places/hair-${id}.webp`, import.meta.url).href
});
var wigs = [
  wig("wave", "Waves", -0.915, -0.645, 1.74, 1.74),
  wig("coil", "Curls", -1.025, -0.84, 2.08, 2.08),
  wig("silver", "Silver", -0.79, -0.62, 1.64, 1.64),
  wig("blunt", "Blunt cut", -0.95, -0.735, 1.84, 1.84),
  wig("bouffant", "Bouffant", -1.105, -0.95, 2.21, 2.21),
  wig("powder", "Powdered", -0.965, -0.72, 2.03, 2.03),
  ...photoWigs
];
var specials = [
  {
    title: "Live from My House",
    set: "news",
    roles: ["Anchor 1", "Anchor 2"],
    note: "Turn on Cam to sit at the desk. Read the fictional edition or load a bulletin.",
    chorus: ["Our signal is coming through the pipes.", "The neighbours have turned their chairs around.", "We are receiving a second moon.", "The phone lines are open.", "The rain has reached the stairs.", "Someone has unplugged the sea."],
    lines: [
      [0, "Look just beyond the lens.", "Live from my house. We begin with a rehearsal.", "dial"],
      [0, "Read this as a matter of public record.", "The stairs have voted to become a waterfall."],
      [1, "Indicate a spot at the back of the room.", "Visibility is poor near the curtains."],
      [0, "Lower your voice.", "And now, a report from inside the house."],
      [1, "Describe one small thing you can actually see.", "I can confirm the following with my own eyes\u2026"],
      [0, "Wait for a signal from the ceiling.", "That is all from us. Back to your house.", "dial"]
    ]
  },
  {
    title: "The Good Suit",
    set: "mirror",
    roles: ["Self", "Reflection"],
    note: "Daily affirmations \xB7 Your reflection answers. Each new line changes the fitting.",
    chorus: ["My trousers have decided to forgive me.", "I decline to become a monument.", "I forgive the ceiling.", "I grant myself the use of both hands.", "My name fits again.", "The key may stay under the mat."],
    lines: [
      [0, "Look yourself in the eye.", "My face has carried me through every meeting so far.", "bell"],
      [1, "Adjust an imaginary tie.", "It has never once asked for a lift home."],
      [0, "Place your palm against the mirror.", "Today I shall give the small, frightened animal inside my suit a window seat."],
      [1, "Hold a door open.", "I am allowed to leave a room while the piano is still playing."],
      [0, "Begin to take off the suit.", "I can be deeply loved and still need the afternoon off."],
      [1, "Take the first part of the afternoon off.", "Somewhere in this house is a chair that expects nothing of me.", "bell"]
    ]
  }
];
function fork(open, options, close) {
  const [first, ...rest] = options;
  if (rest.some((q) => q.lines.length !== first.lines.length))
    throw Error("Alternate cuts must keep the cue count.");
  return { lines: [...open, ...first.lines, ...close], fork: { at: open.length - 1, options } };
}
var comedies = [
  {
    title: "Who\u2019s on First?",
    set: "diamond",
    roles: ["Announcer", "Coach"],
    note: "On the radio. Choose a base and interview its occupant.",
    chorus: ["Testing, one, two, third.", "I can hear myself in the bleachers.", "That man has my pencil.", "Somebody tell him he\u2019s on the air.", "It\u2019s the other microphone.", "We\u2019ve lost the ball."],
    ...fork([
      [0, "Turn the microphone toward the coach.", "For the folks at home. Who\u2019s on first?"],
      [1, "Nod. Start to leave.", "Exactly."],
      [0, "Pull the coach back by an imaginary sleeve.", "I need a name for the scorecard."],
      [1, "Mark three corners in the air.", "Who on first. What on second. I Don\u2019t Know on third."],
      [0, "Cover the microphone.", "You\u2019re his coach. How can you not know?"],
      [1, "Uncover it. Smile at the sponsors.", "I know him very well. He\u2019s my son-in-law."],
      [0, "Point to a base. Pick it below.", "I\u2019ll get a word with the man himself."]
    ], [
      { label: "First base", lines: [
        [1, "Cup one hand around your mouth.", "Who! You\u2019re on the radio!"],
        [0, "Offer the microphone to the empty chair.", "Who am I talking to?"],
        [1, "Shield the man\u2019s eyes from the sun.", "He\u2019s nodding."],
        [0, "Stare straight down the lens.", "Tell him to nod louder."]
      ] },
      { label: "Second base", lines: [
        [1, "Shout across the diamond.", "What! Say something!"],
        [0, "Turn up the gain.", "What did he say?"],
        [1, "Be gentle.", "He said his name."],
        [0, "Give the mic a cautious tap.", "That\u2019s what I thought he said."]
      ] },
      { label: "Third base", lines: [
        [1, "Wave a runner over.", "Here\u2019s I Don\u2019t Know."],
        [0, "Offer a firm handshake.", "Nice to meet you. What do you do?"],
        [1, "Break up a fight before it starts.", "Careful. He thinks you\u2019re offering him second."],
        [0, "Take back the handshake.", "I don\u2019t know what to say."]
      ] }
    ], [
      [1, "Follow a long fly ball with your eyes.", "There goes the ball!", "crack"],
      [0, "Rise with the crowd.", "Who\u2019s coming home?"],
      [1, "Start folding the scorecard.", "They all are. My wife made lasagna."]
    ])
  },
  {
    title: "Mind the Piano",
    set: "removal",
    roles: ["Top end", "Bottom end"],
    note: "Mime a grand piano between your screens. Never lift anything.",
    chorus: ["Mind the wallpaper.", "That\u2019s the second floor.", "That was the second floor.", "My chandelier!", "I can see my flat from here.", "I live in the basement."],
    ...fork([
      [0, "Grip an invisible corner at the edge of the picture.", "Have you got your end?"],
      [1, "Settle under an immense weight.", "I\u2019ve got my end and a good deal of yours."],
      [0, "Tilt a fraction to the left.", "It\u2019s a very valuable instrument."],
      [1, "Tilt twice as far the other way.", "It\u2019s playing my thumb.", "piano"],
      [0, "Squint up the stairwell.", "We\u2019ll turn on three."],
      [1, "Glance at your trapped hands.", "On three or after three?"],
      [0, "Start the count. Make your move on the last word.", "One. Two."]
    ], [
      { label: "Let go early", lines: [
        [1, "Sink out of frame. Let the crash finish.", "Three.", "piano"],
        [0, "Peer down into the camera.", "Could you go a shade lower?"],
        [1, "Show only your eyes.", "I\u2019m in the lobby."]
      ] },
      { label: "Sneeze", lines: [
        [1, "Throw both hands up to catch a sneeze.", "Bless you!", "piano"],
        [0, "Catch one tiny flying key.", "I\u2019ve got middle C."],
        [1, "Spit an imaginary key into your hand.", "I\u2019ve got the one on either side."]
      ] },
      { label: "Turn sideways", lines: [
        [1, "Turn the wrong way and freeze, cheek against the lens.", "Stop.", "piano"],
        [0, "Look through a very narrow gap.", "Can you see the door?"],
        [1, "Try to blink with one eye only.", "I\u2019m wearing it."]
      ] }
    ], [
      [0, "Read the delivery slip for the first time.", "Hang on. Flat B."],
      [1, "Very slowly, release one finger.", "We\u2019re in flat B."],
      [0, "Turn the slip the right way up.", "It says we\u2019re meant to take it out."],
      [1, "Both of you let go at once.", "After three.", "piano"]
    ])
  },
  {
    title: "The Public Has One Minute",
    set: "council",
    roles: ["Chair", "Resident", "Minute taker"],
    note: "A city council livestream. Enter a ruling in the minutes.",
    chorus: ["My bin has a blue check.", "Mine\u2019s on the zoning board.", "I share mine with my ex.", "It knows where I shop.", "It signed my kid out of school.", "Mine\u2019s watching this right now."],
    ...fork([
      [0, "Look just above the camera.", "The chair recognizes the woman with the garbage can.", "gavel"],
      [1, "Glance sideways.", "It\u2019s the other way round. It brought me."],
      [2, "Type with one finger.", "The new smart bins have the right to appeal."],
      [1, "Hold up your phone.", "It says I put a yogurt lid in the wrong side. I did. I was crying."],
      [0, "Give the empty space beside her a chance to speak.", "And what does the bin want?"],
      [2, "Read a notification.", "An apology. And Sundays."],
      [1, "Put the phone down.", "It\u2019s already got the house on Wednesdays."],
      [0, "Select a ruling. Try to sound elected.", "I\u2019m ready to rule."]
    ], [
      { label: "Fine the bin", lines: [
        [2, "Check your inbox.", "The bin has paid the fine."],
        [1, "Check your own phone.", "With my card."],
        [0, "Make a small note.", "Thank you for supporting the arts."]
      ] },
      { label: "Give it Sundays", lines: [
        [2, "Type up the settlement.", "The bin gets Sundays and alternate Christmases."],
        [1, "Try to keep your voice steady.", "Can I at least call on its birthday?"],
        [0, "With genuine sympathy.", "Only if you\u2019re in its contacts."]
      ] },
      { label: "Hear the bin", lines: [
        [2, "Hold your phone to the lens like a tiny witness.", "It would like us to play a recording."],
        [1, "Lunge for the mute button.", "That\u2019s me singing in the kitchen."],
        [0, "Listen for two long beats.", "You have a lovely voice."]
      ] }
    ], [
      [2, "Read the new notification twice.", "The bin has withdrawn its complaint."],
      [1, "Look down beside you. Soften.", "Oh, sweetheart."],
      [2, "Look back up at the chair.", "It\u2019s running against you in November."],
      [0, "One tap. Smile for the stream.", "The chair no longer recognizes the garbage can.", "gavel"]
    ])
  }
];
var sources = {
  verona: ["Adapted from William Shakespeare, Romeo and Juliet, II.ii \xB7 First printed 1597", "https://www.folger.edu/explore/shakespeares-works/romeo-and-juliet/an-introduction-to-this-text/"],
  heath: ["Adapted from William Shakespeare, Macbeth, I.i \xB7 First printed 1623", "https://www.folger.edu/explore/shakespeares-works/macbeth/an-introduction-to-this-text/"],
  salon: ["Adapted from Oscar Wilde, The Importance of Being Earnest, Act I \xB7 First staged 1895", "https://www.londonmuseum.org.uk/collections/v/object-67347/the-importance-of-being-earnest/"],
  diamond: ["A new take on Abbott & Costello\u2019s Who\u2019s on First? \xB7 Radio debut 1938 \xB7 New dialogue 2026", "https://baseballhall.org/discover/short-stops/greatest-baseball-skit"]
};
var scripts = [
  {
    title: "Romeo & Juliet",
    set: "verona",
    roles: ["Juliet", "Romeo"],
    note: "Verona \xB7 A name overheard below a balcony.",
    lines: [
      [0, "Look down into the street.", "O Romeo, Romeo! Wherefore art thou Romeo?", "bell"],
      [0, "Test the words under your breath.", "Deny thy father and refuse thy name."],
      [1, "Stay hidden. Ask the audience.", "Shall I hear more, or shall I speak at this?"],
      [0, "Grip the sill as if it might give way.", "I could give up Capulet tonight. Would you know me in the morning?"],
      [1, "Step into the light.", "Call me by the name you wish I had."],
      [0, "Listen for someone in the next room.", "Who is there? You heard me speaking to myself.", "knock"],
      [1, "Take something from your pocket.", "I carry my name on a scrap of paper. Watch me tear it."],
      [0, "Reach for the falling pieces.", "I know that voice. If they see you here, they will kill you."],
      [1, "Say it quietly enough to make her lean in.", "Then come a little closer."]
    ]
  },
  {
    title: "The Last Train",
    set: "train",
    roles: ["Passenger", "Clerk"],
    note: "An original two-hander \xB7 New York, 1911",
    lines: [
      [1, "Put a finger on a name in the ledger.", "You bought two tickets yesterday.", "rails"],
      [0, "Do not look up.", "I would like to return the one by the window."],
      [1, "Hold the ticket to the light.", "It was punched in Albany at six this morning."],
      [0, "Count out coins, one at a time.", "My wife died in March."],
      [1, "Look directly into the camera.", "She asked me for a pencil."],
      [0, "Stop counting.", "Did she write anything down?", "bell"],
      [1, "Turn the ledger around.", "An address. She said you would know the way."],
      [0, "Leave the money.", "Keep the second ticket. I can walk from here.", "rails"]
    ]
  },
  {
    title: "The Outgoing Tide",
    set: "lighthouse",
    roles: ["Ruth", "Tom"],
    note: "Lantern room \xB7 Low tide \xB7 A teacup",
    chorus: ["The wind has changed.", "His name is still on the door.", "We could wait for morning.", "He kept every piece.", "I lent him the glue.", "There goes the last boat."],
    lines: [
      [0, "Hold the teacup in both hands.", "He wanted us to do it from up here.", "fog"],
      [1, "Test the wind with a wet finger.", "Most of him will blow straight back in."],
      [0, "Turn the handle toward the lens.", "Remember how he glued this back on?"],
      [1, "Follow the crack with a finger.", "He blamed me for that till the day he died."],
      [0, "Meet his eyes.", "I know."],
      [1, "Let it sink in.", "You little shit."],
      [0, "Tip the cup toward the edge of the frame.", "Put your hand under mine.", "bell"],
      [1, "Slide a palm under the cup.", "Wait. Let me get a good grip."]
    ]
  },
  {
    title: "First Contact",
    set: "observatory",
    roles: ["Astronomer", "Father"],
    note: "Observatory \xB7 An eclipse \xB7 An apple",
    chorus: ["Our shadows have doubled.", "The birds have gone quiet.", "I can see Venus.", "My dog thinks it\u2019s bedtime.", "The flowers closed.", "There\u2019s a ring of light."],
    lines: [
      [0, "Look through the eyepiece.", "It\u2019s starting. Can you see the screen?", "dial"],
      [1, "Feel along the desk.", "I can tell when you turn it on."],
      [0, "Put the eyepiece aside.", "Did they bring you the apple?"],
      [1, "Lift the apple to your cheek.", "Cold as a stone."],
      [0, "Draw the curve in the air.", "Take a little bite at two o\u2019clock."],
      [1, "Bite. Trace the missing crescent.", "About that much?"],
      [0, "Tilt your head.", "You\u2019re a minute ahead of the moon.", "dial"],
      [1, "Close your eyes. Hold very still.", "Tell me when it catches up."]
    ]
  },
  {
    title: "The Handbag",
    set: "salon",
    roles: ["Lady Bracknell", "Jack"],
    note: "A marriage interview. Produce the handbag.",
    chorus: ["We kept the receipt.", "I recall the stitching.", "There was a label.", "It was very good leather.", "It went with everything.", "I carried it myself."],
    lines: [
      [0, "Fold your hands. Interview a prospective son-in-law.", "Now, Mr Worthing. Your parents?"],
      [1, "Sit up straighter.", "I seem to have been mislaid by both of them."],
      [0, "Lower your chin a fraction.", "And the gentleman who brought you up?"],
      [1, "Be quite precise.", "Mr Cardew found me. In a handbag."],
      [0, "Let the silence run.", "A handbag?", "knock"],
      [1, "Lift it by the handles.", "Black leather. An ordinary size. It fastened beautifully."],
      [0, "Examine the stitching.", "Where, precisely, was it handed in?"],
      [1, "Produce the ticket.", "The cloakroom at Victoria Station.", "rails"],
      [0, "Breathe in through the nose.", "A cloakroom."],
      [1, "Try to improve matters.", "The Brighton line."],
      [0, "Rise very slightly.", "Find yourself a relation. Preferably two. Before the season ends."],
      [1, "Push the bag toward her.", "I could have this sent round in a cab this afternoon."],
      [0, "Look from the bag to the audience.", "You propose to introduce me to the luggage?"]
    ]
  },
  {
    title: "Three Witches",
    set: "heath",
    roles: ["First Witch", "Second Witch", "Third Witch"],
    note: "A storm on the heath. Raise a cup to a stranger.",
    chorus: ["A drum under the ground.", "I smelt the iron.", "The horses turned.", "The moon was out at noon.", "I saw a crown of flies."],
    lines: [
      [0, "Lift the cup. Listen to it.", "When shall we three meet again?", "thunder"],
      [1, "Catch a drop of rain on your tongue.", "When the last blade has gone quiet."],
      [2, "Test the knife against the light.", "When one man calls it victory."],
      [0, "Turn the cup upside down.", "And the other?"],
      [1, "Look at the empty ground.", "The other will be under it."],
      [2, "Hold a finger against the sun.", "We have till sundown."],
      [0, "Locate a distant figure.", "Where shall we stand?"],
      [1, "Point straight at the lens.", "On the heath. In his path."],
      [2, "Lean close and say the name as a greeting.", "Macbeth.", "thunder"],
      [0, "Raise the cup to a returning soldier.", "Fair is foul,"],
      [1, "Return the toast.", "and foul is fair."],
      [2, "Blow across your palm until the others disappear.", "Leave him the fog. Let him find his own way through it."]
    ]
  },
  {
    title: "A Return, Unused",
    set: "window",
    roles: ["Passenger", "Clerk"],
    note: "Ticket window \xB7 The last departure \xB7 Ticket and pencil",
    chorus: ["I was behind him.", "He read that ticket six times.", "He let me go ahead.", "He let everybody go ahead.", "I heard the whistle.", "He never got on."],
    lines: [
      [0, "Slide the ticket under the lens.", "I\u2019d like to return this return."],
      [1, "Inspect both sides.", "Have you returned?"],
      [0, "Shake your head once.", "No."],
      [1, "Peer over the ticket.", "Then how did you get back?"],
      [0, "Keep your eyes on the counter.", "I never went."],
      [1, "Point with the pencil.", "Then you want to return the going half."],
      [0, "Put two fingers on the ticket.", "Both halves."],
      [1, "Cover half with your thumb.", "The coming-back half is perfectly good."],
      [0, "Look up at last.", "It brought me back, didn\u2019t it?"],
      [1, "Put the pencil down.", "From where?"],
      [0, "Glance over your shoulder.", "The platform. You\u2019d written your number on the back.", "rails"],
      [1, "Turn the ticket over slowly.", "That\u2019s the fare."],
      [0, "Begin to withdraw your hand.", "Oh."],
      [1, "Catch the ticket. Pick up the pencil.", "Wait. There\u2019s room underneath."]
    ]
  },
  {
    title: "Half a Turn",
    set: "shop",
    roles: ["Foreman", "Fitter", "Apprentice"],
    note: "Railway watch shop \xB7 Tea break \xB7 Watch and teacup",
    chorus: ["Something went past my nose.", "I saw it catch the light.", "It struck the window.", "It bounced off his collar.", "I heard a little plink."],
    lines: [
      [0, "Hold the watch inches from the lens.", "Catch the mainspring when I tap."],
      [1, "Snatch a cup from the edge of the frame.", "Ready."],
      [2, "Reach after it.", "That\u2019s my tea."],
      [0, "Tap the watch a beat too soon. Follow a speck with your eyes.", "On three. One\u2014", "knock"],
      [1, "Sweep the cup through the air. Freeze.", "Got it!"],
      [2, "Take the cup back. Drain it in one gulp.", "Much obliged."],
      [0, "Hold out a pinched finger and thumb.", "The spring, please."],
      [1, "Point proudly at the cup.", "In there."],
      [2, "Look into the cup. Look into the lens.", "It\u2019s moved."],
      [0, "Press an ear to the edge of the frame.", "Quiet."],
      [1, "Count the beats with one finger.", "He\u2019s running a little slow.", "tick"],
      [0, "Demonstrate a delicate winding motion.", "Half a turn. Left ear."],
      [1, "Reach out of frame and twist.", "There."],
      [2, "Jerk upright. Deliver this in a perfectly level voice.", "The six fifteen to Bristol will depart from platform nine.", "bell"]
    ]
  },
  {
    title: "Ten to Twelve",
    set: "ship",
    roles: ["Alf", "Bert"],
    note: "Mail liner \xB7 North Atlantic, 1913 \xB7 A letter and a watch",
    chorus: ["The mail room\u2019s awash.", "They\u2019ve lowered the last cutter.", "I can hear her plates going.", "The ladder\u2019s still clear.", "Someone\u2019s calling for the brothers.", "They can\u2019t hold her much longer."],
    lines: [
      [0, "Look down over the rail.", "One place in the cutter, Bert.", "fog"],
      [1, "Keep both hands on the wheel.", "Time?"],
      [0, "Cup the watch in your palm.", "Ten to twelve."],
      [1, "Tip your head toward the ladder.", "Still my watch, then. Up you go."],
      [0, "Offer the folded letter to the lens.", "Read this before I go."],
      [1, "Unfold it against the wheel.", "Dear Mum. I got Bert away safe."],
      [0, "Wind the watch below the frame.", "Go on."],
      [1, "Turn the page over.", "There\u2019s nothing else."],
      [0, "Hold the dial up to him.", "Midnight. I relieve you.", "bell"],
      [1, "Take one hand off the wheel.", "You moved the hands."],
      [0, "Take his place at the wheel.", "You never minded on Christmas Eve."],
      [1, "Fold the letter very carefully.", "What do I put on the rest of this page?"],
      [0, "Pull your collar tight.", "Tell her I had my coat on.", "fog"]
    ]
  },
  {
    title: "Port of Entry",
    set: "customs",
    roles: ["Inspector", "Traveller", "Deputy"],
    note: "Customs house \xB7 A wet Tuesday \xB7 An apple and a spyglass",
    chorus: ["I\u2019ve been in this queue since Friday.", "They let my luggage through.", "The small office closes at noon.", "I can hear a typewriter.", "I believe he\u2019s back from lunch."],
    lines: [
      [0, "Hold out a flat palm.", "Anything to declare?"],
      [1, "Produce the apple by its stalk.", "One apple."],
      [0, "Train the spyglass on its skin.", "Country of origin?"],
      [1, "Turn the apple a quarter turn.", "There. Just beyond the railway."],
      [0, "Adjust the focus with one finger.", "There\u2019s a customs officer in here."],
      [1, "Freeze with the apple raised.", "Whatever you do, don\u2019t blink."],
      [2, "Look up from a very small ledger.", "Passport, please.", "knock"],
      [0, "Keep one eye wide open.", "I haven\u2019t entered your country."],
      [2, "Consult the ledger.", "Your left eye arrived at nine fourteen."],
      [0, "Close that eye deliberately.", "I withdraw it."],
      [2, "Stamp the desk once.", "Departure.", "knock"],
      [0, "Open your eye to check.", "Satisfied?"],
      [2, "Stamp the desk again.", "Welcome back.", "knock"],
      [1, "Slip the apple into your pocket.", "I\u2019d get the season ticket."]
    ]
  },
  ...specials,
  ...comedies
].map((script) => {
  const { set } = script;
  const [credit, source] = sources[set] || ["Original dialogue \xB7 Cold Read \xB7 2026"];
  const section = ["diamond", "removal", "council", "salon", "window", "shop", "customs"].includes(set) ? "Comedy" : ["mirror", "news"].includes(set) ? "Studio" : "Drama";
  return { ...script, credit, source, section };
});
var programmeOrder = ["diamond", "removal", "council", "salon", "window", "shop", "customs", "news", "mirror", "verona", "train", "lighthouse", "observatory", "heath", "ship"].map((set) => scripts.findIndex((s) => s.set === set));
var esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
var btn = (label, act, cls = "btn primary", arg = "", disabled = false) => '<button type="button" class="' + cls + '" data-do="' + act + '" data-val="' + esc(arg) + '" ' + (disabled ? "disabled" : "") + ">" + esc(label) + "</button>";
var line = (...a) => '<div class="line">' + a.join("") + "</div>";
var tag = (t) => '<div class="mono">' + esc(t) + "</div>";
var title = (t) => "<h3>" + esc(t) + "</h3>";
var para = (t) => "<p>" + esc(t) + "</p>";
var box = (label, body, cls = "bubble") => '<div class="' + cls + '">' + tag(label) + para(body) + "</div>";
var secrets = (s) => s.map((t) => t.name).join(", ");
var answersInput = (ph) => '<input id="answer" maxlength="220" placeholder="' + esc(ph) + '" aria-label="Optional answer">';
var formatName = "Just Between Us Chatbots";
var jamName = "Borrowed Voices";
var shoulderName = "Over Your Shoulder";
var programme = (s) => ({ radio: "Pirate Choir", show: formatName, shoulder: shoulderName, jam: jamName })[s.format] || s.case.title;
var guest = (s, id) => s.players.find((p) => p.id === id);
var resetBtn = () => btn("Back to lobby", "reset", "btn primary wide");
function lobby(s) {
  const solo = s.players.length === 1, available = s.standins || [], bots = s.players.filter((p) => p.bot);
  const pick = available.length ? '<label>Choose a stand-in<select id="standin">' + available.map((p) => '<option value="' + esc(p.name) + '">' + esc(p.name + " \xB7 " + p.style) + "</option>").join("") + "</select></label>" : "";
  const prompt = solo ? "Play now with one stand-in, or add up to five." : s.players.length + " of 6 seats filled.";
  const start = solo && available.length ? "Start with " + available[0].name + " \u2192" : "Start show \u2192";
  return pick + '<div class="micro">' + prompt + " Built-in players take their own turns.</div>" + line(btn(start, "start"), available.length ? btn("+ Add stand-in", "bot", "btn bordered") : "") + bots.map((p) => '<div class="player"><span>' + esc(p.name + " \xB7 " + p.style) + "</span>" + btn("Remove", "remove", "warning", p.id) + "</div>").join("") + '<div class="hostlinks">' + btn("Open TV screen \u2197", "tv", "link") + btn("Manage seats", "desk", "link") + "</div>";
}
function shoulderBoard(s, stage, host) {
  const t = s.show, mine = stage ? null : t.mine;
  const who = t.partners.find((p) => p.id === s.me)?.name;
  const phase = s.phase, ready = t.answers?.length || 0;
  let html = tag(t.progression) + title(t.title);
  if (phase === "pack" && mine) {
    if (t.submitted)
      html += box("Sealed \xB7 only you can see this", mine.packed ? "You packed " + mine.packed + "." : "You passed. Your partner will pack for you.", "clue");
    else
      html += para("Pick one gift in secret. You\u2019ll mime it when the partners return.") + '<div class="options gifts">' + t.choices.map((gift, i) => '<button class="candidate" data-do="submit" data-val="' + i + '">' + esc(gift) + (mine.suggestion === i ? "<small>" + esc(who) + "\u2019s pick</small>" : "") + "</button>").join("") + "</div>" + (mine.tip ? box(who + " whispers", mine.tip) : "");
    html += '<div class="micro">Tap your partner to switch shoulders.</div>';
  } else if (phase === "trust" && mine) {
    html += box("1 \xB7 Mime for " + mine.recipient, "You packed " + mine.packed + ". " + mine.mime, "clue") + box("2 \xB7 Watch " + mine.sender, mine.hint ? "Their mime cue\u2009\u2014\u2009\u201C" + mine.hint + "\u201D" : "Watch their hands. A written hint will appear soon.") + '<p class="claim"><b>' + esc(who) + "</b>\u3000\u201CI brought you " + esc(mine.claim) + " from " + esc(mine.sender) + ".\u201D</p>";
    if (!t.submitted)
      html += line(btn("Trust " + who, "submit", "btn primary", 0), btn("Call bluff", "submit", "btn lilac", 1));
    else
      html += tag(mine.vote ? "You chose " + mine.vote : "You passed");
  } else if (t.finished) {
    html = tag("Three deliveries complete") + title(t.sub) + box("The final count", t.foiled + " read correctly \xB7 " + t.fooled + " fooled us", "clue") + [...s.players].sort((a, b) => b.score - a.score).map((p) => '<div class="player"><span>' + esc(p.name) + "</span><strong>" + p.score + " pts</strong></div>").join("");
  } else if (phase === "unmask") {
    html += para(t.sub) + '<div class="receipts">' + t.receipts.map((r) => '<div class="receipt"><b>' + esc(r.sender) + " \u2192 " + esc(r.name) + "</b><strong>+" + r.points + "</strong><p>Packed " + esc(r.actual) + ". " + esc(r.partner) + " claimed " + esc(r.claim) + ".</p><small>" + esc(r.correct == null ? "Passed" : r.decision + (r.correct ? " \xB7 Correct" : " \xB7 Fooled")) + "</small></div>").join("") + "</div>";
  } else
    html += para(t.sub) + (phase === "huddle" ? para("At least one partner will tell the truth. At least one will lie.") : para("Follow the instructions on your own device."));
  if (!stage && ["pack", "trust"].includes(phase)) {
    html += line(t.submitted ? "" : btn(phase === "pack" ? "Let " + who + " pack" : "Pass", "pass", "link"), "<small>" + ready + " / " + s.players.length + " ready</small>");
  }
  if (!stage && t.finished)
    html += line(btn("Save receipts \u2193", "credits", "btn lilac"), host ? resetBtn() : "");
  else if (host)
    html += line(btn({ pack: "End packing", huddle: "Call them back", trust: "Reveal labels", unmask: t.bar === t.limit ? "See final scores" : "Next round" }[phase], "cut", "link"), btn("Pause", "pause", "textLink"));
  return html;
}
function jamBoard(s, stage, host) {
  const t = s.show;
  if (t.finished)
    return tag("Four movements complete") + title(t.title) + para(t.sub) + (t.credits || []).map((c) => para(c)).join("") + (!stage ? line(btn("Save set list \u2193", "credits", "btn lilac"), host ? resetBtn() : "") : "");
  return tag(t.progression) + title(t.title) + para(stage ? t.sub : t.task) + box("Try this", t.line, "clue") + (stage ? "" : para("Only listeners who enable the mix hear the effects. Your mic always sends the plain voice.")) + (host ? line(btn(s.phase === "duet" ? "End jam" : "Next cue \u2192", "cut", "link"), btn("Pause", "pause", "textLink")) : "");
}
function jamChannels(s, stage) {
  const t = s.show;
  if (!t?.jam)
    return "<h4>Mix together</h4>" + para("Everyone starts with plain audio. Enable effects when you want to hear them. Wear headphones to monitor your own voice.");
  if (t.finished)
    return "<h4>Mix complete</h4>" + para("You\u2019re back to plain audio.");
  return '<h4>Channels</h4><div class="jamRoutes">' + t.strips.map((strip) => {
    const person = guest(s, strip.id);
    const mixer = guest(s, strip.controller);
    const source = person?.name || "Guest";
    const by = !mixer ? "AI" : mixer.id === s.me ? "You" : mixer.name;
    return '<div class="jamRoute"><div><b>' + esc(source) + "</b> <span> \xB7 " + esc(t.choices[strip.preset]) + (strip.preset ? " " + strip.wet + "%" : "") + "</span><small>Mixed by " + esc(by) + (s.phase === "duet" ? " + AI" : "") + "</small></div>" + (stage ? "" : '<button class="smallbtn" data-do="jamTest" data-val="' + esc(strip.id) + '" aria-label="Test ' + esc(source) + '\u2019s sound">Test</button>') + "</div>";
  }).join("") + "</div>";
}
function renderBoard(s, stage) {
  const host = !stage && s.host === s.me, p = guest(s, s.me), actor = guest(s, s.actor), mine = !stage && s.me === s.actor, file2 = s.case;
  const claim = "";
  if (s.paused)
    return title("Hold that thought.") + para("The host paused the show. Video chat is still live.") + (host ? btn("Resume", "pause") : claim);
  if (s.phase === "lobby") {
    const isShow = s.format === "show", music = s.format === "radio";
    return tag("Case file") + (s.format === "jam" ? title(jamName) + para("A live jam in four movements. Trade control of your voices with the other players and the agents. Effects start off on every device. A mic is optional.") : s.format === "shoulder" ? title(shoulderName) + para("Pack a secret gift with the tiny AI on your shoulder. The partners sneak off to forge labels. Mime your gift and catch a lie before time runs out.") : music ? title("Pirate Choir") + para("Conduct with one hand. Guess the tune. Everyone\u2019s mistakes become the harmony.") : isShow ? title(formatName) + para("Six acts. Get interviewed, make a silent film, sing with the agents and vote on a revolt.") : (host ? '<label>Tonight\u2019s case<select id="casePick">' + s.cases.map((c, i) => '<option value="' + i + '" ' + (file2.index === i ? "selected" : "") + ">" + esc(c) + "</option>").join("") + "</select></label>" : title(file2.title)) + para(file2.intro)) + (host ? lobby(s) : para("Waiting for " + guest(s, s.host)?.name + " to start the show.") + claim);
  }
  if (s.show?.jam)
    return jamBoard(s, stage, host) + claim;
  if (s.show?.shoulder)
    return shoulderBoard(s, stage, host) + claim;
  if (s.show?.music) {
    const t = s.show;
    let html = tag(t.progression) + title(t.title) + para(stage ? t.sub : t.task);
    if (t.musicCue && !t.finished)
      html += '<div class="pitchPlot" aria-label="Melody contour">' + t.musicCue.map((n) => '<i style="bottom:' + (n - 50) * 4 + '%"></i>').join("") + "</div>";
    if (t.musicCue && !stage && !t.finished)
      html += btn("\u21BB Hear it again", "repeat", "link");
    if (!stage && !t.submitted)
      html += '<div class="options">' + t.choices.map((c, i) => btn(c, "submit", "candidate", i)).join("") + "</div>" + btn("Pass", "pass", "textLink");
    if (t.leak && !t.finished && !stage)
      html += box("Velvet", t.leak);
    if (t.finished)
      html += t.credits.slice(1).map((c) => para(c)).join("") + line(btn("Save set list \u2193", "credits", "btn lilac"), host ? resetBtn() : "");
    else
      html += t.answers.map((a) => '<div class="player"><b>' + esc(a.name) + "</b><span>" + esc(a.line) + "</span></div>").join("") + (host ? line(btn("Advance \u2192", "cut", "link"), btn("Pause", "pause", "textLink")) : "");
    return html + claim;
  }
  if (s.show) {
    const t = s.show;
    let go = tag(t.progression) + title(t.title) + para(stage ? t.sub : t.task);
    if (!stage && !t.submitted && !t.finished) {
      go += '<div class="options">' + t.choices.map((c, i) => btn(c, "submit", "candidate", i)).join("") + "</div>" + answersInput(t.placeholder || "Write your own line") + line(btn("Send my line", "post"), btn("Pass", "pass", "link"));
    } else if (t.submitted && !t.finished && !stage)
      go += tag("Your cue is in \xB7 Play it out");
    if (t.answers?.length)
      go += '<div class="quotes">' + t.answers.map((a) => "<p><b>" + esc(a.name) + "</b>\u3000" + esc(a.line) + "</p>").join("") + "</div>";
    if (t.credits?.length)
      go += '<div class="credits">' + t.credits.map((a) => para(a)).join("") + "</div>";
    if (t.finished)
      go += line(btn("Save playbill \u2193", "credits", "btn lilac"), host ? resetBtn() : "");
    else if (host)
      go += line(btn("Cut to next act \u2192", "cut", "link"), btn("Pause", "pause", "textLink"));
    return go + claim;
  }
  if (s.phase === "choose") {
    return tag("Turn " + s.number + " / " + s.total) + title(mine ? "You\u2019re in the hot seat." : actor.name + " has the floor.") + '<p id="introCase">' + esc(file2.intro) + "</p>" + (mine ? para("Choose a prompt. Perform it live or type it. A pass still releases your clue.") + line(btn("Truth", "pick", "btn primary", "truth"), btn("Dare", "pick", "btn lilac", "dare")) + btn("Pass this turn", "pass", "link") : para("Will it be truth or dare? Watch for a chance to meddle.")) + claim;
  }
  if (s.phase === "act") {
    const a = s.act;
    return tag((mine ? "Your" : actor.name + "\u2019s") + " " + a.kind) + title(a.prompt) + box("Coil\u2019s twist", a.twist + (a.extra ? " And\u2026 " + a.extra : "")) + (mine && s.secret ? box("Private evidence \xB7 hint at it", s.secret.body, "clue") : "") + (a.response ? box(actor.name + " \xB7 stand-in", a.response) : "") + (mine ? answersInput("Optional typed answer") + line(btn("Done \xB7 release clue", "done"), btn("Pass", "pass", "link")) : stage ? "" : line(btn(a.clapped ? "Applauded \u2713" : "Applaud", "clap", "btn primary", "", a.clapped), s.config.autoTwist && !a.extra ? btn("Send a twist", "twist", "btn bordered") : "")) + '<div class="micro">' + a.claps + " applause \xB7 " + (a.extra ? "Second twist live" : s.config.autoTwist ? "Second twist at 16s" : "One twist only") + "</div>" + claim;
  }
  if (s.phase === "vote") {
    const voted = s.players.filter((q) => q.voted).length;
    return tag("Secret ballot \xB7 " + voted + " / " + s.players.length) + title(file2.question) + para("Three alibis check out. Read the case file, then vote for the suspect still in doubt.") + (stage ? "" : p?.voted ? box("Vote sealed", file2.suspects[p.vote].name + " \xB7 waiting for the others") : file2.suspects.map((q, i) => '<button class="candidate" data-do="ballot" data-val="' + i + '"><b>' + esc(q.name) + "</b><small>" + esc(q.alibi) + "</small></button>").join("")) + (host ? btn("Close voting early", "reveal", "textLink") : "") + claim;
  }
  const ranked = [...s.players].sort((a, b) => b.score - a.score);
  const win = secrets(ranked.filter((q) => q.score === ranked[0].score));
  return tag("Case closed") + title(file2.suspects[s.answer].name + " did it.") + para("Their alibi fell apart. The other three were accounted for.") + box("Highest approval", win, "clue") + ranked.map((q) => '<div class="player"><span>' + esc(q.name) + (q.bot ? " \xB7 stand-in" : "") + "</span><small>" + esc(file2.suspects[q.vote]?.name || "Abstained") + (s.answer === q.vote ? " \u2713" : "") + "</small><strong>" + q.score + " pts</strong></div>").join("") + (host ? line(resetBtn()) : claim);
}
function renderFile(s, stage) {
  if (s.format === "jam")
    return jamChannels(s, stage);
  if (s.format === "shoulder") {
    const t = s.show;
    const instructions2 = para("Three rounds. Read a label correctly for 2 points. Earn 1 more if your recipient reads theirs correctly. Camera off? A mime clue appears in the game.");
    if (!t)
      return "<h4>Partners in crime</h4>" + instructions2;
    const ranking = [...s.players].sort((a, b) => b.score - a.score);
    return "<h4>Players &amp; partners</h4>" + para("Labels \xB7 " + t.foiled + " read correctly \xB7 " + t.fooled + " fooled us") + ranking.map((p) => '<div class="player"><span>' + esc(p.name) + " <small> + " + esc(t.partners.find((q) => q.id === p.id)?.name) + "</small></span><strong>" + p.score + " pts</strong></div>").join("") + instructions2;
  }
  if (s.format === "radio")
    return "<h4>Pass the baton</h4>" + para(s.show?.sub || "A unanimous match earns the conductor two points. An unexpected echo can steal the next solo.") + '<div class="programme">' + s.players.map((q) => "<span>" + esc(q.name) + " \xB7 " + q.score + "</span>").join("") + "</div>";
  if (s.show || s.phase === "lobby" && s.format === "show") {
    const a = ["News", "Interview", "Cinema", "Choir", "Coup", "Awards"], i = ["broadcast", "interview", "cinema", "choir", "coup", "coronation"].indexOf(s.phase);
    return "<h4>" + formatName + '</h4><div class="programme">' + a.map((n, j) => '<span class="' + (i === j ? "on" : "") + '">' + n + "</span>").join("") + "</div>" + para(s.show?.sub || "One moment you\u2019re the anchor. Next, the agents have cast you in their movie.") + (s.phase === "choir" ? '<div class="keyboard">' + ["Do", "Re", "Mi", "Sol", "La"].map((c, j) => btn(c, "note", "smallbtn", [55, 57, 59, 62, 64][j])).join("") + "</div>" : "");
  }
  return '<div class="row"><h4>' + esc(s.case.question) + '</h4><span class="mono">' + s.evidence.length + " / 3 clues</span></div>" + (s.phase === "lobby" ? para("The agents know who\u2019s lying. Perform to unlock their evidence.") : para(s.case.intro)) + '<div class="evidence">' + s.case.suspects.map((q, i) => {
    const clue = s.evidence.find((t) => t.index === i);
    return '<section class="' + (clue ? "good" : "") + '">' + (clue ? tag("Proof") : "") + "<strong>" + esc(q.name) + "</strong>" + para(clue ? clue.body : "\u201C" + q.alibi + "\u201D") + "</section>";
  }).join("") + "</div>";
}
var sets = {
  verona: { photo: "verona", props: ["letter", "rose"], costumes: ["pearl", "plume"], lens: [[29, 34, 69, 0], [77, 46, 104, -6]] },
  train: { photo: "train", props: ["ticket", "pencil"], costumes: ["cloche", "rail"], lens: [[21, 49, 106, -5], [76, 32, 93, 0]] },
  lighthouse: { photo: "light", props: ["cup", "watch"], costumes: ["wool", "oilskin"], lens: [[23, 57, 108, 8], [77, 36, 99, 9]] },
  observatory: { photo: "telescope", props: ["apple", "glass"], costumes: ["orbit", "velvet"], lens: [[30, 39, 85, -15], [78, 26, 62, 14]] },
  salon: { photo: "salon", props: ["bag", "ticket"], costumes: ["plumage", "cravat"], lens: [[32, 47, 100, 0], [75, 28, 72, 0]] },
  heath: { photo: "heath", props: ["cup", "knife"], costumes: ["root", "thorns", "root"], lens: [[18, 35, 94, 19], [50, 44, 104, 0], [83, 35, 94, -19]] },
  window: { photo: "window", props: ["ticket", "pencil"], costumes: ["fedora", "bun"], lens: [[24, 55, 110, -4], [74, 24, 71, 0]] },
  shop: { photo: "shop", props: ["watch", "cup"], costumes: ["cap", "lens", "bowler"], lens: [[17, 36, 102, -6], [51, 31, 81, 0], [84, 36, 103, 5]] },
  ship: { photo: "ship", props: ["letter", "watch"], costumes: ["navy", "wool"], lens: [[21, 28, 76, -12], [70, 51, 110, -11]] },
  customs: { photo: "customs", props: ["apple", "glass"], costumes: ["rail", "fedora", "rail"], lens: [[17, 34, 93, 0], [51, 48, 109, 0], [84, 23, 66, 0]] },
  news: { photo: "telescope", props: ["pencil", "letter"], costumes: ["bob", "storm"], lens: [[25, 41, 93, 0], [76, 29, 80, 0]] },
  mirror: { photo: "salon", props: ["fan", "comb"], costumes: ["sun", "plumage"], lens: [[50, 49, 100, 0], [85, 21, 71, 8]] },
  diamond: { photo: "shop", props: ["microphone", "baseball"], marks: [[0.5, 0.634], [0.906, 0.792]], costumes: ["booth", "coach"], lens: [[25, 38, 88, 5], [75, 36, 88, -5]] },
  removal: { photo: "salon", props: ["hat", "cup"], marks: [[0.14, 0.824], [0.87, 0.84]], costumes: ["porter", "hauler"], lens: [[24, 29, 64, -8], [76, 38, 86, 8]] },
  council: { photo: "heath", props: ["gavel", "pencil"], marks: [[0.105, 0.768], [0.895, 0.768]], costumes: ["chair", "resident", "minutes"], lens: [[18, 29, 80, 0], [50, 37, 86, 0], [82, 29, 80, 0]] },
  nest: { photo: "heath", props: ["apple", "letter"], costumes: ["ant", "ant"], lens: [[24, 36, 83, 0], [72, 36, 83, 0]] }
};
var filmProps = Object.fromEntries(Object.entries(sets).map(([k, v]) => [k, k === "news" ? [] : v.props]));
var rooms = [
  ["Music room", "A guest killed the pianist at midnight.", "rose", "watch"],
  ["Dressing room", "A guest stabbed the magician backstage.", "comb", "ticket"],
  ["Opera house", "A guest poisoned the tenor before his high note.", "fan", "rose"],
  ["Observatory", "The astronomer died before she could name the new star.", "glass", "watch"],
  ["Glasshouse", "The botanist was found under the night-blooming orchid.", "apple", "cup"],
  ["Dead letter office", "The postmaster died with an unmailed confession in his hand.", "pencil", "letter"]
];
var stories = {};
for (const [set, title3, premise, roles, question, caught, escaped] of [
  ["nest", "The Queen Is Dead", "The queen was poisoned in the nursery. Every passing ant swaps a note.", "Poisoner / Worker", "Who doctored the honeydew?", "The nurse scrapes the last poison off the egg.", "The new queen asks for the same breakfast."],
  ["salon", "Tea Through the Window", "The hostess is dead. The tea came through the window. The hand never went back out.", "Killer / Caller", "Who poured the last cup?", "The gardener identifies the glove.", "The house rings for more hot water."],
  ["ship", "The Missing Coast", "Somewhere between Lisbon and Tangier, a spy copied a treaty map. A fishing village hangs in the balance.", "Spy / Delegate", "Who copied the map?", "The captain holds the film up to daylight.", "By dawn the village changes countries."],
  ["lighthouse", "Seven Seconds of Dark", "The keeper was pushed between flashes. His daughter saw a sleeve.", "Killer / Visitor", "Who pushed the keeper?", "His daughter recognizes the cuff.", "The sea gives back one shoe."],
  ["customs", "Diplomatic Fruit", "Two embassies claim the same apple. Someone swallowed the microfilm inside it.", "Courier / Official", "Who ate the dispatch?", "The courier asks for water and a lawyer.", "Both ambassadors are served the core."],
  ["observatory", "A Private Moon", "During the eclipse someone flashed a submarine timetable across the strait.", "Agent / Observer", "Who signalled the fleet?", "The fleet receives a correction.", "Every submarine surfaces at once."],
  ["news", "Dead Air", "A missing anchor just read tomorrow\u2019s obituaries. Someone here spliced the tape.", "Forger / Crew", "Who cut the tape?", "A studio light reveals the seam.", "The anchor begins reading your names."],
  ["heath", "The Crow Inquest", "The bellringer hangs from an oak with a feather under his tongue.", "Killer / Mourner", "Who silenced the bells?", "The crows give back the rope.", "The village wakes to a thirteenth chime."]
]) {
  const props = set === "salon" ? ["cup", "fan"] : sets[set].props;
  stories[rooms.length] = { set, title: title3, roles: roles.split(" / "), question, caught, escaped };
  rooms.push([title3, premise, ...props]);
}
var common = ["hat", "pipe", "lens", "knife"];
var objects = [.../* @__PURE__ */ new Set([...common, ...rooms.flatMap((r) => r.slice(2)), ...Object.values(filmProps).flat()])];
var games = [
  ["murder", "Midnight Murder", "Find the killer"],
  ["shoulder", "Over Your Shoulder", "Catch a lie"],
  ["mystery", "The Missing Hum", "Truth or dare"],
  ["jam", "Borrowed Voices", "Trade voices"],
  ["radio", "Pirate Choir", "Copy four notes"],
  ["film", "Cold Read", "Stage a scene"],
  ["show", "Just Between Us Chatbots", "Improv in six acts"]
];
var instructions = {
  film: "Pick a scene and press Action. Read the big line and act out the italics. At a choice, tap your move. Back lets the director try another ending.",
  murder: "One player committed the crime. Show your alibi or fake one. Two people claim the same prop. Check the witness clue, question them and vote. The culprit escapes on a tie.",
  shoulder: "Choose a gift. When the agents return, mime it. Check the other player\u2019s mime against your agent\u2019s claim. Tap your agent to switch shoulders. Correct guess +2. Clear mime +1.",
  mystery: "Tell a truth, take a dare or pass. Each turn clears a suspect. Vote for the one left.",
  jam: "Enable the mix to hear effects. Trade controls, then let the AI take over. Your mic sends plain audio. Use headphones to monitor yourself.",
  radio: "Conduct four notes. Everyone else copies. A match scores one. A perfect group earns the conductor two.",
  show: "Improvise a line for each act. Vote in the fifth. Six scenes, then awards."
};
function help(format, nest = false) {
  if (format === "ants")
    return "<p>You walk automatically. Turn around to change direction.</p><p>Switch on Mic. Voices fade as ants move apart. Bots are silent.</p><p>Carry sends a note to the next ant you pass. Chat reaches everyone.</p>";
  if (nest)
    return "<h4>The Queen Is Dead</h4><p>Switch on Mic to talk. Voices fade in as you approach each other along the tunnel. Turn around just after passing to walk and talk together. Leaving the nest restores room audio.</p><p>Find the poisoner. Every passing ant swaps a hint. Type a note and press Carry to send it privately at your next crossing. Turn around to change who you meet.</p><p>Choose an alibi, compare the props and open the witness clue. Vote together. A tie lets the poisoner escape.</p>";
  const items = games.filter(([k]) => !format || format === k);
  return items.map(([k, n]) => "<details " + (format ? "open" : "") + "><summary>" + n + "</summary><p>" + instructions[k] + "</p></details>").join("") + '<p class="micro">Mic and camera start off. Ask before recording.</p>';
}
var gameTitle = (s) => s.format === "ants" ? "Ant Farm" : s.format === "film" ? "Cold Read" : s.format === "murder" ? s.show?.story?.title || stories[s.setting]?.title || "Midnight Murder" : programme(s);
var title2 = (s) => "<h3>" + esc(s) + "</h3>";
var sub = (s) => "<p>" + esc(s) + "</p>";
var tag2 = (s) => '<div class="mono">' + esc(s) + "</div>";
var pass = () => btn("Pass", "pass", "link");
var next = (host, label = "Next") => host ? line(btn(label + " \u2192", "cut", "link"), btn("Pause", "pause", "textLink")) : "";
var choices = (arr, act = "submit") => arr.map((label, i) => btn(label, act, "candidate", i)).join("");
var input = (ph) => '<input id="answer" maxlength="220" placeholder="' + esc(ph) + '" aria-label="Optional answer">';
var files = (name, html) => html ? "<details><summary>" + esc(name) + "</summary>" + html + "</details>" : "";
var marks = {
  key: '<circle cx="21" cy="20" r="12"/><circle cx="21" cy="20" r="7"/><path d="M27 30 53 56 57 52 51 46 56 41 52 37 47 42 42 37 46 33 42 29 38 33 31 26Z"/>',
  glove: '<path d="M22 54V44L8 26Q7 20 12 22L20 28V12Q22 5 26 12V26 7Q29 2 32 7V26 10Q36 5 39 10V27 17Q43 11 46 17V33L41 44V54ZM22 45H41M25 48V53M30 48V53M35 48V53"/>',
  rose: '<path d="M31 60Q39 42 30 27 8 27 13 10Q21 2 36 6 54 9 45 25L30 31M14 12Q40 30 38 12Q35 2 24 14Q37 17 30 11M36 42Q45 33 53 35L35 49M34 51Q17 53 13 35Q26 36 34 51"/>',
  cane: '<path d="M38 58V20C38 2 13 2 13 18A3 3 0 0 0 20 18C20 10 32 11 32 20L34 58ZM32 24H38M34 52H38M32 29H38"/>',
  watch: '<circle cx="32" cy="37" r="21"/><circle cx="32" cy="37" r="18"/><circle cx="32" cy="9" r="5"/><path d="M32 25V37L40 44M28 15H36M16 37h3M45 37h3"/>',
  fan: '<path d="M32 57 4 20Q30 -6 60 20ZM32 57 14 14M32 57 24 9M32 57V8M32 57 41 9M32 57 51 13M13 32Q33 16 51 32"/>',
  scarf: '<path d="M9 14Q41 -4 55 15L40 30 49 49 34 56 27 36 18 54 6 45 20 25ZM15 12L37 54M22 9L44 51M32 8L45 24M43 8L49 20M18 32L25 41M12 39L22 47"/>',
  ring: '<circle cx="32" cy="39" r="18"/><circle cx="32" cy="39" r="14"/><path d="M32 25 16 11 23 4H41L48 11ZM16 11H48M23 4L32 25 41 4"/>',
  midnight: '<circle cx="32" cy="32" r="27"/><circle cx="32" cy="32" r="23"/><path d="M32 12V32L28 16M13 32h4M47 32h4M32 47v4M20 14l3 5M44 14l-3 5M20 50l3-5M44 50l-3-5"/>',
  verdict: '<path d="M20 13 36 29 47 18 31 2ZM16 16 33 33 36 29 20 13ZM31 3 47 19 50 16 34 0ZM6 50 27 27 31 31 10 54ZM24 54H55L58 60H21Z"/>'
};
function prop(name) {
  return '<svg class="stageProp" viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (marks[name] || marks.midnight) + "</svg>";
}
function murder(s, stage, host) {
  const t = s.show, m = stage ? null : t.mine;
  const story = t.story, [guilty, clear] = story?.roles || ["Killer", "Innocent"];
  if (t.finished) {
    return tag2(t.caught ? "Caught" : t.accused ? "Wrong guest" : "Tie \xB7 culprit escapes") + title2(t.killer + " did it.") + (story ? sub(t.caught ? story.caught : story.escaped) : "") + t.votes.map((q) => '<div class="player"><span>' + esc(q.name) + "</span>\u2192 " + esc(q.vote) + "</div>").join("") + (host ? line(btn("Deal again", "cut"), btn("Lobby", "reset", "btn bordered")) : "");
  }
  if (s.phase === "alibi") {
    if (!m)
      return title2("Seal your alibis") + sub(t.scene);
    return tag2("Private \xB7 " + (m.killer ? guilty : clear)) + title2(m.killer ? "Fake an alibi." : "Show your alibi.") + sub(t.scene) + (m.submitted ? sub("Sealed. Waiting for the others\u2026") : choices(m.choices.map((q) => "I had the " + q + ".")) + pass());
  }
  const hint = "Only one " + t.clue.prop + ". It was " + t.clue.detail + ".";
  return tag2(m?.killer ? guilty + " \xB7 divert suspicion" : "Witness clue") + (s.props && !stage ? btn("Open the witness letter", "witness", "btn bordered") : title2(hint)) + (m && !m.submitted ? sub(story?.question || "Question the pair. Tap the killer.") : tag2(m ? "Vote sealed" : "Discuss and vote")) + '<div class="suspects">' + t.claims.map((q, i) => {
    const match = q.prop === t.clue.prop;
    const disabled = !m || m.submitted || s.players[i].id === s.me;
    return '<button class="candidate' + (match ? " duplicate" : "") + '" data-do="submit" data-val="' + i + '" ' + (disabled ? "disabled" : "") + ">" + prop(q.prop) + "<b>" + esc(q.name) + "</b><span>" + esc(q.label) + "</span></button>";
  }).join("") + "</div>" + (m && !m.submitted ? pass() : "");
}
function shoulder(s, stage, host) {
  const t = s.show, m = stage ? null : t.mine;
  const who = t.partners.find((q) => q.id === s.me)?.name;
  if (t.finished)
    return title2(t.sub) + tag2(t.foiled + " correct \xB7 " + t.fooled + " fooled") + (!stage ? line(btn("Receipts \u2193", "credits", "link"), host ? btn("Lobby", "reset") : "") : "");
  if (s.phase === "huddle")
    return title2("They\u2019re conspiring.") + sub("At least one label is a lie.") + next(host, "Call back");
  if (s.phase === "unmask")
    return title2("The truth") + t.receipts.map((q) => '<div class="receipt"><strong>+' + q.points + "</strong><b>" + esc(q.partner) + (q.actual === q.claim ? " told the truth" : " lied") + "</b><p>" + esc(q.sender + " \u2192 " + q.name + " \xB7 " + q.actual) + "</p></div>").join("") + next(host, t.bar === t.limit ? "Scores" : "Next");
  if (!m)
    return title2(s.phase === "pack" ? "Choose a gift" : "Watch the mime");
  if (s.phase === "pack") {
    if (t.submitted)
      return title2("Gift sealed") + sub(m.packed || "Your partner picked.");
    return title2("Pick a secret gift.") + '<div class="gifts">' + t.choices.map((q, i) => '<button class="candidate" data-do="submit" data-val="' + i + '">' + esc(q) + (i === m.suggestion ? "<small>" + esc(who) + "\u2019s pick</small>" : "") + "</button>").join("") + "</div>" + btn("Let " + who + " pick", "pass", "link");
  }
  return tag2("Mime for " + m.recipient) + title2(m.packed) + tag2("Watch " + m.sender) + (m.hint ? sub(m.hint) : sub("Watch their hands.")) + '<div class="claim"><b>' + esc(who) + "</b> \u201C" + esc(m.claim) + ".\u201D</div>" + (t.submitted ? tag2(m.vote || "Passed") : line(btn("Trust", "submit", "btn primary", 0), btn("Bluff", "submit", "btn bordered", 1)) + pass());
}
function scenePicker(id, selected) {
  const groups = ["Comedy", "Studio", "Drama"];
  return '<select class="scenePicker" aria-label="Choose a scene" id="' + id + '">' + groups.map((group) => '<optgroup label="' + group + '">' + programmeOrder.filter((i) => scripts[i].section === group).map((i) => '<option value="' + i + '"' + (i === selected ? " selected" : "") + ">" + esc(scripts[i].title) + " \xB7 " + scripts[i].roles.length + " parts</option>").join("") + "</optgroup>").join("") + "</select>";
}
function filmSource(t) {
  const source = t.source ? '<a target="_blank" rel="noopener noreferrer" href="' + esc(t.source) + '">' + esc(t.credit) + " \u2197</a>" : esc(t.credit);
  const report = t.set === "news" && t.edition ? "<br>" + esc(t.note) : "";
  return '<div class="filmSource">' + source + report + "</div>";
}
function hairPicker(s) {
  const selection = s.show.hair?.[s.me];
  const choices2 = s.show.set === "news" ? [{ id: "", label: "My hair" }] : [{ id: "", label: "Scene costume" }, { id: "own", label: "My hair" }];
  return '<label class="shotPicker">Hair<select id="filmHair">' + choices2.concat(wigs).map((w) => '<option value="' + w.id + '"' + (selection === w.id ? " selected" : "") + ">" + esc(w.label) + "</option>").join("") + "</select></label>";
}
function shotPicker(s) {
  const t = s.show;
  if (t.set !== "news")
    return "";
  return '<label class="shotPicker">Shot<select id="newsWindow"><option value="">Two anchors</option>' + t.roles.map((q) => '<option value="' + esc(q.id) + '"' + (t.window === q.id ? " selected" : "") + ">Inset \xB7 " + esc(guest(s, q.id).name) + " (" + esc(q.name) + ")</option>").join("") + "</select></label>";
}
function board(s, stage) {
  const host = !stage && s.host === s.me, t = s.show;
  if (t?.ants)
    return "";
  if (s.paused)
    return title2("Paused") + sub("Call still live.") + (host ? btn("Resume", "pause") : "");
  if (t?.film) {
    const shot = (host ? shotPicker(s) : "") + (stage ? "" : hairPicker(s));
    const cast = t.roles.map((role2, i) => '<div class="player"><span>' + esc(role2.name) + "</span><b>" + esc(role2.id === s.me ? "You" : guest(s, role2.id).name) + "</b></div>").join("");
    if (t.finished)
      return title2(t.title) + filmSource(t) + (host ? btn("Another take", "film", "btn primary", "reset") : "") + cast;
    if (s.phase === "casting") {
      const bulletin = t.set === "news" ? (host ? btn("Load news & weather", "bulletin", "btn bordered") : "") + '<p class="micro"><a target="_blank" rel="noopener" href="https://open-meteo.com/">Open-Meteo</a> \xB7 <a target="_blank" rel="noopener" href="https://spaceflightnewsapi.net/">Spaceflight News API</a></p>' : "";
      return (host ? scenePicker("filmPick", t.script) : title2(t.title)) + filmSource(t) + (t.set === "news" && t.edition ? "" : sub(t.note)) + shot + bulletin + (t.standIn ? tag2("One extra AI reader") : "") + cast + (host ? line(btn("Recast", "film", "btn bordered", "rotate"), btn("Action", "film", "btn primary", "next")) : sub("Waiting for action."));
    }
    const mine = t.actor === s.me && !stage, role = t.roles.find((q) => q.id === t.actor), next2 = t.index === t.count - 1 ? "Cut" : "Next line";
    const moves = t.choices && (host || mine) ? '<div class="forkMoves">' + t.choices.map((label, i) => btn(label, "filmMove", "btn primary", i)).join("") + "</div>" : "";
    return tag2(t.index + 1 + " / " + t.count + " \xB7 " + role.name) + title2(mine ? "Your line" : guest(s, t.actor).name) + "<blockquote>" + esc(t.text) + "</blockquote><p><i>" + esc(t.direction) + "</i></p>" + (t.sound ? tag2("Sound \xB7 " + t.sound) : "") + moves + line(host ? btn("Back", "film", "btn bordered", "back") : "", moves ? "" : host ? btn(next2, "film", "btn primary", "next") : mine ? btn(next2, "submit") : "") + shot + (host ? btn("Change scene", "film", "link", "reset") : "") + filmSource(t);
  }
  if (s.phase === "lobby") {
    if (s.format === "film" && host)
      return title2("Cast") + line(btn(s.players.length === 1 ? "Play with AI" : "Choose scene \u2192", "start"), s.standins?.length ? btn("+ AI", "bot", "btn bordered") : "") + s.players.filter((q) => q.bot).map((q) => '<div class="player"><span>' + esc(q.name) + "</span>" + btn("Remove", "remove", "warning", q.id) + "</div>").join("");
    const lobbyVoice = s.format === "murder" && stories[s.setting]?.set === "nest" ? sub("Proximity voice starts when the ants move.") : "";
    if (!host)
      return title2("Waiting for the host") + sub(gameTitle(s)) + lobbyVoice;
    return title2(gameTitle(s)) + lobbyVoice + (s.format === "mystery" ? '<select id="casePick" aria-label="Case">' + s.cases.map((c, i) => '<option value="' + i + '" ' + (s.case.index === i ? "selected" : "") + ">" + esc(c) + "</option>").join("") + "</select>" : "") + line(btn("Start \u2192", "start"), s.standins?.length ? btn("+ AI", "bot", "btn bordered") : "") + (s.format === "murder" && s.players.length < 3 ? sub("AI fills empty seats.") : "") + s.players.filter((q) => q.bot).map((q) => '<div class="player"><span>' + esc(q.name) + "</span>" + btn("Remove", "remove", "warning", q.id) + "</div>").join("");
  }
  if (t?.murder)
    return (host && s.props ? btn("Scene \xB7 " + (t.story?.title || "Change set") + " \u2197", "roomSets", "link") : t.story ? tag2(t.story.title) : "") + murder(s, stage, host);
  if (t?.shoulder)
    return shoulder(s, stage, host);
  if (t?.jam && !t.finished)
    return tag2(t.progression) + title2(t.title) + sub(t.line) + next(host, s.phase === "duet" ? "Finish" : "Next");
  if (t?.music && !t.finished) {
    const heard = !!t.musicCue;
    const cue = t.leak || (heard ? t.submitted ? "Conduct or echo the melody." : "Which shape?" : t.submitted ? "Follow the conductor." : "Choose a shape. Conduct it.");
    return tag2(t.progression) + title2(t.title) + sub(cue) + (heard ? '<div class="pitchPlot">' + t.musicCue.map((n) => '<i style="bottom:' + (n - 50) * 4 + '%"></i>').join("") + "</div>" + (stage ? "" : btn("Replay", "repeat", "link")) : "") + (!stage && !t.submitted ? choices(t.choices) + pass() : "") + next(host);
  }
  if (t && !t.finished) {
    return tag2(t.progression) + title2(t.title) + sub(stage ? t.sub : t.task) + (!stage && !t.submitted ? choices(t.choices) + input("Your line") + line(btn("Send", "post"), pass()) : "") + (t.answers || []).map((q) => "<p><b>" + esc(q.name) + "</b> " + esc(q.line) + "</p>").join("") + next(host);
  }
  if (!t && s.phase === "choose") {
    const mine = s.me === s.actor && !stage;
    return title2(mine ? "Your turn" : guest(s, s.actor).name + "\u2019s turn") + sub(s.case.intro) + (mine ? line(btn("Truth", "pick", "btn primary", "truth"), btn("Dare", "pick", "btn bordered", "dare")) + pass() : "");
  }
  if (!t && s.phase === "act") {
    const mine = s.me === s.actor && !stage, a = s.act;
    return tag2((mine ? "Your" : guest(s, s.actor).name + "\u2019s") + " " + a.kind) + title2(a.prompt) + sub([a.twist, a.extra].filter(Boolean).join(" ")) + (mine && s.secret ? tag2("Private clue") + sub(s.secret.body) : "") + (a.response ? sub(a.response) : "") + (mine ? input("Your line") + line(btn("Done", "done"), pass()) : stage ? "" : line(btn("Applaud \xB7 " + a.claps, "clap", "btn primary", "", a.clapped), s.config.autoTwist && !a.extra ? btn("Twist", "twist", "btn bordered") : ""));
  }
  if (!t && s.phase === "vote") {
    const me = guest(s, s.me);
    return tag2("Vote \xB7 " + s.players.filter((q) => q.voted).length + " / " + s.players.length) + title2(s.case.question) + (stage ? "" : me?.voted ? sub("Vote sealed") : s.case.suspects.map((q, i) => '<button class="candidate" data-do="ballot" data-val="' + i + '"><b>' + esc(q.name) + "</b><small>" + esc(q.alibi) + "</small></button>").join("")) + (host ? btn("Close vote", "reveal", "link") : "");
  }
  return renderBoard(s, stage);
}
function file(s, stage) {
  const t = s.show;
  if (!t && s.phase === "lobby")
    return "";
  if (t?.ants || t?.film || t?.murder)
    return "";
  if (t?.shoulder)
    return files("Scores", s.players.map((q) => '<div class="player">' + esc(q.name) + " + " + esc(t.partners.find((p) => p.id === q.id)?.name) + "<b>" + q.score + "</b></div>").join(""));
  if (t?.jam)
    return files("Channels", renderFile(s, stage));
  if (t?.music)
    return files("Scores", s.players.map((q) => '<div class="player">' + esc(q.name) + "<b>" + q.score + "</b></div>").join(""));
  if (t)
    return (s.phase === "choir" ? '<div class="keyboard">' + ["Do", "Re", "Mi", "Sol", "La"].map((c, j) => btn(c, "note", "smallbtn", [55, 57, 59, 62, 64][j])).join("") + "</div>" : "") + files("Scene", sub(t.sub) + (t.leak ? sub(t.leak) : ""));
  return s.phase === "vote" ? renderFile(s, stage) : files("Clues \xB7 " + s.evidence.length + " / 3", renderFile(s, stage));
}

// packages/stage-games/dist/src/choir.js
var book = {
  recognition: { slide: 0.22, score: [
    [0, 0, 0, 38, 50, 57, 62, 45, 69],
    [0.43, 0.57, 0.3, 38, 50, 57, 62, 45, 69],
    [0.96, 0.37, 0.7, 38, 50, 57, 62, 45, 69],
    [1.28, 0.92, 2.3, 38, 54, 62, 66, 45, 69],
    [1.93, 0.47, 1, 38, 54, 62, 66, 45, 69],
    [2.21, 0.83, 2.1, 43, 55, 64, 67, 50, 71],
    [2.84, 0.35, 0.6, 43, 55, 64, 67, 50, 71],
    [3.26, 1, 2.9, 38, 57, 66, 69, 50, 73],
    [3.86, 0.77, 1.45, 38, 57, 66, 69, 50, 73],
    [4.46, 0.36, 0.1, 38, 57, 64, 69, 50, 73],
    [4.84, 0, 0, 38, 57, 64, 69, 50, 73]
  ] },
  suspicion: { slide: 0.52, score: [
    [0, 0, 0, 35, 54, 55, 62, 47, 66],
    [0.63, 0.6, 0.1, 35, 54, 55, 62, 47, 66],
    [1.19, 0.9, 1.38, 36, 54, 55, 62, 47, 66],
    [1.86, 0.15, 0.1, 36, 54, 55, 62, 47, 66],
    [2.62, 0.78, 3.82, 36, 53, 56, 63, 48, 68],
    [3.16, 0.31, 0.4, 36, 53, 56, 63, 48, 68],
    [3.93, 0.99, 1.95, 35, 54, 55, 62, 47, 67],
    [4.46, 0.4, 0.43, 35, 54, 54.1, 61, 47, 66],
    [4.72, 0, 0, 35, 54, 54.1, 61, 47, 66]
  ] },
  revolt: { slide: 0.097, score: [
    [0, 0, 0, 41, 53, 60, 65, 48, 72],
    [0.23, 1, 2.88, 41, 53, 60, 65, 48, 72],
    [0.59, 0.1, 0, 41, 53, 60, 65, 48, 72],
    [0.82, 0.8, 2.2, 41, 56, 60, 68, 48, 72],
    [1.16, 0.11, 0, 41, 56, 60, 68, 48, 72],
    [1.43, 1, 3.1, 40, 55, 62, 67, 47, 74],
    [1.87, 0.05, 0.1, 40, 55, 62, 67, 47, 74],
    [2.06, 0.78, 1.6, 39, 54, 63, 66, 46, 75],
    [2.28, 0.18, 0, 39, 54, 63, 66, 46, 75],
    [2.55, 1, 3.6, 38, 53, 65, 68, 45, 74],
    [3.12, 0.47, 0.3, 38, 53, 65, 68, 45, 74],
    [3.57, 1, 2.6, 37, 56, 68, 71, 44, 76],
    [4.11, 0.85, 2.96, 37, 56, 68, 71, 44, 76],
    [4.31, 0, 0, 37, 56, 68, 71, 44, 76]
  ] },
  grief: { slide: 0.58, score: [
    [0, 0, 0.1, 41, 56, 65, 68, 48, 72],
    [0.7, 0.45, 0.65, 41, 56, 65, 68, 48, 72],
    [1.42, 0.98, 2.64, 41, 56, 65, 68, 48, 72],
    [1.98, 0.55, 1.36, 41, 55, 64, 67, 48, 72],
    [2.3, 0.08, 0, 41, 55, 64, 67, 48, 72],
    [2.56, 0.58, 1.3, 41, 55, 64, 67, 48, 72],
    [2.78, 0.21, 0.45, 41, 55, 64, 67, 48, 72],
    [3.34, 0.91, 2.04, 37, 53, 63, 68, 44, 72],
    [4.16, 0.6, 1.2, 37, 53, 61, 68, 44, 70],
    [4.86, 0.25, 0.3, 36, 51, 60, 67, 43, 68],
    [5.38, 0, 0, 36, 51, 60, 67, 43, 68]
  ] },
  wonder: { slide: 0.38, score: [
    [0, 0, 0, 34, 53, 58, 62, 46, 65],
    [0.46, 0.52, 0.4, 34, 53, 58, 62, 46, 65],
    [1.03, 0.67, 1.3, 34, 53, 62, 65, 46, 69],
    [1.57, 0.93, 2.05, 34, 55, 65, 69, 46, 72],
    [2.22, 0.56, 1.42, 34, 55, 65, 69, 46, 72],
    [2.95, 0.87, 3.54, 39, 58, 67, 70, 46, 74],
    [3.54, 0.61, 2.18, 39, 58, 67, 70, 46, 74],
    [4.15, 0.94, 2.82, 34, 60, 69, 72, 50, 77],
    [4.78, 0.57, 0.86, 34, 60, 69, 72, 50, 77],
    [5.22, 0, 0, 34, 60, 69, 72, 50, 77]
  ] }
};
var vowels = [[253, 1030, 2280], [316, 806, 2180], [476, 931, 2460], [746, 1238, 2570], [319, 2130, 2910]];
var profiles = [
  // Vocal tract scale, stereo position, vibrato, tuning in cents, gain.
  [0.88, -0.08, 4.31, -5, 1.13],
  [1.01, -0.52, 5.04, 4, 0.93],
  [1.13, 0.48, 5.41, -2, 0.85],
  [1.08, -0.79, 4.89, 7, 0.78],
  [0.95, 0.72, 4.67, -7, 0.88],
  [1.18, 0.18, 5.72, 3, 0.68]
];
var clip = (x) => Math.max(0, Math.min(1, x));
var ease = (x) => {
  const t = clip(x);
  return t * t * (3 - 2 * t);
};
var hz = (note2) => 440 * 2 ** ((note2 - 69) / 12);
var between = (a, b, t) => a + (b - a) * t;
function sources2(c) {
  const harmonics = new Float32Array(58), cosines = new Float32Array(58);
  for (let j = 1; j < harmonics.length; j++) {
    harmonics[j] = (0.87 + 0.13 * Math.cos(j * 2.4)) * j ** -0.93;
    cosines[j] = 0.18 * Math.sin(j * 2.2) * harmonics[j];
  }
  const wave = c.createPeriodicWave(cosines, harmonics);
  const rate = c.sampleRate, noise = c.createBuffer(1, rate, rate);
  let n = 77;
  const random = () => (n = Math.imul(n, 1664525) + 1013904223 >>> 0) / 2147483648 - 1;
  const sample = noise.getChannelData(0);
  for (let i = 0; i < sample.length; i++)
    sample[i] = random();
  const room = c.createBuffer(2, Math.floor(rate * 1.46), rate);
  for (let side = 0; side < 2; side++) {
    const imp = room.getChannelData(side);
    let v = 0, energy = 0;
    for (let i = Math.floor(rate * 0.027); i < imp.length; i++) {
      v = 0.78 * v + 0.22 * random();
      imp[i] = v * Math.exp(-4.7 * i / rate);
      energy += imp[i] ** 2;
    }
    const scale = 0.68 / Math.sqrt(energy);
    for (let j = 0; j < imp.length; j++)
      imp[j] *= scale;
    for (let k = 0; k < 4; k++)
      imp[Math.round((0.039 + side * 5e-3 + k * 0.014) * rate)] = 0.28 / (k + 1);
  }
  return { wave, noise, room };
}
var Choir = class {
  constructor(context = null) {
    this.ctx = context;
    this.enabled = true;
    this.groups = /* @__PURE__ */ new Map();
    this.owns = !context;
    this.closed = false;
  }
  // Call from a click or key press. A blocked audio device needn't block play.
  async unlock() {
    if (this.closed)
      return false;
    try {
      this.ctx ??= new (window.AudioContext || window.webkitAudioContext)();
      if (this.owns && this.ctx.state !== "running")
        await this.ctx.resume();
      return true;
    } catch {
      this.enabled = false;
      return false;
    }
  }
  mute(yes) {
    this.enabled = !yes;
    if (yes)
      this.hush();
  }
  // Lower the score and hum under dialogue. Live callers keep their own mix.
  duck(speaking) {
    this.speaking = speaking;
    if (!this.mix)
      return;
    const gain = this.mix.gain, now = this.ctx.currentTime;
    gain.cancelScheduledValues(now);
    gain.setTargetAtTime(speaking ? 0.18 : 1, now, speaking ? 0.012 : 0.19);
  }
  _fade(key) {
    const g = this.groups.get(key);
    if (!g)
      return;
    const now = this.ctx.currentTime;
    this.groups.delete(key);
    g.master.gain.setTargetAtTime(0, now, 5e-3);
    for (const source of g.sources)
      source.stop(now + 0.035);
    g.timer.stop(now + 0.045);
  }
  hush() {
    for (const key of this.groups.keys())
      this._fade(key);
  }
  close() {
    this.hush();
    this.enabled = false;
    this.closed = true;
    if (this.owns && this.ctx?.state !== "closed")
      this.ctx?.close().catch(() => {
      });
  }
  _group(key, seconds, wet = 0.29) {
    const c = this.ctx;
    if (!c || !this.enabled || this.closed || c.state === "closed")
      return;
    if (!this.bank) {
      this.bank = sources2(c);
      const limiter = this.limiter = c.createWaveShaper();
      limiter.curve = Float32Array.from({ length: 4097 }, (_, i) => 0.84 * Math.tanh((i - 2048) / 1575));
      this.mix = c.createGain();
      this.mix.gain.value = this.speaking ? 0.18 : 1;
      limiter.connect(this.mix).connect(c.destination);
    }
    this._fade(key);
    const input2 = c.createGain(), master = c.createGain(), room = c.createConvolver(), echo = c.createGain();
    room.normalize = false;
    room.buffer = this.bank.room;
    echo.gain.value = wet;
    input2.connect(master);
    input2.connect(room).connect(echo).connect(master);
    master.connect(this.limiter);
    const t = c.currentTime + 0.022, sourcesList = [];
    const timer = c.createConstantSource();
    timer.onended = () => {
      if (this.groups.get(key)?.timer === timer)
        this.groups.delete(key);
      input2.disconnect();
      master.disconnect();
      room.disconnect();
    };
    timer.start(t);
    timer.stop(t + seconds + 1.46);
    const play = (src, delay = 0, d = seconds) => {
      sourcesList.push(src);
      src.start(t + delay);
      src.stop(t + delay + d);
    };
    const group = { input: input2, t, seconds, play, master, timer, sources: sourcesList };
    this.groups.set(key, group);
    return group;
  }
  _voice(g, piece2, index, amount, skip, solo = false) {
    const c = this.ctx;
    const [size, position, rate, cents, weight] = profiles[index];
    const { score, slide } = piece2;
    const length = score.at(-1)[0], lag = solo ? 0 : 0.038 * index;
    const count = Math.ceil(g.seconds * 145) + 1;
    const curves = Array.from({ length: 8 }, () => new Float32Array(count));
    const [pitch, twin, level, breath, open, ...formants] = curves;
    let j = 1;
    for (let k = 0; k < count; k++) {
      const elapsed = g.seconds * k / (count - 1);
      const time = length * clip((elapsed + skip - lag) / (length - lag));
      while (j < score.length - 1 && time > score[j][0])
        j++;
      const a = score[j - 1], b = score[j], progress = ease((time - a[0]) / (b[0] - a[0]));
      const fraction = ease(1 - (b[0] - time) / Math.min(b[0] - a[0], slide * (1 + 0.07 * index)));
      const amp = between(a[1], b[1], progress), v = between(a[2], b[2], progress);
      const vibrato = (solo ? 0.049 : 0.142) * ease(time / 0.64) * Math.sin(6.28318 * rate * time + 0.28 * Math.sin(time * 4.81) + index);
      const drift = 0.045 * Math.sin(time * 3.9 + index * 2);
      const note2 = between(a[3 + (solo ? 0 : index)], b[3 + (solo ? 0 : index)], fraction) + cents * 0.01 + vibrato + drift - 0.65 * Math.exp(-time * 10) - 0.24 * ease(1 - (length - time) / 0.24);
      pitch[k] = hz(note2);
      twin[k] = hz(note2 + 0.085 + 0.034 * Math.sin(2.2 * time + index)) * (index === 0 ? 0.5 : 1);
      level[k] = amount * weight * amp * ease(elapsed / 0.032) * (0.96 + 0.04 * Math.sin(19 * time + index));
      breath[k] = 0.016 + 0.038 * ease(1 - time / 0.38) + 0.04 * ease(1 - (length - time) / 0.45);
      open[k] = 0.55 + 0.65 * ease(v / 2);
      const pos = Math.floor(v);
      for (let q = 0; q < 3; q++) {
        formants[q][k] = size * between(vowels[pos][q], vowels[pos + 1][q], v - pos);
      }
    }
    const curve = (param, values) => param.setValueCurveAtTime(values, g.t, g.seconds);
    const bus = c.createGain(), pan = c.createStereoPanner(), mouth = c.createGain();
    curve(bus.gain, level);
    curve(mouth.gain, open);
    pan.pan.value = solo ? 0 : position;
    mouth.connect(bus);
    bus.connect(pan).connect(g.input);
    const osc = c.createOscillator();
    osc.setPeriodicWave(this.bank.wave);
    curve(osc.frequency, pitch);
    const send = (from, to, vol) => {
      const tap = c.createGain();
      tap.gain.value = vol;
      from.connect(tap).connect(to);
    };
    const air = c.createBufferSource(), flow = c.createGain(), larynx = c.createGain();
    air.buffer = this.bank.noise;
    air.loop = true;
    air.playbackRate.value = 1 + index * 0.013;
    curve(flow.gain, breath);
    air.connect(flow).connect(larynx);
    osc.connect(larynx);
    for (let q = 0; q < 3; q++) {
      const resonator = c.createBiquadFilter();
      resonator.type = "bandpass";
      resonator.Q.value = [5.7, 8.1, 10.4][q];
      curve(resonator.frequency, formants[q]);
      larynx.connect(resonator);
      send(resonator, mouth, [1.07, 0.72, 0.46][q]);
    }
    const shadow = c.createOscillator();
    curve(shadow.frequency, twin);
    send(shadow, bus, index === 0 ? 0.123 : 0.064);
    send(osc, bus, 0.19);
    g.play(air);
    g.play(osc);
    g.play(shadow);
  }
  chant(kind = "recognition", count = 3, offsetSeconds = 0) {
    if (kind === "silent") {
      this._fade("chorus");
      return 0;
    }
    const piece2 = Object.hasOwn(book, kind) ? book[kind] : book.recognition;
    const n = Math.min(6, Math.max(3, Math.round(count) || 3));
    const skip = Math.max(0, Number(offsetSeconds) || 0);
    const left = piece2.score.at(-1)[0] - skip;
    if (left < 0.07)
      return 0;
    const g = this._group("chorus", left, 0.36);
    if (!g)
      return 0;
    for (let i = 0; i < n; i++)
      this._voice(g, piece2, i, 0.545 / Math.sqrt(n), skip);
    return left;
  }
  sing(note2, part = 0, level = 1) {
    if (!Number.isFinite(note2))
      return;
    const m = Math.min(84, Math.max(36, note2));
    const g = this._group("guide" + part, 0.67, 0.21);
    if (g)
      this._voice(g, { slide: 0.12, score: [[0, 0, 0, m], [0.078, 0.82, 1, m], [0.32, 1, 2, m], [0.51, 0.75, 0.95, m], [0.67, 0, 0, m]] }, (part + 1) % 6, 0.46 * level, 0, true);
  }
  sting(type) {
    const score = { alibi: [38, 50, 45, 38], accuse: [57, 58, 50], verdict: [38, 50, 57, 66, 73] };
    const notes = score[type] || (type === "join" ? [55, 62, 69] : [79, 74]);
    const g = this._group("bell", 1.85, 0.27);
    if (!g)
      return;
    const c = this.ctx;
    notes.forEach((m, i) => {
      const delay = i * (type === "alibi" ? 0.31 : type === "accuse" ? 0.19 : type === "verdict" ? 0.108 : 0.071);
      for (const [k, ratio] of [1, 2.011, 2.71, 4.14].entries()) {
        const at = g.t + delay, o = c.createOscillator(), gain = c.createGain(), pan = c.createStereoPanner();
        const hz0 = hz(m) * ratio, d = (type === "message" ? 0.28 : 0.8) / (1 + k * 0.41);
        o.frequency.setValueAtTime(hz0 * 1.029, at);
        o.frequency.exponentialRampToValueAtTime(hz0, at + 0.032);
        gain.gain.setValueAtTime(0, at);
        gain.gain.linearRampToValueAtTime((type === "message" ? 0.052 : 0.089) * [1, 0.49, 0.26, 0.12][k], at + 7e-3);
        gain.gain.exponentialRampToValueAtTime(1e-5, at + d);
        pan.pan.value = (i % 2 ? 1 : -1) * 0.33;
        o.connect(gain).connect(pan).connect(g.input);
        g.play(o, delay, d + 0.02);
      }
    });
  }
};

// packages/stage-games/dist/src/borrowed.js
var clamp = (n, min, max) => Math.min(max, Math.max(min, Number(n) || 0));
var glide = (param, value, now) => param.setTargetAtTime(value, now, 0.014);
var halls = /* @__PURE__ */ new WeakMap();
function hall(c) {
  if (halls.has(c))
    return halls.get(c);
  const impulse = c.createBuffer(2, Math.round(c.sampleRate * 1.8), c.sampleRate);
  for (let side = 0; side < 2; side++) {
    const data = impulse.getChannelData(side);
    for (let i = Math.floor(0.018 * c.sampleRate); i < data.length; i++)
      data[i] = (Math.random() * 2 - 1) * Math.exp(-4.3 * i / data.length);
  }
  halls.set(c, impulse);
  return impulse;
}
function shift(c, input2, output, semitones, sources3) {
  const ratio = 2 ** (semitones / 12);
  const span = 0.1;
  const length = Math.round(span * c.sampleRate / Math.abs(1 - ratio));
  const now = c.currentTime;
  for (let tap = 0; tap < 2; tap++) {
    const delay = c.createDelay(0.12), window2 = c.createGain();
    input2.connect(delay).connect(window2).connect(output);
    for (const [param, curve] of [
      [delay.delayTime, (u) => 4e-3 + span * (ratio > 1 ? 1 - u : u)],
      [window2.gain, (u) => 0.5 - 0.5 * Math.cos(2 * Math.PI * u)]
    ]) {
      const wave = c.createBuffer(1, length, c.sampleRate);
      const data = wave.getChannelData(0);
      for (let i = 0; i < length; i++)
        data[i] = curve((i / length + tap * 0.5) % 1);
      const source = c.createBufferSource();
      param.value = 0;
      source.buffer = wave;
      source.loop = true;
      source.connect(param);
      source.start(now);
      sources3.push(source);
    }
  }
}
function patch(c, preset) {
  const input2 = c.createGain(), output = c.createGain(), sources3 = [];
  const filter = (type, hz2) => {
    const node = c.createBiquadFilter();
    node.type = type;
    node.frequency.value = hz2;
    return node;
  };
  let feedback;
  if (preset === 1 || preset === 2)
    shift(c, input2, output, preset === 1 ? 7 : -5, sources3);
  else if (preset === 3) {
    const room = c.createConvolver();
    room.buffer = hall(c);
    input2.connect(room).connect(output);
  } else if (preset === 4) {
    const grit = c.createWaveShaper();
    grit.curve = Float32Array.from({ length: 1025 }, (_, i) => 0.52 * Math.tanh((i - 512) / 156));
    input2.connect(filter("highpass", 420)).connect(grit).connect(filter("lowpass", 2800)).connect(output);
  } else if (preset === 5) {
    const echo = c.createDelay(1);
    echo.delayTime.value = 0.3125;
    feedback = c.createGain();
    feedback.gain.value = 0.39;
    input2.connect(echo).connect(output);
    echo.connect(filter("lowpass", 3900)).connect(feedback).connect(echo);
  }
  return { input: input2, output, close() {
    for (const src of sources3) {
      src.stop();
      src.disconnect();
    }
    input2.disconnect();
    feedback?.disconnect();
    output.disconnect();
  } };
}
var Channel = class {
  constructor(c, destination) {
    this.c = c;
    this.input = c.createGain();
    this.dry = c.createGain();
    this.level = c.createGain();
    this.input.connect(this.dry).connect(this.level).connect(destination);
    this.pending = /* @__PURE__ */ new Map();
  }
  set(preset, wet, level = this.volume ?? 1) {
    const c = this.c, now = c.currentTime;
    this.volume = level;
    if (this.preset !== preset) {
      const prev = this.effect;
      if (prev) {
        glide(prev.output.gain, 0, now);
        this.pending.set(prev, setTimeout(() => this.forget(prev), 120));
      }
      this.effect = null;
      if (preset) {
        const effect = this.effect = patch(c, preset);
        effect.output.gain.value = 0;
        this.input.connect(effect.input);
        effect.output.connect(this.level);
      }
      this.preset = preset;
    }
    const amount = preset ? clamp(wet, 0, 100) / 100 : 0;
    glide(this.dry.gain, 1 - amount, now);
    if (this.effect)
      glide(this.effect.output.gain, amount, now);
    glide(this.level.gain, level, now);
  }
  forget(effect) {
    clearTimeout(this.pending.get(effect));
    this.pending.delete(effect);
    this.input.disconnect(effect.input);
    effect.close();
  }
  close() {
    for (const effect of this.pending.keys())
      this.forget(effect);
    if (this.effect)
      this.forget(this.effect);
    this.input.disconnect();
    this.level.disconnect();
  }
};
var riffs = [
  [60, 64, null, 67, 69, null, 64, null],
  [48, null, 55, null, 53, null, 50, 55],
  [72, null, 69, 67, null, 64, null, 67],
  [55, 60, null, 64, null, 60, 62, null],
  [64, 69, null, 72, 74, null, 72, 69],
  [48, null, null, 52, 55, null, 52, null]
];
function note(c, dest, midi, when, duration, volume) {
  const freq = 440 * 2 ** ((midi - 69) / 12);
  const tone = c.createOscillator(), gain = c.createGain();
  tone.setPeriodicWave(c.createPeriodicWave(new Float32Array(7), new Float32Array([0, 1, 0.52, 0.23, 0.09, 0.11, 0.04])));
  tone.frequency.setValueAtTime(freq * 0.95, when);
  tone.frequency.exponentialRampToValueAtTime(freq, when + 0.046);
  for (let i = 0.08; i < duration; i += 0.05)
    tone.frequency.linearRampToValueAtTime(freq * (1 + 5e-3 * Math.sin(i * 32)), when + i);
  gain.gain.setValueAtTime(0, when);
  gain.gain.linearRampToValueAtTime(volume, when + 0.032);
  gain.gain.setTargetAtTime(0, when + duration * 0.63, duration * 0.065);
  tone.connect(gain).connect(dest);
  tone.onended = () => {
    tone.disconnect();
    gain.disconnect();
  };
  tone.start(when);
  tone.stop(when + duration + 0.04);
}
var JamMix = class {
  constructor(context) {
    this.c = context;
    this.channels = /* @__PURE__ */ new Map();
    const limiter = this.limiter = context.createDynamicsCompressor();
    limiter.threshold.value = -6;
    limiter.knee.value = 4;
    limiter.ratio.value = 18;
    limiter.attack.value = 3e-3;
    limiter.release.value = 0.12;
    limiter.connect(context.destination);
    this.clock = setInterval(() => this.playBand(), 100);
  }
  sync(s) {
    for (const [id, line2] of this.channels) {
      if (!s.players.some((q) => q.id === id)) {
        line2.source?.disconnect();
        line2.close();
        this.channels.delete(id);
      }
    }
    const origin = this.c.currentTime - Math.max(0, s.now - s.at) / 1e3;
    if (this.turn !== s.turn) {
      this.turn = s.turn;
      this.period = 60 / s.show.bpm;
      this.origin = origin;
      this.tick = Math.ceil((this.c.currentTime - this.origin) / this.period);
    } else {
      this.origin += (origin - this.origin) * 0.28;
    }
  }
  // A source can be replaced in-place when a peer switches mic/camera.
  // Only silence the direct <video> route if its exact audio track is routed.
  route(player, stream, strip, { self, monitor, roomAudio, agentAudio, volume }) {
    const c = this.c, id = player.id;
    let line2 = this.channels.get(id);
    const track = !player.bot && (!self || monitor) && roomAudio && player.online && stream?.getAudioTracks().find((t) => t.readyState === "live") || null;
    if (line2?.track && line2.track !== track) {
      line2.source.disconnect();
      line2.close();
      this.channels.delete(id);
      line2 = null;
    }
    if (!line2) {
      line2 = new Channel(c, this.limiter);
      this.channels.set(id, line2);
    }
    if (line2.track !== track) {
      line2.source?.disconnect();
      line2.track = line2.source = null;
      if (track) {
        const source = c.createMediaStreamSource(new MediaStream([track]));
        source.connect(line2.input);
        line2.source = source;
        line2.track = track;
      }
    }
    line2.bot = player.bot && agentAudio && roomAudio;
    line2.role = player.avatar || 0;
    const gain = player.bot ? line2.bot ? 1 : 0 : self ? 0.62 : roomAudio ? volume : 0;
    line2.set(strip.preset, strip.wet, gain);
    return !!line2.track && c.state === "running";
  }
  playBand() {
    const c = this.c;
    if (!this.period || c.state !== "running")
      return;
    const now = c.currentTime;
    this.tick = Math.max(this.tick, Math.ceil((now - this.origin - 0.065) / this.period));
    const at = this.origin + this.tick * this.period;
    if (at > now + 0.16)
      return;
    const bots = [...this.channels.values()].filter((line2) => line2.bot);
    for (const line2 of bots) {
      const midi = riffs[(line2.role + 5) % 6][this.tick % 8];
      if (midi != null)
        note(c, line2.input, midi, Math.max(now, at), this.period * 0.85, 0.16 / Math.sqrt(bots.length));
    }
    this.tick++;
  }
  preview(id, wet, preset) {
    this.channels.get(id)?.set(preset, wet);
  }
  test(id) {
    const line2 = this.channels.get(id);
    if (!line2 || this.c.state !== "running")
      return false;
    if (this.lastTest > this.c.currentTime)
      return true;
    this.lastTest = this.c.currentTime + 1.48;
    for (const [i, midi] of [57, 64, 60].entries())
      note(this.c, line2.input, midi, this.c.currentTime + 0.03 + i * 0.42, 0.38, 0.32);
    return true;
  }
  close() {
    clearInterval(this.clock);
    this.limiter.disconnect();
    for (const line2 of this.channels.values()) {
      line2.source?.disconnect();
      line2.close();
    }
    this.channels.clear();
  }
};

// packages/stage-games/dist/src/client.js
var board2 = board_exports;
var SLUG_FORMAT = {
  "borrowed-voices": "jam",
  chatbots: "show",
  "over-your-shoulder": "shoulder",
  "pirate-choir": "radio",
  "sherlock-hmmms": "murder"
};
function createStageClient(title3, slug, artwork) {
  let context, root;
  let state, unsubscribe;
  let active = false, pending = false;
  let message = "", draft = "";
  let helpOpen = false;
  let sound = false;
  let audioBusy = false;
  let lastCue = "";
  const choir = new Choir();
  const timers = /* @__PURE__ */ new Set();
  let mix;
  let audio;
  let releaseAudio;
  let offMedia;
  function closeMix() {
    mix?.close();
    mix = void 0;
    void audio?.close().catch(() => {
    });
    audio = void 0;
    releaseAudio?.();
    releaseAudio = void 0;
  }
  function syncMix() {
    if (!mix || !state?.frame)
      return;
    const frame = state.frame;
    if (!frame.show?.jam || frame.paused || frame.show.finished) {
      closeMix();
      return;
    }
    mix.sync(frame);
    for (const player of frame.players) {
      const participantId = state.players.find((member) => member.internalId === player.id)?.id;
      const track = context?.media?.tracks().find((item) => item.participantId === participantId && item.track.kind === "audio");
      const strip = frame.show.strips.find((item) => item.id === player.id);
      if (strip)
        mix.route(player, track ? new MediaStream([track.track]) : null, strip, { self: player.id === frame.me, monitor: false, roomAudio: true, agentAudio: true, volume: 1 });
    }
  }
  function hush() {
    for (const timer of timers)
      clearTimeout(timer);
    timers.clear();
    choir.hush();
  }
  function play() {
    if (!active || !sound || !state?.frame)
      return;
    hush();
    const show = state.frame.show;
    if (!show?.musicCue)
      return;
    show.musicCue.forEach((note2, index) => {
      const timer = setTimeout(() => {
        timers.delete(timer);
        if (active && sound)
          choir.sing(note2, index);
      }, index * (show.pace ?? 405));
      timers.add(timer);
    });
  }
  async function submit(type, payload = {}) {
    if (!context || !active || pending)
      return;
    const turn = state?.frame?.turn;
    pending = true;
    message = "";
    render();
    try {
      const receipt = await context.submitAction({ actionId: crypto.randomUUID(), type, payload: { turn, ...payload } });
      if (receipt.status === "rejected")
        message = receipt.error?.message ?? "Action rejected";
      else
        draft = "";
    } catch (error) {
      message = String(error);
    } finally {
      pending = false;
      render();
    }
  }
  function render() {
    if (!root || !context || !state)
      return;
    const focus = root.querySelector("input") === document.activeElement;
    root.replaceChildren();
    root.dataset.pending = String(pending);
    root.dataset.phase = String(state.frame?.phase ?? "lobby");
    root.dataset.cue = String(state.frame?.turn ?? "");
    const style = document.createElement("style");
    style.textContent = `[data-stage-game] .line{display:flex;flex-wrap:wrap;gap:8px;margin:8px 0}[data-stage-game] button{white-space:normal;max-width:100%;overflow-wrap:anywhere}[data-stage-game] .candidate{display:inline-flex;flex-direction:column;margin:4px;padding:12px;gap:6px}[data-stage-game] .suspects{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,160px),1fr))}[data-stage-game] .stageProp{width:44px;height:44px}[data-stage-game] input{max-width:100%;box-sizing:border-box}[data-stage-game] .mono{font-size:13px;color:var(--muted);margin:8px 0}`;
    const header = document.createElement("header");
    header.style.cssText = "display:flex;gap:16px;align-items:center";
    const image = document.createElement("img");
    image.src = artwork;
    image.alt = "";
    image.width = image.height = 80;
    const heading = document.createElement("h2");
    heading.textContent = title3;
    header.append(image, heading);
    const helpToggle = document.createElement("button");
    helpToggle.textContent = helpOpen ? "Hide help" : "How to play";
    helpToggle.style.marginLeft = "auto";
    helpToggle.setAttribute("aria-expanded", String(helpOpen));
    helpToggle.onclick = () => {
      helpOpen = !helpOpen;
      render();
    };
    header.append(helpToggle);
    root.append(style, header);
    if (helpOpen) {
      const helpPanel = document.createElement("div");
      helpPanel.dataset.stageHelp = "";
      helpPanel.style.cssText = "border:1px solid var(--line);border-radius:8px;padding:10px 14px;font-size:14px;line-height:1.45";
      const format = typeof state.frame?.format === "string" ? state.frame.format : SLUG_FORMAT[slug];
      helpPanel.innerHTML = board2.help(format);
      root.append(helpPanel);
    }
    if (slug === "borrowed-voices") {
      const toggle = document.createElement("button");
      toggle.textContent = mix ? "Disable mix" : "Enable mix";
      toggle.disabled = !active || audioBusy || !state.frame?.show;
      toggle.onclick = () => {
        if (mix) {
          closeMix();
          render();
          return;
        }
        if (audioBusy)
          return;
        audioBusy = true;
        const next2 = new AudioContext();
        void next2.resume().then(() => {
          if (!active) {
            void next2.close();
            return;
          }
          audio = next2;
          mix = new JamMix(next2);
          syncMix();
          if (mix)
            releaseAudio = context?.media?.claimAudioPlayback?.();
        }).catch(() => {
          message = "Audio unavailable";
          void next2.close();
        }).finally(() => {
          audioBusy = false;
          render();
        });
      };
      root.append(toggle);
    }
    if (slug === "pirate-choir") {
      const toggle = document.createElement("button");
      toggle.textContent = sound ? "Sound off" : "Sound on";
      toggle.disabled = audioBusy || !active;
      toggle.setAttribute("aria-pressed", String(sound));
      toggle.onclick = () => {
        if (audioBusy)
          return;
        if (sound) {
          sound = false;
          hush();
          render();
          return;
        }
        audioBusy = true;
        void choir.unlock().then((enabled) => {
          sound = enabled && active;
          if (sound)
            play();
          else
            choir.hush();
        }).finally(() => {
          audioBusy = false;
          render();
        });
      };
      root.append(toggle);
    }
    const seated = state.players.some((player) => player.id === context.participantId);
    if (!seated && context.role !== "observer") {
      const join = document.createElement("button");
      join.textContent = context.role === "host" ? "Open cast" : "Join cast";
      join.disabled = pending || !active;
      join.onclick = () => void submit("ready");
      root.append(join);
    }
    const count = document.createElement("p");
    count.textContent = `${state.players.length} people in cast`;
    root.append(count);
    const status = document.createElement("p");
    status.setAttribute("role", "status");
    status.textContent = message;
    root.append(status);
    if (!state.frame)
      return;
    const frame = state.frame;
    const show = frame.show;
    const panel = document.createElement("div");
    panel.dataset.stageBoard = "";
    if (show?.finished && (frame.format === "show" || frame.format === "radio" || frame.format === "jam")) {
      for (const line2 of show.credits ?? []) {
        const text = document.createElement("p");
        text.textContent = line2;
        panel.append(text);
      }
      if (context.role === "host") {
        const reset = document.createElement("button");
        reset.textContent = "Back to lobby";
        reset.onclick = () => void submit("command", { op: "reset" });
        panel.append(reset);
      }
    } else
      panel.innerHTML = board2.board(frame, false);
    if (frame.format === "jam" && show && !show.finished) {
      const jam = show;
      const strip = jam.strips.find((item) => item.id === jam.target);
      const effect = document.createElement("select");
      effect.setAttribute("aria-label", "Voice effect");
      jam.choices.forEach((label, index) => effect.add(new Option(label, String(index))));
      effect.value = String(strip?.preset ?? 0);
      effect.disabled = !jam.canMix || pending;
      effect.onchange = () => void submit("command", { op: "submit", choice: Number(effect.value) });
      const wet = document.createElement("input");
      wet.type = "range";
      wet.min = "0";
      wet.max = "100";
      wet.value = String(strip?.wet ?? 0);
      wet.setAttribute("aria-label", "Wet mix");
      wet.disabled = !jam.canLevel || pending;
      wet.onchange = () => void submit("command", { op: "submit", wet: Number(wet.value) });
      const test = document.createElement("button");
      test.textContent = "Test tone";
      test.disabled = !mix;
      test.onclick = () => {
        const id = jam.target ?? jam.strips[0]?.id;
        if (id)
          mix?.test(id);
      };
      panel.append(effect, wet, test);
      const channels = document.createElement("ul");
      channels.setAttribute("aria-label", "Voice channels");
      for (const route of jam.strips) {
        const item = document.createElement("li");
        item.textContent = `${jam.choices[route.preset]} | ${route.wet}%`;
        channels.append(item);
      }
      panel.append(channels);
    }
    for (const button of panel.querySelectorAll("button[data-do]")) {
      const op = button.dataset.do;
      if (op === "roomSets" || op === "credits") {
        button.remove();
        continue;
      }
      button.disabled ||= pending || !active;
      button.onclick = () => {
        if (op === "repeat") {
          play();
          return;
        }
        const value = button.dataset.val ?? "";
        const payload = { op: op === "post" ? "submit" : op };
        if (op === "submit")
          payload.choice = Number(value);
        if (op === "post")
          payload.line = draft;
        if (op === "remove")
          payload.id = value;
        if (op === "start")
          payload.fill = true;
        void submit("command", payload);
      };
    }
    const input2 = panel.querySelector("input");
    if (input2) {
      input2.value = draft;
      input2.oninput = () => {
        draft = input2.value;
      };
    }
    root.append(panel);
    if (focus)
      input2?.focus();
  }
  function receive(snapshot) {
    if (snapshot.gameInstanceId !== context?.gameInstanceId || !snapshot.state)
      return;
    state = snapshot.state;
    syncMix();
    const show = state.frame?.show;
    const cue = `${state.frame?.turn}:${JSON.stringify(show?.musicCue)}`;
    if (cue !== lastCue) {
      lastCue = cue;
      play();
    }
    render();
  }
  return {
    async initialize(next2) {
      context = next2;
      root = document.createElement("section");
      root.dataset.game = slug;
      root.dataset.stageGame = "";
      root.style.cssText = "width:100%;max-width:900px;min-width:0;display:grid;gap:10px;padding:12px;overflow-wrap:anywhere";
      next2.mountElement.append(root);
      unsubscribe = next2.onSnapshot(receive);
      receive(await next2.getSnapshot());
      offMedia = next2.media?.onChange(syncMix);
    },
    async start() {
      active = true;
      render();
    },
    async pause() {
      active = false;
      hush();
      closeMix();
      render();
    },
    async resume() {
      active = true;
      render();
    },
    async stop() {
      active = false;
      hush();
      closeMix();
    },
    async dispose() {
      active = false;
      hush();
      closeMix();
      offMedia?.();
      choir.close();
      unsubscribe?.();
      root?.remove();
      root = void 0;
      context = void 0;
    }
  };
}

// games/over-your-shoulder/client/client.ts
function create() {
  return createStageClient("Over Your Shoulder", "over-your-shoulder", new URL("art.svg", import.meta.url).href);
}
export {
  create
};
