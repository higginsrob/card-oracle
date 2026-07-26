export type OracleCard = {
  id: string
  name: string
  /** Key used for procedural face art variation */
  faceKey: string
  interpretation: string
}

/**
 * Editable oracle deck — rewrite names and interpretations freely.
 * Scene code reads only these fields.
 *
 * Voice: The Tick — delightfully absurd, wildly enthusiastic,
 * unfailingly optimistic parody of classic comic-book heroism.
 */
export const ORACLE_CARDS: OracleCard[] = [
  {
    id: '01',
    name: "The Tiny Lamp of Destiny",
    faceKey: "hollow-lantern",
    interpretation: "SPOON! Something inside you already knows which way to charge—even when the sidewalk of Fate is playing coy! That little glow you keep cupped against the draft of Doubt? That is not a bug-light, friend—that is a HERO LAMP! Trust it! Not because it maps the whole crusade, but because it proves you are STILL MARCHING. Practically: pick one next step that needs no applause, and take it before the day drafts you into ten side-quests.",
  },
  {
    id: '02',
    name: "The Soft-Shoe Trail of Justice",
    faceKey: "mossbound-path",
    interpretation: "You have been tip-toeing through life like a ninja who forgot the ninja part and kept only the careful! Soft green stuff has grown over the old bootprints—not to erase your LEGEND, but to ask: does haste still serve the Cause? There is wisdom in slowing until your feet remember WHY they chose this glorious direction! Practically: fire one urgency that is not truly yours, and watch the remaining work stand up and salute.",
  },
  {
    id: '03',
    name: "The Echo Well of Truthiness",
    faceKey: "listening-well",
    interpretation: "Deep in your chest-cavity of Courage, a well has been waiting for someone—YOU—to lean over and yell HELLO into the mystery! What comes back may not be the answer you ordered from the Catalog of Convenience… but it is HONEST. Your mind has already spoken! Your job is to stop arm-wrestling the first true sentence. Practically: write the words you keep swallowing, then raise one heroic boundary that protects them like a blue-armor force field!",
  },
  {
    id: '04',
    name: "The Glowing Thread of Not-Done-Yet",
    faceKey: "cinder-thread",
    interpretation: "A thin, sparkly filament still connects you to the thing you thought went KERBLOOEY! Do not confuse ash with THE END, citizen—some fires leave a breadcrumb of destiny you can follow all the way home! The mind-read is simple and LOUD: you are not finished with this, and pretending otherwise costs more than finishing! Practically: send the short message, close the loop, or name the ending aloud—choose COMPLETION over lingering smoke-signals!",
  },
  {
    id: '05',
    name: "The Prickly Portal of Becoming",
    faceKey: "thorn-gate",
    interpretation: "A doorway is bristling because walking through it will change your SHAPE—and shape-changing is a CLASSIC SUPERPOWER! Pain at the threshold is not a STOP sign; it is proof the crossing MATTERS! You already know which gate you have been circling like a very determined moth with a gym membership. Practically: schedule the hard conversation or decision within three days, and prepare only what kindness requires—not a Fortress of Solitude with guest towels!",
  },
  {
    id: '06',
    name: "The Secret River Beneath Everything",
    faceKey: "river-under-stone",
    interpretation: "Under the hard sidewalk of your To-Do List, FEELING still whooshes! You may look composed while something vital seeks a crack to breathe through—like justice seeking a window! This card sees the underground current you hide so you can keep functioning… and asks: is functioning still the same as LIVING? Practically: give that secret river twenty uninterrupted minutes today—walk, cry, draft, or pray—NO PERFORMANCE REVIEW!",
  },
  {
    id: '07',
    name: "The Night Loom of Inevitable Pattern",
    faceKey: "quiet-loom",
    interpretation: "PATTERN is forming even while you sleep! Threads you thought were random spaghetti are being woven into a cape you will only recognize later—and what a CAPE it will be! Trust the slow weave! Your impatience is interrupting a craft that already knows its design! Practically: keep one small daily practice for a week without measuring results—consistency is the shuttle of DESTINY!",
  },
  {
    id: '08',
    name: "The Phoenix Feather of Almost",
    faceKey: "ashen-feather",
    interpretation: "Something light and a little singed STILL WANTS TO LIFT! Grief and hope are sharing the same wing—like sidekicks who argue but always save the city together! You do not have to choose which is more real; you only have to stop pretending the ash means you can no longer FLY! Practically: do one gentle thing that would have pleased the part of you that feels gone—then notice you are STILL HERE to do it. Destiny!",
  },
  {
    id: '09',
    name: "The Dirt Key of Anchorage",
    faceKey: "root-key",
    interpretation: "The unlocking is UNDERGROUND, friend! What opens your next chapter is not a new password of Personality—it is a return to what already anchors you like a very loyal boulder! You have been scanning the sky for a key buried in soil you know by SMELL! Practically: reconnect with one grounding habit, person, or place you abandoned when life got clever—and stay long enough to feel the latch go CLICK!",
  },
  {
    id: '10',
    name: "The Foggy Orchard of Almost-Ripe",
    faceKey: "fogbell-orchard",
    interpretation: "Fruit is ripening where you cannot yet see the trees—which is EXCITING, not unfair! The bell in the mist is not warning you away; it is marking that you are CLOSE, like a sidekick yelling YOUR LEFT! Your mind keeps demanding certainty before sweetness—this card DECLINES that bargain with cheerful vigor! Practically: tend what is already planted (a project, a bond, a skill) without demanding a harvest speech from it today!",
  },
  {
    id: '11',
    name: "The Humble Coin of Fair Trade",
    faceKey: "copper-coin",
    interpretation: "A small exchange is waiting in your palm—not Fortune, not Fate, just a FAIR TRADE of attention for meaning! You have been saving yourself for a larger payment while a humble coin could buy PASSAGE into the next adventure! Practically: spend a modest resource—time, apology, cash, courage—on the thing that keeps tapping your pocket like a tiny, insistent sidekick!",
  },
  {
    id: '12',
    name: "The Dusk Birds of Secret Clarity",
    faceKey: "nightjar-hill",
    interpretation: "At dusk your thoughts circle like birds that hunt by SOUND—and night is not confusion; it is a DIFFERENT KIND OF CLARITY! Something you only hear when the day goes quiet is trying to land on your shoulder and whisper JUSTICE! Practically: protect one evening from screens and noise, and let the true worry or wish name itself without interruption. Listen! The darkness is friendly!",
  },
  {
    id: '13',
    name: "The Ill-Fitting Alias",
    faceKey: "borrowed-name",
    interpretation: "You have been answering to a role that never quite FIT—like a costume sized for a different hero! The name works in rooms, but it chafes in private! This card sees the moment you almost introduce yourself as who you ACTUALLY are… and flinch! Practically: in one low-stakes setting this week, speak from the unborrowed self and note who stays. The real you is a HEADLINE ACT!",
  },
  {
    id: '14',
    name: "The Salty Welcome Mat of Boundaries",
    faceKey: "salt-threshold",
    interpretation: "Protection and invitation can share a doorway—like a bouncer who also hugs! You have been either sealing EVERYTHING out or letting EVERYTHING in; neither is the craft of a true defender of the weak! A pinch of salt says: some things may enter, and some must stay OUTSIDE! Practically: write two lists—welcome and not welcome—then enforce one item from each for seven days. That is SUPERHERO BOOKKEEPING!",
  },
  {
    id: '15',
    name: "The Door the Color of Go",
    faceKey: "green-door",
    interpretation: "An opening the color of NEW GROWTH stands where you expected a wall! You almost walked past it because it looked too simple, too kind, too soon—classic hero-blindness! The mind-read: you are ready ENOUGH! Practically: knock on the opportunity you keep dismissing as \"not for someone like me,\" and take the next concrete action if it answers. KNOCK, citizen! Destiny has a doorbell!",
  },
  {
    id: '16',
    name: "The Dust-Spinner of Leftover Glory",
    faceKey: "weaver-dust",
    interpretation: "Even the neglected particles of your days can be spun into STORY! What you call mess may be raw fiber for a cape of meaning! This card honors the part of you that makes marvels from leftovers—and asks you to stop apologizing for the craft! Practically: gather three \"useless\" scraps of your week and turn them into one useful note, plan, or gift. Trash into TRIUMPH!",
  },
  {
    id: '17',
    name: "The Crooked Nail That Holds the World",
    faceKey: "bent-nail",
    interpretation: "Something imperfect still holds the structure together—like a sidekick with a limp who NEVER misses patrol! You keep wanting a straighter fix while the crooked piece does HONEST WORK! Do not discard what has already carried weight for you! Practically: repair rather than replace one strained relationship, habit, or tool—bend WITH it instead of demanding perfection. Crooked can be COURAGEOUS!",
  },
  {
    id: '18',
    name: "The Cozy Beacon of Enough",
    faceKey: "candle-croft",
    interpretation: "A small domestic light is enough for the room you are actually IN! Grand visions can wait; tonight needs warmth you can reach without a ladder or a helicopter! You already know which corner of life has gone cold! Practically: restore one comfort ritual—meal, letter, bath, tidy shelf—and let it be sacred without being dramatic. Even heroes need soup!",
  },
  {
    id: '19',
    name: "The Twin Silhouettes of Both!",
    faceKey: "twin-shadows",
    interpretation: "Two truths cast silhouettes that look like rivals until you stand BETWEEN them like a referee of DESTINY! You are not failing by holding contradiction; you are becoming LARGE ENOUGH for both! The reading sees the argument inside you and blesses the glorious BOTH/AND! Practically: stop forcing a false choice today—schedule time for each side as if both were honored guests at the Victory Banquet!",
  },
  {
    id: '20',
    name: "The Fireplace Treaty",
    faceKey: "hearthstone-pact",
    interpretation: "An old agreement with yourself about home, safety, or belonging is due for RENEWAL! You may have kept the letter of it while the spirit cooled like leftover pizza of the soul! This card asks whether the pact still loves you BACK! Practically: renegotiate one domestic or emotional commitment out loud with the people (or self) it binds. Speak it! Treaties need voices!",
  },
  {
    id: '21',
    name: "The Envelope of Unfinished Knowing",
    faceKey: "unopened-letter",
    interpretation: "News exists that you have not let yourself READ! Avoidance has a scent; you know it—like a villain's cologne! The letter is not necessarily doom; it is simply unfinished knowing, and unfinished knowing drains your POWER CELLS! Practically: open the inbox, the envelope, the conversation, or the test result you have postponed, then take one breath and one next step. OPEN IT! Courage loves mail!",
  },
  {
    id: '22',
    name: "The Thorny Tiara of Hard-Won Respect",
    faceKey: "bramble-crown",
    interpretation: "Authority grown from struggle sits unevenly on your head—like a crown that pinches but still SPARKLES! You earned something thorny: respect mixed with cost! Wear it without pretending it does not prick—and without letting the pricks define you! Practically: claim one hard-won boundary or title publicly, then soft-care the places the claiming scrapes. You earned this! Ow! And ALSO: hurrah!",
  },
  {
    id: '23',
    name: "The Moon-Tide Chronometer",
    faceKey: "tide-clock",
    interpretation: "Your timing is lunar, tidal, cyclic—NOT BROKEN! You keep measuring yourself against clocks that ignore your personal weather system! Something important is approaching on its own schedule; rushing will only strand you like a boat that jumped the gun! Practically: align one task with your actual energy peak this week, and move one non-urgent demand to the ebb. Ride the WAVE of you!",
  },
  {
    id: '24',
    name: "The Silent Owl of Gut Certainty",
    faceKey: "owl-without-sound",
    interpretation: "Wisdom is hunting SILENTLY in you! You do not need to announce insight to make it real—true knowing does not require a press conference! The quiet hunch you almost dismissed as \"just a feeling\" is the most accurate instrument you own right now! Practically: act on one intuition before you build a committee of second guesses around it. Trust the owl! The owl is on your TEAM!",
  },
  {
    id: '25',
    name: "The Battle-Map of Useful Scars",
    faceKey: "scarred-map",
    interpretation: "Old routes and old wounds mark the SAME PAPER—and that paper can still guide a crusade! You can navigate by your scars if you stop mistaking them for forbidden zones! The map is usable; the shame is OPTIONAL! Practically: revisit one \"failed\" path for raw data—what it taught—then draw a revised route with that ink. Failure is just reconnaissance with feelings!",
  },
  {
    id: '26',
    name: "The Weedy Highway of Becoming",
    faceKey: "milkweed-road",
    interpretation: "A soft, stubborn plant lines the way you are meant to travel! Nourishment for what is transforming in you grows along an ORDINARY roadside—no toll booth of destiny required! Do not wait for a highway of certainty! Practically: support one fragile becoming (yours or another's) with daily, unglamorous care for the next five days. Small care is SUPERCARE!",
  },
  {
    id: '27',
    name: "The Toast That Got Away",
    faceKey: "forgotten-toast",
    interpretation: "A blessing you meant to speak was left in the glass—like a victory speech that forgot to leave the locker room! Celebration unfinished becomes a quiet debt! Someone—possibly YOU—still waits to be named with gratitude! Practically: offer the overdue toast in a message, a meal, or a private ritual before the week ends. Raise the glass! Destiny is thirsty for THANKS!",
  },
  {
    id: '28',
    name: "The Iron Acorn of Tomorrow's Shade",
    faceKey: "ironwood-seed",
    interpretation: "What you plant now will be hard to cut down later—that is the GIFT and the caution! Choose the seed as if future-you must live in its shade and maybe build a treehouse of JUSTICE there! Practically: start or refuse one commitment with a ten-year glance: will this still deserve water? Plant wisely! Forests begin with tiny, optimistic NUTS!",
  },
  {
    id: '29',
    name: "The Whisper-Siren of the Body",
    faceKey: "soft-alarm",
    interpretation: "A gentle warning has been chiming under louder noises! You keep turning toward crises while the real alert is quieter: a body signal, a repeated coincidence, a friend's careful tone! HEAR IT! Practically: name the soft alarm in one sentence and book the appointment, rest, or repair it requests. Soft alarms save cities too!",
  },
  {
    id: '30',
    name: "The Boot-Pebble of Stolen Miles",
    faceKey: "pebble-boot",
    interpretation: "A small irritation is stealing miles from your journey! You have normalized the limp like a hero who insists the cape is \"supposed to choke a little\"! Removing it will feel almost embarrassingly simple—and THAT is why you delayed! Practically: fix the tiny friction (file, boundary, sock, setting, unpaid five dollars) within twenty-four hours. Out, pebble! Justice demands COMFORTABLE FEET!",
  },
  {
    id: '31',
    name: "The Shallow Pool of Facing Yourself",
    faceKey: "mirror-bowl",
    interpretation: "Reflection waits in a shallow vessel you keep walking past! Looking will not drown you; refusing to look already has! What you see may be KINDER than the story you rehearse in the Hall of Doom between your ears! Practically: spend ten honest minutes with your face, journal, or a trusted witness—no fixing, only seeing. Behold! You are still the hero of this comic!",
  },
  {
    id: '32',
    name: "The Noontime Murder of Crows (Friendly)",
    faceKey: "crows-noon",
    interpretation: "Omens do not only arrive at midnight! Broad daylight is delivering a message you keep treating as coincidence—classic daylight stealth! The gathering is about ATTENTION, not doom! Practically: list three \"random\" repeats from this month and ask what single theme they share—then honor that theme once. The crows are cheering you on! Loudly! With opinions!",
  },
  {
    id: '33',
    name: "The Final Fruit of Sweet Endings",
    faceKey: "last-apple",
    interpretation: "Something final and sweet remains on the branch! Ending and nourishment arrive TOGETHER—like a boss fight that also serves dessert! You may be clinging to the tree or refusing the fruit from fear that after this there is nothing. There IS something—but first, receive what is offered! Practically: accept or give the last good thing in a cycle without bargaining for infinity. Bite! Celebrate! Then walk on!",
  },
  {
    id: '34',
    name: "The Prickly Deal of Worth-It",
    faceKey: "thistle-bargain",
    interpretation: "A deal with prickles is on the table! Beauty and defense grow from the SAME STEM—like a rose that went to self-defense class! You can take what you need without pretending the cost is zero! Practically: negotiate one agreement where you name the thorn up front—and still choose the bloom if it is worth it. Honest thorns make HONEST heroes!",
  },
  {
    id: '35',
    name: "The Dark Staircase of One-Step Bravery",
    faceKey: "unlit-stair",
    interpretation: "You know the next level exists; you simply have not brought a light! Fear of the dark is less honest than fear of what climbing will ask of your LEGS! The stair is SOLID! Practically: illuminate one step only—research, call, application, apology—and climb that single tread today. One step! Then another! That is how towers of JUSTICE get climbed!",
  },
  {
    id: '36',
    name: "The Tin-Roof Lullaby of Home",
    faceKey: "rain-on-tin",
    interpretation: "A familiar sound returns: weather on a roof that once meant HOME! Memory is offering shelter, not a trap! Let the rhythm soothe the part of you that thinks you must invent every comfort from scratch like a lonely inventor in a storm! Practically: restore one sensory kindness from an earlier season of your life without irony. Remember! Softness is a POWER MOVE!",
  },
  {
    id: '37',
    name: "The Pocket Blade of Enough Already",
    faceKey: "pocket-knife",
    interpretation: "A modest tool in your possession can cut the rope you keep calling FATE! You do not need a forge; you need willingness to use what fits in your hand! The mind-read: you ALREADY OWN THE MEANS! Practically: apply the simplest available tool to the knot you have been dramatizing. Snip! Destiny often fits in a POCKET!",
  },
  {
    id: '38',
    name: "The Harvest Moon IOU",
    faceKey: "harvest-moon-debt",
    interpretation: "Abundance arrived and you forgot who helped you sow! Gratitude overdue becomes a low gravity that pulls joy down—like sadness with a calculator! This is not guilt theater; it is bookkeeping of the HEART! Practically: repay one kindness with specificity: name what they did and what it changed. Thank them! Loudly! Possibly with snacks!",
  },
  {
    id: '39',
    name: "The Sealed Ring of In-or-Out",
    faceKey: "closed-circle",
    interpretation: "A group, habit, or identity has SEALED! Belonging and exclusion share the same curve—like a hula hoop of social destiny! You feel the press of the rim—either longing IN or longing OUT! Practically: decide consciously: renew membership with clear terms, or step outside without slamming—and tell one person the choice. Choose! Circles respect a clear YES or a clear GOODBYE!",
  },
  {
    id: '40',
    name: "The Over-Bend of the Willow Hero",
    faceKey: "willow-spill",
    interpretation: "Soft strength is leaking where you bend too far for too long! Flexibility became self-erasure—and that is NOT the flexible heroism we signed up for! The tree still stands; the water needs a new course! Practically: say one graceful no that protects your root system, and offer an alternative that is still kind. Bend, yes! Break? NEVER! Also: no is a COMPLETE SENTENCE of justice!",
  },
  {
    id: '41',
    name: "The Door That Needs Oil, Not Kicks",
    faceKey: "stubborn-latch",
    interpretation: "A door resists because something on the other side is not ready—or YOU are not! Forcing it will break the frame! Patience here is not passivity; it is CRAFT! Practically: oil the latch (prepare, learn, wait one deliberate interval) instead of kicking; set a date to try again. Heroes oil hinges! Kicking is for villains and frustrated furniture!",
  },
  {
    id: '42',
    name: "The Sweater Ember of Banked Feeling",
    faceKey: "ember-wool",
    interpretation: "Heat hides in soft wrapping! Passion or anger or love has been muffled so carefully you almost believed it GONE! It is not gone—it is a campfire wearing a sweater! Handle with respect: uncover enough to warm, not enough to scorch! Practically: express the banked feeling in a contained form—letter, walk, art, honest talk—before it chars the cloth. Feelings want OUT—politely!",
  },
  {
    id: '43',
    name: "The Faraway Chorus of Belonging",
    faceKey: "distant-choir",
    interpretation: "Other voices are singing a harmony you almost remember belonging to! Loneliness may be a temporary deafness, not a VERDICT! Lean toward the music that makes your chest ache in the RIGHT way! Practically: join one communal moment this week—class, service, table, call—and stay through the awkward beginning. Awkward is just courage wearing a funny hat!",
  },
  {
    id: '44',
    name: "The Pretty Poison of Nope",
    faceKey: "foxglove-warning",
    interpretation: "Beauty with a known poison stands in your garden! You are sophisticated enough to admire and still refuse to swallow—like a hero who compliments a villain's cape and THEN foils the plot! Charm is not consent! Practically: identify the attractive risk you are rationalizing and put a physical or calendar barrier between you and the dose. Look, don't lick! Wisdom!",
  },
  {
    id: '45',
    name: "The Chair of Sacred Absence",
    faceKey: "empty-chair",
    interpretation: "Absence has a seat at your table! Ignoring it makes the meal strange; acknowledging it can make the meal SACRED! Someone or something missing is shaping your choices more than you admit! Practically: speak the missing name once with care, then ask what living choice honors that empty place today. Name it! Love can sit with empty chairs!",
  },
  {
    id: '46',
    name: "The Tangled Twine of Too Many Yesses",
    faceKey: "knotted-twine",
    interpretation: "Obligations have tangled until you cannot tell which string is YOURS! Pulling harder tightens the mess—classic knot villainy! The card sees your fatigue and your loyalty in the same breath and says: BOTH are noble, but one knot at a time! Practically: untie one knot only—clarify one commitment in writing—and leave the rest of the ball for tomorrow. Tomorrow is also a hero!",
  },
  {
    id: '47',
    name: "The Pale Horse of Friendly Change",
    faceKey: "pale-rider",
    interpretation: "Change approaches with a quiet face! Not catastrophe—PASSAGE! You feel the hoofbeats in your stomach and call it dread; it may be readiness wearing a pale coat and asking for a sandwich! Practically: pack lightly for the transition you sense: finish one loose end, discard one obsolete armor. Change is coming! Greet it like a sidekick with great timing!",
  },
  {
    id: '48',
    name: "The Water-Tank of Old Voices",
    faceKey: "cistern-echo",
    interpretation: "Stored waters remember every voice that ever spoke into them! Old words still ripple when you lean over your own depths! Some echoes need blessing; some need a NEW SENTENCE spoken louder! Practically: replace one inherited refrain (\"I always…\") with a truer line and repeat it when the cistern answers back. Rewrite the echo! You own the microphone of YOU!",
  },
  {
    id: '49',
    name: "The Scratched Compass That Still Points",
    faceKey: "worn-compass",
    interpretation: "Your direction-finder is scratched but still TRUE! You keep buying new advice while the old needle trembles toward north like a loyal dog of NAVIGATION! Trust the instrument that has survived your storms! Practically: ask your body or your oldest values which way to go on one live decision—and follow that reading for forty-eight hours. North is NORTH! Even with dents!",
  },
  {
    id: '50',
    name: "The Hush of the Busy Hive",
    faceKey: "beehive-silence",
    interpretation: "A busy system has gone oddly quiet! Production paused; something is being reorganized in the dark of the comb—SECRET BEE ADMINISTRATION! Do not panic at the hush! Practically: protect a fallow interval for your creative or work life—no new swarms—until the next natural hum returns. Quiet is not failure! Quiet is BEES THINKING!",
  },
  {
    id: '51',
    name: "The Door That Softened for Round Two",
    faceKey: "second-chance",
    interpretation: "A door you thought sealed has cracked for mercy or for WORK! Pride wants to refuse; wisdom wants to enter DIFFERENTLY this time! You will not be the same guest—you will be a guest with EXPERIENCE POINTS! Practically: accept the reopening with one changed behavior named in advance, so history does not simply rhyme. Second chances are FIRST-CLASS tickets!",
  },
  {
    id: '52',
    name: "The Glorious Mud Evidence",
    faceKey: "muddy-bootprint",
    interpretation: "Evidence of your passage is messy and UNDENIABLE! You were here; you affected the ground! Cleanliness can wait—OWNERSHIP cannot! Practically: claim one impact you left (good or clumsy) and do the adult follow-through it requires. You made a mark! Marks are how heroes prove they SHOWED UP!",
  },
  {
    id: '53',
    name: "The Blot That Became Art",
    faceKey: "ink-spill",
    interpretation: "A mistake has already marked the page! The art now is what you make with the blot! Perfectionism wants a new sheet; craft wants a bird, a map, a storm drawn from the accident—ACCIDENTAL GENIUS! Practically: salvage today's spill into something shareable or instructive within the hour. Spill? No! PLOT TWIST!",
  },
  {
    id: '54',
    name: "The Respectful Gate of Goodbye",
    faceKey: "graveyard-gate",
    interpretation: "You stand at a respectful threshold with the past! Entering is for honor and release, not for building a house among headstones—heroes visit; they do not MOVE IN! Something finished still asks a visit. Practically: perform one rite of goodbye or remembrance, then walk back through the gate into the living day. Honor! Then LIVE! That is the two-step of courage!",
  },
  {
    id: '55',
    name: "The Survival Story Past Its Expiration",
    faceKey: "honest-lie",
    interpretation: "A story you tell to survive has outlived its mercy! It once protected you; now it blocks AIR! The card is not shaming you—it is offering OXYGEN! Practically: retire one self-protective fiction with one trusted person or journal page, and breathe the sharper truth. Truth may sting! Truth also lets you FLY!",
  },
  {
    id: '56',
    name: "The Smoke That Teaches Letting Go",
    faceKey: "spindle-smoke",
    interpretation: "Thoughts twist upward and vanish when you try to hold them! Meditation is not failing; smoke is teaching you about GRIP! Let meaning form and dissolve without chaining it—like justice that does not need handcuffs for clouds! Practically: sit ten minutes with no goal but noticing, then write only one sentence that remains. Soft mind! Big hero!",
  },
  {
    id: '57',
    name: "The Bright Bond You Keep Calling Decor",
    faceKey: "red-ribbon",
    interpretation: "A bright marker ties you to a promise, a person, or a path! You have been pretending the ribbon is decoration; it is a BOND! Tend it or untie it—do not leave it fraying in denial! Practically: strengthen or release one visible commitment this week with matching action. Ribbons want DECISIONS! Destiny is color-coded!",
  },
  {
    id: '58',
    name: "The Inspiration Tab That Came Due",
    faceKey: "larkspur-debt",
    interpretation: "Beauty you received on credit is DUE! Inspiration borrowed from others wants either citation, payment, or original work in return! Your conscience already knows the ledger—it has a tiny accountant cape! Practically: credit, compensate, or create—settle the creative or emotional IOU that nags at the edge of sleep. Pay the beauty bill! Then sleep the sleep of the JUST!",
  },
  {
    id: '59',
    name: "The Secret Staircase Behind Ordinary",
    faceKey: "hidden-stair",
    interpretation: "A private ascent exists behind the bookcase of your ordinary life! Only you can see the first step, which is why you doubt it! The doubt is the door's lock; CURIOSITY is the key! Practically: spend one hour on the hidden interest you never put on the calendar—no justification required. Climb the secret stair! Side-quests are STILL QUESTS!",
  },
  {
    id: '60',
    name: "The Ancestral Button of Weather Check",
    faceKey: "bone-button",
    interpretation: "A small relic of endurance still fastens your coat! Ancestry, scar, or hard-earned habit keeps you closed against the wind! Ask whether the button still serves the weather you are IN! Practically: keep or replace one protective habit after an honest climate check of your current life. Buttons are tools! Tools can be UPDATED! Destiny allows wardrobe changes!",
  },
  {
    id: '61',
    name: "The Simmering Pot of Don't Peek",
    faceKey: "waiting-pot",
    interpretation: "Something is simmering that cannot be rushed without scorching! You keep lifting the lid like a detective who cannot leave stew alone! Steam needs time to become FOOD! Practically: leave the project, feeling, or negotiation covered for a set interval; use the wait to prep the table, not poke the stew. Patience! Dinner of destiny is almost READY!",
  },
  {
    id: '62',
    name: "The Shade Alphabet of Slow Growth",
    faceKey: "fern-script",
    interpretation: "A green language writes itself in shade! Your growth prefers indirect light—privacy, patience, understory—not a desert spotlight audition! Stop demanding a noon bloom of yourself! Practically: move one tender effort into better conditions (quieter hour, kinder peer, slower pace) and water it there. Grow in the shade! Shade is a FRIEND of justice!",
  },
  {
    id: '63',
    name: "The Lonely Glove of Unfinished Pair",
    faceKey: "lost-glove",
    interpretation: "A companion piece is missing; the remaining one reminds you of partnership unfinished! You can search, replace, or go bare-handed with AWARENESS! Nostalgia alone will not warm fingers! Practically: choose one: seek the match, buy a new pair, or consciously adapt—and stop half-wearing the past. Decide! Hands deserve a PLAN!",
  },
  {
    id: '64',
    name: "The Flue That Remembers Family",
    faceKey: "chimney-whisper",
    interpretation: "Old smoke still talks in the flue! Family stories and house memories rise when the wind hits a certain way! Listen for which whispers are lore and which are LEAKS! Practically: keep one ancestral gift and discard one ancestral burden—name both so they stop swapping costumes! Inherit the good cape! Leave the itchy one in the attic!",
  },
  {
    id: '65',
    name: "The Draft of Fresh Trouble and Air",
    faceKey: "open-window",
    interpretation: "Air and interruption enter TOGETHER! You opened something and now fear the draft! Freshness requires a little disorder—like a parade that knocks over one flowerpot but lifts EVERY heart! Practically: leave one window of your life open (invitation, inbox hour, vulnerability) and set a gentle screen for what must stay out. Breathe! Drafts mean the world is INVITED!",
  },
  {
    id: '66',
    name: "The Humble Crop of Real Hope",
    faceKey: "barley-dream",
    interpretation: "A humble crop of hope is dreaming in the field! Not fantasy—AGRICULTURE! Your wish has roots if you stop treating it like a lottery ticket! Practically: translate one dream into a planting schedule: first soil task this week, first shoot check next. Hope farms! Destiny grows best when WATERED!",
  },
  {
    id: '67',
    name: "The Crossroads Hound of Gut Direction",
    faceKey: "crossroads-dog",
    interpretation: "A loyal instinct sits where paths split, tail uncertain, nose TRUE! Your body already leans down one road! The mind is still drawing maps like a committee of cartographers who never go outside! Practically: take the walk your gut indicates for thirty minutes; decide only after the dog has stopped pacing. Follow the dog! The dog knows JUSTICE!",
  },
  {
    id: '68',
    name: "The Tiny Shield of Fine Work",
    faceKey: "silver-thimble",
    interpretation: "Small protection for fine work! You are in a season of careful stitching, not sweeping gestures—needlework of the SOUL! Guard the fingertip that does the delicate labor! Practically: reduce scope on one project so craftsmanship can return; ship a smaller perfectable piece. Tiny shield! Huge QUALITY! Destiny loves detail!",
  },
  {
    id: '69',
    name: "The Chest-Vow Without Witnesses",
    faceKey: "unsaid-vow",
    interpretation: "A promise lives in your chest without witnesses! It still binds you! Speaking it would make it shareable; silence makes it a private tyranny—like a boss fight nobody else can see! Practically: voice the vow to yourself cleanly, then either enact a first proof or release yourself with ceremony. Say it! Or free it! Silent vows need AIRTIME!",
  },
  {
    id: '70',
    name: "The Sea-Changed Heart of Beautiful Weathering",
    faceKey: "driftwood-heart",
    interpretation: "Your heart has traveled rough water and come ashore changed—lighter in places, denser in others, beautiful WITHOUT TRYING! Do not sand yourself back to the old tree! Practically: display one \"imperfect\" truth about your story this week instead of polishing it for company. Driftwood is ART! Scars are FEATURES! You are a masterpiece of SURVIVAL!",
  },
  {
    id: '71',
    name: "The Unexpected Ally of Yes-Please",
    faceKey: "kind-stranger",
    interpretation: "Help arrives without a shared history! LET IT! Pride wants a narrative of self-rescue that costs you unnecessary lonely miles! Grace often wears an unfamiliar face—and possibly a weird hat! Practically: accept one offer you would usually refuse, and say thank you without a dissertation. Accept help! Sidekicks can be STRANGERS!",
  },
  {
    id: '72',
    name: "The Soft Primer of New Literacy",
    faceKey: "moss-alphabet",
    interpretation: "A new literacy grows slowly on old stone: patience, softness, reading weather! You are learning letters that schools never graded—and they are EXCELLENT letters! Trust the green primer! Practically: practice one \"useless\" sensitivity daily—sky, plants, tone of voice—until it becomes fluent useful. Soft skills are SUPERPOWERS in disguise!",
  },
  {
    id: '73',
    name: "The Fence Gap of Fixable Oops",
    faceKey: "broken-fence",
    interpretation: "A boundary failed and the sheep are already in the wrong field! Repair is still possible; blame is OPTIONAL! The gap tells you where your design was thin—useful intelligence from the Department of Oops! Practically: mend one fence with clearer posts (rules, times, locks) and apologize where trampling happened. Mend! Apologize! Rebuild! Classic hero trilogy!",
  },
  {
    id: '74',
    name: "The Noisy Bazaar of One Purchase",
    faceKey: "starling-market",
    interpretation: "Voices flock and glitter; commerce of ideas turns NOISY! Somewhere in the murmur is the bargain meant for YOU! Do not buy every shiny call—that way lies cape clutter! Practically: enter one social or info marketplace with a shopping list of one, purchase it, and leave before mimicry begins. One treasure! Then EXIT! Focus is a SUPERPOWER!",
  },
  {
    id: '75',
    name: "The Rain-Soaked Vow of Revision",
    faceKey: "old-promise",
    interpretation: "A vow from a former self still stands in the rain! Honor it by UPDATING it, not by freezing yourself in amber! Continuity can include revision—like a comic reboot that keeps the heart! Practically: rewrite the old promise in present tense with current capacity, then keep the new wording for thirty days. Update the oath! Living heroes REVISE!",
  },
  {
    id: '76',
    name: "The Clarifying Squeeze of Purpose",
    faceKey: "cider-press",
    interpretation: "Pressure is turning ripe things into something SHAREABLE! The squeeze is uncomfortable and PURPOSEFUL! You are not being crushed; you are being clarified—like juice with a destiny! Practically: lean into one productive pressure (deadline, edit, workout) while releasing one cruel pressure that yields no juice. Good pressure! Bad pressure! Know the DIFFERENCE!",
  },
  {
    id: '77',
    name: "The Soft Coup of Quiet No",
    faceKey: "quiet-rebellion",
    interpretation: "Resistance without spectacle is ripening in you! You will not burn the village; you will simply stop feeding the machine that starves you! Soft no's can redraw a KINGDOM! Practically: withdraw one unit of compliance from a pattern that harms you, and replace it with a private yes to yourself. Quiet rebellion! Loud self-respect! Destiny whispers NO and means it KINDLY!",
  },
  {
    id: '78',
    name: "The Moth Who Asks About the Flame",
    faceKey: "lantern-moth",
    interpretation: "You are drawn to a light that could warm or consume! Attraction is INFORMATION, not destiny—unless you decide it is, in which case pack a parachute of WISDOM! Name the flame before you fly closer! Practically: approach the desired light with one safety rule fixed in advance—and keep your feet free to leave. Flutter wisely! Even moths can be HEROES!",
  },
]

export function shuffleDeck<T>(items: T[], rng = Math.random): T[] {
  const next = [...items]
  for (let i = next.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1))
    ;[next[i], next[j]] = [next[j], next[i]]
  }
  return next
}

/** How many face-down cards appear in the fan for the user to choose from. */
export const HAND_SIZE = 24

/**
 * Deal a random hand from the full 78-card deck.
 * The oracle outcome is always one of these dealt cards (drawn from all 78).
 */
export function dealHand(
  size = HAND_SIZE,
  source: OracleCard[] = ORACLE_CARDS,
  rng = Math.random,
): OracleCard[] {
  return shuffleDeck(source, rng).slice(0, Math.min(size, source.length))
}

/** Pick any card from the full deck, ignoring the current hand shuffle. */
export function pickRandomCard(
  source: OracleCard[] = ORACLE_CARDS,
  rng = Math.random,
  excludeId?: string,
): OracleCard {
  const pool =
    excludeId && source.length > 1
      ? source.filter((card) => card.id !== excludeId)
      : source
  return pool[Math.floor(rng() * pool.length)]!
}
