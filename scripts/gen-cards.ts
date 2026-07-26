const cards: [string, string, string][] = [
  [
    'The Hollow Lantern',
    'hollow-lantern',
    'Something in you already knows which way to walk, even when the path refuses to show itself. This card names the quiet lamp you keep cupped against drafts of doubt. Trust the small light you have—not because it proves the whole road, but because it proves you are still moving. Practically: choose one next step that needs no audience, and take it before the day asks you for ten.',
  ],
  [
    'Mossbound Path',
    'mossbound-path',
    'You have been walking carefully for longer than you admit. Soft growth covers the old tracks not to erase them, but to ask whether haste still serves you. There is wisdom in slowing until your feet remember why they chose this direction. Practically: remove one urgency that is not truly yours, and notice how much clearer the remaining work becomes.',
  ],
  [
    'The Listening Well',
    'listening-well',
    'A deep place in you has been waiting for someone to lean over the rim and hear the echo. What returns is not always the answer you hoped for—but it is honest. This card says your mind has already spoken; your task is to stop arguing with the first true sentence. Practically: write the sentence you keep swallowing, then decide one boundary that protects it.',
  ],
  [
    'Cinder Thread',
    'cinder-thread',
    'A thin glowing line still connects you to what you thought burned out. Do not confuse ash with ending; some fires leave a filament that can be followed home. The mind-read here is simple: you are not done with this, and pretending otherwise costs more than finishing. Practically: send the short message, close the loop, or name the ending aloud—choose completion over lingering smoke.',
  ],
  [
    'The Thorn Gate',
    'thorn-gate',
    'A threshold is bristling because crossing it will change your shape. Pain at the doorway is not proof you should turn back; it is proof the crossing matters. You already know which gate you have been circling. Practically: schedule the hard conversation or decision within three days, and prepare only what kindness requires—not a fortress.',
  ],
  [
    'River Under Stone',
    'river-under-stone',
    'Beneath the hard surface of your days, feeling still moves. You may look composed while something vital seeks a crack to breathe through. This card sees the current you hide so you can keep functioning—and asks whether function is still the same as living. Practically: give the underground river twenty uninterrupted minutes today: walk, cry, draft, or pray—no performance.',
  ],
  [
    'The Quiet Loom',
    'quiet-loom',
    'Pattern is forming even while you sleep. Threads you thought random are being drawn into a cloth you will only recognize later. Trust the slow weave; your impatience is interrupting a craft that already knows its design. Practically: keep one small daily practice for a week without measuring results—consistency is the shuttle.',
  ],
  [
    'Ashen Feather',
    'ashen-feather',
    'Something light and burned still wants to lift. Grief and hope are sharing the same wing. You do not have to choose which is more real; you only have to stop pretending the ash means you can no longer fly. Practically: do one gentle thing that would have pleased the part of you that feels gone—then notice you are still here to do it.',
  ],
  [
    'The Root Key',
    'root-key',
    'The unlocking is underground. What opens your next chapter is not a new password of personality, but a return to what already anchors you. You have been searching the sky for a key buried in soil you know by smell. Practically: reconnect with one grounding habit, person, or place you abandoned when life got clever—and stay long enough to feel the latch turn.',
  ],
  [
    'Fogbell Orchard',
    'fogbell-orchard',
    'Fruit is ripening where you cannot yet see the trees. The bell in the mist is not warning you away; it is marking that you are close. Your mind keeps asking for certainty before sweetness—this card declines that bargain. Practically: tend what is already planted (a project, a bond, a skill) without demanding a harvest speech from it today.',
  ],
  [
    'The Copper Coin',
    'copper-coin',
    'A small exchange is waiting in your palm. Not fortune, not fate—just a fair trade of attention for meaning. You have been saving yourself for a larger payment while a humble coin could buy passage. Practically: spend a modest resource—time, apology, cash, courage—on the thing that keeps tapping your pocket.',
  ],
  [
    'Nightjar Hill',
    'nightjar-hill',
    'At dusk your thoughts circle like birds that hunt by sound. Night is not confusion; it is a different kind of clarity. Something you only hear when the day goes quiet is trying to land. Practically: protect one evening from screens and noise, and let the true worry or wish name itself without interruption.',
  ],
  [
    'The Borrowed Name',
    'borrowed-name',
    'You have been answering to a role that never quite fit. The name works in rooms, but it chafes in private. This card sees the moment you almost introduce yourself as who you actually are—and flinch. Practically: in one low-stakes setting this week, speak from the unborrowed self and note who stays.',
  ],
  [
    'Salt on the Threshold',
    'salt-threshold',
    'Protection and invitation can share a doorway. You have been either sealing everything out or letting everything in; neither is the craft you need. A pinch of salt says: some things may enter, and some must stay outside. Practically: write two lists—welcome and not welcome—then enforce one item from each for seven days.',
  ],
  [
    'The Green Door',
    'green-door',
    'An opening the color of new growth stands where you expected a wall. You almost walked past it because it looked too simple, too kind, too soon. The mind-read: you are ready enough. Practically: knock on the opportunity you keep dismissing as "not for someone like me," and take the next concrete action if it answers.',
  ],
  [
    'Weaver of Dust',
    'weaver-dust',
    'Even the neglected particles of your days can be spun into story. What you call mess may be raw fiber. This card honors the part of you that makes meaning from leftovers—and asks you to stop apologizing for the craft. Practically: gather three "useless" scraps of your week and turn them into one useful note, plan, or gift.',
  ],
  [
    'The Bent Nail',
    'bent-nail',
    'Something imperfect still holds the structure together. You keep wanting a straighter fix while the crooked piece does honest work. Do not discard what has already carried weight for you. Practically: repair rather than replace one strained relationship, habit, or tool—bend with it instead of demanding perfection.',
  ],
  [
    'Candle in the Croft',
    'candle-croft',
    'A small domestic light is enough for the room you are actually in. Grand visions can wait; tonight needs warmth you can reach without a ladder. You already know which corner of life has gone cold. Practically: restore one comfort ritual—meal, letter, bath, tidy shelf—and let it be sacred without being dramatic.',
  ],
  [
    'The Twin Shadows',
    'twin-shadows',
    'Two truths cast silhouettes that look like rivals until you stand between them. You are not failing by holding contradiction; you are becoming large enough for both. The reading sees the argument inside you and blesses the both/and. Practically: stop forcing a false choice today—schedule time for each side as if both were guests.',
  ],
  [
    'Hearthstone Pact',
    'hearthstone-pact',
    'An old agreement with yourself about home, safety, or belonging is due for renewal. You may have kept the letter of it while the spirit cooled. This card asks whether the pact still loves you back. Practically: renegotiate one domestic or emotional commitment out loud with the people (or self) it binds.',
  ],
  [
    'The Unopened Letter',
    'unopened-letter',
    'News exists that you have not let yourself read. Avoidance has a scent; you know it. The letter is not necessarily doom—it is simply unfinished knowing, and unfinished knowing drains you. Practically: open the inbox, the envelope, the conversation, or the test result you have postponed, then take one breath and one next step.',
  ],
  [
    'Bramble Crown',
    'bramble-crown',
    'Authority grown from struggle sits unevenly on your head. You earned something thorny: respect mixed with cost. Wear it without pretending it does not prick—and without letting the pricks define you. Practically: claim one hard-won boundary or title publicly, then soft-care the places the claiming scrapes.',
  ],
  [
    'The Tide Clock',
    'tide-clock',
    'Your timing is lunar, tidal, cyclic—not broken. You keep measuring yourself against clocks that ignore your weather. Something important is approaching on its own schedule; rushing will only strand you. Practically: align one task with your actual energy peak this week, and move one non-urgent demand to the ebb.',
  ],
  [
    'Owl Without Sound',
    'owl-without-sound',
    'Wisdom is hunting silently in you. You do not need to announce insight to make it real. The quiet knowing you almost dismissed as "just a feeling" is the most accurate instrument you own right now. Practically: act on one intuition before you build a committee of second guesses around it.',
  ],
  [
    'The Scarred Map',
    'scarred-map',
    'Old routes and old wounds mark the same paper. You can still navigate by them if you stop mistaking scars for forbidden zones. The map is usable; the shame is optional. Practically: revisit one "failed" path for raw data—what it taught—then draw a revised route with that ink.',
  ],
  [
    'Milkweed Road',
    'milkweed-road',
    'A soft, stubborn plant lines the way you are meant to travel. Nourishment for what is transforming in you grows along an ordinary roadside. Do not wait for a highway of certainty. Practically: support one fragile becoming (yours or another\'s) with daily, unglamorous care for the next five days.',
  ],
  [
    'The Forgotten Toast',
    'forgotten-toast',
    'A blessing you meant to speak was left in the glass. Celebration unfinished becomes a quiet debt. Someone—possibly you—still waits to be named with gratitude. Practically: offer the overdue toast in a message, a meal, or a private ritual before the week ends.',
  ],
  [
    'Ironwood Seed',
    'ironwood-seed',
    'What you plant now will be hard to cut down later. That is the gift and the caution. Choose the seed as if future-you must live in its shade. Practically: start or refuse one commitment with a ten-year glance: will this still deserve water?',
  ],
  [
    'The Soft Alarm',
    'soft-alarm',
    'A gentle warning has been chiming under louder noises. You keep turning toward crises while the real alert is quieter: a body signal, a repeated coincidence, a friend\'s careful tone. Hear it. Practically: name the soft alarm in one sentence and book the appointment, rest, or repair it requests.',
  ],
  [
    'Pebble in the Boot',
    'pebble-boot',
    'A small irritation is stealing miles from your journey. You have normalized the limp. Removing it will feel almost embarrassingly simple—and that is why you delayed. Practically: fix the tiny friction (file, boundary, sock, setting, unpaid five dollars) within twenty-four hours.',
  ],
  [
    'The Mirror Bowl',
    'mirror-bowl',
    'Reflection waits in a shallow vessel you keep walking past. Looking will not drown you; refusing to look already has. What you see may be kinder than the story you rehearse. Practically: spend ten honest minutes with your face, journal, or a trusted witness—no fixing, only seeing.',
  ],
  [
    'Crows at Noon',
    'crows-noon',
    'Omens do not only arrive at midnight. Broad daylight is delivering a message you keep treating as coincidence. The gathering is about attention, not doom. Practically: list three "random" repeats from this month and ask what single theme they share—then honor that theme once.',
  ],
  [
    'The Last Apple',
    'last-apple',
    'Something final and sweet remains on the branch. Ending and nourishment arrive together. You may be clinging to the tree or refusing the fruit from fear that after this there is nothing. There is something—but first, receive what is offered. Practically: accept or give the last good thing in a cycle without bargaining for infinity.',
  ],
  [
    'Thistle Bargain',
    'thistle-bargain',
    'A deal with prickles is on the table. Beauty and defense grow from the same stem. You can take what you need without pretending the cost is zero. Practically: negotiate one agreement where you name the thorn up front—and still choose the bloom if it is worth it.',
  ],
  [
    'The Unlit Stair',
    'unlit-stair',
    'You know the next level exists; you simply have not brought a light. Fear of the dark is less honest than fear of what climbing will ask of your legs. The stair is solid. Practically: illuminate one step only—research, call, application, apology—and climb that single tread today.',
  ],
  [
    'Rain on Tin',
    'rain-on-tin',
    'A familiar sound returns: weather on a roof that once meant home. Memory is offering shelter, not a trap. Let the rhythm soothe the part of you that thinks you must invent every comfort from scratch. Practically: restore one sensory kindness from an earlier season of your life without irony.',
  ],
  [
    'The Pocket Knife',
    'pocket-knife',
    'A modest tool in your possession can cut the rope you keep calling fate. You do not need a forge; you need willingness to use what fits in your hand. The mind-read: you already own the means. Practically: apply the simplest available tool to the knot you have been dramatizing.',
  ],
  [
    'Harvest Moon Debt',
    'harvest-moon-debt',
    'Abundance arrived and you forgot who helped you sow. Gratitude overdue becomes a low gravity that pulls joy down. This is not guilt theater—it is bookkeeping of the heart. Practically: repay one kindness with specificity: name what they did and what it changed.',
  ],
  [
    'The Closed Circle',
    'closed-circle',
    'A group, habit, or identity has sealed. Belonging and exclusion share the same curve. You feel the press of the rim—either longing in or longing out. Practically: decide consciously: renew membership with clear terms, or step outside without slamming—and tell one person the choice.',
  ],
  [
    'Willow Spill',
    'willow-spill',
    'Soft strength is leaking where you bend too far for too long. Flexibility became self-erasure. The tree still stands; the water needs a new course. Practically: say one graceful no that protects your root system, and offer an alternative that is still kind.',
  ],
  [
    'The Stubborn Latch',
    'stubborn-latch',
    'A door resists because something on the other side is not ready—or you are not. Forcing it will break the frame. Patience here is not passivity; it is craft. Practically: oil the latch (prepare, learn, wait one deliberate interval) instead of kicking; set a date to try again.',
  ],
  [
    'Ember in Wool',
    'ember-wool',
    'Heat hides in soft wrapping. Passion or anger or love has been muffled so carefully you almost believed it gone. It is not gone. Handle with respect: uncover enough to warm, not enough to scorch. Practically: express the banked feeling in a contained form—letter, walk, art, honest talk—before it chars the cloth.',
  ],
  [
    'The Distant Choir',
    'distant-choir',
    'Other voices are singing a harmony you almost remember belonging to. Loneliness may be a temporary deafness, not a verdict. Lean toward the music that makes your chest ache in the right way. Practically: join one communal moment this week—class, service, table, call—and stay through the awkward beginning.',
  ],
  [
    'Foxglove Warning',
    'foxglove-warning',
    'Beauty with a known poison stands in your garden. You are sophisticated enough to admire and still refuse to swallow. Charm is not consent. Practically: identify the attractive risk you are rationalizing and put a physical or calendar barrier between you and the dose.',
  ],
  [
    'The Empty Chair',
    'empty-chair',
    'Absence has a seat at your table. Ignoring it makes the meal strange; acknowledging it can make the meal sacred. Someone or something missing is shaping your choices more than you admit. Practically: speak the missing name once with care, then ask what living choice honors that empty place today.',
  ],
  [
    'Knotted Twine',
    'knotted-twine',
    'Obligations have tangled until you cannot tell which string is yours. Pulling harder tightens the mess. The card sees your fatigue and your loyalty in the same breath. Practically: untie one knot only—clarify one commitment in writing—and leave the rest of the ball for tomorrow.',
  ],
  [
    'The Pale Rider',
    'pale-rider',
    'Change approaches with a quiet face. Not catastrophe—passage. You feel the hoofbeats in your stomach and call it dread; it may be readiness wearing a pale coat. Practically: pack lightly for the transition you sense: finish one loose end, discard one obsolete armor.',
  ],
  [
    'Cistern Echo',
    'cistern-echo',
    'Stored waters remember every voice that ever spoke into them. Old words still ripple when you lean over your own depths. Some echoes need blessing; some need a new sentence spoken louder. Practically: replace one inherited refrain ("I always…") with a truer line and repeat it when the cistern answers back.',
  ],
  [
    'The Worn Compass',
    'worn-compass',
    'Your direction-finder is scratched but still true. You keep buying new advice while the old needle trembles toward north. Trust the instrument that has survived your storms. Practically: ask your body or your oldest values which way to go on one live decision—and follow that reading for forty-eight hours.',
  ],
  [
    'Beehive Silence',
    'beehive-silence',
    'A busy system has gone oddly quiet. Production paused; something is being reorganized in the dark of the comb. Do not panic at the hush. Practically: protect a fallow interval for your creative or work life—no new swarms—until the next natural hum returns.',
  ],
  [
    'The Second Chance',
    'second-chance',
    'A door you thought sealed has cracked for mercy or for work. Pride wants to refuse; wisdom wants to enter differently this time. You will not be the same guest. Practically: accept the reopening with one changed behavior named in advance, so history does not simply rhyme.',
  ],
  [
    'Muddy Bootprint',
    'muddy-bootprint',
    'Evidence of your passage is messy and undeniable. You were here; you affected the ground. Cleanliness can wait—ownership cannot. Practically: claim one impact you left (good or clumsy) and do the adult follow-through it requires.',
  ],
  [
    'The Ink Spill',
    'ink-spill',
    'A mistake has already marked the page. The art now is what you make with the blot. Perfectionism wants a new sheet; craft wants a bird, a map, a storm drawn from the accident. Practically: salvage today\'s spill into something shareable or instructive within the hour.',
  ],
  [
    'Graveyard Gate',
    'graveyard-gate',
    'You stand at a respectful threshold with the past. Entering is for honor and release, not for building a house among headstones. Something finished still asks a visit. Practically: perform one rite of goodbye or remembrance, then walk back through the gate into the living day.',
  ],
  [
    'The Honest Lie',
    'honest-lie',
    'A story you tell to survive has outlived its mercy. It once protected you; now it blocks air. The card is not shaming you—it is offering oxygen. Practically: retire one self-protective fiction with one trusted person or journal page, and breathe the sharper truth.',
  ],
  [
    'Spindle of Smoke',
    'spindle-smoke',
    'Thoughts twist upward and vanish when you try to hold them. Meditation is not failing; smoke is teaching you about grip. Let meaning form and dissolve without chaining it. Practically: sit ten minutes with no goal but noticing, then write only one sentence that remains.',
  ],
  [
    'The Red Ribbon',
    'red-ribbon',
    'A bright marker ties you to a promise, a person, or a path. You have been pretending the ribbon is decoration; it is a bond. Tend it or untie it—do not leave it fraying in denial. Practically: strengthen or release one visible commitment this week with matching action.',
  ],
  [
    'Larkspur Debt',
    'larkspur-debt',
    'Beauty you received on credit is due. Inspiration borrowed from others wants either citation, payment, or original work in return. Your conscience already knows the ledger. Practically: credit, compensate, or create—settle the creative or emotional IOU that nags at the edge of sleep.',
  ],
  [
    'The Hidden Stair',
    'hidden-stair',
    'A private ascent exists behind the bookcase of your ordinary life. Only you can see the first step, which is why you doubt it. The doubt is the door\'s lock; curiosity is the key. Practically: spend one hour on the hidden interest you never put on the calendar—no justification required.',
  ],
  [
    'Bone Button',
    'bone-button',
    'A small relic of endurance still fastens your coat. Ancestry, scar, or hard-earned habit keeps you closed against the wind. Ask whether the button still serves the weather you are in. Practically: keep or replace one protective habit after an honest climate check of your current life.',
  ],
  [
    'The Waiting Pot',
    'waiting-pot',
    'Something is simmering that cannot be rushed without scorching. You keep lifting the lid. Steam needs time to become food. Practically: leave the project, feeling, or negotiation covered for a set interval; use the wait to prep the table, not poke the stew.',
  ],
  [
    'Fern Script',
    'fern-script',
    'A green language writes itself in shade. Your growth prefers indirect light—privacy, patience, understory. Stop demanding a desert bloom of yourself. Practically: move one tender effort into better conditions (quieter hour, kinder peer, slower pace) and water it there.',
  ],
  [
    'The Lost Glove',
    'lost-glove',
    'A companion piece is missing; the remaining one reminds you of partnership unfinished. You can search, replace, or go bare-handed with awareness. Nostalgia alone will not warm fingers. Practically: choose one: seek the match, buy a new pair, or consciously adapt—and stop half-wearing the past.',
  ],
  [
    'Chimney Whisper',
    'chimney-whisper',
    'Old smoke still talks in the flue. Family stories and house memories rise when the wind hits a certain way. Listen for which whispers are lore and which are leaks. Practically: keep one ancestral gift and discard one ancestral burden—name both so they stop swapping costumes.',
  ],
  [
    'The Open Window',
    'open-window',
    'Air and interruption enter together. You opened something and now fear the draft. Freshness requires a little disorder. Practically: leave one window of your life open (invitation, inbox hour, vulnerability) and set a gentle screen for what must stay out.',
  ],
  [
    'Barley Dream',
    'barley-dream',
    'A humble crop of hope is dreaming in the field. Not fantasy—agriculture. Your wish has roots if you stop treating it like a lottery ticket. Practically: translate one dream into a planting schedule: first soil task this week, first shoot check next.',
  ],
  [
    'The Crossroads Dog',
    'crossroads-dog',
    'A loyal instinct sits where paths split, tail uncertain, nose true. Your body already leans down one road. The mind is still drawing maps. Practically: take the walk your gut indicates for thirty minutes; decide only after the dog has stopped pacing.',
  ],
  [
    'Silver Thimble',
    'silver-thimble',
    'Small protection for fine work. You are in a season of careful stitching, not sweeping gestures. Guard the fingertip that does the delicate labor. Practically: reduce scope on one project so craftsmanship can return; ship a smaller perfectable piece.',
  ],
  [
    'The Unsaid Vow',
    'unsaid-vow',
    'A promise lives in your chest without witnesses. It still binds you. Speaking it would make it shareable; silence makes it a private tyranny. Practically: voice the vow to yourself cleanly, then either enact a first proof or release yourself with ceremony.',
  ],
  [
    'Driftwood Heart',
    'driftwood-heart',
    'Your heart has traveled rough water and come ashore changed—lighter in places, denser in others, beautiful without trying. Do not sand yourself back to the old tree. Practically: display one "imperfect" truth about your story this week instead of polishing it for company.',
  ],
  [
    'The Kind Stranger',
    'kind-stranger',
    'Help arrives without a shared history. Let it. Pride wants a narrative of self-rescue that costs you unnecessary lonely miles. Grace often wears an unfamiliar face. Practically: accept one offer you would usually refuse, and say thank you without a dissertation.',
  ],
  [
    'Moss Alphabet',
    'moss-alphabet',
    'A new literacy grows slowly on old stone: patience, softness, reading weather. You are learning letters that schools never graded. Trust the green primer. Practically: practice one "useless" sensitivity daily—sky, plants, tone of voice—until it becomes fluent useful.',
  ],
  [
    'The Broken Fence',
    'broken-fence',
    'A boundary failed and the sheep are already in the wrong field. Repair is still possible; blame is optional. The gap tells you where your design was thin. Practically: mend one fence with clearer posts (rules, times, locks) and apologize where trampling happened.',
  ],
  [
    'Starling Market',
    'starling-market',
    'Voices flock and glitter; commerce of ideas turns noisy. Somewhere in the murmur is the bargain meant for you. Do not buy every shiny call. Practically: enter one social or info marketplace with a shopping list of one, purchase it, and leave before mimicry begins.',
  ],
  [
    'The Old Promise',
    'old-promise',
    'A vow from a former self still stands in the rain. Honor it by updating it, not by freezing yourself in amber. Continuity can include revision. Practically: rewrite the old promise in present tense with current capacity, then keep the new wording for thirty days.',
  ],
  [
    'Cider Press',
    'cider-press',
    'Pressure is turning ripe things into something shareable. The squeeze is uncomfortable and purposeful. You are not being crushed; you are being clarified. Practically: lean into one productive pressure (deadline, edit, workout) while releasing one cruel pressure that yields no juice.',
  ],
  [
    'The Quiet Rebellion',
    'quiet-rebellion',
    'Resistance without spectacle is ripening in you. You will not burn the village; you will simply stop feeding the machine that starves you. Soft no\'s can redraw a kingdom. Practically: withdraw one unit of compliance from a pattern that harms you, and replace it with a private yes to yourself.',
  ],
  [
    'Lantern Moth',
    'lantern-moth',
    'You are drawn to a light that could warm or consume. Attraction is information, not destiny. Name the flame before you fly closer. Practically: approach the desired light with one safety rule fixed in advance—and keep your feet free to leave.',
  ],
]

if (cards.length !== 78) {
  throw new Error(`Expected 78 cards, got ${cards.length}`)
}

const out = `export type OracleCard = {
  id: string
  name: string
  /** Key used for procedural face art variation */
  faceKey: string
  interpretation: string
}

/**
 * Editable oracle deck — rewrite names and interpretations freely.
 * Scene code reads only these fields.
 */
export const ORACLE_CARDS: OracleCard[] = [
${cards
  .map(
    ([name, faceKey, interpretation], i) => `  {
    id: '${String(i + 1).padStart(2, '0')}',
    name: ${JSON.stringify(name)},
    faceKey: ${JSON.stringify(faceKey)},
    interpretation: ${JSON.stringify(interpretation)},
  }`,
  )
  .join(',\n')}
]

export function shuffleDeck<T>(items: T[], rng = Math.random): T[] {
  const next = [...items]
  for (let i = next.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1))
    ;[next[i], next[j]] = [next[j], next[i]]
  }
  return next
}
`

await Bun.write(new URL('../src/data/cards.ts', import.meta.url), out)
console.log(`Wrote ${cards.length} cards`)
