/* Deschamps et Cie: the writing. Every word and every number lives here; game.js holds no story text.

   THE NEED / GIVE LANGUAGE
   Tasks and event choices `need` tokens and `give` tokens.
     done:x        task x is finished (set by the engine when its last repeat is done)
     x             any plain token, e.g. 'rosa', 'glass', 'violets'
     hired:x       girl x was hired
     day:n         (need only) from day n onwards
     !token        (need only) not yet
     take:x        (give only) remove a token; take:done:x also resets the task's count
     fatigue+1 / fatigue-1, fr+10 / fr-10   (give only) change Anouk's tiredness or the purse

   TEXT
   A blank line starts a new paragraph. <em> for italics. Backtick strings, so quotes need no escaping.
   Art is optional everywhere: art/rooms/<room>-dirty.jpg and <room>-clean.jpg,
   art/portraits/<id>.jpg, art/scenes/<id>.jpg. Until a file exists, the game uses colour and a glyph.
*/
window.DC = (() => {
  const DC = {};

  DC.TITLE = 'Deschamps et Cie';
  DC.START_DATE = [1893, 3, 10];   // Monday 10 April 1893 (JS months count from 0)
  DC.OPEN_BY = 15;                 // day 15 = Monday 24 April: the opening announced in the window
  DC.START = { francs: 520, fatigue: 0 };
  DC.HANDS = { anouk: 6, rosa: 2, linen: 1 };   // hands per day; fatigue takes one each
  DC.FATIGUE_MAX = 4;
  // shown once, before anything else; the choice is kept on the device, apart from the save
  // shown once per device, before anything else: an 18+ check, then how much of the evenings the player wants to see
  DC.AGE = {
    kicker: `Before you begin`,
    title: `A Private Fitting`,
    text: `A story of a dressmaker's shop in Montmartre, 1893, and of what its owner does in the rooms upstairs after dark.

It is a story for adults. It deals with sex work and with power between women: restraint, discipline and care, always chosen.`,
    adult: `I'm 18 or older`,
    minor: `I'm under 18`,
    notYet: `Then this story isn't for you yet. It will keep.`,
    back: `Back`,
  };
  DC.HEAT = {
    kicker: `One more thing`,
    title: `How much do you want to see?`,
    text: `The evenings upstairs are the heart of this story. You choose how much of them you see. Sexy &amp; Spicy shows the full scenes; Sweet &amp; Sensual keeps the romance and closes the door.`,
    full: { label: `Sexy &amp; Spicy`, text: `Every evening as it happens: what each woman asks for, how Anouk reads her, what she gives, and the care afterwards. Suggestive, never explicit.` },
    fade: { label: `Sweet &amp; Sensual`, text: `Each woman arrives, and afterwards there is tea and a goodbye. What happens in between stays behind the door.` },
    note: `You can change this whenever you like, on Anouk's page.`,
    toggle: { full: `Evenings upstairs: Sexy &amp; Spicy`, fade: `Evenings upstairs: Sweet &amp; Sensual` },
    toast: { full: `Sexy & Spicy, from now on.`, fade: `Sweet & Sensual, from now on.` },
  };


  // ---------------------------------------------------------------- the intro: The Machines
  DC.INTRO = [
    { title: `The Machines`, art: 'factory', text: `The treadle had been running under Anouk's foot since she was small enough to need a crate to reach it.

Tonight it would run without her.` },
    { title: `The last two sous`, art: 'factory', text: `"Two sous for the broken needle," said the foreman.

"It was blunt when you gave it to me."

"Then two sous for the argument."

She paid. It was the last thing he would ever take from her.` },
    { title: `The tin`, art: 'tin', text: `In the attic room she rented by the hour, Anouk counted the tin one last time.

Every franc in it had been earned twice: once at the machines, and once after them, in the late hours that belonged to her and to the women who climbed her stair.

She was not ashamed of a single one.` },
    { title: `Rue des Trois-Frères`, art: 'street', text: `Three floors and a courtyard, below Montmartre. A cellar for a workroom, a front room for a shop, and two rooms above to sleep in.

The agent called it <em>full of possibility.</em> He meant that it was full.` },
    { title: `The keys`, art: 'keys', text: `Monday, the tenth of April, 1893.

The lease said <em>Mlle A. Deschamps</em> and nothing else. No husband, no father, no foreman.

Anouk unlocked her own door.` },
  ];

  // ---------------------------------------------------------------- the rooms
  // Listed top to bottom, as the building stands. `glyph` is the fallback until art exists.
  DC.ROOMS = [
    { id: 'chambre', name: `Upstairs`, floor: `Above the shop`, glyph: 'bed',
      dirty: `Two rooms under the roof. A narrow bed, a cold hearth, and dust thick enough to write in.

She will sleep here. For now, that is all she has time to do here.`,
      clean: `A narrow bed with good linen. A swept floor. Room, one day, for more.` },
    { id: 'boutique', name: `The front room`, floor: `Street level`, glyph: 'needle',
      dirty: `Soot on the windows, a rotten board by the door, and the last tenant's junk piled to the ceiling. The street can't see in. That may be a mercy.`,
      clean: `Clean glass, a counter, a mirror and a bell. It smells of coffee and starch, the way a shop should.` },
    { id: 'cour', name: `The courtyard`, floor: `Behind the shop`, glyph: 'brick',
      dirty: `Rubble, a broken gate, and a drain choked with leaves. The side stair to her rooms turns three times and is filthy at every turn.`,
      clean: `Swept stone, a gate that closes, and a stair she can climb in the dark.` },
    { id: 'atelier', name: `The cellar`, floor: `Below the street`, glyph: 'scissors',
      dirty: `Down the iron steps from the courtyard. Water on the floor, green on the walls, a stove with a crack through it. It will be the workroom. It does not know that yet.`,
      clean: `A whitewashed room with tables, irons and lamplight. The heart of the house.` },
  ];
  DC.MARKET = { id: 'marche', name: `The Sentier`, floor: `The cloth district`, glyph: 'bobbin',
    dirty: `Drapers, wholesalers, and men who look past her for the husband who is paying. There is no husband. She pays in coin, and they learn to look at her.`,
    clean: `Drapers, wholesalers, and men who look past her for the husband who is paying. There is no husband. She pays in coin, and they learn to look at her.` };

  // ---------------------------------------------------------------- the tasks
  // hands: labour it costs. fr: francs. times: how many repeats to finish. rep: reputation on opening day.
  // req: needed to open. alt: only one task of a group can be done. cloth: counts as a bolt of cloth.
  DC.TASKS = [
    // --- the front room
    { id: 'sweep', room: 'boutique', label: `Sweep the front room`, hands: 2, times: 3, req: true, sfx: 'sweep',
      text: [`The first pass finds the floor.`, `The second finds the boards beneath the floor.`, `The third finds a tortoiseshell button, a tram ticket from 1889, and the colour of the tiles. They are red. She had not expected red.`] },
    { id: 'junk', room: 'boutique', label: `Haul out the last tenant's junk`, hands: 3, give: ['glass'],
      text: `Broken chairs, a birdcage, ledgers no one will miss. At the bottom of the pile, face to the wall: a cheval glass in a walnut frame, the silver gone grey and cracked across one corner.

She sets it aside. Rosa raises an eyebrow. "It's cracked." "So is everything here."` },
    { id: 'windows', room: 'boutique', label: `Wash the soot from the windows`, hands: 3, req: true, rep: 1,
      text: `Vinegar, newspaper and patience. When the last pane comes clean, the street looks in for the first time.

The street, it turns out, is curious.` },
    { id: 'floor', room: 'boutique', label: `Mend the rotten floorboard`, hands: 2, fr: 5, rep: 1,
      text: `One new board, pale among the old. A client will never notice it. Anouk will notice it every day for years.` },
    { id: 'counter', room: 'boutique', label: `Build the counter`, hands: 4, fr: 35, req: true,
      text: `Deal planks, stained dark, with a drawer for the daybook and a drawer that locks.

She does not yet know what she will keep in the drawer that locks. She builds it anyway.` },
    { id: 'mirror_glass', room: 'boutique', label: `Resilver the old cheval glass`, hands: 1, fr: 20, rep: 2, alt: 'mirror', need: ['glass'],
      text: `The silverer works for two days and charges twenty francs and an opinion. The crack stays. In the right light it disappears.

Most things are like that.` },
    { id: 'mirror_new', room: 'boutique', label: `Buy a new mirror for the fitting room`, hands: 1, fr: 60, rep: 2, alt: 'mirror',
      text: `Bevelled, flawless and very expensive. It shows her exactly how tired she is.` },
    { id: 'platform', room: 'boutique', label: `Build a fitting platform`, hands: 3, fr: 12, rep: 1,
      text: `Six inches high, carpeted, and steady underfoot. A woman on a platform stands differently. That is half the work of a fitting done before the tape comes out.` },
    { id: 'curtains', room: 'boutique', label: `Hang curtains for the fitting room`, hands: 2, fr: 15, rep: 1,
      text: `Heavy plum serge on a brass rail. Behind it, a woman can be measured without the street watching.

Privacy is a thing you can sew.` },
    { id: 'coffee', room: 'boutique', label: `Set up a coffee stove`, hands: 1, fr: 12, rep: 1,
      text: `A small iron stove and a dented pot. By noon the shop smells of coffee, starch and steam. Rosa approves of very little, but she approves of this.` },
    { id: 'notice', room: 'boutique', label: `Put a notice in the window: <em>Girls wanted</em>`, hands: 1, need: ['done:windows'],
      text: `<em>Seamstresses and apprentices wanted. Fair wages, paid on Saturday. Apply within.</em>

She underlines <em>fair</em> twice.` },
    { id: 'sign', room: 'boutique', label: `Have the sign painted`, hands: 1, fr: 25, req: true, rep: 1,
      text: `Gold on black, above the door: DESCHAMPS ET CIE.

"And who," says Rosa, "is the company?"

"Not yet," says Anouk.` },
    { id: 'bell', room: 'boutique', label: `Hang the bell`, hands: 1, fr: 4, req: true, sfx: 'bell',
      text: `A small brass bell on a sprung bracket above the door. She opens the door to test it.

It has a prim ring, like a governess clearing her throat. She likes it at once.` },

    // --- the courtyard
    { id: 'rubble', room: 'cour', label: `Clear the rubble`, hands: 3, times: 2, sfx: 'sweep',
      text: [`Broken slate and half a chimney pot. Her hands are raw by noon.`, `The last barrow goes out through the gate. Now anything large can come down the iron steps to the cellar.`] },
    { id: 'drain', room: 'cour', label: `Clear the drain`, hands: 2,
      text: `Leaves, a dead sparrow, and twenty years of Montmartre. The water runs away at last, instead of into her cellar.` },
    { id: 'gate', room: 'cour', label: `Mend the gate`, hands: 2, fr: 8, rep: 1, need: ['done:rubble'],
      text: `New hinges and a latch that catches. The alley stays outside, which is where she prefers it.` },
    { id: 'stair', room: 'cour', label: `Sweep the side stair`, hands: 2,
      text: `The side stair runs from the courtyard to her rooms. It turns three times. She sweeps every step and counts them twice.

A private stair, with its own door. The agent had called it inconvenient. She had not argued with him.` },

    // --- the cellar
    { id: 'bail', room: 'atelier', label: `Bail out the water`, hands: 3, times: 2,
      text: [`Bucket after bucket up the iron steps. The water is ankle-deep and smells of the river.`, `The floor appears: flagstones, uneven, and finally dry.`] },
    { id: 'scrub', room: 'atelier', label: `Scrub the walls`, hands: 4, need: ['done:bail'],
      text: `Soda, a stiff brush and an afternoon on her knees. The green comes off. The cold does not.` },
    { id: 'stove', room: 'atelier', label: `Mend the stove`, hands: 2, fr: 18, rep: 1,
      text: `The ironmonger patches the crack and charges for the visit and the patch. The first fire smokes, then draws.

Warmth, in a cellar, is a wage of its own.` },
    { id: 'whitewash', room: 'atelier', label: `Whitewash the walls`, hands: 4, fr: 6, rep: 2, need: ['done:scrub'],
      text: `Two coats. The cellar doubles in size, or seems to. Light from the courtyard window reaches the far wall for the first time in years.` },
    { id: 'lamp', room: 'atelier', label: `Hang a lamp over the cutting table`, hands: 1, fr: 9, rep: 1,
      text: `A brass oil lamp on a chain. Good light is cheaper than ruined cloth.` },
    { id: 'table_old', room: 'atelier', label: `Buy a second-hand cutting table`, hands: 3, fr: 45, req: true, alt: 'table', need: ['done:rubble'],
      text: `Scarred oak, from a tailor who has gone bankrupt. It takes her, Rosa and a coal man to bring it down the iron steps.

The scars are other people's work. Hers will join them.` },
    { id: 'table_new', room: 'atelier', label: `Buy a new cutting table`, hands: 3, fr: 110, req: true, rep: 2, alt: 'table', need: ['done:rubble'],
      text: `New oak, planed smooth, long enough for a train. The joiner delivers it himself, and looks at the cellar as if it might give him something.

It is the first new thing she has ever owned that wasn't a needle.` },
    { id: 'irons', room: 'atelier', label: `Irons and a pressing table`, hands: 2, fr: 30, req: true,
      text: `Three flatirons, a sleeve board, and a pressing table with a scorch mark shaped like Corsica. They all work.` },
    { id: 'forms', room: 'atelier', label: `Two dress forms`, hands: 1, fr: 24, rep: 1,
      text: `Two headless ladies on iron stands, padded to a figure nobody actually has. She will pad them again.` },
    { id: 'drawers', room: 'atelier', label: `A drawer for each girl`, hands: 2, fr: 10, rep: 1, need: ['hired'],
      text: `A drawer each, with a name card. At the factory there were no drawers. Your things were wherever you could keep them.

Here, they are yours.` },

    // --- upstairs
    { id: 'bedroom', room: 'chambre', label: `Sweep the rooms upstairs`, hands: 1, sfx: 'sweep',
      text: `Dust, a mouse's nest, and a window that looks out over the roofs toward the hill. She opens it.

The rooms are bare. One day they won't be.` },
    { id: 'linen', room: 'chambre', label: `Good linen for the narrow bed`, hands: 0, fr: 14, give: ['linen'],
      text: `Good linen is the one luxury she has always allowed herself. A woman who works with her hands should sleep in something worth touching.

<em>+1 hand every morning.</em>` },

    // --- the cloth district
    { id: 'pins', room: 'marche', label: `Thread, pins and chalk`, hands: 1, fr: 8, req: true, sfx: 'coin',
      text: `Silk thread in twelve colours, a box of steel pins, and tailor's chalk. The draper tries to sell her the second-best pins. She asks for the best, and he finds them.` },
    { id: 'cotton', room: 'marche', label: `A bolt of plain cotton`, hands: 1, fr: 18, cloth: true, sfx: 'coin',
      text: `Serviceable, washable, honest. Nobody will remember it, and nobody will complain.` },
    { id: 'wool', room: 'marche', label: `A bolt of good wool`, hands: 1, fr: 48, rep: 2, cloth: true, sfx: 'coin',
      text: `Dove-grey wool, fine as felt. She runs it through her fingers and can already see the walking skirt it wants to be.` },
    { id: 'silk', room: 'marche', label: `A bolt of silk faille`, hands: 1, fr: 110, rep: 4, cloth: true, sfx: 'coin',
      text: `Plum silk faille that turns black in shadow. It costs more than she earned in two months at the factory.

She puts it in the window. Let the street see what she can do.` },
  ];

  // Upstairs, shown greyed out with "Later": a hint of Act III, never explicit.
  DC.LATER = [`A bolt for the door`, `A chair by the hearth`, `A chaise`, `A folding screen`, `An armoire with a key`];

  // ---------------------------------------------------------------- the girls at the door
  DC.GIRLS = {
    bernadette: { name: `Bernadette Morel`, hands: 3, wage: 9, rep: 1,
      skill: `steady with an iron`, flaw: `says almost nothing`,
      text: `A broad, quiet girl of seventeen with burn scars across both wrists from a laundry. She stands in the doorway and doesn't come in until she's asked.

"I can press," she says. It is the whole of her speech.` },
    pauline: { name: `Pauline Garnier`, hands: 4, wage: 8, rep: 0,
      skill: `fast, very fast`, flaw: `careless with a seam`,
      text: `A sharp-elbowed girl from a sweatshop in the Marais, who talks as fast as she sews. She has already noticed the cracked mirror, the good wool and the lack of a husband.

"I can do a bodice in a day," she says. "Not a good one. But a day."` },
    sidonie: { name: `Sidonie Roux`, hands: 3, wage: 14, rep: 2,
      skill: `fine embroidery, trained at a great house`, flaw: `proud, and expensive`,
      text: `Gloves, a good hat, and three years at a house on the Rue de la Paix. She looks around the cellar the way a cat looks at a bath.

"I was let go for answering back," she says. "I would do it again."` },
  };

  // ---------------------------------------------------------------- events
  // Shown in the morning (when: 'morning') or after a task (when: 'any'), once each, at most one at a time.
  DC.EVENTS = [
    { id: 'rosa', when: 'morning', need: ['day:1'], title: `Rosa`, portrait: 'rosa',
      text: `At seven in the morning there's a knock at the shop door. Rosa Tessier stands on the step with a broom over one shoulder and a loaf under her arm.

She knew Anouk when Anouk was too small to reach the treadle. She has been at the factory for thirty years.

"I'm on shift at noon," she says. "Until then, you have me. After that, evenings." She holds out the bread. "Eat first."`,
      choices: [
        { label: `Take the broom`, give: ['rosa'], text: `"The bread will keep," says Anouk. Rosa looks at her for a long moment, puts the loaf on the windowsill, and starts sweeping.` },
        { label: `Take the bread`, give: ['rosa', 'hands+1'], text: `They eat it on the doorstep, tearing it in halves. It's still warm. Then they start.` },
      ] },
    { id: 'pruvost', when: 'morning', need: ['day:3'], title: `The landlord`, portrait: 'pruvost',
      text: `Monsieur Pruvost, the landlord, inspects his property. He taps the walls, sniffs the cellar, and looks past Anouk toward the door, as if someone more important might come through it.

"And will Monsieur Deschamps be joining us?"`,
      choices: [
        { label: `"There is no Monsieur."`, give: ['pruvost:truth'], text: `"Ah," says Pruvost, as if she had confessed to a cough. "Then the rent will be paid—"

"By me. On the quarter day. As the lease says." She holds the door for him. He goes.` },
        { label: `"He travels a great deal."`, give: ['pruvost:lie'], text: `"Ah," says Pruvost, relieved, and talks about the drains to a man who isn't there.

When he has gone, Rosa says nothing at all, which is worse.` },
      ] },
    { id: 'flower', when: 'any', need: ['done:windows'], title: `The flower woman`, portrait: 'flowers',
      text: `Now that the windows are clean, the flower woman on the corner can see in. She comes to the door with a tray of violets.

"For the new shop, Mademoiselle? Violets are lucky." She looks at Anouk a moment longer than a flower seller needs to. "In certain hands."`,
      choices: [
        { label: `Buy a posy for the counter`, give: ['violets', 'fr-1'], text: `One franc. Anouk puts them in a water glass by the till.

"In certain hands," she agrees.` },
        { label: `"Not today."`, text: `"Another day, then." The woman smiles as if she knows exactly which day.` },
      ] },
    { id: 'eat', when: 'any', need: ['tired', 'rosa'], title: `"Eat."`, portrait: 'rosa',
      text: `Anouk is threading a needle and misses the eye four times. Rosa takes the needle out of her hand and puts a bowl of soup in its place.

"Eat."

"I'm not—"

"You work until there's nothing left of you, and call it a plan. Eat."`,
      choices: [
        { label: `Eat`, give: ['fatigue-2', 'hands+1', 'fed'], text: `She eats. Rosa watches until the bowl is empty, the way she watched when Anouk was nine.` },
      ] },
    { id: 'lefort', when: 'morning', need: ['day:6'], title: `Madame Lefort`, portrait: 'lefort',
      text: `A woman in black silk stops at the window: Madame Lefort, who runs the largest dressmaking house in the quarter, with twelve girls and a reputation for making them cry.

She considers the shop the way one considers a puppy that has wandered into the road. "A shop is not a broom, Mademoiselle."`,
      choices: [
        { label: `"No. A broom is cheaper."`, give: ['lefort:wit'], text: `Madame Lefort does not smile. Behind her, one of her girls very nearly does.` },
        { label: `Say nothing and keep working`, give: ['lefort:silent'], text: `Madame Lefort waits for an answer, gets none, and walks on. Silence is a kind of answer. Lefort understands that, too.` },
      ] },
    { id: 'bernadette', when: 'morning', need: ['done:notice'], title: `A girl at the door`, portrait: 'bernadette', girl: 'bernadette' },
    { id: 'pauline', when: 'morning', need: ['done:notice', 'seen:bernadette'], title: `A girl at the door`, portrait: 'pauline', girl: 'pauline' },
    { id: 'sidonie', when: 'morning', need: ['done:notice', 'seen:pauline'], title: `A girl at the door`, portrait: 'sidonie', girl: 'sidonie' },
    { id: 'flood', when: 'morning', need: ['day:9', '!done:drain', 'done:bail'], title: `Rain`, portrait: 'rain',
      text: `It rains all night. In the morning the courtyard drain is still choked, and the water has found its old way down the iron steps.

The cellar is ankle-deep again.`,
      choices: [
        { label: `Fetch the bucket`, give: ['take:done:bail'], text: `Anouk looks at it for a long time. Then she ties up her skirts.` },
      ] },
    { id: 'camille', when: 'morning', need: ['day:10'], title: `A letter from Camille`, portrait: 'camille',
      text: `<em>Dearest A., Rosa writes that the shop is a ruin and you are happy in it. I am glad of both. Jeanne sends kisses. She can nearly say your name; it comes out as "Nook." Do not send money. — C.</em>

Under the signature, smaller: <em>The coal is dear this spring.</em>`,
      choices: [
        { label: `Send ten francs`, give: ['fr-10', 'camille:money'], text: `She sends ten francs in a fold of paper, and writes <em>for the bell</em> on it, so Camille can pretend it is a present for the baby.` },
        { label: `Write back, and send nothing yet`, give: ['camille:later'], text: `She writes three pages about the bell. She will send money when the shop is open. She tells herself so twice.` },
      ] },
  ];

  // Sundays: rest, or work through.
  DC.SUNDAY = { title: `Sunday`, portrait: 'camille',
    text: `The bells of Saint-Pierre ring across the hill. The rest of Paris is resting.

Camille's town is an hour away by train. Two francs there and back.`,
    choices: [
      { label: `Take the train to Camille's`, give: ['fr-2', 'rest'], text: `A whole day of bread, a garden and her niece. Jeanne, who has only just learned to walk, walks into a puddle and sits down in it with great dignity. Anouk agrees that it was deliberate.

She comes home rested. The shop is exactly where she left it.` },
      { label: `Work through Sunday`, give: [], text: `"Even God rested," says Rosa.

"God didn't have a lease."` },
    ] };

  // ---------------------------------------------------------------- nights
  DC.NIGHT = {
    fresh: [`She climbs the stairs with energy to spare and lies awake making lists.`, `A good day. She falls asleep listening to the carts on the hill.`],
    worn: [`She climbs to the narrow bed and is asleep before she has finished taking down her hair.`, `Her hands ache. She sleeps with them on top of the blanket, as if they belong to someone else.`],
    spent: [`She doesn't remember climbing the stairs. She wakes at four with pins still in her mouth.`, `There was nothing left of her by evening. She worked an hour past that anyway.`],
  };

  // ---------------------------------------------------------------- opening day
  DC.OPENING = {
    title: `The bell`,
    tiers: [
      { min: 0, name: `A modest beginning`, text: `The bell rings four times on the first day. Three of them are neighbours, curious. The fourth is Madame Bellot, who wants a collar turned and objects to the price, the colour and the chair.

Anouk turns the collar. Madame Bellot says she will come back. She does.` },
      { min: 8, name: `A good beginning`, text: `The bell rings all morning. The neighbours come to look and stay to be measured. Madame Bellot orders a walking skirt, objects to everything about it, and orders another.

By evening there are six orders in the daybook, in Rosa's square hand.` },
      { min: 15, name: `The street talks`, text: `By ten o'clock there's a woman waiting on the step who heard about the window from her milliner. By noon there are three. Madame Bellot pushes past them all and orders a walking skirt in the good wool.

Across the quarter, Madame Lefort hears about the shop for the second time that day, and does not care for it.` },
    ],
    after: `That night Anouk sits on the narrow bed and does the sums twice.

The shop is open. It is hers. It will have to earn a great deal more than it has today.

Upstairs, the rooms are bare and quiet. She knows, better than anyone, what else they could earn.`,
    end: `End of Act I: Dust`,
    next: `Act II: The Bell`,
  };

  // ================================================================ ACT II: THE BELL
  // The shop is open. Each turn is a week. Clients come to the counter with orders; the
  // workroom's hands turn cloth into dresses; Saturday pays the wages; the quarter day
  // brings Monsieur Pruvost. The act ends in late July, when Rosa opens the daybook to August.
  const A2 = DC.ACT2 = {};

  A2.HANDS = { anouk: 12, rosaEvenings: 4, rosaFull: 10, late: 4 };   // hands per week; fatigue takes 2 each
  A2.GIRL_HANDS = { bernadette: 8, pauline: 10, sidonie: 8 };
  A2.LIVING = 10;             // bread, coal and lamp oil, each week
  A2.RENT = { date: [1893, 6, 1], amount: 250 };   // the July quarter day
  A2.ROSA_WAGE = 15;
  A2.END_DATE = [1893, 6, 24];                    // the act ends in the week of Monday 24 July
  A2.BOLT = { cotton: 18, wool: 48, silk: 110 };  // price of a bolt
  A2.LENGTHS_PER_BOLT = 2;                        // a bolt makes two garments
  A2.ASSIGN = 4;                                  // hands put into an order per tap

  A2.INTRO = { title: `The Bell`, kicker: `Act II`, art: 'opening',
    text: `The bell rings, and the shop is open.

Now it has to stay open. Every week there are clients at the counter, work in the cellar, wages on Saturday, and bread and coal to buy. On the first of July Monsieur Pruvost will want the quarter's rent.

Anouk has done harder sums than these. She has never done them with her own name above the door.` };

  // garments: work in hands, the cloth they need (null: the client brings her own), the price
  A2.GARMENTS = {
    alteration: { name: `an alteration`, work: 3, cloth: null, price: 9 },
    shirtwaist: { name: `a shirtwaist`, work: 5, cloth: 'cotton', price: 19 },
    summer: { name: `a summer dress`, work: 8, cloth: 'cotton', price: 38 },
    skirt: { name: `a walking skirt`, work: 8, cloth: 'wool', price: 55 },
    mourning: { name: `a mourning bodice`, work: 7, cloth: 'wool', price: 46 },
    costume: { name: `a stage costume`, work: 10, cloth: null, price: 48 },
    evening: { name: `an evening bodice`, work: 12, cloth: 'silk', price: 115 },
    wedding: { name: `a wedding dress`, work: 18, cloth: 'silk', price: 200 },
  };

  // clients: who comes to the counter, what she tends to order, and how she pays.
  // pays: 'cash' on delivery, or 'account' (weeks later). minRep: she only comes once the shop has a name.
  A2.CLIENTS = [
    { id: 'bellot', name: `Madame Bellot`, wants: ['skirt', 'alteration', 'skirt'], pays: 'account', delay: 4, fussy: true,
      line: `She objects to the chair, the price and the colour, and orders it anyway.` },
    { id: 'girard', name: `Madame Girard`, wants: ['skirt', 'shirtwaist'], pays: 'account', delay: 9,
      line: `She is charming, she is in a hurry, and she will settle her account "at the end of the month".` },
    { id: 'grocer', name: `The grocer's widow`, wants: ['alteration', 'shirtwaist'], pays: 'cash',
      line: `From the alley. She pays in coins counted out of a handkerchief.` },
    { id: 'laundress', name: `The laundress`, wants: ['summer', 'alteration'], pays: 'cash',
      line: `A Sunday dress, the first new one she has had in six years. She touches the cotton as if it might bruise.` },
    { id: 'milliner', name: `The milliner's assistant`, wants: ['shirtwaist', 'summer'], pays: 'cash',
      line: `She wants what the ladies in the Bois are wearing, for a third of the price. Anouk can almost manage it.` },
    { id: 'beaumont', name: `Madame Beaumont`, wants: ['summer', 'skirt', 'evening'], pays: 'account', delay: 2, minRep: 10,
      line: `A doctor's wife from the boulevard, slumming it in Montmartre because her milliner said she must.` },
    { id: 'theatre', he: true, name: `A costumer from the Théâtre Montmartre`, wants: ['costume'], pays: 'cash', minRep: 8,
      line: `He brings his own brocade, wants it yesterday, and pays in cash from a roll of notes.` },
    { id: 'widow', name: `A widow in grey`, wants: ['mourning'], pays: 'cash', minRep: 6,
      line: `She asks for the bodice to be tightened until she can barely breathe. Anouk measures her and quietly does not.` },
    { id: 'passy', name: `A lady from Passy`, wants: ['evening', 'skirt'], pays: 'account', delay: 3, minRep: 14,
      line: `She arrives by carriage, which the whole street notices, and leaves a card, which Rosa frames.` },
    { id: 'bride', name: `A baker's daughter`, wants: ['wedding'], pays: 'cash', minRep: 12, once: true,
      line: `She is getting married in September. Her father has saved for this dress since she was born, and says so twice.` },
  ];
  A2.DUE = [2, 3, 3, 4];
  // Making it herself: the dressmaking mini-games each garment goes through (craft.js), spread over Anouk's taps on the order
  A2.CRAFT = {
    alteration: ['fit'], shirtwaist: ['cut', 'sew'], summer: ['cut', 'pin', 'sew'], skirt: ['layout', 'cut', 'sew'],
    mourning: ['cut', 'press'], costume: ['cut', 'pin', 'sew'], evening: ['cut', 'fit'], wedding: ['layout', 'cut', 'pin', 'sew', 'press', 'fit'],
  };
  A2.CRAFT_CLOTH = { costume: 'brocade', mourning: 'crepe', alteration: 'none' };   // what's on the table when it isn't the garment's bolt
  A2.CRAFT_BONUS = 0.2;      // a perfectly made garment fetches up to a fifth more
  A2.CRAFT_SAVE = 0.85;      // a layout this tight saves cloth (a length back in the cellar; in Acts IV-V, 40% of the cloth money)
  // the scene after the wedding dress is delivered; the ending depends on how well she made it
  A2.WEDDING = {
    title: `The wedding`,
    portrait: null,
    text: `On Saturday the baker's daughter comes for the dress before it is light, with her mother, two aunts, and a basket of brioche still warm from the oven, as if the dress needed paying for twice.

Anouk dresses her in the fitting room: the petticoats, then the bodice, then forty-one covered buttons up the back, one at a time. Nobody speaks. Even the aunts have stopped arguing. When the last button is done, the girl turns to the long glass and puts her hand flat over her mouth.

At eleven the bells of Saint-Pierre begin, up the hill. Anouk doesn't go. She stands in the shop doorway beside Rosa and listens to them ring, and thinks of her seams going up the aisle without her.`,
    fine: `That afternoon the baker's wife comes down the street with a slab of wedding cake wrapped in a napkin, and tells the whole queue at the dairy who made the dress.

<em>Reputation +2. Brides talk to brides.</em>`,
    fair: `That evening a slab of wedding cake arrives, wrapped in a napkin, with the mother's thanks. Rosa eats it standing up at the counter, and says it's dry.`,
    poor: `At midnight Rosa had let down the hem by lamplight, where it pulled. Nobody in the church will have noticed.

Anouk noticed.`,
    rep: 2,
  };
  A2.CRAFT_NOTE = { fine: ', beautifully made', poor: ', and she noticed the seams' };   // weeks until an order is wanted, picked at random

  // events: once each, at most one a week, at the start of the week. Needs may use week:n.
  A2.EVENTS = [
    { id: 'a2_first', need: ['week:1'], title: `The first week`, portrait: 'rosa',
      text: `On Monday morning the shop is clean, the girls are in the cellar, and nobody comes.

At ten past eleven the bell rings. It's Madame Bellot, about her collar.

"Well," says Rosa, "it's a start."`,
      choices: [{ label: `Open the daybook`, text: `Anouk writes the date at the top of a fresh page, in her best hand.` }] },
    { id: 'a2_rosa', need: ['week:2'], title: `Rosa's notice`, portrait: 'rosa',
      text: `Rosa comes in at seven instead of six in the evening, still in her factory apron.

"I gave my notice," she says. "Thirty years. The foreman didn't look up."

She takes off the apron and folds it very small. "So. You'll need someone to keep the daybook."`,
      choices: [
        { label: `Take her on full time (15 francs a week)`, give: ['rosa:full'], text: `"Fifteen francs," says Anouk. "It isn't what you're worth."

"No," says Rosa. "It's what you can pay. That's a different sum." She opens the daybook. Rosa is with the shop from now on, all day. <em>More hands, more clients at the counter, and accounts paid sooner.</em>` },
        { label: `"I can't pay you yet."`, give: ['rosa:wait'], text: `"I know," says Rosa. "I'll keep evenings, then." She puts the apron back on. "But I gave my notice. I'm not going back."

She goes back anyway, the next morning, and asks for the foreman's pardon. Anouk is not supposed to know.` },
      ] },
    { id: 'a2_pruvost', need: ['week:3', 'pruvost:lie'], title: `Monsieur Pruvost`, portrait: 'pruvost',
      text: `The landlord stops in to inspect the bell. "And Monsieur Deschamps? Still travelling?"`,
      choices: [
        { label: `"Still travelling."`, text: `"A man should see his wife's shop," says Pruvost. "Sooner or later."

The lie has to be fed now, like a stove.` },
        { label: `"There is no Monsieur Deschamps."`, give: ['take:pruvost:lie', 'pruvost:truth'], text: `Pruvost looks at her for a long moment. "I see," he says. "Then I'll want the rent on the day, Mademoiselle. Not the day after."

"You'll have it on the day." It's better, she finds, to have said it.` },
      ] },
    { id: 'a2_pauline', need: ['week:3', 'hired:pauline'], title: `Pauline's seam`, portrait: 'pauline',
      text: `Pauline finishes a bodice in a day, as promised. Anouk turns it inside out. The seams wander like a drunk walking home.

"It's done," says Pauline.

"It's finished," says Anouk. "That's not the same thing."`,
      choices: [
        { label: `Unpick it and redo it together`, give: ['hands-6', 'rep+1', 'pauline:taught'], text: `They redo it side by side, in the evening, by the lamp. Pauline sulks for an hour and listens for the second.

The next one is better. Not good. Better.` },
        { label: `Let it go out as it is`, give: ['rep-2'], text: `The bodice goes out on time. It comes back on Thursday with a note from the client that Rosa reads aloud, with feeling.` },
      ] },
    { id: 'a2_lefort', need: ['week:4'], title: `Madame Lefort's prices`, portrait: 'lefort',
      text: `The milliner mentions it lightly, the way you mention a fire: Madame Lefort is making walking skirts for forty-five francs this summer. Ten less than Deschamps.

She can afford to. She has twelve girls and no rent; she owns the building.`,
      choices: [
        { label: `Lower the prices`, give: ['prices:low'], text: `Anouk crosses out the prices in the window and writes new ones. More women come in. Every one of them is worth a little less.

<em>Prices are 15% lower; more clients come to the counter.</em>` },
        { label: `Hold the prices`, give: ['prices:held'], text: `"Lefort makes forty-five-franc skirts," says Anouk. "Let her. I make fifty-five-franc skirts."

Rosa says nothing. She adds up the week again, in case it has changed.` },
      ] },
    { id: 'a2_sidonie', need: ['week:4', 'hired:sidonie'], title: `Sidonie's needle`, portrait: 'sidonie',
      text: `Sidonie works a spray of violets along the collar of a plain shirtwaist, unasked, in her lunch hour. It's the finest work that has ever come out of the cellar.

The client sees it and asks who did it. Sidonie raises her chin.`,
      choices: [
        { label: `"Mademoiselle Roux did."`, give: ['rep+2', 'sidonie:credit'], text: `Sidonie goes pink to the ears. The client asks for Mademoiselle Roux's work on her next order, and the next.` },
        { label: `"The house did."`, give: ['rep+1', 'sidonie:proud'], text: `It is the house's name above the door, and the house's reputation. Sidonie understands that. She does not have to like it, and she doesn't.` },
      ] },
    { id: 'a2_vivienne', need: ['week:5'], title: `A woman in the fitting room`, portrait: 'vivienne',
      text: `A sea captain's wife wants a travelling dress for the day her husband sails. She stands on the platform very still while Anouk measures her, and watches her in the cracked mirror.

"I know your face," she says quietly. "From before. A friend of mine used to climb a stair to an attic room, near the factory."

Anouk keeps measuring. "Lift your arm, please."

"She said you were the kindest woman in Paris." A pause. "And the strictest."`,
      choices: [
        { label: `"I make dresses now, Madame."`, give: ['vivienne'], text: `"Of course," says Vivienne. She leaves a deposit, a card with her name, and a long look at the stair behind the curtain.

Anouk puts the card in the drawer that locks.` },
        { label: `Say nothing, and finish the fitting`, give: ['vivienne'], text: `Anouk pins the last seam. Vivienne steps down, pays, and at the door says, "If you ever do again. You'll tell me."

It isn't a question. Anouk puts her card in the drawer that locks.` },
      ] },
    { id: 'a2_girard', need: ['week:6', 'owed:girard'], title: `Madame Girard's account`, portrait: 'rosa',
      text: `Rosa runs her finger down the daybook and stops. "Madame Girard. Two skirts, and she has not paid a sou. 'The end of the month,' she said. Which month, she didn't say."`,
      choices: [
        { label: `Send Rosa round with the bill`, give: ['collect:girard', 'rep-1'], text: `Rosa comes back an hour later with the money in an envelope and a look of deep satisfaction.

"She was very surprised," says Rosa. "I was very patient." Madame Girard does not come back. Her money spends just the same.` },
        { label: `Wait. She'll pay.`, text: `"She'll pay," says Anouk. "Women like that always pay in the end."

"Women like that," says Rosa, "have very long ends."` },
      ] },
    { id: 'a2_camille', need: ['week:7'], title: `A letter from Camille`, portrait: 'camille',
      text: `<em>Dearest A., They say in town that a Deschamps has a shop in Paris with a bell and a sign in gold. I said, that's my sister. Nobody believed me. — C.</em>

Under it, smaller, as always: <em>Jeanne needs boots before winter.</em>`,
      choices: [
        { label: `Send fifteen francs`, give: ['fr-15'], text: `She sends the money, and a strip of the good wool, and writes, <em>Tell them it's true.</em>` },
        { label: `Send a letter, and money later`, text: `She writes, <em>It's true.</em> She means to send the money next week. She tells herself so twice.` },
      ] },
    { id: 'a2_heat', need: ['week:9'], title: `The heat`, portrait: 'rain',
      text: `July comes in like an iron left face down. The street stinks. The shop is an oven by noon. Only the cellar stays cool, and the girls drift down to it the way cats find the shade.

"Lefort sends her girls home at three in this," says Pauline, to nobody.`,
      choices: [
        { label: `Send them home at three`, give: ['hands-6', 'girls:kind'], text: `They go, astonished, and come back the next morning early. Bernadette leaves a bunch of cornflowers on Anouk's cutting table, and says nothing about it at all.` },
        { label: `Keep them working, in the cellar`, give: ['girls:hard'], text: `They work. It is cooler below the street than above it. Nobody complains out loud.

Anouk remembers the factory in July and does not like the memory.` },
      ] },
    { id: 'a2_bastille', need: ['bastille'], title: `The fourteenth of July`, portrait: 'rosa',
      text: `The shop is shut for the holiday. In the evening Anouk and Rosa climb out of the upstairs window onto the roof with a bottle of cheap red, and watch the fireworks go up over Paris.

"You did it," says Rosa.

"I started it." Anouk turns the glass in her fingers. "Doing it is the rest of my life."`,
      choices: [{ label: `Watch the fireworks`, give: ['fatigue-1'], text: `They watch until the last rocket goes up over the river. Below them, the rooms under the roof are bare and quiet. Anouk doesn't look at them. She is aware of not looking at them.` }] },
  ];

  // when the rent can't be paid
  A2.RENT_SHORT = { id: 'a2_rent', title: `The quarter day`, portrait: 'pruvost',
    text: `The first of July. Monsieur Pruvost stands at the counter with the receipt book already open.

The tin doesn't hold the rent.`,
    choices: [
      { label: `Borrow from Rosa`, give: ['rosa:loan'], loan: true, text: `Rosa says nothing. She goes upstairs, comes down with a stocking heavy with coins, and counts out what's missing onto the counter.

"It's a loan," says Anouk.

"I know what it is."` },
      { label: `Sell the cloth in the cellar`, sell: true, text: `The good bolts go back to the Sentier for half what she paid. The draper is very sorry for her trouble. She pays Pruvost to the sou, and watches him count it twice.` },
    ] };

  // the end of the act
  A2.END = {
    title: `August`,
    portrait: 'rosa',
    text: `On the last Saturday of July, Rosa sits at the counter with the daybook open, and turns the page to August.

It is blank. It will stay blank. Everyone with money leaves Paris in August: for Trouville, for Deauville, for their mothers' houses in the country. The women who stay can't afford new dresses. Lefort sends half her girls home without pay every summer.

"September will be slow," says Rosa. "And then it will be October."

October: the quarter's rent again, and coal, and the wages, every Saturday, whether the bell rings or not.`,
    sums: { rent: 250, weeks: 6, coal: 40 },   // what must be found before the October quarter day
    safe: `She can make it. Just. If nothing breaks and nobody falls ill and the winter is kind.

She has lived on <em>just</em> for most of her life. She doesn't intend to build a shop on it.`,
    short: `She can't make it. Not on dresses alone. Not before October.

She does the sums a third time, as if they might feel sorry for her.`,
    upstairs: `That night she doesn't go straight to bed. She stands in the doorway of the rooms upstairs: the narrow bed, the cold hearth, the bare boards, and room enough for everything else.

She knows exactly what they could earn. She has known since the day she signed the lease.

Rosa comes up the stair behind her, slowly, the way she climbs everything now. She looks at the room, and then at Anouk.`,
    choices: [
      { label: `"I'm going to open the violet book again."`, text: `"I know," says Rosa. "I've known since the agent showed you the side stair."

She looks around at the bare boards. "You'll want a better chair."` },
      { label: `Say nothing. Let Rosa say it.`, text: `"There's the other way," says Rosa at last. "The way that paid for all this."

"I know."

"I'm not telling you to." Rosa looks round at the bare boards. "I'm telling you that if you do, you'll want a better chair."` },
    ],
    end: `End of Act II: The Bell`,
    next: `Act III: Upstairs`,
  };

  // ================================================================ ACT III: UPSTAIRS
  // August to October 1893. By day the shop more or less runs itself (Rosa, the girls, the
  // daybook). Anouk's evenings are hers to spend: furnishing the rooms upstairs, reopening the
  // violet book, and, once both are ready, the women who climb the side stair.
  //
  // CONTENT LEVEL: suggestive, never explicit. Every evening scene closes its door at the
  // moment the scene begins, and opens it again for aftercare. What happens between belongs
  // to them.
  //
  // New tokens:  meet:<client>:right|wrong  (give)  the outcome of a first meeting
  //              rule:<id>   (give) a term added to the contract
  //              queue:<eventId> (give) shows that event next
  //              symbol:<client>:<glyph> (give) her mark in the violet book
  //              client:<id>:<stage> (need) letter | met | regular | gone
  //              regulars:n (need) at least n regular clients · talk:n (need) the street's talk ≥ n
  //              a3week:n (need) from week n of Act III
  const A3 = DC.ACT3 = {};

  A3.END_DATE = [1893, 9, 30];        // the act ends in the week of Monday 30 October
  A3.RENT = { date: [1893, 9, 1], amount: 250 };   // the October quarter day
  A3.EVENINGS = 10;                   // evening hands a week; fatigue takes 2 each
  A3.VISIT = 2;                       // evening hands each client's night takes
  A3.SEW = { hands: 2, francs: 12 };
  A3.FLOOR = 130;                     // if Act II ends with less, Rosa lends the rest: enough to furnish the rooms
  A3.STAKE = n => `Rosa looks at the tin, and then up the side stair, and counts out ${n} francs from the money she keeps back for the rent. She writes it in the daybook under Anouk's name.

"For the chair," she says. "You'll pay me back when they pay you."`;  // sewing for the shop by lamplight
  A3.SHOP = { base: 10, perRep: 1, perHand: 2.5, season: { 7: 0.25, 8: 0.6, 9: 1 } };   // perHand: what each of the girls' and Rosa's hands earns the shop by day   // the shop's week, by month
  A3.TALK = { gate: 1, lamp: 1 };     // what each precaution takes off the street's talk every week

  A3.INTRO = { title: `Upstairs`, kicker: `Act III`, art: 'upstairs',
    text: `August. Paris has gone to the sea, and the bell hardly rings.

The shop will keep. Rosa has the daybook, and the girls have the alterations nobody is in a hurry for.

Anouk's evenings are her own. She climbs the stair, opens the door of the bare rooms under the roof, and stands there for a long time with her hands on her hips, the way she stood in the empty shop in April.

Then she takes out a pencil and starts a list.` };

  // ---------------------------------------------------------------- what the evenings are spent on
  // room 'v_room': the rooms upstairs. room 'v_book': reopening the violet book.
  // ready: needed before the first client can climb the stair.
  A3.TASKS = [
    { id: 'v_bolt', room: 'v_room', label: `A bolt for the door`, hands: 1, fr: 4, ready: true, sfx: 'knock',
      text: `A heavy iron bolt on the inside of the door. She slides it home, and then back, and then home again.

The sound is the first thing a client will hear in this room. It should be a sound that means <em>nobody else.</em>` },
    { id: 'v_chimney', room: 'v_room', label: `Sweep the chimney`, hands: 2, fr: 3, ready: true, sfx: 'sweep',
      text: `A sweep's boy with a brush and a sack, and an hour of soot falling into the grate like black snow. The first fire draws clean.

A woman who has taken off her gloves should never be cold.` },
    { id: 'v_chair', room: 'v_room', label: `A high-backed chair by the hearth`, hands: 1, fr: 30, ready: true,
      text: `Broad arms, a high carved back, and a seat that puts whoever sits in it a little above the room. She tries it, and crosses her ankles, and feels like the woman she was in the attic room.

"Better," says Rosa, from the door.` },
    { id: 'v_chaise', room: 'v_room', label: `A chaise, recovered in plum velvet`, hands: 3, fr: 25, ready: true,
      text: `Second-hand, from a widow's sale, with a broken spring and a ruined cover. Anouk mends the spring and covers it herself in plum velvet, the off-cuts of the good bolt, with a bolster at one end.

It's where the evenings will end. It should be the softest thing in the house.` },
    { id: 'v_armoire', room: 'v_room', label: `An armoire with a key`, hands: 1, fr: 40, ready: true,
      text: `Dark walnut, too big for the stair; it comes up in pieces and is reassembled with a great deal of language. It locks.

What goes inside is her business. She puts the key on the ribbon with the key to the drawer that locks.` },
    { id: 'v_basin', room: 'v_room', label: `A basin, a jug and clean cloths`, hands: 1, fr: 8, ready: true,
      text: `White china, a stack of soft cloths, a glass, a decanter of water, and a tin of sugared orange peel on the shelf above.

Afterwards is not an extra. Afterwards is half of it.` },
    { id: 'v_screen', room: 'v_room', label: `A folding screen`, hands: 2, fr: 18,
      text: `Three panels of painted silk, faded to the colour of weak tea. Undressing behind a screen is a different thing from undressing in front of one. Both have their uses.` },
    { id: 'v_rug', room: 'v_room', label: `A good rug for the boards`, hands: 1, fr: 22,
      text: `A worn Turkish rug in reds and blues, thick enough to kneel on. She tells herself it's for the cold.` },
    { id: 'v_bench', room: 'v_room', label: `Build a bench, and stuff the bolster herself`, hands: 4, fr: 15, give: ['bench'],
      text: `A low padded bench, built like a saddler's horse, with a bolster she stuffs with cedar-scented wool and shapes by hand until it sits right under a ribcage.

She builds it the way she cuts a pattern: for a body, not for an idea of one.` },
    { id: 'v_orchid', room: 'v_room', label: `A white orchid for the window`, hands: 0, fr: 12,
      text: `It's an absurd thing to buy in a lean month: one white orchid in a clay pot, from a florist on the boulevard who looks at her coat before he looks at her coins.

She puts it in the window. It doesn't do anything. It's the first thing in the house that is only beautiful.` },
    { id: 'v_lamp', room: 'v_room', label: `A shaded lamp on the side stair`, hands: 1, fr: 6, give: ['stairlamp'],
      text: `A small lamp with a shade, low on the second turn of the stair. Enough to see the steps by. Not enough for anyone in the alley to see a face.

<em>The street talks less.</em>` },
    // ---- her tools. The shop's own trade, turned to a different use. Each one opens a choice in the evenings.
    { id: 'v_ribbons', room: 'v_room', icon: 'ribbon', label: `A drawer of silk ribbons`, hands: 1, fr: 8, give: ['ribbon'], sfx: 'tap',
      text: `She has tied ten thousand bows on other women's hems and hats. Now she takes the best of the shop's ribbon stock, violet, black and ivory, a finger wide and soft as breath, and rolls each length round two fingers and lays it in the top drawer of the armoire.

A ribbon can hold a plait, or close a pair of eyes, or tie a pair of wrists in a bow any child could pull loose. That last is the point. <em>She can undo it. She won't.</em>` },
    { id: 'v_pins', room: 'v_room', icon: 'pins', label: `Pearl-headed pins in a velvet case`, hands: 1, fr: 10, give: ['pins'], sfx: 'tap',
      text: `Long pins with heads like seed pearls, laid in rows in a case of plum velvet that shuts with a snap. They are the same pins she uses downstairs. That is rather the point.

A fitting is already a kind of scene: a woman standing still, half dressed, while another woman decides how she should be held. Upstairs Anouk will only say the quiet part aloud. <em>How do you find the fit?</em>` },
    { id: 'v_cuffs', room: 'v_room', icon: 'cuffs', label: `Broad cuffs, cut and stitched herself`, hands: 4, fr: 18, give: ['cuffs'], sfx: 'tap',
      text: `Saddle leather from the harness-maker in the rue Myrha, cut to a pattern she drafts on brown paper like a sleeve. She lines each cuff with plum velvet so it won't chafe, binds the edges, and sets the buckles herself by lamplight, over four evenings.

She tries one on her own wrist and buckles it, and slides two fingers under it. Always two fingers' room. A restraint should feel like being held, not caught.` },
    { id: 'v_silk', room: 'v_room', icon: 'silk', label: `Lengths of black silk, hemmed for binding`, hands: 2, fr: 14, give: ['silk'], sfx: 'tap',
      text: `Black silk from the end of the evening-bodice bolt, cut on the straight grain into long lengths and hemmed at both ends with stitches so small they vanish.

Silk holds a knot and gives no burn. It runs cool over a wrist, and warms. She practises a knot that holds fast and slips free with one pull of the right end, until she can tie it with her eyes shut.` },
    { id: 'v_stool', room: 'v_room', label: `A stool on the landing`, hands: 1, fr: 3,
      text: `For the coachman, or the friend, or the maid who waits. Somewhere to sit outside a closed door, which is a kindness people forget.` },

    { id: 'v_book', room: 'v_book', label: `A ledger with a lock`, hands: 0, fr: 6, ready: true, sfx: 'coin',
      text: `A small ledger bound in violet cloth, with a brass clasp and a key. On the first page she writes nothing at all.

There will be no names in it. Each woman gets a mark, a date, the hours and the sum. Anyone who opened it would think it was a dressmaker's private shorthand, and they wouldn't be wrong.` },
    { id: 'v_terms', room: 'v_book', label: `Write out the terms`, hands: 2, ready: true, give: ['rule:buys', 'rule:words', 'rule:first'],
      text: `She writes them out at the cutting table after midnight, in two copies, in language a magistrate could read without blushing: hours, fees, notice, privacy.

And underneath, the terms that matter, which she will say aloud and never write down.` },
    { id: 'v_lisette', room: 'v_book', label: `Take the green room above Café Lisette`, hands: 1, fr: 10, ready: true, scene: 'greenroom', portrait: 'lisette',
      text: `Madame Lisette has a room upstairs with a green lamp and a door that locks, which she lets by the hour to people who want to talk without being seen to.

She takes Anouk's ten francs and asks no questions. "Thursdays are quiet," is all she says.` },
    { id: 'v_word', room: 'v_book', label: `A word with the flower woman on the corner`, hands: 1, need: ['done:v_book'], give: ['word'],
      text: `Anouk buys a posy of violets and doesn't take her change.

"I've opened my book again," she says.

The flower woman tucks the coin away. "Then the right people will hear, Mademoiselle. They always do."` },
    { id: 'v_vivienne', room: 'v_book', label: `Write to Vivienne`, hands: 1, need: ['vivienne', 'done:v_book'],
      text: `She takes the card out of the drawer that locks and writes four lines, which take her an hour.

<em>Madame. You asked me to tell you. I am telling you. — A.D.</em>` },
    { id: 'v_sew', room: 'v_sew', label: `Sew for the shop by lamplight`, hands: 2, times: 99,
      text: `Hems and buttonholes by the lamp, until the clock on the cellar wall strikes eleven.

<em>+12 francs.</em>` },
  ];
  A3.ROOMS = {
    v_room: { name: `The rooms upstairs`, floor: `Above the shop`, glyph: 'candle',
      dirty: `A narrow bed, a cold hearth, bare boards, and room enough for everything else.`,
      clean: `A bolted door, a fire that draws, a high-backed chair, a plum chaise and a basin of clean water. A room for other women to be cared for in.` },
    v_book: { name: `The violet book`, floor: `In the drawer that locks`, glyph: 'violet',
      dirty: `The private trade has rules, and the rules have to be written down before anyone climbs the stair.`,
      clean: `The book is open. The terms are written. The right people know.` },
  };

  // the terms of the contract: some she starts with, others a night teaches her
  A3.RULES = {
    buys: `Payment buys my time, my attention and my skill. It does not buy me.`,
    words: `Yes. More. Enough. Stop. The words bind us both.`,
    first: `The first evening is conversation, and nothing more.`,
    need: `Ask what she wants. Then listen for what she needs.`,
    body: `When her words and her body disagree, I believe the body.`,
    nopunish: `I don't punish grief. Or anything else that isn't a choice.`,
    after: `Afterwards is required, not offered.`,
    mine: `What a client's husband, or her life, should be is not my business.`,
  };

  // ---------------------------------------------------------------- the clients
  // stage flow: letter (an event) → meeting above Café Lisette (choose what she needs) →
  //   right: first evening, her mark in the book, then a regular night every week
  //   wrong: one evening, a term learned, and she doesn't come back
  A3.CLIENTS = {
    vivienne: { name: `Vivienne`, fee: 40, talk: 1, night: `Tuesday`, needWord: false,
      symbols: ['☾', '〰', '◡'],
      lines: [`Vivienne comes up the stair on Tuesday with her hair already half down. By midnight she is asleep, and Anouk sits by the fire and sews, and listens to her breathe.`,
        `A bath, the brush, the long plait. Vivienne talks about the sea, which she has never seen, and the ship she can't picture. Then she sleeps.`,
        `Her husband's ship is three weeks out of Valparaíso. Vivienne says so twice. Anouk brushes her hair until she stops saying it.`] },
    helene: { name: `Hélène`, fee: 60, talk: 1, night: `Thursday`, need: ['done:v_basin'],
      symbols: ['✕', '▮', '◆'],
      lines: [`Hélène arrives in full mourning and leaves the veil on the chair. When she goes down the stair at midnight her face is wet, and she is smiling.`,
        `Thursday. The black gloves, the black buttons, the lock. Afterwards she drinks the water Anouk gives her in one long swallow, like someone who has come up from a deep place.`,
        `"I felt that," Hélène says at the door, as if it were news. "All of it." Anouk holds out her coat, and then her veil, and waits until she is ready to put it down.`] },
    berthe: { name: `Berthe`, fee: 35, talk: 1, night: `Saturday`, need: ['done:v_bolt'],
      symbols: ['△', '⌒', '✓'],
      lines: [`Berthe takes off her gloves only after the lock has turned twice. Then, for three hours, she is allowed to be wrong about everything.`,
        `She brings a page of her own handwriting and lets Anouk tell her it's untidy. She laughs, afterwards, for the first time in a month.`,
        `"You didn't correct me tonight," Berthe says, buttoning her gloves. "Not once." "You didn't need it," says Anouk.`] },
    clemence: { name: `Clémence`, fee: 50, talk: 2, night: `Wednesday`, need: ['done:v_screen'],
      symbols: ['◯', '⌘', '⁂'],
      lines: [`For one evening a week, Clémence Roy decides nothing. Not the chair, not the tea, not when to speak. She goes home lighter than she came.`,
        `"Sit," says Anouk, and Clémence sits, and the whole of her face changes, the way a held breath changes when it's let go.`,
        `She leaves at eleven exactly, because her husband expects her at half past from her sister's. Anouk has never met the sister. Neither, she suspects, has the husband.`] },
  };

  // ---------------------------------------------------------------- events
  // Shown at the start of a week, once each. Letters and meetings come in pairs (queue:).
  // ---------------------------------------------------------------- the evenings themselves
  // Each week one regular's night is played: choose what Anouk brings out of the armoire.
  // The right tool for that woman deepens her trust (bond) and earns a gift; the others still make a good night.
  // Afterwards always ends close. Anouk is very nearly a stone top: she touches, she directs, and no client
  // touches her. A kiss is the one exception she sometimes allows, as a different level of intimacy, and even
  // then the client's hands stay where Anouk has put them. As trust grows (bond), the goodbye moves from a
  // near-kiss to a kiss she permits. What the novel saves for Eve: being touched, and wanting to stay in a kiss.
  A3.PROPS = {
    ribbon: `The violet ribbon`,
    pins: `The pearl-headed pins`,
    cuffs: `The broad cuffs`,
    silk: `The black silk`,
    voice: `Nothing but her voice`,
  };
  A3.BOND_GIFT = 10;
  // the door-closed version of an evening (players under 18): the arrival, then the door, then afterwards
  A3.FADE = {
    door: `Anouk turns the key in the lock, and draws the curtain across the window.

What happens in the room above the shop belongs to the two of them.`,
    label: `Close the door`,
    passing: `The lamp burns low. On the landing the clock strikes, and after a long while strikes again.`,
    after: name => `Later there is tea by the fire, and the long, easy quiet that comes afterwards. ${name} sits wrapped in the plaid with both hands round her cup, and for a while neither of them needs to say anything at all.`,
    down: `When the cup is empty, Anouk takes up the lamp and goes with her to the door.`,
    downLabel: `Light her to the door`,
  };
  A3.LAPSE = 4;   // weeks in a row a regular's night can be cancelled (Anouk too tired) before she stops writing
  A3.LAPSED = name => `${name} has stopped writing. Four weeks without her night.`;
  A3.NIGHTS = {
    vivienne: { best: 'ribbon',
      arrive: `Tuesday. Vivienne comes up the side stair with her hair already coming down and a letter from her husband's ship, unopened, in her pocket. She hasn't slept since Sunday.`,
      ribbon: `Anouk sits her on the low stool by the fire and takes her hair down pin by pin, and brushes it until it crackles, and plaits it in one long rope. She ties the end with violet ribbon in a double knot and lays the plait over Vivienne's shoulder.

"There," she says. "Now you're held together. You can stop doing it yourself."

Vivienne laughs, and then, without warning, cries, and then sleeps.`,
      pins: `A pin fitting for a nightgown she will never wear anywhere but here: white lawn, too long, pinned up while Vivienne stands on the platform with her arms out.

"How do you find the fit?"

"Like being wrapped up," says Vivienne, surprised. She's asleep on the chaise by eleven, still in the pins. Anouk takes them out one by one without waking her.`,
      cuffs: `Vivienne turns the cuffs over in her hands, and buckles one round her own wrist out of curiosity, and unbuckles it again.

"Not tonight," she says. "Is that allowed?"

"It's required," says Anouk, and puts them away, and brushes her hair instead.`,
      silk: `Black silk round both wrists, loose enough for two fingers, the knot in front where she can see it. Vivienne lies on the chaise with her bound hands on her breastbone and watches the fire. For once, there's nothing for her hands to do. She stops fidgeting. Then she stops talking. Then she's asleep.`,
      voice: `No tools tonight. Anouk reads to her from a dull novel, on purpose, in a low and level voice, and Vivienne lies in the lamplight and lets the words go over her like water.`,
      after: [
        `When she wakes it's past one. Anouk is sitting on the edge of the chaise, close enough to feel the warmth of her. Vivienne reaches up, half asleep, as if to draw her down.

Anouk catches the hand, kisses the knuckles, and gives it back. "Home," she says. "The cab's waiting."`,
        `At the door Vivienne turns, still warm from sleep, and stands much closer than she needs to. Her breath smells of sugared orange peel. For a moment neither of them moves.

Anouk lifts her chin with one finger and looks at her mouth for a long, deliberate moment. Then she kisses her forehead. "Tuesday," she says.`,
        `"Stay a minute," says Vivienne at the door. Not a request for the evening. A request for this.

Anouk rests her forehead against hers. They stand there breathing the same air, Vivienne's lashes almost brushing her cheek, so close that the kiss is already there in the little space between them.

"Hands at your sides," says Anouk. Vivienne puts them there. Then Anouk lets her close the last of the distance, and Vivienne kisses her, softly, a little shy, as if she's afraid she'll be sent home for it.

She isn't. Anouk lets it last exactly as long as she means it to, and ends it, unhurried. When Vivienne has gone down the stair, Anouk stands at the door a moment longer. She doesn't wonder why she never wants to stay. She has never thought to wonder.`,
      ] },
    helene: { best: 'cuffs',
      arrive: `Thursday. Hélène comes up in full mourning and lifts her veil at the top of the stair. Her eyes are dry. "I want to feel it tonight," she says, and then, because she is learning, "please."`,
      cuffs: `Broad cuffs, velvet against the skin, buckled to the bench. Anouk checks each with two fingers and sets the count aloud: ten, and the words, and the count again.

Hélène says "More" at six, in a voice her family hasn't heard in a year. At ten she says nothing at all. She is shaking, and her face is wet, and she is here, back inside her own skin.`,
      pins: `The mourning bodice, pinned close to her body seam by seam, each pin a small bright point through the silk. "Tell me where you feel them."

Hélène names each one aloud, in order: the shoulder, the ribs, the waist. By the last she is breathing like a runner.`,
      ribbon: `A black ribbon tied over her eyes. Without sight everything else is louder: the fire, the creak of the bench, the cool air on her arms, Anouk's voice close to her ear setting the count. "Yes, Mistress," says Hélène, and means it.`,
      silk: `Black silk round her wrists, knotted to the high back of the chair. Hélène tests it once, finds it holds, and lets her weight go. It's the first thing in a year that has held her.`,
      voice: `No tools tonight. Hélène sits at Anouk's feet with her head against her knee, Anouk's hand warm at the nape of her neck, and for the first time she talks about her husband. For an hour.`,
      after: [
        `Afterwards, a hand flat on her sternum. "Breathe into my hand." Hélène breathes. Her face is very close and very open, and she looks at Anouk's mouth as if it were the next thing she would like to feel.

Anouk wraps her in the blanket instead, and pours the water, and holds the glass.`,
        `She's slow coming back tonight. Anouk kneels in front of the chaise, close, her thumb tracing the red line the cuff has left on Hélène's wrist. Hélène bends her head until their brows touch.

"Thank you," she breathes, so close to Anouk's lips that it's nearly a kiss. Anouk lets the words land. Then she presses her mouth to the inside of Hélène's wrist, over the mark, and lets her go.`,
        `At the door Hélène doesn't lower her veil. She looks at Anouk for a long moment in the lamplight, close enough that her black silk brushes Anouk's sleeve.

"If I asked—"

"Then ask," says Anouk.

Hélène takes a breath. "May I kiss you?"

"Yes. Hands on the banister." Hélène's black-gloved hands close on the rail. She leans in and kisses Anouk slowly, as if she wants to feel this too, every part of it, and Anouk allows it, still and warm and entirely in command, until she draws back. "Thursday," she says.`,
      ] },
    berthe: { best: 'pins',
      arrive: `Saturday. Berthe arrives at nine exactly, gloves buttoned to the wrist, and doesn't take them off until she has heard the lock turn twice.`,
      pins: `A pin fitting. Berthe stands on the platform in her chemise while Anouk pins a muslin toile to her, close and slow, a pearl head at every seam.

"How do you find the fit?"

"Perfect," says Berthe at once. Anouk waits. And waits. "It pinches," Berthe admits at last, at her left side, as if confessing a crime.

Anouk moves the pin. "Thank you. That's the only answer I want from you: the true one." Berthe's whole body unclenches.`,
      ribbon: `Anouk ties her wrists behind her with ivory ribbon, in a bow any child could pull loose. "You're allowed to undo it," she says. "Whenever you like. Nobody will mark you down."

Berthe doesn't touch it all evening. That's the point: she chooses not to.`,
      cuffs: `Cuffs buckled round her wrists and joined in front. Berthe holds her hands up and looks at them as if they belonged to another woman, one who never has to correct anything, because she can't hold a pen.`,
      silk: `Black silk at her wrists, a chair facing the wall, and one instruction: say every untidy thought aloud as it comes, and don't correct a single one. At first it's agony. By ten o'clock she's laughing.`,
      voice: `No tools tonight. Anouk gives her a dictation and reads it too fast on purpose. Berthe's pen can't keep up, the page fills with blots, and Anouk says "Good" at every one.`,
      after: [
        `Afterwards Berthe sits wrapped in the blanket with her hair down and her spectacles off, which nobody has seen in years. Anouk kneels to button her boots. When she looks up, Berthe is looking down at her, very close, lips parted.

Anouk fastens the last button and rises. "Next Saturday," she says, and kisses her hand.`,
        `At the door Berthe catches Anouk's sleeve, then lets it go, appalled at herself.

"Do it wrong," says Anouk softly. "I won't mind." Berthe leans in an inch, then two, until her breath is on Anouk's mouth, and stops there, trembling, waiting to be corrected.

Anouk doesn't correct her. She touches her cheek, very lightly, and steps back. "That was beautifully untidy." Berthe laughs all the way down the stair.`,
        `"I wanted to kiss you," Berthe says at the door, all in one breath, the way she'd confess a spelling mistake.

"I know," says Anouk. "Hands behind your back." Berthe clasps them there, like a pupil at the blackboard. "Now. Untidily."

Berthe kisses her, badly and earnestly and with her nose in the wrong place, and Anouk lets her, and doesn't correct a thing. When it's over Berthe is pink to the ears and smiling as if she's passed an examination she was certain to fail.`,
      ] },
    clemence: { best: 'silk',
      arrive: `Wednesday. Clémence arrives at half past eight in her violet hat, with a dozen decisions behind her since breakfast and a dozen more waiting at home. At the top of the stair she stops and waits to be told what to do.`,
      silk: `Black silk round her wrists, crossed and tied behind the high back of the chair, the knot where she can neither see nor reach it. "You can't do anything now," says Anouk. "So you don't have to."

Clémence lets out a breath that seems to come up from her feet. For two hours she decides nothing at all.`,
      ribbon: `Anouk chooses everything: the chair, the tea, the violet ribbon that ties Clémence's hands in her lap, the book, the page. Clémence's only task is to say "Yes, Mistress." She says it eleven times, and each time her shoulders sink a little lower.`,
      pins: `Anouk pins her into a gown Clémence didn't choose, in a colour she would never wear, and turns her to the glass. "You don't need to like it. You only need to stand still in it." Clémence stands still and looks, and for once has no opinion at all.`,
      cuffs: `Cuffs, buckled and joined, and a place on the rug at Anouk's feet. Clémence kneels with her bound hands in her lap. She doesn't fidget, or arrange, or anticipate. She waits, which she hasn't done since she was a girl.`,
      voice: `No tools tonight. Only instructions, one at a time, in a low voice: sit, drink, close your eyes, breathe. Clémence obeys each one with the hunger of a woman starved of being told.`,
      after: [
        `Afterwards Anouk sits close beside her on the chaise and rubs the warmth back into her hands. Clémence goes very still, looking at Anouk's mouth, waiting to be told whether she may.

"No," says Anouk kindly. It's an instruction too, and Clémence smiles as if she's been given a present.`,
        `At the door Anouk fastens Clémence's collar and settles the violet hat herself, so Clémence won't have to decide the angle. Her fingers stay at her jaw a moment too long. Clémence's eyes close. Their mouths are near enough to share a breath.

"Half past ten," Anouk murmurs. "Your husband." Clémence opens her eyes, and goes.`,
        `"Tell me to kiss you," Clémence whispers at the door.

Anouk holds her face and draws her close. "Kiss me," she says. "Your hands stay folded."

Clémence obeys. It's the gentlest thing she has done all week, and the only thing she hasn't had to decide. Anouk ends it with her thumb at Clémence's jaw. "Now go home." And Clémence, who is very good at being told, goes.`,
      ] },
  };

  A3.EVENTS = [
    { id: 'a3_rosa', need: ['a3week:1'], title: `Rosa's condition`, portrait: 'rosa',
      text: `Rosa watches the walnut armoire go up the stair in pieces. She doesn't ask what it's for.

That evening, over soup, she says, "One condition."

"Go on."`,
      choices: [{ label: `"Go on."`, text: `"I don't want names. I don't want to know who they are, or what they want, or what you do. I want to know they paid, and that you ate something after." Rosa puts down her spoon. "And if anyone ever lays a hand on you that you didn't ask for, I want to know that first."

"Agreed," says Anouk. It's the easiest contract she has ever signed.` }] },

    // Vivienne: the letter comes back a week after Anouk writes
    { id: 'a3_viv_letter', need: ['ready', 'done:v_vivienne', 'client:vivienne:none'], title: `A reply`, portrait: 'vivienne',
      text: `Vivienne's reply comes by the next post, on paper that smells of orris root.

<em>Thursday, then, above the café. I don't know what to ask for. My friend said you would know. — V.</em>`,
      choices: [{ label: `Meet her on Thursday`, give: ['letter:vivienne', 'queue:a3_viv_meet'] }] },
    { id: 'a3_viv_meet', need: ['queue'], title: `The green room`, scene: 'greenroom', portrait: 'vivienne', meet: 'vivienne',
      text: `The green lamp, two chairs, a pot of Madame Lisette's bitter coffee. Vivienne keeps her gloves on and talks too quickly: about her husband, who is a good man, and his ship, which is somewhere off Chile, and the house, which is very quiet. She sleeps badly. She has always slept badly alone.

"My friend said you were strict," she says. "I suppose I could learn to like strict."

Anouk watches her hands, which haven't been still since she sat down.`,
      choices: [
        { label: `Offer her discipline, as her friend described`, give: ['meet:vivienne:wrong', 'rule:need'], text: `Anouk gives her what she asked for, gently, one evening. Vivienne endures it politely, like a guest eating a dish she doesn't care for, and sends a kind note afterwards, and doesn't come back.

Anouk writes a new line under her terms. <em>Ask what she wants. Then listen for what she needs.</em>` },
        { label: `Offer her company: a bath, her hair brushed, someone asleep beside her`, give: ['meet:vivienne:right'], text: `Vivienne's hands go still for the first time. "Is that a thing one can ask for?"

"It's a thing you can have," says Anouk. "Tuesdays. The hours are yours."` },
        { label: `Offer to teach her not to need anyone`, give: ['meet:vivienne:wrong', 'rule:need'], text: `It is good advice, and Vivienne thanks her for it and goes home and takes it, and lies awake in the quiet house, alone, exactly as before.

Anouk writes a new line under her terms. <em>Ask what she wants. Then listen for what she needs.</em>` },
      ] },

    // Hélène: word reaches her through the flower woman
    { id: 'a3_hel_letter', need: ['ready', 'word', 'a3week:3', 'done:v_basin', 'client:helene:none'], title: `A letter edged in black`, portrait: 'helene',
      text: `A letter on mourning paper, the black border a finger wide, with a posy of violets pressed inside it.

<em>Mademoiselle. You made my mourning bodice in June. You would not tighten it, though I asked you to. I have thought about that a great deal. I am told you have another trade. I would like to discuss it. — H. S.</em>`,
      choices: [{ label: `Meet her above the café`, give: ['letter:helene', 'queue:a3_hel_meet'] }] },
    { id: 'a3_hel_meet', need: ['queue'], title: `The green room`, scene: 'greenroom', portrait: 'helene', meet: 'helene',
      text: `Hélène Sarrazin lifts her veil and does not lower her eyes. Her husband died in March. Everyone has been very kind. She can't feel any of it: not the kindness, not the food, not the sun on her face. She feels as if she has been wrapped in cotton wool and put in a drawer.

"I want to be punished," she says, quite calmly. "I think I would feel that."`,
      choices: [
        { label: `Offer comfort, gently, as everyone else has`, give: ['meet:helene:wrong', 'rule:body'], text: `Anouk is gentle with her for an evening, because it seems the kind thing. Hélène sits through it like a woman in a pew, and thanks her, and leaves the fee on the chair.

She said exactly what she needed, and Anouk didn't believe her. She writes, under her terms: <em>When her words and her body disagree, I believe the body.</em> And then, more slowly: when they agree, believe them both.` },
        { label: `Offer what she asked for: punishment`, give: ['meet:helene:wrong', 'rule:nopunish'], text: `Anouk hears herself begin to agree, and stops.

"No," she says. "I don't punish grief. You haven't done anything wrong. You've only survived." Hélène looks at her for a long moment, and puts her veil down, and goes. Anouk writes the words under her terms so she will remember why she said them.` },
        { label: `Offer chosen sensation, within limits Hélène sets, and not as punishment`, give: ['meet:helene:right'], text: `"Not punishment," says Anouk. "You haven't done anything that needs punishing. But I can give you something sharp enough to feel, and you can choose every part of it, and stop it with one word."

Hélène is quiet for a long time. "Thursdays," she says at last. "My sister thinks I go to church."` },
      ] },

    // Berthe
    { id: 'a3_ber_letter', need: ['ready', 'word', 'a3week:5', 'done:v_bolt', 'client:berthe:none'], title: `A very neat letter`, portrait: 'berthe',
      text: `The handwriting is so perfect it looks engraved. Every line is ruled.

<em>Mademoiselle. I teach the senior girls at a school in the ninth. I am told you see women privately. I require correction. I will pay in advance. — B. L.</em>

There's a blot at the bottom of the page, very small. She hasn't corrected it. Anouk suspects it is the only one she has ever let stand.`,
      choices: [{ label: `Meet her above the café`, give: ['letter:berthe', 'queue:a3_ber_meet'] }] },
    { id: 'a3_ber_meet', need: ['queue'], title: `The green room`, scene: 'greenroom', portrait: 'berthe', meet: 'berthe',
      text: `Berthe Lainé sits very straight and doesn't touch the coffee. She corrects girls all day long, she says. She corrects her mother, her landlady, her own reflection. She has never once been allowed to be wrong.

"So you'll correct me," she says. "Strictly. I'd like it to be strict."`,
      choices: [
        { label: `Correct her strictly, as asked`, give: ['meet:berthe:wrong', 'rule:need'], text: `It goes well, in its way. Berthe is an excellent pupil. She takes the correction perfectly, and goes home exactly as tightly buttoned as she came, and doesn't book another evening.

<em>Ask what she wants. Then listen for what she needs.</em>` },
        { label: `Offer her permission to be wrong, where nobody can see`, give: ['meet:berthe:right'], text: `"In that room," says Anouk, "you'll get things wrong, and nothing will happen, except that I'll see it. And I won't mind."

Berthe stares at her. Then, very slowly, she takes one glove off. "The lock," she says. "I'd need to hear it turn. Twice."` },
        { label: `Offer to humiliate her`, give: ['meet:berthe:wrong', 'rule:after'], text: `Berthe goes white, and then red. She says it isn't what she meant, and Anouk realises she was right: it was what Anouk had heard, not what Berthe had said. Humiliation is not the same as permission.

Berthe leaves with her dignity, and her fee on the table, and Anouk spends the evening writing a line she should never have needed: <em>Afterwards is required, not offered.</em> Including after a mistake.` },
      ] },

    // Clémence
    { id: 'a3_cle_letter', need: ['ready', 'word', 'a3week:7', 'done:v_screen', 'client:clemence:none'], title: `A letter in another hand`, portrait: 'clemence',
      text: `It is written in a maid's careful hand, and signed with an initial.

<em>My mistress would like a fitting. After hours. She cannot write herself; her letters are read. She will come to the café on Thursday at four, in a violet hat.</em>`,
      choices: [{ label: `Meet the lady in the violet hat`, give: ['letter:clemence', 'queue:a3_cle_meet'] }] },
    { id: 'a3_cle_meet', need: ['queue'], title: `The green room`, scene: 'greenroom', portrait: 'clemence', meet: 'clemence',
      text: `Madame Clémence Roy, the notary's wife, runs a perfect house. She decides the menus, the servants, the children's lessons, the seating at dinner and the colour of the drawing-room curtains. Her husband decides everything else.

"I'm so tired," she says, and seems astonished to have said it. "Of deciding. Of being the one who knows. I don't even know what I'm asking for."`,
      choices: [
        { label: `Offer to decide everything for her, for one evening a week`, give: ['meet:clemence:right'], text: `"Wednesdays," says Anouk. "You'll come up the stair and you won't choose anything. Not the chair. Not the tea. Not when to speak."

Clémence closes her eyes. "Yes," she says. "Oh, yes."` },
        { label: `Offer to teach her to stand up to her husband`, give: ['meet:clemence:wrong', 'rule:mine'], text: `Clémence listens politely, and pays for the coffee, and says she will think about it. She doesn't write again.

Her marriage was not what she came for, and not Anouk's to mend. She adds a line to her terms: <em>What a client's husband, or her life, should be is not my business.</em>` },
        { label: `Offer her pain, so she'll feel something`, give: ['meet:clemence:wrong', 'rule:need'], text: `Clémence flinches. That isn't it, she says, not at all, and Anouk can see from her face that it isn't.

<em>Ask what she wants. Then listen for what she needs.</em>` },
      ] },

    // the street
    { id: 'a3_pruvost', need: ['regulars:1', 'a3week:6'], title: `Late visitors`, portrait: 'pruvost', talk: -4,
      text: `Monsieur Pruvost catches her in the courtyard. The laundress has mentioned carriages, he says. Ladies on the side stair, very late.

He doesn't say <em>what kind of house is this.</em> He lets the silence say it.`,
      choices: [
        { label: `"Private fittings. Some clients can only come after hours."`, text: `"Women with households don't always own their hours, Monsieur. The fitting rooms are full by day. Some fittings require discretion." She smiles. "You'd be surprised what a wedding trousseau requires."

Pruvost goes pink and asks no further questions. It is the cover she will use for the rest of her life.` },
        { label: `"My visitors are my business. The rent is paid."`, give: ['pruvost:cold'], text: `"So it is," says Pruvost. "On the day." He doesn't like it. But the rent was paid on the day, and he likes that very much.` },
      ] },
    { id: 'a3_lefort', need: ['regulars:2', 'a3week:9'], title: `Madame Lefort's girl`, portrait: 'lefort', talk: -3,
      text: `One of Madame Lefort's apprentices has been loitering in the alley at ten at night, for the third time this week. When Anouk opens the gate, the girl runs.

The next morning Lefort passes the window, and pauses, and says, "Your lamp burns very late, Mademoiselle."`,
      choices: [
        { label: `"So does yours, Madame. Twelve girls is a great deal of sewing."`, text: `Lefort's mouth thins. Anouk moves her own clients' nights around for a month, and has Rosa walk the alley at ten. The girl doesn't come back.` },
      ] },
    { id: 'a3_hands', need: ['regulars:2', 'a3week:8'], title: `Her hands`, portrait: 'rosa',
      text: `Anouk's hands are worse this autumn. Cracked at the knuckles from the irons, cut across the forefinger from the shears, and sore by midnight from the lamp work and the buckles and the brush.

Rosa sees the cut and puts carbolic on it, briskly, the way she has since Anouk was nine. That's all. It's all anyone does.`,
      choices: [{ label: `Go back to work`, text: `She wraps the finger and goes back to work. She gives all evening, every evening, to women who need it. Nobody has ever asked what Anouk needs.

She has never thought to wonder. She is very good at not wondering.` }] },
  ];
  A3.RENT_SHORT = { id: 'a3_rent', title: `The October quarter day`, portrait: 'pruvost',
    text: `The first of October. Monsieur Pruvost, the receipt book, the counter.

The tin doesn't hold the rent.`,
    choices: [
      { label: `Borrow from Rosa again`, loan: true, text: `Rosa brings down the stocking without a word. It's lighter than it was in July.` },
    ] };
  A3.SYMBOL = { title: `The violet book`,
    text: `Anouk unlocks the violet book and turns to a clean page. No name, ever. Only a mark that she'll know and nobody else will.` };

  A3.END = {
    title: `The book`,
    text: `The last Sunday of October. Rain on the roofs. The shop is busy again, now Paris has come home, and the October rent was paid.

Upstairs, Anouk turns the pages of the violet book by the fire.`,
    tiers: [
      { min: 0, text: `There are hardly any marks in it. The women she misread don't come back, and she doesn't blame them. Not every evening can be mended. But the terms at the front of the book are longer and truer than they were in August, and next time she will listen better.` },
      { min: 2, text: `There are marks on most of the pages now: a few women, on their own nights, every week. The book pays the coal and the wages when the bell is quiet. It will pay for more than that, in time.` },
      { min: 4, text: `Every night of the week but Sunday has a mark against it. For the first time since the lease, the tin is filling faster than it empties. The book has paid for the shop's winter, and there is money over.` },
    ],
    after: `The last client has gone down the stair. Anouk washes the glass, folds the cloths, banks the fire, and turns down the lamp. Her hands ache. She sits on the edge of the chaise for a minute in the dark, in the room she has made for other women to be cared for in.

Then she goes to bed in the narrow bed next door, alone, and is asleep before she can think about it.`,
    end: `End of Act III: Upstairs`,
    next: `Act IV: The Better Machine`,
  };

  // ================================================================ ACT IV: THE BETTER MACHINE
  // 1894, played in three seasons of weeks, with the months between told as a ledger.
  // Days and nights at once now: one pool of Anouk's hands a week, split between the workroom
  // downstairs and the women upstairs. Whatever she doesn't spend is rest.
  //
  // New tokens: a4at:c.w (need) chapter c (1-3), week w or later · a4ch:c (need) chapter c
  //             machine (need) she owns one · machine:cash | machine:credit | machine:lost · partner · inst:loan (give)
  const A4 = DC.ACT4 = {};

  A4.CHAPTERS = [
    { title: `Spring`, start: [1894, 2, 5], weeks: 6, rent: [1894, 3, 1], quarter: `April` },
    { title: `Summer`, start: [1894, 5, 11], weeks: 6, rent: [1894, 6, 1], quarter: `July` },
    { title: `Autumn`, start: [1894, 9, 1], weeks: 4, rent: [1894, 9, 1], quarter: `October` },
  ];
  A4.RENT = { amount: 250 };
  A4.HANDS = 16;               // Anouk's hands a week, day and night together; fatigue takes 2 each
  A4.PARTNER_HANDS = 2;        // Rosa takes the books, the buying and the bills
  A4.PARTNER_SHARE = 0.2;      // and a fifth of what the dresses bring in
  A4.PARTNER_SAVINGS = 150;    // the stocking, put into the business
  A4.WORKROOM_ROSA = 6;        // Rosa's hands at the table each week, now she runs the counter; the girls add theirs (Act II numbers)
  A4.VISIT = 3;                // a night upstairs costs more when she has also worked all day
  A4.UPKEEP = 20;              // coal and gas for the workroom, thread, needles, the girls' coffee
  A4.MACHINE_UPKEEP = 5;       // oil, needles and belts for the machine
  A4.REP_CAP = 30;
  A4.ASSIGN = 3;               // Anouk's hands per tap on an order
  A4.MACHINE = { cash: 420, inst: 30, weeks: 18, mult: 1.5 };
  A4.CLOTH = { cotton: 9, wool: 24, silk: 55 };   // Rosa buys the cloth for each order as it's taken
  A4.DUE = [2, 3, 3, 4];
  A4.GAP_RATE = 1.2;           // francs, net of cloth, per workroom hand, in the months between
  A4.GAP_NIGHTS = 0.4;         // share of the regulars' nights Anouk manages in the months between

  A4.INTRO = { title: `The Better Machine`, kicker: `Act IV · 1894`, art: 'machine',
    text: `March 1894. The shop has survived its first winter, which Monsieur Pruvost says is more than he expected, and more than most.

The bell rings most mornings now. The violet book has a mark against most nights. Anouk works by daylight in the cellar and by lamplight upstairs, and sleeps in between, when she remembers to.

Downstairs there are more orders than hands. Upstairs there are more women than nights. And on Monday a man with a bowler hat and a catalogue is coming to show her a machine.

<em>From now on there is one pool of hands each week, for the shop and the book together. Whatever she doesn't spend, she rests.</em>` };

  A4.GAPS = [
    { title: `April and May`, weeks: 8, season: 1,
      text: `The chestnuts come into leaf on the boulevard. The workroom hums from seven until dark. Upstairs, the nights go on as they have, most weeks, when Anouk can stand.

Rosa keeps the daybook. These are the sums she reads out at the end of May.` },
    { title: `August and September`, weeks: 10, season: 0.5,
      text: `Paris goes to the sea again, and the bell rings twice a day if they're lucky. The girls take turns at the hems. Anouk sleeps through two Sundays in a row and wakes up frightened, as if she has forgotten something.

Rosa reads out the summer.` },
  ];

  // ---------------------------------------------------------------- events, in order
  A4.EVENTS = [
    // spring
    { id: 'a4_agent', need: ['a4at:1.1', '!machine'], title: `The machine agent`, portrait: 'agent', scene: 'machine', machine: true,
      text: `He has a bowler hat in one hand, a catalogue in the other, and a smile he has used on four hundred dressmakers.

"Twelve hundred stitches a minute, Mademoiselle. Iron frame, steel shuttle, a treadle a child could work. Your girls will do the work of three. The house of Lefort has four of them."

Anouk looks at the drawing in the catalogue for a long time. The last time she sat at a machine she was paid by the piece, and a foreman stood behind her chair.

<em>The machine adds half again to every hand sewn in the shop.</em>` },
    { id: 'a4_partner', need: ['a4at:1.2', '!partner'], title: `Et Cie`, portrait: 'rosa', scene: 'partners',
      text: `After closing, Anouk shuts the daybook and doesn't get up.

"The sign says <em>et Cie</em>," she says. "It always did. I painted it on the first morning, and I didn't know who it meant. I do now."

Rosa goes very still.

<em>As a partner, Rosa takes over the books and the buying (+2 hands a week for Anouk) and puts her savings in (+150 fr), and Anouk's debts to her are cancelled. In return she takes a fifth of what the dresses bring in, instead of a wage.</em>`,
      choices: [
        { label: `"I want your name on the lease beside mine."`, give: ['partner'], text: `Rosa says nothing at all for a long moment. Then she goes upstairs, and comes down with the stocking, and puts it on the counter between them like a dowry.

"You'll do the cutting," she says. "I'll do the shouting. And you'll eat lunch. That's my condition, partner."

They drink to it in the empty shop, two small glasses of red wine, and Rosa tears up the slips of paper Anouk signed in July and October without reading them.` },
        { label: `"Not yet. When we're sure."`, text: `"We'll never be sure," says Rosa. "That's the trade." But she lets it go, and picks up the daybook, and the moment closes over like water.

<em>She'll ask again, Anouk thinks. And then: no. Rosa never asks for anything twice.</em>` },
      ] },
    { id: 'a4_adele', need: ['a4at:1.2'], title: `A bodice for the Opéra`, portrait: 'adele',
      text: `A dancer from the corps de ballet, twenty years old, with her hair scraped back so tightly it pulls at her eyes. She wants a practice bodice for the rehearsals. "Tight," she says. "Tighter than you think. Madame Lefort made the last one. I couldn't breathe in it, but I could hold the line."

Anouk measures her. Then she measures her again, with Adèle breathing in.`,
      choices: [
        { label: `Make it to hold her, not to stop her breathing`, give: ['adele:dress', 'fr+46', 'rep+1'], text: `She cuts it on the bias, boned at the back where the line needs holding and soft under the ribs where the breath goes. At the fitting Adèle lifts her arms, and turns, and breathes all the way down, and stares at herself in the glass.

"Oh," she says. "Oh, I can <em>dance</em> in this."

<em>+46 fr.</em>` },
        { label: `Make it as tight as she asks`, give: ['fr+46'], text: `The client is always right, and the client faints in the second hour of rehearsal and has to be carried to the wings. She doesn't come back to the shop.

<em>+46 fr. Anouk is not proud of it.</em>` },
      ] },
    { id: 'a4_margot', need: ['a4at:1.3'], title: `The girl with the sketchbook`, portrait: 'margot',
      text: `She ordered a walking skirt, paid in advance, and then asked to wait in the fitting room. When Anouk comes in with the pins, she finds her with a little sketchbook on her knee, drawing the seams of a bodice on the form.

She doesn't hide it. She looks up, and goes red, and doesn't apologise. Her wrist has a pincushion on it. Lefort's girls all wear them on the left.`,
      choices: [
        { label: `Show her the door`, give: ['margot:out'], text: `"Tell Madame Lefort that if she wants my patterns, she can come and steal them herself."

The girl goes, with her chin up. She leaves the skirt money on the chair, which Anouk didn't expect.` },
        { label: `Let her draw. "The pattern isn't the secret."`, give: ['margot:stay'], text: `"Draw all you like," says Anouk, and kneels to pin her hem. "The pattern isn't the secret. The hands are. And Lefort's girls cry too much to have good hands."

The girl stops drawing. "How do you know they cry?"

"Because you're not crying," says Anouk, "and it's taking you a great deal of effort."` },
        { label: `Ask her what she really came for`, give: ['margot:stay'], text: `"What did you come for? Not my seams."

The girl opens her mouth, and closes it, and puts the sketchbook away. "I don't know," she says, very low, as if it's the first true thing she has said all year. "I don't know what I came for."

She pays and goes. Anouk suspects she'll be back.` },
      ] },
    { id: 'a4_hortense', need: ['a4at:1.4'], title: `A gown for the Chamber`, portrait: 'hortense',
      text: `The milliner from the rue Lepic sent her, she says: "the only house in the quarter worth the climb." She's young, very composed, in kid gloves and a hat that cost more than the shop's rent.

"Mademoiselle Hortense Bellance. My father sits for Martinique in the Chamber of Deputies. He gives a reception in September, and I need a gown." A pause, perfectly judged. "Madame Lefort's house tells me they are fully engaged for the season."

She says it lightly. She doesn't need to explain what it means. Both of them know.`,
      choices: [
        { label: `"Then their loss is my season. Let me measure you."`, give: ['hortense:gown', 'fr+80'], text: `Anouk takes out her tape and measures her exactly as she measures every woman who climbs the step: shoulders, bust, waist, the long line of the back, the length of the arm from shoulder to wrist.

Hortense watches her do it, with a faint, alert stillness. At the end she pays the deposit in gold and says, "Three fittings, I suppose." "Three," says Anouk. "And you'll tell me the truth at every one."

<em>+80 fr, the deposit. The gown will be paid for in the autumn.</em>` },
      ] },
    { id: 'a4_waiting', need: ['a4at:1.5', 'hortense:gown'], title: `In the waiting room`, portrait: 'beaumont',
      text: `A first fitting for Hortense; and, waiting on the bench, a new client, a stockbroker's wife from the Chaussée-d'Antin come about an evening gown, a big order.

When Anouk comes out to fetch her, the stockbroker's wife leans close. "Mademoiselle. I wonder, might I be seen <em>privately</em>? At another hour?" Her eyes go to the fitting-room curtain, and back. "One hears this house is very accommodating."

Behind the curtain, Hortense has gone completely silent.`,
      choices: [
        { label: `"My clients are seen in the order they arrive, Madame. You're welcome to wait."`, give: ['hortense:trust', 'rep-1'], text: `The stockbroker's wife stands, and collects her gloves, and says she will take her custom elsewhere. And her friends'. She does.

When Anouk goes back behind the curtain, Hortense is standing very straight on the platform. She says nothing about it at all. But she holds still for the pins for an hour without a word of complaint, and at the door she says, "Until the second fitting, Mademoiselle," as if it were a promise.

<em>Reputation −1. Some clients are worth losing.</em>` },
        { label: `"Of course, Madame. Shall we say Thursday, at four?"`, give: ['hortense:lost', 'fr+60'], text: `The stockbroker's wife smiles and books Thursday and leaves a deposit for a very good gown.

Hortense heard every word. She finishes the fitting in perfect silence, pays for the work done so far, and sends a note the next morning: she has found another house. She doesn't say which, or why. She doesn't need to.

<em>+60 fr.</em>` },
      ] },
    { id: 'a4_terminus', need: ['a4at:1.6'], title: `The trial`, portrait: 'rosa', scene: 'newspapers',
      text: `The young man who threw a bomb into the Café Terminus in February goes on trial at the end of the month, and the newspapers are already full of him: his calm, his education, his cold little speeches from the dock. The customers talk of nothing else. One of them won't sit near the window.

Rosa won't take the omnibus past the Gare Saint-Lazare. "It's not the bombs," she says. "It's what they'll do to all of us afterwards, to catch the next one."`,
      choices: [{ label: `Go back to work`, text: `Anouk thinks of her side stair, and the women who climb it after dark, and the kind of man who writes down who comes and goes from a house.

She goes back to work.` }] },

    // summer and autumn: dated events first, then the women's stories, which can spill into autumn
    { id: 'a4_agent2', need: ['a4ch:2', '!machine'], title: `The agent, again`, portrait: 'agent', scene: 'machine', machine: true,
      text: `The bowler hat again, and the catalogue, and the smile slightly worn at the edges.

"Madame Lefort has bought a fifth," he says. "I mention it only in passing."` },
    { id: 'a4_carnot', need: ['a4at:2.3'], title: `The President`, scene: 'newspapers',
      text: `The newspapers come out on Monday morning edged in black. President Carnot has been stabbed in Lyon, in his carriage, by a young Italian anarchist with a knife hidden in a newspaper. He died in the night.

By noon there are crêpe bands on the omnibus horses. By two, the first woman is at the counter wanting a mourning bodice by Friday. By five there are four of them.`,
      choices: [{ label: `Take the mourning orders`, give: ['mourning'], text: `The workroom smells of black wool for a fortnight. Anouk cuts mourning for a man none of her clients ever met, and thinks of Hélène, who mourns for someone she did.

<em>Mourning orders will fill the counter for a while.</em>` }] },
    { id: 'a4_commissaire', need: ['a4at:2.5'], title: `The commissaire`, portrait: 'commissaire',
      text: `The commissaire of the quarter calls in person, at eleven in the morning, with his sash and his notebook and the courtesy of a man who does not need to be courteous.

Under the new laws, he explains, he keeps a list of every house in the quarter: lodgers, visitors, comings and goings after dark. Purely a precaution. Anarchists hide in the most respectable places. And a neighbour has mentioned that this house has a great many lady visitors, very late, by the side stair.`,
      choices: [
        { label: `"Private fittings, Monsieur. Trousseaux, mourning, the Opéra. Ladies with households can't always come by day."`, give: ['talk:cover'], text: `She shows him the order book, which is real, and the Opéra receipt for Adèle's bodice, which is real, and Rosa brings him coffee, which is excellent.

He writes something in his notebook anyway. He doesn't say what. But he leaves, and he doesn't come back that summer.` },
        { label: `"My visitors are women, Monsieur. Do you suspect them of carrying bombs in their reticules?"`, give: ['talk:cover', 'watched'], text: `He smiles, thinly, and writes in his notebook for rather a long time.

"Women have done stranger things, Mademoiselle. Good day." Rosa watches him down the street, and doesn't speak to Anouk until supper.

<em>He'll remember the address.</em>` },
      ] },

    { id: 'a4_note', need: ['a4at:3.1', 'hortense:trust'], title: `A note on good paper`, portrait: 'hortense',
      text: `<em>Mademoiselle. The reception was on Saturday. Three ministers' wives asked who made my gown, and the wife of the Minister of Commerce asked twice. I told them. Expect them.

The balance is enclosed. — H.B.</em>

And underneath, smaller, in a hand that has suddenly stopped being perfect:

<em>I laughed out loud at dinner. Twice. Nobody died.</em>`,
      choices: [{ label: `Put the note in the drawer that locks`, give: ['ministers', 'fr+180', 'rep+3'], text: `<em>+180 fr, the balance of the gown. Reputation +3. Grander clients will begin to climb the step.</em>` }] },
    { id: 'a4_opera', need: ['a4at:3.2', 'client:adele:regular'], title: `A ticket to the Opéra`, portrait: 'adele', scene: 'opera',
      text: `An envelope from the Opéra, with a ticket in it for the gallery, the highest and cheapest seats in the house, and two words: <em>Please come.</em>

It's a Wednesday. There are orders due on Saturday.`,
      choices: [
        { label: `Go`, give: ['bond:adele', 'hands-3'], text: `From the gallery Adèle is a white speck far below, and then the music changes and the speck runs forward into the light alone, and for four minutes she doesn't shake at all.

Anouk sits through the rest of the ballet with her hands in her lap, and walks home up the hill in the dark, and sews until three.

<em>−3 hands this week. Adèle will know she came.</em>` },
        { label: `Send flowers instead, and work`, give: ['fr-5'], text: `Violets, a small posy, delivered to the stage door with no card. Adèle will know who sent them.

The orders are ready on Saturday. Anouk thinks about the white speck she didn't see, more than she expected to.` },
      ] },
    { id: 'a4_paper', need: ['a4at:3.3'], title: `The newspaper on the counter`, scene: 'newspapers',
      text: `A client waiting for her fitting reads aloud from <em>La Libre Parole</em> to pass the time, the way other women read the fashion pages: an officer arrested for treason, the paper says, and of course the paper says what it always says, that the Jews are at the bottom of it, as they are at the bottom of everything.

Anouk is kneeling at the hem. Her mother's mother came from somewhere east of Strasbourg, and spoke a language Anouk never learned. Nobody on this street knows that. Anouk doesn't think about it from one year to the next.

She thinks about it now.`,
      choices: [{ label: `Finish the hem`, text: `She sets the pins, every one, a finger apart, and doesn't say a word. When the client has gone, Rosa folds the newspaper very small and puts it in the stove.

Neither of them mentions it. Rosa makes coffee, and puts sugar in Anouk's without asking, which she hasn't done since Anouk was a girl.` }] },
    { id: 'a4_winter', need: ['a4at:3.4'], title: `Rosa, at the window`, portrait: 'rosa',
      text: `The last week of October. Rain on the glass, and the workroom lamps lit at four.

"The orders stop in December," Rosa says, watching the street. "They always do. Every house in Paris goes quiet between the New Year's gowns and Easter. You've never had a winter with this many mouths to feed and a machine to pay for."`,
      choices: [{ label: `"Then we'd better be ready."`, text: `"Nobody's ever ready," says Rosa. "That's the trade. And count yourself among the mouths. You always forget to."` }] },
    { id: 'a4_hortense2', need: ['a4at:2.1', 'hortense:trust'], title: `The second fitting`, portrait: 'hortense',
      text: `Sapphire silk, the bodice pinned close, the sleeves still in muslin. Hortense stands on the platform with her arms out while Anouk sets the shoulder.

"It's beautiful," she says to the mirror. Then, in exactly the same tone, "My father's colleague from Guadeloupe will say it makes me look like a Republican monument. He says it about everything. He once said it about a cheese."

Anouk laughs, and pricks her own thumb. Hortense's mouth twitches, and then she stops herself, sharply, the way a person stops on a stair they thought was there.`,
      choices: [{ label: `"You're allowed to be funny here."`, give: ['hortense:laughed'], text: `"Am I?" says Hortense, and looks at her in the glass. "One so rarely is."

She doesn't say anything else funny for the rest of the fitting. But she doesn't stop smiling, either.` }] },
    { id: 'a4_hortense3', need: ['a4at:2.4', 'hortense:laughed', 'client:hortense:none'], title: `The last fitting`, portrait: 'hortense',
      text: `The gown is finished but for the hem. Hortense stands on the platform in sapphire silk, and Anouk kneels to pin it, a pearl head every three fingers.

Hortense is quiet for a long time. Then, very low, looking straight ahead into the glass:

"The violets. The ones the flower woman sells. Is it true, what they say?"

Anouk sets the last pin. She doesn't look up.`,
      choices: [{ label: `"It's true. Thursday, above the Café Lisette."`, give: ['letter:hortense', 'queue:a4_hortense_meet'] }] },
    { id: 'a4_hortense_meet', need: ['queue'], title: `The green room`, portrait: 'hortense', scene: 'greenroom', meet: 'hortense',
      text: `Hortense takes off her gloves one finger at a time and lays them side by side on the table, perfectly straight.

"I'd like something severe," she says. "I'm told that's what you do." She folds her hands. "I'm very good at enduring things. I imagine I'd be a very satisfactory client."`,
      choices: [
        { label: `Offer her severity, as she asks`, give: ['meet:hortense:wrong', 'rule:endure'], text: `She takes it perfectly, as she takes everything: straight-backed, without a sound. She thanks Anouk at the door with flawless courtesy, and doesn't come back.

Anouk sits for a long time afterwards, and then writes: <em>Don't give a proud woman one more thing to endure.</em>` },
        { label: `Offer her rest: a bath, sleep, to be looked after`, give: ['meet:hortense:wrong', 'rule:need'], text: `"I can sleep at home, Mademoiselle," says Hortense, kindly, and pays for the coffee, and goes.

<em>That was Vivienne's need, not hers. Ask what she wants. Then listen for what she needs.</em>` },
        { label: `"I'm going to tease you, and make you wait, and you're going to lose an argument for the first time in your life."`, give: ['meet:hortense:right'], text: `Hortense stares at her. Then she laughs, out loud, helplessly, with her hand over her mouth, and looks astonished at herself.

"That's not severe," she says, when she can.

"No," says Anouk. "It's much harder. Fridays."` },
      ] },
    { id: 'a4_adele_letter', need: ['a4at:2.1', 'adele:dress', 'client:adele:none'], title: `A letter from the Opéra`, portrait: 'adele',
      text: `<em>Mademoiselle. They have given me the solo in the autumn ballet. I can't sleep. I can't eat. I shake so badly in the wings that the ballet master says I'll fall off the stage. A girl in the corps says you can help with that, though she wouldn't say how, and went pink. Please. — Adèle</em>

A posy of violets is pressed in the fold. The corps de ballet, it seems, has its own flower woman.`,
      choices: [{ label: `Meet her above the café`, give: ['letter:adele', 'queue:a4_adele_meet'] }] },
    { id: 'a4_adele_meet', need: ['queue'], title: `The green room`, portrait: 'adele', scene: 'greenroom', meet: 'adele',
      text: `Adèle can't sit still. She sits on her hands to stop them shaking, and then on the edge of the chair, and then she gets up and stands at the window in fourth position without noticing.

"Everyone tells me to relax," she says. "The ballet master. My mother. The other girls. I don't know how. I've never once been allowed to stop holding myself up."`,
      choices: [
        { label: `Offer her somewhere to rest: sleep, warmth, nothing asked`, give: ['meet:adele:wrong', 'rule:still'], text: `She tries, for an evening. She lies on the chaise as stiff as a board and doesn't sleep a wink, and apologises for it, and goes home more frightened than she came.

Anouk writes a new line under her terms: <em>Some women can't be given rest. They have to be given a shape to rest in.</em>` },
        { label: `Offer her structure: stillness, held for her, counted, until her body learns it can stop`, give: ['meet:adele:right'], text: `"I'll tell you exactly where to stand," says Anouk, "and exactly how long, and I'll count it for you. You won't have to hold anything. I'll hold it."

Adèle stops moving for the first time since she sat down. "Mondays," she says. "There's no performance on Mondays."` },
        { label: `Offer to push her, hard, until she breaks through it`, give: ['meet:adele:wrong', 'rule:need'], text: `Adèle has been pushed hard every day since she was nine. She thanks Anouk, politely, the way she would thank the ballet master, and goes home and is sick with nerves before the next rehearsal.

<em>Ask what she wants. Then listen for what she needs.</em>` },
      ] },
    { id: 'a4_margot_back', need: ['a4at:2.1', 'margot:stay', 'client:margot:none'], title: `Margot, at closing`, portrait: 'margot',
      text: `The girl with the sketchbook, at the door at closing time, in the rain. Her name is Margot Vasseur. Madame Lefort did send her, she says at once, and she hasn't drawn a single seam for her since.

"I keep thinking about what you said. That I didn't know what I came for." She swallows. "I heard what the violets mean. I don't know what I want from it. I only know I want <em>something</em>, and I've no idea what shape it is."`,
      choices: [{ label: `"Then we'll find the shape. Thursday, above the café."`, give: ['letter:margot', 'queue:a4_margot_meet'] }] },
    { id: 'a4_margot_meet', need: ['queue'], title: `The green room`, portrait: 'margot', scene: 'greenroom', meet: 'margot',
      text: `Margot talks quickly and well about everything except herself: Lefort's workroom, the girls who cry, the forewoman who pinches. When Anouk asks what she would like, she laughs, and stops, and looks at her hands.

"Nobody's ever asked me that. Not about anything. I've been told what to want since I was eleven. And now I can't tell what's mine."`,
      choices: [
        { label: `Offer her a list, and let her choose from it`, give: ['meet:margot:wrong', 'rule:shape'], text: `Margot reads the list three times and can't choose anything from it. In the end she chooses what she thinks Anouk would like her to choose, which is the very thing she came here to stop doing.

Anouk writes: <em>A woman who can't name her desire needs a shape to discover it in, not a menu.</em>` },
        { label: `Offer her structure: Anouk will decide the shape, and watch what she leans toward`, give: ['meet:margot:right'], text: `"Don't choose," says Anouk. "I'll give it a shape, a little at a time, and you'll tell me where it fits and where it pinches. Like a toile. We'll learn what you want the way I learn a body: by fitting it."

Margot lets out a breath she seems to have been holding for fourteen years. "Sundays," she says. "It's the only evening Lefort doesn't own."` },
        { label: `Offer to teach her to stand up to Lefort`, give: ['meet:margot:wrong', 'rule:mine'], text: `Margot listens, and nods, and goes back to Lefort's workroom on Monday, and nothing changes, because that was never what she came for.

<em>What a client's life should be is not my business.</em>` },
      ] },
  ];

  // shown at the start of a week when Anouk has run herself into the ground (repeatable)
  A4.EAT = { title: `"Eat."`, portrait: 'rosa', scene: 'eat',
    text: `Rosa finds her at dawn, asleep at the worktable with her head on her arms and a half-finished bodice under her hand. The lamp has burned dry.

Rosa doesn't say anything. She puts the bowl of soup down beside Anouk's elbow, and sits, and waits until she wakes.

"Eat," she says.

<em>This week Anouk works half her hands, and every night upstairs is cancelled.</em>`,
    again: `The worktable again, at dawn. The soup again. Rosa's face, which is worse than anything she could say.

"Eat."

<em>This week Anouk works half her hands, and every night upstairs is cancelled.</em>` };
  A4.MACHINE_SHORT = { id: 'a4_inst', title: `The instalment`, portrait: 'agent',
    text: `The agent's clerk, with the receipt book. Thirty francs, on the Saturday, as agreed.

The tin doesn't have thirty francs.`,
    choices: [
      { label: `Borrow it from Rosa`, give: ['inst:loan'], text: `Rosa pays it out of her own purse, and writes it down, and says nothing at all, which is worse.` },
      { label: `Let them take the machine back`, give: ['machine:lost'], text: `Two men and a cart, on the Monday. Everything she has paid is gone with it. The girls watch from the workroom door as it goes up the stair in pieces, and nobody says a word.` },
    ] };
  A4.RENT_SHORT = { id: 'a4_rent', title: `The quarter day`, portrait: 'pruvost',
    text: `Monsieur Pruvost, the receipt book, the counter.

The tin doesn't hold the rent.`,
    choices: [{ label: `Borrow from Rosa`, loan: true, text: `Rosa brings down what is left of the stocking. It's very light now.` }] };

  A4.END = {
    title: `The machine at night`,
    text: `The first of November. All Saints' Day, the shop shut, the bells of Saint-Pierre going on the hill.

Anouk goes down to the cellar anyway, and lights one lamp.`,
    machine: `She sits at the machine. She doesn't sew. She sets her foot on the treadle and lets the wheel turn, slowly, the sound filling the room.`,
    noMachine: `There's no machine. She sits at the old cutting table instead and lays her hands flat on it, and thinks of the factory, and of Lefort's machines humming in the rue de Provence, and decides she doesn't regret it. Mostly.`,
    tiers: [
      { min: -99999, text: `It isn't paid for. Neither is very much else. The tin is thin, and there is Rosa's ledger of loans, and the winter coming. She sits and does sums in her head, and the sums don't come out.` },
      { min: 1000, text: `The year has paid for itself, just about. The orders were good, and the nights were good, and the tin holds enough for the winter, if the winter is kind. Winters, Rosa says, are never kind.` },
      { min: 2800, text: `The year has been good to them. The tin is heavier than it has ever been, the book is full, and Deschamps et Cie has a name in rooms Anouk will never enter. She should feel safe. She tells herself she does.` },
    ],
    after: `Upstairs the violet book lies in the drawer that locks. Downstairs the workroom is the fastest in the quarter. She has built two houses on one staircase, and she runs up and down it all day and half the night.

She owns a machine, she thinks, or the machine owns her. She says it both ways round, the second time aloud, to hear which one sounds true.`,
    end: `End of Act IV: The Better Machine`,
    next: `Act V: No Right to Survive`,
  };

  // ---------------------------------------------------------------- the new women of the violet book
  Object.assign(A3.RULES, {
    still: `Some women can't be given rest. They have to be given a shape to rest in.`,
    shape: `A woman who can't name her desire needs a shape to discover it in, not a menu.`,
    endure: `Don't give a proud woman one more thing to endure.`,
  });
  Object.assign(A3.CLIENTS, {
    adele: { name: `Adèle`, fee: 30, talk: 1, night: `Monday`, symbols: ['╱', '◠', '❘'] },
    margot: { name: `Margot`, fee: 25, talk: 1, night: `Sunday`, symbols: ['⌗', '◇', '⋯'] },
    hortense: { name: `Hortense`, fee: 60, talk: 2, night: `Friday`, symbols: ['✶', '∾', '◐'] },
  });
  Object.assign(A3.NIGHTS, {
    adele: { best: 'pins',
      arrive: `Monday. Adèle comes up the stair still smelling of resin from the rehearsal room, with her hands already beginning to shake.`,
      pins: `A pin fitting, of nothing in particular: a length of muslin draped over her shoulders and pinned to the shape of her, pin by pin, while she stands on the platform. "Don't move," says Anouk. "Not a finger. I'll tell you when."

Adèle can hold first position for an hour without blinking; she's done it since she was nine. But this is different. This time someone else is holding the line for her. By the fortieth pin her hands have stopped shaking.`,
      ribbon: `A violet ribbon tied round her ankles, loose, a bow. "Don't dance," says Anouk. "Your feet are mine tonight." Adèle laughs, nervously, and then stops laughing, and sits on the rug with her bound feet in front of her, and doesn't dance, and it's the most restful hour she's had in a month.`,
      cuffs: `Cuffs, and her arms lifted and fastened above her, the way she holds them in fifth position, except that now she doesn't have to hold them. The leather holds them. Adèle lets her full weight hang in it, and for the first time in her life her arms don't ache.`,
      silk: `Black silk, wrist to wrist, and the chair, and the count. Ten. Then twenty. Adèle sits absolutely still because she has been told to, not because she's holding herself together, and somewhere around thirty she starts to cry, quietly, with relief.`,
      voice: `No tools tonight. Only a count, in a low steady voice, and instructions for where to put each part of her: the chin, the shoulders, the hands, the breath. Adèle follows them with a dancer's precision, and by the end she's lying flat on the rug, doing nothing at all, as instructed.`,
      after: [
        `Afterwards Anouk sits her by the fire with a blanket and a glass of sugared water. Adèle's knees are drawn up, her bun come loose at last. She looks at Anouk with enormous, grateful eyes, and leans toward her a little, as if she would like to be closer and doesn't know whether that's allowed.

Anouk tucks the blanket round her shoulders instead. "Monday," she says.`,
        `At the door Adèle turns, rising onto her toes without meaning to, so that her face is suddenly level with Anouk's, very close. They're both surprised.

Anouk puts a hand flat between her shoulder blades, steadying her, and holds her there a moment, a breath apart. Then she sets her back down on her heels. "Feet on the ground," she says softly. "Go home and sleep."`,
        `"May I?" Adèle whispers at the door. She has learned to ask.

"Yes. Stand still." Adèle stands still, perfectly, a dancer's stillness, and lets Anouk come to her. The kiss is brief and very gentle, and Adèle doesn't move a finger through it, not one. When it ends she lets out the breath she has been holding all week.`,
      ] },
    margot: { best: 'silk',
      arrive: `Sunday. Margot comes up the stair still in her work dress from Lefort's, the pincushion still on her wrist. She always forgets to take it off. Tonight Anouk takes it off for her, at the top of the stair.`,
      silk: `Black silk, a little at a time: one wrist; then both; then her wrists to the high back of the chair. At each knot Anouk stops and asks, "Where does it fit? Where does it pinch?"

Margot has to think about the answer. That's the point. By the third knot she knows, and says so, and her face when she says it is the face of a woman reading her own handwriting for the first time.`,
      ribbon: `Anouk gives her a ribbon and tells her to tie it wherever she likes on herself. Margot holds it for a long time. Then she ties it round her own wrist, and looks at it, and holds the wrist out to Anouk, and says, "There. I think that's what I want." It's a start.`,
      pins: `A fitting, in reverse: Anouk pins a toile to Margot, and at every pin Margot must say whether she wants it there. Yes; no; tighter; no. By the end the toile is a strange, lopsided thing, and Margot looks at it in the glass and says, astonished, "That's me, isn't it?"`,
      cuffs: `The cuffs, buckled on, and Margot stares at them, and frowns, and says, "No. Not these," and Anouk unbuckles them at once, and Margot stares at her in amazement. Nobody has ever stopped anything because she said no. They spend the rest of the evening on that.`,
      voice: `No tools tonight. Questions, one at a time, the kind with no wrong answers: what she'd eat if she could eat anything, what colour she'd wear, what she'd do with a Sunday that was hers. Margot answers slowly, and then faster, and at the end she says, "I didn't know I knew any of that."`,
      after: [
        `Afterwards, by the fire, Margot sits close beside her on the chaise, closer than she needs to, and looks at Anouk's mouth, and then at her own hands, and then at Anouk's mouth again. She can't decide.

"You don't have to decide tonight," says Anouk, and kisses her hand, and sends her home.`,
        `At the door Margot says, "I think I know what I want now. One of the things." She leans in, so close their noses nearly touch, and stops, uncertain, waiting to see if she's right.

Anouk holds her there a moment, a hand light on her jaw. "Next Sunday," she says against her cheek. "Ask me properly."`,
        `"I want to kiss you," says Margot, at the door. Not a question. A woman who knows what she wants.

"Hands behind you, then." Margot clasps them behind her back, and kisses her, firmly, with her eyes open, as if she wants to watch herself want something. Anouk lets her, and ends it, and smiles. "Good," she says. "That one was all yours."`,
      ] },
    hortense: { best: 'voice',
      arrive: `Friday. Hortense comes up the stair in kid gloves and a perfect hat, and at the top she stops, and visibly, deliberately, lets her shoulders drop half an inch. It's the most indecorous thing Anouk has ever seen her do.`,
      voice: `No tools tonight, only Anouk's voice, and a game. Hortense must keep a perfectly straight face while Anouk tells her, gravely and in detail, about the Guadeloupe deputy's cheese. Every time she smiles, she pays a forfeit: a glove, a hairpin, a shoe, one at a time, on the table, perfectly straight.

She loses the first glove in under a minute. By the end she has lost both shoes and half her hairpins and is laughing so hard she has to lie down on the rug.`,
      ribbon: `A violet ribbon over her eyes, and Anouk's voice moving round the room, never where she expects it. "Guess where I am." She's wrong every time. It drives her mad. It's the best evening she's had in Paris.`,
      pins: `Anouk pins her into a ridiculous hat: muslin and feathers and a whole ostrich plume, pinned at a terrible angle. "Hold still. Don't laugh. If you laugh, the pins fall out." She lasts nine seconds.`,
      cuffs: `The cuffs, and her hands fastened in her lap, and an argument: Anouk takes the wrong side of every question, outrageously, and Hortense isn't allowed to wave her hands about to make her point. It's torture. She loses. She's delighted.`,
      silk: `Black silk at her wrists, and a book held in front of her that Anouk reads aloud from, very slowly, stopping at the best part of every sentence and waiting. And waiting. "Please," says Hortense at last, outraged. "That's better," says Anouk, and turns the page.`,
      after: [
        `Afterwards she's lying on the rug with her hair half down, still hiccuping with laughter, and Anouk kneels beside her to hand her the glass of water. Hortense looks up at her, very close, and her laughter goes quiet, and her eyes go to Anouk's mouth.

"Not tonight," says Anouk, and smiles, and puts her gloves back in her hands, one, two, perfectly straight.`,
        `At the door Hortense says, "I suppose if I asked you to kiss me, you'd make me ask three times."

"At least," says Anouk. She leans close, close enough that Hortense's breath catches, and waits. Hortense opens her mouth to ask, and laughs instead, helplessly, against Anouk's cheek, and goes down the stair still laughing.`,
        `"May I kiss you?" says Hortense, at the door, very dignified.

"Ask again."

"May I <em>please</em> kiss you?"

"Once more."

"Anouk Deschamps, if you don't let me kiss you, I'll tell the Guadeloupe deputy where you live." She's laughing too hard to finish. Anouk lets her, then, hands clasped behind her back as instructed, and the kiss is mostly laughter, and entirely hers.`,
      ] },
  });

  // ================================================================ ACT V: NO RIGHT TO SURVIVE
  // Winter 1894–95, thirteen weeks, played on the Act IV engine (S.a4 carries on, with act: 5).
  // Anything not set here is read from ACT4 through the prototype.
  // Canon kept: the violet book pays the wages [29 †]; Rosa learns where the money comes from but
  // not how much [4]; "I am not ashamed of a single franc" [29 †]. Eve's firsts are not used:
  // nobody tends Anouk's hands, she never falls asleep on a client, and she never wants to stay in a kiss.
  //
  // New tokens: at:c.w / ch:c (need) aliases of a4at / a4ch · poor (need) under 150 fr in the tin
  //             fire:<girl> · rosasick:N · coalgift · pawn:ring · pawn:machine · redeem · margot:free · margot:piece (give)
  const A5 = DC.ACT5 = Object.create(A4);

  A5.CHAPTERS = [{ title: `Winter`, start: [1894, 11, 3], weeks: 13, rent: [1895, 0, 1], quarter: `January` }];
  A5.DEMAND = [2, 2, 2, 1, 1, 0, 0, 0, 0, 0, 1, 1, 1];          // clients at the counter, week by week, before chance
  A5.COAL = [12, 12, 14, 16, 16, 18, 18, 20, 20, 30, 30, 24, 16]; // the stove, week by week; February 1895 froze the Seine
  A5.EXTRA = { fee: 35, hands: 3, max: 2, talk: 1 };            // another evening upstairs
  A5.DOCTOR = 25;
  A5.UPKEEP = 35;              // lamp oil and gas for the long dark, bread dearer every week
  A5.PAWN = { ring: 40, machine: 180, redeem: 200 };
  A5.MARGOT_PIECE = { hands: 4, wage: 8 };

  A5.INTRO = { title: `No Right to Survive`, kicker: `Act V · Winter 1894`, art: 'winter',
    text: `December 1894. The last of the New Year's gowns are on the tables. After them, Rosa says, nothing until Easter. Every house in Paris goes quiet in January, and the small ones go under.

The wages are due every Saturday all the same. So are the coal man, the baker and Monsieur Pruvost.

Anouk has been here before, at the factory, at the back of a queue, with her hands wrapped in rags. She is not going back. Whatever it takes.

<em>The orders will dry up. The violet book will not. This winter, Anouk can open another evening upstairs when the shop needs it, for 3 hands and the risk of the street talking.</em>` };

  A5.EVENTS = [
    { id: 'a5_gowns', need: ['at:1.1', 'ministers'], title: `The New Year's gowns`, portrait: 'hortense',
      text: `A note on good paper, and behind it three carriages in a week, on a street that has never seen one: the ministers' wives, sent by Hortense, wanting gowns for the receptions on New Year's Day.

They want them in three weeks. They want them perfect. They don't ask the price.`,
      choices: [
        { label: `Take all three, and sew through the nights`, give: ['fr+160', 'hands-5', 'rep+2'], text: `Three gowns in three weeks, with the girls on the skirts and Anouk on every bodice herself, by lamplight, until the needle blurs.

<em>+160 fr. −5 hands this week.</em>` },
        { label: `Take one, and do it well`, give: ['fr+60', 'hands-2', 'rep+1'], text: `One gown, for the Minister of Commerce's wife, who asked twice. It's the best thing the shop has made.

<em>+60 fr.</em>` },
      ] },
    { id: 'a5_camille', need: ['at:1.3'], title: `Camille`, portrait: 'camille',
      text: `Anouk goes to her sister's on a Thursday, when Marcel is away. Camille's kitchen is cold. Jeanne, four years old and solemn, has outgrown her coat; her wrists stick out of the sleeves, red with chilblains. The baby is asleep in a drawer lined with a shawl.

On the shelf, behind the flour, the blue preserves jar. Camille sees her look at it and says, "Don't."`,
      choices: [
        { label: `Make Jeanne a coat from the shop's wool remnants`, give: ['hands-3'], text: `She measures Jeanne with a piece of string, there in the kitchen, and makes the coat at night: grey wool, a hood, buttons from the button box. Big enough for two winters.

Camille doesn't say thank you. She puts Jeanne in it and looks at her for a long time, and that is thank you.` },
        { label: `Put ten francs in the jar while Camille's back is turned`, give: ['fr-10'], text: `Ten francs, folded small, under the other coins. Camille will find it on Sunday, and know, and say nothing, and the jar will be a little heavier for whatever she's saving for.

Anouk knows what she's saving for. Neither of them has ever said it aloud.` },
      ] },
    { id: 'a5_reveillon', need: ['at:1.4'], title: `Christmas Eve`, portrait: 'rosa',
      text: `The workroom on Christmas Eve, the stove lit, the tables cleared. Rosa has brought a bottle from somewhere. The girls are dressed for midnight Mass at Saint-Pierre, and nobody wants to go home to a cold room.

At the market on the rue Lepic there's a goose in the poulterer's window. Eight francs.`,
      choices: [
        { label: `Buy the goose`, give: ['fr-8', 'fatigue-1'], text: `They roast it in the baker's oven for a sou, and eat it on the cutting table with their fingers, and Bernadette laughs at something Rosa says, out loud, for the first time anyone can remember.

<em>For one night nobody counts anything.</em>` },
        { label: `Hot chestnuts from the brazier on the corner`, give: ['fr-1'], text: `Two paper cones of chestnuts, too hot to hold. They pass them round the stove and burn their fingers and sing, badly, until the bells start.` },
      ] },
    { id: 'a5_layoff', need: ['at:1.5'], title: `The first week of January`, portrait: 'rosa', scene: 'cold-workroom', layoff: true,
      text: `Rosa closes the daybook. "There's nothing on the tables after Friday," she says. "Nothing coming. I've done this sum four ways. We can't carry the workroom through January on what the shop brings in."

She doesn't look at Anouk. "Every house in Paris lets girls go in January. It's not a crime. It's the trade."` },
    { id: 'a5_rosa', need: ['at:1.6'], title: `Rosa's cough`, portrait: 'rosa-ill',
      text: `Rosa has been coughing since Christmas and denying it. On Monday she comes down the stair grey-faced, sits at the daybook, and can't hold the pen.

"It's nothing," she says, and coughs until she has to hold the table.`,
      choices: [
        { label: `Fetch the doctor from the rue des Abbesses (−25 fr)`, give: ['fr-25', 'rosasick:2'], text: `Bronchitis, he says, and mustard plasters, and steam, and bed, and no arguing. Rosa argues. He wins, narrowly.

<em>Rosa is in bed for two weeks. The workroom loses her hands, and the books are Anouk's again.</em>` },
        { label: `Nurse her yourself: steam, soup, and bed`, give: ['rosasick:3', 'fatigue+1'], text: `Anouk makes her soup and sits by her bed at night with the kettle steaming, the way Rosa sat by her when she was nine and had the fever.

"Go to bed," says Rosa, every hour. Anouk doesn't.

<em>Rosa is in bed for three weeks. Anouk is tired.</em>` },
      ] },
    { id: 'a5_margot', need: ['at:1.6', 'client:margot:regular'], title: `Margot, laid off`, portrait: 'margot',
      text: `Lefort has let half her workroom go for January, and Margot with them. She comes up the stair on Sunday with the fee in her hand anyway, every coin of it, and Anouk knows exactly what it's costing her.`,
      choices: [
        { label: `"Keep it. Your Sundays are yours until spring."`, give: ['margot:free', 'bond:margot'], text: `Margot looks at the coins in her palm, and then at Anouk, and closes her hand very slowly.

"I'll pay it back," she says. "Every Sunday of it." Anouk doesn't doubt it.

<em>Margot's nights are free until spring.</em>` },
        { label: `Give her the hems to sew at home, as piecework, and keep the book separate`, give: ['margot:piece'], text: `"I've hems that need doing," says Anouk, "and you've good hands. Piecework, paid by the week, sewn at home. That's the shop. Sundays are something else, and we won't mix them."

Margot nods. She understands exactly. It's the first thing she's chosen for herself in a month.

<em>Margot sews 4 hands a week at home for 8 fr. Her Sundays go on as before.</em>` },
      ] },
    { id: 'a5_snow', need: ['at:1.7'], title: `Footprints`, portrait: 'anouk-winter', scene: 'winter',
      text: `Snow in the night, and in the morning Rosa stands at the window of the shop with her shawl over her head, looking at the street.

One clean line of footprints leads past the shop door and up the side stair. Small boots, a woman's. They come down again an hour before dawn.

"Anyone can count those," says Rosa.`,
      choices: [
        { label: `Sweep the side stair after every visitor, all winter`, give: ['talk:cover', 'fatigue+1'], text: `A broom by the side door, and Anouk on the stair at midnight and at four in the morning, in her shawl, sweeping the snow smooth.

<em>The street stays quiet. Anouk is more tired.</em>` },
        { label: `Let it snow`, give: ['watched'], text: `"Let them count," says Anouk. "Half the street has a side stair."

Rosa doesn't answer. The concierge across the road takes a great interest in the weather all January.` },
      ] },
    { id: 'a5_pawn', need: ['at:1.3', 'poor'], title: `The Mont-de-Piété`, portrait: 'pawnclerk', pawn: true,
      text: `Rosa reads out the week ahead: the wages, the coal, the baker. The tin doesn't hold it.

There's a pawn office on the rue de Clignancourt, with a queue down the stairs every morning in winter. Anouk has stood in it before.` },
    { id: 'a5_coal', need: ['at:1.9', 'client:vivienne:regular'], title: `A cart of coal`, portrait: 'vivienne', scene: 'stove',
      text: `The coldest week anyone can remember. The water jug freezes on the washstand upstairs.

On Tuesday morning a coal cart stops outside the shop, and two men carry sack after sack down to the cellar. Paid for, they say. No name. No note.

Only one woman in the violet book knows what it is to be cold in a house where nobody comes.`,
      choices: [{ label: `Light the stove`, give: ['coalgift'], text: `The girls stand round the stove with their hands out and their eyes shut. Nobody asks where the coal came from. Anouk doesn't say.

On Tuesday evening Vivienne comes up the stair as usual and doesn't mention it either.

<em>No coal to buy for three weeks.</em>` }] },
    { id: 'a5_seine', need: ['at:1.10'], title: `The Seine freezes`, portrait: 'coalman', scene: 'seine',
      text: `By the second week of February the Seine is frozen from bank to bank in great grey slabs, and all Paris goes down to the quays to look at it. Men walk out onto the ice. A newspaper says a family of wolves has been seen in the Bois de Vincennes, which nobody believes.

Coal is thirty francs a week now, when it can be had at all.`,
      choices: [{ label: `Go down to the river with the girls`, text: `They walk down on Sunday, all of them, arm in arm on the slippery streets: Rosa, the girls, Anouk. They stand on the Pont Neuf in the white silence and look at a river that has stopped.

"It'll move again," says Rosa. "It always does." She means the river. She doesn't only mean the river.` }] },
    { id: 'a5_ledger', need: ['at:1.12'], title: `Not a single franc`, portrait: 'rosa', scene: 'ledger',
      text: `Late on Saturday, the girls gone home, the lamp turned low. Rosa sits at the kitchen table with the ledger open and her finger on a column.

"There were no orders in January," she says. "Not one worth the name. And the wages were paid every Saturday. And the coal. And Pruvost." She turns the ledger round so Anouk can see it. "I keep the books, Anouk. I know where the shop's money comes from. I'd like to know where the rest came from."

She knows. Of course she knows. She has known for years. She wants to hear it said.`,
      choices: [
        { label: `"From upstairs. Every franc of it."`, give: ['said'], text: `"From upstairs," says Anouk. "From the violet book. The wages, the coal, the January rent. Every franc of it."

She looks at Rosa across the lamp and finds, a little to her own surprise, that her voice is entirely steady.

"I am not ashamed of a single franc."

Rosa looks at her for a long time. Then she turns the ledger back round, picks up the pen, and writes, in the column, in her square factory hand: <em>Private appointments.</em>

"There," she says. "Now it's in the books."` },
        { label: `Start to tell her the sum`, give: ['said'], text: `"Since December it's been—" Anouk begins, and Rosa holds up her hand.

"Don't. I don't want the number. I want to know if you're ashamed of it."

Anouk thinks about Vivienne asleep by the fire, and Adèle standing still, and Hortense laughing on the rug, and the girls round the stove in February with their hands out.

"I am not ashamed of a single franc."

"Good," says Rosa, and writes in the column, in her square factory hand: <em>Private appointments.</em> "Then neither am I. Now eat something."` },
      ] },
    { id: 'a5_whispers', need: ['at:1.4', 'talk:12'], title: `The concierge across the road`, portrait: null,
      text: `Rosa comes back from the baker with the bread and a face like thunder.

"Madame Poulain, across the road. She's telling the whole queue that this house has more lady visitors after dark than the Opéra has in a season. She's counting, Anouk. She says she'll write it all down for the commissaire."`,
      choices: [
        { label: `Pay her to lose count (−40 fr)`, give: ['fr-40', 'talk:cover'], text: `Rosa takes her forty francs and a length of good grey wool for a winter cape, and has a long, warm conversation about rheumatism.

Madame Poulain's eyesight gets much worse that winter. <em>The street goes quiet again.</em>` },
        { label: `Let her talk`, give: ['rep-4', 'watched'], text: `"Let her," says Anouk. But two clients cancel their spring orders that week, with polite little notes, and one of them crosses the street rather than pass the shop.

<em>Reputation −4. The street keeps counting.</em>` },
      ] },
    { id: 'a5_redeem', need: ['at:1.13', 'pawn:machine'], title: `The pawn ticket`, portrait: null,
      text: `The pawn ticket for the machine is in the drawer that locks, under the violet book. It runs out at the end of March.`,
      choices: [
        { label: `Redeem the machine (−200 fr)`, give: ['redeem'], text: `Two men and a cart, coming the other way this time. The girls cheer when it comes down the cellar stair, and Bernadette, who never says anything, says "Good."` },
        { label: `Let it go`, give: ['take:pawn:machine'], text: `The ticket runs out. Somewhere in Paris another seamstress will sit at it, and Anouk hopes she owns it.` },
      ] },
  ];

  A5.END = {
    title: `The thaw`,
    text: `The first week of March. In the night the wind goes round to the south, and by morning the whole street is dripping: the eaves, the gutters, the side stair.

Rosa folds back the shutters. The light comes in across the counter, thin and pale and real, and the bell over the door swings once in the draught and rings.`,
    gain: 500,   // the top ending also needs the tin heavier than in October by this much
    survive: `The shop is still here. Nobody thought it would be: not Pruvost, not Lefort, not the bank on the boulevard that wouldn't lend. It had no right to survive the winter, and it did.`,
    tiers: [
      { min: -99999, text: `It survived on loans and pawn tickets and the violet book, and there will be months of paying it back. But the doors are open, and the girls are at the tables, and the first spring order comes in on Thursday: a walking skirt in grey wool.` },
      { min: 400, text: `It survived on the violet book, and on Rosa's sums, and on nobody giving up. The tin is light, but there's something in it, and the first spring orders come in that week, three of them, as if the whole street had been waiting.` },
      { min: 1800, text: `It came through stronger than it went in. The tin is heavier than in October, and the book is full, and in the spring the orders come back with a rush, as if Paris had remembered all at once that it needed clothes.` },
    ],
    after: `That evening Anouk climbs the side stair and sits for a while in the room above the shop, with the window open for the first time since November, listening to the water running in the gutters.

She isn't ashamed of a single franc. She never has been. It's only that she's never said it aloud before, and now she has, and it's in the books.`,
    end: `End of Act V: No Right to Survive`,
  };

  // ---------------------------------------------------------------- the epilogue, spring 1899
  // The hand-off to A Private Fitting. The novel's opening state, from BOOK_NOTES: Bernadette at the irons,
  // Liza Basset (cutting, a gossip) and Tilde Harmon (trimmings, always late); a modest shop with worn irons
  // and an old pressing table; tight credit; its fame "rising"; Rosa her partner, still saying "Eat."
  A5.EPILOGUE = [
    { title: `Four years`, art: 'shop-1899', kicker: `Epilogue · 1895–1899`,
      text: `The shop goes on. That's the whole of the story, and it's not a small one.

The sleeves shrink, year by year, until the great leg-of-mutton sleeves look as old-fashioned as crinolines. {girls}

Two new girls come: Liza Basset, who cuts beautifully and can't keep a secret to save her life, and Tilde Harmon, who does the trimmings and has never once been on time.

The irons wear thin. The pressing table warps. The machine stops being new and becomes simply the machine. Credit is tight every winter, and every winter the wages are paid.` },
    { title: `The violet book`, art: 'violetbook', kicker: `Epilogue · 1899`,
      text: `The violet book fills, and is copied into a second, and a third. Wives, widows, actresses, shopkeepers. Some stay for years. Some come once and never forget the stair.

Anouk keeps her rules. She touches. She directs. Sometimes, when a woman has asked properly, she lets herself be kissed, and holds the woman's hands where she wants them, and steps back when it's done. Nobody touches her. She has never wanted anyone to.

Rosa keeps the ledger, and the column headed <em>Private appointments</em>, and feeds her.

"Eat," she says. Anouk eats.` },
    { title: `Violets`, art: 'violets', kicker: `Spring 1899`,
      text: `A morning in spring, 1899. The shutters are open and the street smells of rain and bread.

The bell over the door rings.

On the counter there is a small posy of violets, tied with a ribbon. Beside it lies a letter sealed with a disc of green wax.

Anouk Deschamps looks at it for a long moment. Then she picks it up.` },
  ];
  A5.GIRLS_AFTER = {
    bernadette: `Bernadette stays at the irons, and says almost nothing, and is the best presser on the hill.`,
    noBernadette: `A broad, quiet girl called Bernadette Morel comes to ask for work at the irons in '96, and stays, and says almost nothing, and is the best presser on the hill.`,
    pauline: `Pauline marries a baker's son and leaves to sell bread, and brings the shop a loaf every Saturday for a year.`,
    sidonie: `Sidonie goes back to the Rue de la Paix, at twice the wage, and sends a postcard every New Year.`,
  };
  A5.LAYOFF = {
    keep: { label: `"Keep them all. I'll find the wages."`, text: `"From where?" says Rosa.

Anouk doesn't answer. She looks at the ceiling, and Rosa follows her eyes, and after a moment Rosa opens the daybook again and doesn't ask.

<em>Every girl keeps her place. The wages will have to come from somewhere.</em>` },
    pauline: `Pauline takes it with a shrug and a joke, the way she takes everything, and finds work at a laundry by Thursday. "Send for me at Easter," she says. "I'll come. Probably."`,
    sidonie: `Sidonie puts on her gloves and her good hat and says she quite understands; the Rue de la Paix let her go every January too. At the door she says, "It was the best work I've done," and goes before anyone can answer.`,
  };
  A5.EPILOGUE_END = { end: `Deschamps et Cie`, next: `The story continues in <em>A Private Fitting</em>.` };

  // ================================================================ THE EVENINGS UPSTAIRS (see VIOLET_BOOK.md)
  // Each woman has five evenings of her own. An evening: arrival and a first read, a second read, afterwards.
  // A read is 'good' (+1 bond), plain (she says "Enough", Anouk eases off), or 'stop' (the scene ends; afterwards; it comes round again).
  // Afterwards: the choice marked care is the one she needs (+1). The goodbye is picked from bye[] by bond: under 4, under 10, 10 and over.
  // Canon guards, every line: Anouk is never touched; nobody tends her hands; she never sleeps here; she never wants to stay in a kiss.
  A3.PATHS = {};

  // ---------------------------------------------------------------- Vivienne: care and comfort
  A3.PATHS.vivienne = {
    stopped: `"Stop," Vivienne said, and Anouk stopped, at once, and the room went quiet except for the fire. Nothing is spoiled. Nothing has to be explained.`,
    bye: [
      `At the door Vivienne pins her hat on by touch, without the glass, the way women do who have dressed alone for years. "Tuesday," she says, as if she's afraid the word might not hold.

"Tuesday," says Anouk. It holds.`,
      `At the door Vivienne turns back, and stands very close, close enough that Anouk can smell the bergamot from the tea on her breath. She doesn't reach out. She has learned not to. She only looks, the way a woman looks at a lit window from a cold street.

Anouk lays the back of two fingers against her cheek, one moment, and takes them away. "Go home and sleep," she says. "You know how, now."`,
      `"May I?" says Vivienne at the door, so softly it's barely a question.

"Hands behind your back." Vivienne clasps them there, obedient as a girl, and Anouk kisses her: slowly, warmly, the way you'd close a letter you meant. When she steps back, Vivienne's eyes are still shut.

"There," says Anouk. "Now you've been kissed goodnight. Go home."`,
    ],
    evenings: [
      // 1 ---------------------------------------------------------------
      { title: `The tea tray`,
        arrive: `Tuesday. Vivienne comes up the side stair with a basket on her arm: a tin of good tea, a lemon, a seed cake wrapped in a napkin, and her own little silver strainer, which she must have carried across Paris in her pocket.

"I thought," she says, setting it all out on the table before her coat is off, "I thought I might make the tea. For you. If that's allowed. Henri always said nobody made it the way I did. He's in the Pacific. Nobody's drunk it since March."`,
        read1: { text: `She's already at the spirit kettle, measuring leaves, warming the pot, setting out cups, straightening them, straightening them again. "Let me," she says, "please, I like it, it's no trouble." Her voice is bright.

Her hands are shaking. She hasn't sat down since she came in, and Anouk would bet she hasn't sat down all day. There's a flush high on her cheeks from the stair and the steam, a damp curl come loose at the nape of her neck, and under the good grey wool she's breathing like a woman who has run a long way and can't remember how to stop.`,
          choices: [
            { label: `Allow it, properly: one cup, served to her, and then she sits when told`, read: 'good', text: `"You may make the tea," says Anouk, and sits in the high-backed chair like a woman who expects to be waited on. "Make it exactly as you would for him. Then bring it to me. Then you'll sit on that stool at my feet, and you won't get up again until I say."

Vivienne goes very still. Then she makes the tea, the whole slow ritual of it, and carries the cup across the room in both hands as if it were something alive.

Anouk takes it, and tastes it, and lets her see that she means it. "Good," she says. "That's very good. Now sit."

Vivienne sits, on the low stool, close against Anouk's knee. Anouk drinks slowly, and with her free hand finds the nape of Vivienne's neck, under the loose curl, warm skin and fine hair, and rests her palm there, heavy, and leaves it.

Vivienne's eyes close. A long breath goes out of her, and then another. The shaking stops a little at a time under that hand, until she's leaning her whole weight against Anouk's knee with her lips parted, as if she'd only now been told she was allowed to.` },
            { label: `Let her do everything she likes, for as long as she likes`, text: `Anouk lets her fuss: the tea, the cake, the cushions, the fire, the cushions again. Vivienne talks the whole time, brightly, about nothing.

After an hour she sits down abruptly on the edge of the chaise, and puts her face in her hands. "Enough," she says, muffled. "I'm sorry. I don't know how to stop."

"Then I'll stop you," says Anouk, gently, too late to make it the gift it should have been. "Sit. There. That's all you have to do now."` },
            { label: `"Sit down. I'll make it." Take it out of her hands`, text: `"Sit," says Anouk, and takes the strainer out of her fingers. "I'll do it."

Vivienne sits, because she's told to. But she watches Anouk make the tea the way a dog watches someone else being fed, and her face closes a little. She drinks the cup she's given and says it's lovely.

"Enough," she says quietly, when Anouk offers a second. "I'm sorry. I wanted to be the one who— never mind."

Anouk hears it. Too late for tonight. She won't make the mistake again.` },
          ] },
        read2: { text: `Later. The fire banked, the lamp turned low. Vivienne is in her chemise under the eiderdown in the narrow bed, as instructed, her hair down for once, her bare arms gooseflesh from the cold sheets. She can't settle. She turns over, and over, and lies on her back with her eyes open and her hands knotted together on her breast.

"I'm sorry," she whispers. "I can't sleep in a bed alone. Isn't that stupid. Twelve years married, and I've slept alone for nine of them, and I still can't."`,
          choices: [
            { label: `Lie behind her, on top of the coverlet, and hold her; her hands folded under yours`, read: 'good', text: `Anouk takes off her shoes, and nothing else, and lies down behind her on top of the eiderdown, and puts one arm over her, heavy, and takes both of Vivienne's hands and folds them together under her own palm against her breastbone.

"Keep them there," she says into her hair. "That's all you have to do. Hold still and be held."

Under Anouk's palm her heart is going like a bird's, and her feet, when they touch Anouk's shins through the eiderdown, are cold as stones. Anouk draws her back against her, the whole warm length of her, and holds.

Vivienne makes a small sound, like something giving way. Her whole body goes soft, one muscle at a time, the way a fist opens: shoulders, back, the long line of her thighs, her cold feet last of all. Her breath slows against Anouk's arm, warm and damp. Within ten minutes she's asleep, and talking in her sleep, to someone on a ship.

Anouk doesn't sleep. She never does, here. She lies awake with the weight of a stranger's trust under her arm, and listens to the rain.` },
            { label: `Sit by the bed and talk to her until she drops off`, text: `Anouk draws the chair to the bedside and talks, low and steady, about nothing: the rain, the shop, the price of thread.

It helps a little. Vivienne lies there with her eyes open, listening politely, the way she'd listen to a sermon. "It's very kind," she says at one o'clock. "Enough, I think. I don't think I'm going to sleep."

She dozes at last towards dawn, curled tight on the far side of the bed, holding nothing.` },
            { label: `Lie down face to face with her, under the covers`, read: 'stop', text: `Anouk lifts the eiderdown. Vivienne's face changes, fast, from hope to something like panic: this is the shape of the marriage bed, and the wrong person in it.

"Stop," she says. "Stop. I'm sorry. Not like that."

Anouk lets the eiderdown fall at once, and steps back, and sits in the chair, and her voice doesn't change at all. "Then not like that. Thank you for telling me."` },
          ] },
        after: { text: `Morning. Grey light in the window, the street waking up below. Vivienne is awake before the bells, sitting up in the narrow bed with the eiderdown round her shoulders and slipping off one of them, her hair loose and tangled, her cheek still creased from the pillow. She's warm all through for the first time in months, and pink with it, and she sits watching Anouk dress by the window.`,
          choices: [
            { label: `Let her make the breakfast tea, and serve it to you, and drink it in front of her`, care: true, text: `"You may make the tea," says Anouk, "before you dress."

Vivienne is out of bed like a child on a feast day. She makes it with tremendous care, in her chemise and Anouk's old shawl, and brings it, and kneels on the hearthrug to hand it up. Anouk drinks every drop while Vivienne watches her do it.

"Thank you," says Anouk. "That was exactly right." Vivienne glows like the stove.` },
            { label: `Make her tea yourself, and bring it to her in bed`, text: `Anouk makes the tea and brings it to her in bed with a slice of the seed cake. Vivienne thanks her, and drinks it, and looks at the cup in her hands a little wistfully, as if it were a present meant for somebody else.` },
            { label: `Dress her quickly and see her down the stair before the street wakes`, text: `Anouk dresses her briskly, hooks and laces and buttons, and has her down the stair by half past six, before the baker's boy is about. It's safe. It's sensible. Vivienne goes, with a little backward glance at the teapot.` },
          ] } },

      // 2 ---------------------------------------------------------------
      { title: `The weight`,
        arrive: `Tuesday. Vivienne arrives pale and wound tight as a watch spring. There was a storm off the Cape Horn in the newspaper this morning, she says, with ships lost, no names yet.

She has brought the tea things again. Her hands are trembling too much to use them.`,
        read1: { text: `"Make me sleep," she says. "Please. Whatever you have to do."

She's standing in the middle of the room with her arms wrapped around herself, so tight her knuckles are white and the wool of her sleeves strains at the seams. Her breath is quick and shallow against her stays. She can't stand still and she can't sit down, and she's shivering, though the fire is high.`,
          choices: [
            { label: `Wrap her: undress her to her chemise, and bind her in a sheet, snug, arms in`, read: 'good', text: `"Arms by your sides," says Anouk. "Don't help."

She undresses her slowly: the hooks, the laces, the petticoats, folded one by one onto the chair. The stays last, unlaced eyelet by eyelet, and as they come away Vivienne gasps at the air on her ribs through the thin chemise. There's gooseflesh along her bare arms. Anouk runs both palms down them, shoulder to wrist, once, to warm them, and feels her shudder.

Then she takes a linen sheet, and wraps Vivienne in it like a parcel, arms in, round and round, drawing each turn firm, so the cloth hugs her breasts and her hips and the backs of her knees, from the collarbones to the ankles, and tucks the end in at her back.

"How do you find the fit?"

Vivienne strains against it, once, and it doesn't give, and her eyes go wide and dark. She lets out a long breath. "Tight," she says. "Held. Oh, held." Her knees go. Anouk catches her under the arms and lays her down on the bed like something being put away safely.` },
            { label: `Give her a little brandy in her tea, to calm her`, text: `The brandy warms her, and loosens her tongue, and she talks about storms for an hour, faster and faster, until she stops in the middle of a sentence and says "Enough. I'm sorry. It's making it worse."

Anouk takes the cup away and sits her down and starts again, more slowly.` },
            { label: `Cuffs: hold her still so she has to stop moving`, need: 'cuffs', read: 'stop', text: `Anouk takes out the cuffs. Vivienne looks at them, and something in her face shuts like a door.

"Stop. No. Not that. I'm frightened enough already."

Anouk puts them away at once, out of sight, and kneels in front of her, empty-handed. "Gone. I'm sorry. We'll find another way."` },
          ] },
        read2: { text: `She's lying under the eiderdown now, bound snug, only her face and her bare throat showing above the linen. She's warmer: there's colour in her cheeks again, and the sheet rises and falls over her breasts. But her breathing is still too quick and too high, catching at the top.

"I keep seeing the water," she whispers.`,
          choices: [
            { label: `A hand flat on her sternum, and the eiderdown and your weight over her: "Breathe into my hand"`, read: 'good', text: `Anouk lays her palm flat on the sheet over Vivienne's breastbone, and leans her weight onto it: steady, heavy, warm.

"Breathe into my hand," she says. "Push it up. There. Again. I'm counting. In, two, three, four. Out, two, three, four, five, six."

Vivienne breathes into her hand. Up, and down. Up, and down, slower. Each time the sheet lifts against Anouk's palm and is pressed back, and each time a small sound goes out of her on the breath, soft, unguarded, the sound of being held down by someone who means it. Anouk lets more of her weight go into it. Vivienne's lips part. Something low in her loosens that isn't only fear going out. By the twelfth count her eyes are closing. By the twentieth her mouth has fallen a little open, and she's asleep, wrapped and weighted and held, like a ship at anchor.` },
            { label: `Loosen the sheet, so she isn't so confined`, text: `Anouk loosens it. Vivienne's arms come free, and with them all the restlessness, plucking at the eiderdown, pushing back her hair.

"Enough," she says, almost crying. "No. Put it back. It was better tight."

Anouk wraps her again, firmer, and holds her there, and they begin the breathing over again.` },
            { label: `Talk her through it: the ship will be all right; Henri will be all right`, text: `"You can't know that," says Vivienne, and her breath catches higher. "Enough. Please don't promise me things."

Anouk stops at once. She doesn't promise anything else. She only stays.` },
          ] },
        after: { text: `She wakes at four in the morning and doesn't know where she is, and then does, and lies very still in her linen wrapping, looking at the ceiling. She's warm right through, damp at the temples and the hollow of her throat, the sheet gone soft and close with the heat of her body. She flexes against it, just to feel it hold, and sighs.`,
          choices: [
            { label: `Unwrap her slowly, then let her lie with the eiderdown pulled over her head a while`, care: true, text: `Anouk unwinds the sheet a turn at a time, slowly, the way you'd unwrap something fragile, and draws the eiderdown up over her, right over her head, a warm dark tent.

"Stay there till you're ready," she says. "No hurry."

It's twenty minutes before Vivienne's face appears again, pink and creased and calm. "Again next week," she says. "That. Exactly that."` },
            { label: `Unwrap her and sit her by the fire with hot milk`, text: `Hot milk, the fire, a shawl. It's kind, and Vivienne drinks it, but out of the wrapping she starts to shiver again, and holds her elbows.` },
            { label: `Let her sleep on, and leave her a note`, text: `Anouk leaves her sleeping and goes down to the workroom at six. Vivienne wakes alone, wrapped in a sheet in an empty room, and is a long time coming down the stair.` },
          ] } },

      // 3 ---------------------------------------------------------------
      { title: `Service`,
        arrive: `Tuesday. Vivienne comes up the stair with a little parcel: a pair of felt slippers, lined with rabbit fur, in Anouk's size. She must have guessed it from her boots in the hall.

"For your feet," she says, flushing. "The floors here are so cold. I thought, if I might, I could warm them for you by the fire. While you sew. And, I don't know. Fetch things."`,
        read1: { text: `She's kneeling by the fire already, down to her chemise as Anouk told her at the door so as not to scorch her good wool, with the slippers in her lap, holding them to the heat, turning them like toast. The firelight comes straight through the cotton. Her knees are bare on the hearthrug, her cheeks hot. She looks up at Anouk with an expression of such naked hopefulness that it's almost hard to look at.

Henri, Anouk thinks, would have let her do this and never once noticed.`,
          choices: [
            { label: `Give her orders: warm them, set them by your chair, then fold your shawl, then brush the cloak; slowly, properly`, read: 'good', text: `"Warm them until I say," says Anouk. "Then set them by my chair, side by side, toes to the fire. Don't put them on me. Set them there."

Vivienne does it, perfectly. Anouk slips her own feet into them, and lets her see what it's like to have something you made be used.

"Now my shawl. Fold it in four. No: again, the corners true. Good. Now the cloak, with the brush, top to hem, with the nap."

She does all of it, slowly, as told, and Anouk sits back in the warm slippers and watches her do it: the bend of her back over the shawl, the bare arms lifting the brush, the hem of the chemise brushing her calves. Vivienne knows she's being watched. It shows in the pink creeping down her throat.

Every time, Anouk says "Good," and every time Vivienne's breath catches a little, as if the word were something she could hold in her hand. By the cloak her hands aren't quite steady on the brush, and it isn't nerves now.` },
            { label: `Thank her warmly, and tell her she doesn't have to do anything at all`, text: `"You don't have to do anything for me," says Anouk kindly. "Sit. Rest."

Vivienne sits, holding the slippers, with nothing to do with her hands. After a while she says, very low, "Enough. I'd rather— I'd like to be useful. Is that so terrible?"

"No," says Anouk, hearing it. "It isn't terrible at all. Give me the slippers."` },
            { label: `Let her kneel and put the slippers on your feet herself`, read: 'stop', text: `Vivienne reaches for Anouk's ankle, and Anouk moves before she's thought about it: back, out of reach, one step.

Vivienne freezes with her hands out. "Stop," she says, mortified, before Anouk can. "Stop, I'm sorry, I didn't mean—"

"You did nothing wrong," says Anouk quietly. "That's my line, not yours. Set them by the chair. I'll put them on."` },
          ] },
        read2: { text: `An hour of small services: the kettle, the lamp trimmed, a seam picked out where Anouk points. Vivienne moves around the room in her chemise like someone at home in it, barefoot, warm from the fire, a strand of hair come down over one shoulder. Each "Good" has gone into her and stayed. She's flushed to the collarbone.

Then she stops, and stands with her hands folded in front of her, and says, not looking up, her breath not quite even: "Was I good?"`,
          choices: [
            { label: `Make her come and kneel by your chair first, and look at you, then say it`, read: 'good', text: `"Come here. Kneel. Look at me."

She kneels at Anouk's feet on the hearthrug, and looks up, and her face is scarlet. Anouk takes her hands and puts them behind her back, one clasped in the other. "Keep them there."

Then she tells her, slowly, so that every word lands. "You were careful." A fingertip under Vivienne's chin. "You were quick." Down the side of her throat, to where the chemise has slipped from her shoulder. "You did exactly what you were told." Her palm flat over the cotton, over a heart going like a bird's. "And you did it beautifully. I noticed every single thing."

Vivienne sways toward the hand. Her breath comes short; under the thin cotton she's drawn tight and trembling, upright on her knees with her hands clasped behind her, trying so hard to keep still.

"Good," says Anouk, and Vivienne makes a sound she has plainly never heard herself make.

Anouk keeps her there, praise by praise, her hand moving slow and sure down over the chemise, until Vivienne's thighs are shaking and she's whispering "please" to the hearthrug. "Look at me." She looks. "You're good," says Anouk, very low, and presses, and holds, and Vivienne comes undone on her knees, crying out, shuddering against Anouk's hand with her own still clasped obediently behind her, because she was told.

Anouk holds her through it, and after. Vivienne's eyes are wet. She doesn't look away. She's never been told she was good at anything, Anouk thinks, in twelve years of being good at everything.` },
            { label: `"Of course you were," lightly, and go back to sewing`, text: `"Of course you were," says Anouk, and bites off a thread.

Vivienne smiles, and nods, and goes back to tidying, a little smaller than before. "Enough for tonight, I think," she says after a while, and Anouk looks up and sees she's missed something.` },
            { label: `Tease her: "Good? You folded the shawl wrong twice."`, text: `Vivienne laughs, uncertainly, and then her face falls. She's not Hortense; teasing isn't a gift to her, not tonight.

"Enough," she says, and tries to smile. "I know. I'm sorry."

Anouk puts the sewing down at once. "No. Listen to me. You were good. I was being clumsy. You weren't."` },
          ] },
        after: { text: `Midnight. The slippers on Anouk's feet, the fire low, Vivienne on the stool in her chemise with Anouk's old shawl round her, her head against the arm of Anouk's chair, not touching her: an inch away. She's still flushed from her throat to her bare shoulders, the hair at her temples damp, her knees pink from the hearthrug, and every so often a last small tremor goes through her and she smiles at nothing. She could fall asleep there.`,
          choices: [
            { label: `Put her to bed, tuck her in tight, and sit by the bed in the slippers she brought, sewing, till she sleeps`, care: true, text: `"Bed," says Anouk. Vivienne goes. Anouk tucks her in hard, the way she likes it, and sits by the bed in the fur-lined slippers, sewing by the last of the lamp.

"You're wearing them," says Vivienne drowsily.

"I'm wearing them."

She's asleep inside a minute, smiling.` },
            { label: `Send her home in a cab, so she can sleep in her own bed`, text: `A cab, at midnight, and a coin for the driver. It's sensible. Vivienne goes down the stair holding the empty paper the slippers came in.` },
            { label: `Let her doze on the stool against the chair`, text: `She dozes, curled on the stool, and wakes at two with a crick in her neck and goes to bed stiff and sheepish. It wasn't what she needed. It was close.` },
          ] } },

      // 4 ---------------------------------------------------------------
      { title: `The letter`,
        arrive: `Tuesday. Vivienne comes up the stair and stands in the doorway with her coat still on and a letter in her hand: thick, foreign stamps, the seal unbroken.

"From Henri," she says. "It came a week ago. Valparaíso. I can't open it. Isn't that absurd. I've been waiting for it since March and I can't."`,
        read1: { text: `She holds it out at arm's length, toward Anouk, as if it were hot. The rain is still on her coat, and on her lashes, and her mouth is pressed so tight it's lost its colour.

"Will you— I don't know what I'm asking."

Her face says: take it away. Her hand, holding the letter, says: don't you dare.`,
          choices: [
            { label: `Don't take it. Undress her, wrap her, hold her; and only then ask what she wants done with it`, read: 'good', text: `"Keep hold of it," says Anouk. "You don't have to decide anything yet."

She takes off Vivienne's coat round the letter, and then her bodice, passing each sleeve over the hand that won't let go, her skirts, her stays, unlaced slowly, so that she breathes deeper at every eyelet, as Vivienne stands with the envelope clutched to her chest the whole time. Down to the chemise, she's shivering, bare-armed, her nipples tight under the cotton from the cold. Anouk warms her shoulders with both hands before she wraps her in the sheet, letter and all, snug, and lays her down and lies behind her, close, the whole length of her, and puts the arm over, heavy.

"Now," she says. "Now you're held. What would you like done with it?"

Vivienne breathes out for a long time. "Read it to me," she says. "Like this. Don't let go."` },
            { label: `Take it and open it for her, briskly; better to know`, read: 'stop', text: `Anouk takes it, and breaks the seal.

"Stop," says Vivienne, sharp and white. "Stop. Give it back."

Anouk gives it back at once, seal broken, and kneels, and waits, and doesn't say she's sorry because that would make Vivienne comfort her. She says, "It's yours. I shouldn't have."` },
            { label: `Put it on the mantelpiece and tell her to forget it for tonight`, text: `The letter on the mantelpiece, propped against the clock. Vivienne looks at it all evening, past Anouk's shoulder, through the tea, through the brush.

"Enough," she says, at last. "I can't not look at it. I'm sorry."` },
          ] },
        read2: { text: `Anouk reads it aloud, low, by the lamp, with her arm over her and her mouth close by Vivienne's ear, so that every word is a breath on her neck. Vivienne lies warm and bound against her, her folded hands under Anouk's palm. Henri writes well: the harbour, the heat, a cargo of nitrates, a fever among the crew, now passed. Near the end he writes that he misses her coffee.

Vivienne's breath catches. She hasn't made him coffee once in twelve years. She makes tea. He has never noticed.`,
          choices: [
            { label: `Stop reading. Hold her tighter, and say: "Cry, then. I have you."`, read: 'good', text: `Anouk folds the letter and puts it under the pillow and tightens her arm.

"Cry, then," she says. "I have you. Nobody's watching but me."

Vivienne cries the way people do when they've been not crying for months: almost silently, shaking, her folded hands gripped under Anouk's palm, her whole body straining once against the sheet and then giving up to it. Anouk holds her through it, firm and still, her cheek against the wet hair, and doesn't say a word, until it's spent and Vivienne is limp and hot and quiet and half asleep, every breath going out of her long and slow against Anouk's arm.

"Tea," Vivienne mumbles into the pillow. "He's never even noticed it's tea."

"I noticed," says Anouk.` },
            { label: `Finish the letter. All of it. She should hear it`, text: `Anouk reads on, steadily: the voyage home, the weather, regards to her mother. Vivienne lies stiff as a board in her arms, and when it's done she says "Thank you," in a dead little voice. "Enough. I'd like to sleep now."

She doesn't. Neither does Anouk.` },
            { label: `Make a joke of it: "Coffee! Twelve years and he hasn't noticed?"`, text: `It comes out wrong. Vivienne laughs, high and brittle, and then can't stop, and it isn't laughing anymore.

"Enough," she gasps. "Please, please, enough."

Anouk holds her, hard and still, until she's quiet. She doesn't joke again.` },
          ] },
        after: { text: `Dawn. The letter, refolded, on the pillow between them. Vivienne awake, unwrapped in the night, lying loose and warm in her crumpled chemise with Anouk's arm still over her and her eyes still swollen, and calm, and looking at the letter as if it were simply paper.`,
          choices: [
            { label: `Have her make the tea, then sit her down and have her write her answer at your table, while you sew`, care: true, text: `Tea first, made by her and served to Anouk, kneeling, as she likes. Then pen, ink, paper at Anouk's table.

"Write to him," says Anouk, sewing. "Whatever you like. I won't read it."

Vivienne writes two pages, quickly. At the bottom, Anouk sees, upside down, she has drawn a very small teacup. She seals it and puts it in her pocket and looks ten years younger.` },
            { label: `Burn the letter together in the stove; a new start`, text: `They burn it. It's dramatic, and Vivienne enjoys it for a moment, and then on the stair she turns back with her hand at her mouth. "His address," she says. "I didn't copy his next port." It takes Rosa two days at the shipping office to find it again.` },
            { label: `Send her off early to post her reply at the Bourse office before it closes`, text: `She goes at eight, hurried, to catch the Valparaíso mail. It's practical. She forgets her strainer on the table.` },
          ] } },

      // 5 ---------------------------------------------------------------
      { title: `Sleep`,
        arrive: `Tuesday. Rain on the roofs. Vivienne comes up the stair with nothing in her hands for the first time: no basket, no slippers, no letter.

"I didn't bring anything," she says in the doorway, almost frightened by it. "I thought, tonight, I'd let you do all of it. Is that—"

"Yes," says Anouk. "Come in. Lock the door."`,
        read1: { text: `The bath first, in front of the fire, the copper tub filled kettle by kettle. Vivienne sits in it with her knees drawn up and her hair still pinned, watching the steam, while Anouk kneels behind her with the jug. The water has turned her pink to the shoulders. Above it, where the air touches, her back is all gooseflesh, and a bead of water runs slowly down the groove of her spine.

"I'm going to wash your hair," says Anouk. "Then brush it. Then plait it. Then put you to bed. You won't do one thing yourself. Yes?"

"Yes," says Vivienne. Her shoulders don't move. They're up by her ears. They have been for nine years.`,
          choices: [
            { label: `Not yet. First, both hands on her shoulders, pressing down, until they drop`, read: 'good', text: `Anouk sets down the jug, and lays both hands on Vivienne's shoulders, warm from the water, and presses, slowly, steadily, down.

"Let them go," she says. "I've got the weight now. Give it to me."

For a long moment nothing. Anouk's thumbs find the knots at the base of her neck, hard as buttons under the wet skin, and work them, slow and deep. Then Vivienne's shoulders sink under her palms, an inch, two inches, and a sound comes out of her, half a sob and half a laugh and partly something lower. She lets her head fall forward onto her knees, baring the whole long wet line of her back, and shivers when Anouk pours warm water down it.

"There," says Anouk. "Now we can start."` },
            { label: `Begin at once: the pins out, the jug, the warm water`, text: `The pins come out, the water pours, and Vivienne holds herself rigid through all of it, perfectly polite, perfectly tense, as if bracing for a wave.

"Enough," she says at last, through her teeth. "No, I mean— I can't let go. I'm sorry. I don't know how."

Anouk puts down the jug and starts again, with her hands, from the shoulders.` },
            { label: `Order her to relax`, text: `"Relax," says Anouk.

Vivienne tries, visibly and painfully, the way you'd try to fall asleep on command. "I'm trying," she says. "Enough. I'm trying so hard."

Anouk sees her mistake. You don't command a woman out of nine years. You take the weight.` },
          ] },
        read2: { text: `The washing, the warm towels, the brush: a hundred strokes by the fire, until the hair crackles and lifts toward the comb. The long plait, tied with violet ribbon, a double knot, laid over her shoulder. A clean chemise over skin still warm from the bath, smelling of soap.

Then the bed, the eiderdown, Anouk's arm. Vivienne lies with her hands folded under Anouk's palm, soft as dough, her whole body heavy with heat and brushing, and her eyes are closing, and she says, so low it's almost asleep already:

"Stay till I wake. Please. Don't go down before I wake."`,
          choices: [
            { label: `"I'll be here. I'll be awake the whole night. You sleep."`, read: 'good', text: `"I'll be here," says Anouk into the plait. "I'll be awake. I'm always awake, here. But not yet. Keep your hands where they are."

She slips her free hand under the eiderdown, over the clean warm cotton, and strokes, slow as the brush: hip to ribs and down again, as if she had all night. She has. Vivienne's breath changes. Her folded hands tighten under Anouk's palm. A long tremor goes through her, and she makes a small surprised sound into the pillow.

"Let me," says Anouk, very low, and Vivienne laughs, once, breathless, at hearing her own words.

Anouk takes her time. Her hand goes lower over the chemise, slow and certain, never hurrying, and Vivienne, who has held herself up for nine years, lets go of it all at once: comes apart in long slow waves, the whole warm length of her shuddering inside Anouk's arm, a soft broken cry muffled in the pillow. Anouk holds her through every one, and through the last small aftershocks, and doesn't hurry the end.

Afterwards Vivienne is boneless. She smiles with her eyes shut. "You sleep," says Anouk. "I'll keep watch."

"Like a ship," says Vivienne, and is gone.

She sleeps nine hours without moving, and talks twice in her sleep, and both times it's Anouk's name. Anouk lies awake all night with her arm over her and her eyes on the window, and the rain, and the dark slowly greying. She doesn't sleep. That isn't hers to give here, and she knows it, and it doesn't feel like a lack. It feels like keeping watch.` },
            { label: `"I'll be downstairs at six. You'll be all right"`, text: `Vivienne's eyes open. "Of course," she says. "Of course. Silly of me." She lies awake a long while after that, very still, so as not to be any trouble. "Enough," she says softly at some point, to nobody, and turns over.` },
            { label: `Promise her you'll sleep beside her, properly, under the covers`, read: 'stop', text: `It's out of Anouk's mouth before she's thought, and in the same moment she knows it's a lie: not hers to give, not here, not to anyone, yet.

Vivienne hears it too. She's known Anouk a long time. "Stop," she says gently, eyes still shut. "Don't. You don't have to give me that. I know it isn't mine."

Anouk lies very still, ashamed, and grateful, and keeps watch.` },
          ] },
        after: { text: `Morning. Vivienne wakes slowly, by stages, like someone surfacing from warm water: loose-limbed, flushed with sleep, the plait half undone on the pillow and the violet ribbon trailing, the chemise twisted round her and warm as toast. She stretches, the whole length of her, slow as a cat, and finds Anouk exactly where she said she'd be: awake, beside her, on top of the coverlet, watching the window.`,
          choices: [
            { label: `Dress her yourself, piece by piece, with the same care you gave her undressing`, care: true, text: `Anouk dresses her: the chemise, the stays, laced snug and even; the petticoats one by one; the bodice hooked from the waist up; the plait coiled and pinned under her hat, the violet ribbon still in it. Slowly, every piece, with the same care she gave her undressing.

At the door Vivienne looks at herself in the glass for a long time.

"I look," she says, puzzled, "like someone who's been looked after."` },
            { label: `Let her dress herself while you make the tea`, text: `She dresses herself, quickly and competently, in the corner, while Anouk makes the tea. It's fine. It's what she's always done. The ritual frays a little at the end, like a hem left unfinished.` },
            { label: `Let her sleep on, and go down to the shop`, text: `Anouk slips out at six. Vivienne wakes alone, an hour later, in an empty room, after the night she'd been promised. She's quiet on the stair.` },
          ] } },
    ],
  };

  // ---------------------------------------------------------------- Hélène: restraint and sensation
  A3.PATHS.helene = {
    stopped: `"Stop," Hélène said, and Anouk stopped, at once, and took her hands away, and the room was very quiet. Nothing has been broken. She used the word, and the word worked, and that is the whole of what it is for.`,
    bye: [
      `At the door Hélène settles her hat and draws the veil down by its edge, slowly, the way you'd draw a curtain on a room you mean to come back to. "Thursday," she says through the black net.

"Thursday," says Anouk, and holds the door until she has gone down the first turn of the stair.`,
      `At the door Hélène doesn't lower the veil. She stands very close in the lamplight, near enough that Anouk can smell the cold of the stair still on her crape, and she doesn't move her hands from her sides. She has learned that.

Anouk lifts the edge of the veil an inch with one finger, looks at her a long moment, and lets it fall. "Go carefully," she says. "You'll feel the cold on the stair. Let yourself."`,
      `"May I?" says Hélène at the door, and her voice is steady, which is new.

"Gloves on. Hands behind you; hold one wrist with the other." Hélène does it, black kid clasped at the small of her back, and lifts her face, and Anouk kisses her: slowly, exactly, the way you'd set a stitch you meant to last. Hélène's breath goes out of her in a long shiver, all of it felt.

Anouk ends it, and steps back, and lowers the veil for her herself. "Thursday," she says, quite even. "Now go and feel the stair."`,
    ],
    evenings: [
      // 1 ---------------------------------------------------------------
      { title: `The bench`,
        arrive: `Thursday. Hélène Sarrazin comes up the side stair in full mourning: the crape, the black buttons to the chin, the black kid gloves, the veil. At the top she lifts it and looks round the room as if she were pricing it: the hearth, the high-backed chair, the chaise, and against the wall the padded bench Anouk made herself, with its bolster and its four brass rings.

"Is that where it will happen?" she says. Her voice is perfectly level. She doesn't take her gloves off.`,
        read1: { text: `She crosses to the bench and lays one gloved hand on the leather, and then, without being asked, begins to unbutton her bodice. "I'd like to be tied down," she says. "Tonight. Properly. I've thought about nothing else for a week."

Her fingers are quick on the buttons. The black parts on white cotton, button by button, down to the waist, and the pulse is going hard in the hollow of her throat. Her face is calm. But she's standing with her weight on her heels, the way people stand at the edge of cold water, and she hasn't once looked at the rings.`,
          choices: [
            { label: `Stop her hands. Bring out the cuffs, let her hold them, buckle one on her wrist, attached to nothing`, need: 'cuffs', read: 'good', text: `"Not tonight," says Anouk. "Leave the buttons. Tonight you learn the bench, and it learns you."

She takes the cuffs from the armoire and puts them in Hélène's hands: broad, lined with velvet, heavier than they look. Hélène turns them over, and weighs them, and her bodice hangs open and forgotten. Then Anouk buckles one round her wrist, over the glove, and draws the strap in a notch, and slides two fingers under it, warm against the kid.

"How do you find the fit?"

"Firm," says Hélène, and looks at it, and for the first time her face moves. She closes her hand, and opens it, and feels the strap take the movement. Her breath goes in, and stays in. "It's only on my wrist. It isn't fastened to anything."

"Not yet. Next week, if you say yes." Anouk leaves her fingers under the strap a moment longer than she needs to, and feels the pulse there jump. Hélène's weight comes off her heels.`,
              alt: { label: `Stop her hands. Close your own hand round her wrist, firm, and ask how she finds the fit`, text: `"Not tonight," says Anouk. "Leave the buttons. Tonight you learn the bench, and it learns you."

She takes Hélène's wrist in one hand, over the glove, and closes her fingers round it: firm, unhurried, exactly the width of a cuff. She doesn't pull. She only holds, and under her thumb the pulse knocks hard through the kid.

"How do you find the fit?"

"Firm," says Hélène, and looks down at it, and for the first time her face moves. She tries the hold, very slightly, and it doesn't give, and colour comes up under the open collar of her bodice. "You're not holding me to anything."

"Not yet. Next week, if you say yes." Anouk lets go, slowly, a finger at a time. Hélène's weight comes off her heels.` } },
            { label: `Take her at her word: she's thought about it all week; help her out of the bodice and onto the bench`, text: `Anouk unhooks the bodice and Hélène steps out of it, and the skirts, and lies down on the bench in her chemise as composed as an effigy on a tomb.

It's the composure that's wrong. She lies there like someone waiting for a doctor, and when Anouk lays a hand on the bolster beside her she flinches, very slightly.

"Enough," she says, quite politely. "I'm sorry. I think I'm only doing what I'd decided to do."

"Then we'll undecide it," says Anouk, and sits her up, and starts again from the gloves.` },
            { label: `Sit her in the chair instead and spend the evening on terms and talk, the bench untouched`, text: `Anouk sits her in the high-backed chair and goes through the terms one by one: the hours, the fee, the words, what she will and won't do. Hélène listens with her hands folded, like a widow hearing a will read.

At ten she says, "Enough. Forgive me. I've had a year of people speaking to me gently in chairs."

Anouk hears it. She stands, and holds out her hand, palm up, and nods at the bench. "Then come and look at it properly."` },
          ] },
        read2: { text: `Later. Hélène lies on the bench in her chemise, face down on the bolster, nothing fastened. The cotton is thin enough that the lamp shows the long line of her spine through it, and her hair is coming down from its pins at the nape. Anouk has taught her the words in order, one hand resting on the small of her back for each: Yes. More. Enough. Stop.

She says the first three easily. At the last she turns her cheek on the bolster and says, "I shan't need that one. I didn't come here to stop things."

Her hands, hanging either side of the bench, have closed into fists.`,
          choices: [
            { label: `Make her say it, and then prove it: press her wrist down to the bench, have her say Stop, and let go at once`, read: 'good', text: `"You'll say it now," says Anouk, "so that you know what it does."

She lays her hand over Hélène's bare wrist and presses it down, gently, against the leather, and leans her weight into it until Hélène can feel exactly how much of her there is. "Say it."

A long pause. Hélène's breath comes short against the bolster. "Stop," she says, as if it hurt her mouth.

Anouk's hand is gone before the word has finished. Hélène turns her head and stares at her own free wrist.

"Again," says Anouk, and presses, harder this time, and holds it there a moment before she asks. Hélène says it again, quicker, and again the hand is gone. The third time she almost laughs, and the laugh breaks off into something lower as the weight comes back, and her back curves very slightly up off the bench, towards the hand, before she says it. Her fists open on the leather.

"It works," she says, astonished, and a little breathless. "It works every time."

"Every time," says Anouk. "That's what makes everything else safe." She lays her palm flat on the small of Hélène's back, through the cotton, and feels her warm and trembling there.` },
            { label: `Accept it lightly: perhaps she won't need it; agree a hand signal instead and go on`, text: `"Then a signal," says Anouk. "Open and close your hand twice, and I stop."

Hélène agrees. They go on: the hands, the bench, Anouk's palm on the small of her back. But she's lying there with a word she won't say and a signal she's decided not to use, and her fists don't open all evening.

"Enough," she says at last, into the bolster. "I don't trust it. I don't trust myself with it."

Anouk sits back on her heels. "Then we practise the word until you do."` },
            { label: `Tell her firmly that without the word there's no evening, and wait until she gives in`, read: 'stop', text: `"Then there's nothing for you here," says Anouk, and folds her arms, and waits.

Hélène lies very still. Something in her back goes rigid, the way it must have gone rigid at every graveside, every dinner, every kind word. She has been told what she may not have for a year. She sits up.

"Stop," she says, white. "Stop. Don't threaten me with going home."

Anouk unfolds her arms at once and kneels by the bench, level with her, empty hands on her own knees. "No threat. You used it. That's all it's for."` },
          ] },
        after: { text: `Afterwards Hélène sits on the chaise with the blanket round her shoulders, very upright, her hair down her back where the last pins gave up, gooseflesh still standing on her bare forearms. Her cheeks are pink. Now and then she touches the inside of her wrist, where the weight of Anouk's hand was. She is looking at the chair by the door where her veil lies folded on her gloves, the way you'd look at your coat in someone else's hall when you're not sure you're ready to leave.`,
          choices: [
            { label: `A glass of water first, held while she drinks; then bring the veil and hand it to her slowly, and wait`, care: true, text: `Anouk pours water from the jug and holds the glass to her, and keeps hold of it while Hélène drinks: one long swallow, then another, like someone who has come up from a deep place.

Then she fetches the veil and kneels and holds it out across both palms, and doesn't let it go into Hélène's hands until Hélène reaches for it, and then only slowly.

Hélène sits with it in her lap a long while, not putting it on. "Thursday," she says at last. "The cuffs. Fastened, next time."

"If you say yes next time," says Anouk.` },
            { label: `Bread, cheese, a glass of wine; something solid to send her down the stair on`, text: `Bread and cheese, a glass of red, sugared orange peel. Hélène eats a little, politely, the way she has eaten at every table since March. The wine goes to her face. She keeps glancing at the veil on the chair, and in the end she gets up and fetches it herself, and puts it on too quickly.` },
            { label: `Settle the veil over her hat for her so she needn't think about it, and see her down`, text: `Anouk pins the veil to her hat herself, neatly, and draws it down, and sees her to the stair. It's tactful. It spares her. Hélène thanks her through the black net and goes down, and Anouk realises on the landing that she put grief back on her before she'd asked for it.` },
          ] } },

      // 2 ---------------------------------------------------------------
      { title: `Black silk`,
        arrive: `Thursday. Hélène comes up quicker this week, and lifts her veil before she's through the door. She has brought nothing. She stands by the high-backed chair with her gloves already off, folded together in one hand.

"You said yes next time," she says. "It's next time. Yes."`,
        read1: { text: `She's in her chemise in the high-backed chair, arms drawn back behind it, wrists crossed, waiting. Anouk has the black silk over her arm: a long hemmed length of it, soft as water.

"Tight," says Hélène. "As tight as it goes. I want to feel it."

Her wrists are crossed so hard behind the chair that her shoulders are pulled up and back like a soldier's. She's holding herself in the shape of being bound before anything has touched her.`,
          choices: [
            { label: `Uncross her wrists first, ease her shoulders down, then bind each wrist to the chair: snug, two fingers, ask the fit`, need: 'silk', read: 'good', text: `"Not like that," says Anouk. She uncrosses Hélène's wrists and lays a palm on each shoulder until they come down. "You don't hold the shape. The silk holds it. That's its work, not yours."

She binds each wrist to the chair's back post, two turns and a flat knot, and draws it snug, and slides two fingers under each. In all her effort to be good, Hélène's chemise has slipped off one shoulder. Anouk leaves it where it is.

"How do you find the fit?"

Hélène pulls, once, and the silk holds, and something goes through her that she plainly didn't expect. Her lips part. Colour climbs her throat, all the way from the lace. She pulls again, just to feel it hold. "It has me," she says, wondering. "I can't..."

"No," says Anouk, close to her ear. "You can't. That's the whole point of it."`,
              alt: { label: `Uncross her wrists, ease her shoulders down, and set her hands on the back posts: "Hold. That's your silk."`, text: `"Not like that," says Anouk. She uncrosses Hélène's wrists and lays a palm on each shoulder until they come down. "You don't make the shape. You only hold where I put you."

She closes Hélène's hands round the chair's back posts, one each side, and presses her fingers there. "That's your silk tonight. You don't let go until I say. If you let go, nothing happens; I put them back."

Hélène grips, once, and then lets her shoulders fall the rest of the way. "Like being held," she says, "by myself."

"By my word," says Anouk. "Which is better."` } },
            { label: `Do as she asks: as tight as it goes, wrists crossed, the knot pulled hard`, text: `Anouk ties it as asked, wrists crossed, the silk drawn hard. Hélène breathes in sharply and says, "Yes."

Within ten minutes her fingers are pale and she's working them, open and shut, without knowing she's doing it.

"Enough," she says, when Anouk crouches to look. "My hands have gone strange."

Anouk has the knot out in a moment and only waits for the colour to come back, and ties it again, snug, two fingers under. "Tight isn't the same as felt," she says.` },
            { label: `Bind her ankles to the chair legs as well, so she's held all over at once`, text: `Wrists, then ankles, silk at each chair leg. Hélène sits bound at four points and begins, almost at once, to breathe too high, catching at the top of each breath.

"Enough," she says. "That's too much of it. All at once, I can't tell where any of it is."

Anouk unties the ankles at once and leaves the wrists, and kneels in front of her until her breath comes down. "One thing at a time," she says. "We have all evening."` },
          ] },
        read2: { text: `A feather first, a long grey one from a hat Anouk once trimmed, drawn up the inside of Hélène's forearm, over the crook of her elbow, along the bare slope of her shoulder. Then a cloth wrung out in cold water from the basin, laid in the hollow of her throat until the drops run down under the lace. Then Anouk's palm, warm from the fire, flat on the same place.

"More," says Hélène each time. "Yes. More."

But before each touch she draws a breath and holds it, and her jaw sets, and the silk at her wrists goes taut. She's taking each one the way you'd take a blow. She isn't feeling them. She's bracing.`,
          choices: [
            { label: `Stop. Hand flat on her sternum until she breathes out; then tell her where each touch will land before it does`, read: 'good', text: `Anouk sets the feather down and lays a hand flat on Hélène's breastbone, over the thin cotton, over the hard knock of her heart. "Breathe into my hand. Out. All of it. No. More."

Hélène breathes out, and out, and something under Anouk's palm gives.

"Now listen," says Anouk. "Nothing will surprise you. I'll tell you where, and then I'll make you wait, and then it will come." She lets the quiet stretch. "Inside of your left wrist."

The feather, slow. Then: "Your throat." Then: "Here, where the lace stops." Each time the waiting is worse than the touch, and each time the touch undoes her a little more. By the fourth she's straining forward against the silk to meet it, and the sound she makes when it lands isn't a word at all.

"Please," she says, hoarse. "Tell me where."

Anouk keeps her there a long while, at the very edge of it, until Hélène is trembling from her shoulders to her bare feet. Then she says, very low, "Here," and lays her whole warm palm over the chemise, low on Hélène's belly, and presses, and holds, and lets her have it. Hélène comes apart in the chair with her head thrown back and the silk singing taut at her wrists, and Anouk holds her through every shudder of it and doesn't let go.` },
            { label: `Go further: colder water, a sharper contrast, something strong enough to get past the bracing`, text: `Anouk chills the cloth in the basin until her own fingers ache, and lays it at the nape of Hélène's neck. Hélène gasps and goes rigid in the chair, every muscle locked against it.

"Enough," she says through her teeth. "That's just cold. I'm only waiting for it to be over."

Anouk takes it away at once and wraps her own warm hand round the back of Hélène's neck instead, and holds it there. "Then we go slower," she says. "Not harder."` },
            { label: `Since gentleness isn't reaching her, give her something sharper: a smart slap of the hand on her thigh`, read: 'stop', text: `Anouk's hand comes down once, flat and smart, on Hélène's thigh through the chemise.

Hélène's whole body goes still. Her face goes white, then hard, and Anouk sees it at once: that's punishment. That's exactly what she asked for in the green room, and exactly what Anouk said she wouldn't give.

"Stop," says Hélène. "Stop."

Anouk stops, and steps back, and then kneels in front of the chair, both hands open on her own knees. "Stopped," she says, quite steadily. "That was punishment, and you haven't earned any. It was my mistake."` },
          ] },
        after: { text: `The silk off, folded over the chair back. Hélène sits wrapped in the blanket on the chaise, still flushed to the collarbone, her hair half down her back, turning her bared wrist in the lamplight, touching it with one fingertip where the silk was, as if checking it were still hers.`,
          choices: [
            { label: `Water in the glass; let her drink it all; then her veil, handed across slowly, and her choice when to wear it`, care: true, text: `Water first. Anouk holds the glass and Hélène drinks it all in one long draught, and holds it out for more, and drinks that too.

Then the veil from the chair, carried across folded, held out on Anouk's open palms. Hélène takes it slowly, the net catching on her fingertips, and lays it over her knee and doesn't put it on.

"I felt the feather," she says. "On my wrist. I can still feel where it went."

"Then let it stay there all the way home," says Anouk.` },
            { label: `Rub warmth back into her wrists and arms, briskly, to finish the evening off`, text: `Anouk takes her wrist and rubs it, brisk and practical, up the forearm and back. It's what you do. But it rubs out the very place the feather went, and Hélène's face closes a little, politely, as if someone had wiped a window she was looking through.` },
            { label: `Tell her how well she did, at length, while she dresses`, text: `"You were very brave," says Anouk while she dresses, and goes on: brave, and honest, and how much better the second half went. Hélène nods at each kind word, buttoning, and they settle on her like more cotton wool. She goes down the stair with her veil already down.` },
          ] } },

      // 3 ---------------------------------------------------------------
      { title: `The count`,
        arrive: `Thursday. Hélène comes up the stair with something in her reticule, and takes it out at the top and holds it out on the flat of her glove: a folded page torn from a book. An engraving of a tawse. A split leather strap, like the ones in schoolrooms in the north.

"You have one," she says. "I saw it in the armoire. I'd like it tonight."`,
        read1: { text: `She's already at the bench in her chemise and one petticoat, her stays unlaced and laid over the chair, lying along it with her cheek on the bolster, her hands loose either side. The way she lies draws the white cotton tight over the curve of her hips.

"Twelve," she says. "Hard enough to count. I want to know where my body is."

She says it the way she said punishment in the green room: calmly, as if reading out an order to the coal merchant. But there's colour in her face tonight that wasn't there before, and it runs down her throat and under the lace, and her breath is not quite even. This isn't grief asking. It's her.`,
          choices: [
            { label: `Set the count yourself: six, light, over the petticoat, cuffed to the bench; she says Yes before each`, need: 'bench', read: 'good', text: `"Six," says Anouk. "Light. Over the petticoat. You'll say Yes before each one, and I won't move till I hear it. The first is a promise, not a stroke."

She buckles the cuffs to the bench rings and checks them, two fingers. "How do you find the fit?"

"Good," says Hélène. Then, after a moment: "Six. Yes."

The first is barely more than the leather laid down, and lifted, and laid down again. Hélène's breath goes out of her. "Yes," she says, and the second comes, a crisp clean sound through the cotton, and a slow warmth spreads after it. She makes a small noise into the bolster and pulls against the cuffs, not to be free, only to feel them hold. The third, and her hips lift a fraction to meet it before she can stop them, and colour floods the back of her neck.

"Yes," she says, before Anouk can ask, and her voice has dropped by the fourth into a register Anouk has never heard her use: low, and roughened, and present, and entirely here.`,
              alt: { label: `Set the count yourself: six, with your flat hand, over the petticoat; she says Yes before each`, text: `"Not the tawse," says Anouk. "Not yet. My hand. Six. Light. Over the petticoat. You'll say Yes before each one, and I won't move till I hear it. The first is a promise, not a stroke."

Hélène lies with her cheek on the bolster and thinks about it. "Six," she says. "Yes."

The first is barely more than Anouk's palm laid down flat, and left there, so she feels the warmth of it soak through the petticoat. Hélène's breath goes out of her. "Yes," she says, and the second comes, crisp, and the sting blooms after it into heat. Her fingers dig into the leather of the bench. The third, and her hips lift a fraction to meet the hand before she can stop them, and colour floods the back of her neck.

"Yes," she says, before Anouk can ask, and her voice has dropped by the fourth into a register Anouk has never heard her use: low, and roughened, and present, and entirely here.` } },
            { label: `Give her the count she asked for, twelve, but keep every stroke very light`, text: `Twelve, then, light. Anouk begins. One, two, three: so light they're hardly anything. By the fifth Hélène's shoulders have tightened; by the seventh she's turned her face into the bolster.

"Enough," she says. "I'm only counting. I'm not feeling anything, I'm just waiting for twelve."

Anouk sets the tawse down at once. "Then twelve was the wrong number," she says. "Let's find yours."` },
            { label: `Put the tawse away; give her the same count with a soft deerskin glove, nothing that could sting`, text: `Anouk puts the tawse back and draws on a soft glove instead, and lays it on her, six times, gently.

Hélène lies through it with her eyes open. At the end she sits up and says, without heat, "Enough. You're handling me like a cracked cup. Everyone handles me like a cracked cup."

Anouk hears it. She takes the glove off. "Then not like a cup," she says. "Lie down. Six, and properly light, and real."` },
          ] },
        read2: { text: `Four. Hélène is breathing quickly into the bolster, the heat of four strokes gathered under the petticoat, a fine damp shine at her temples and in the hollow of her back where the chemise clings. "More," she says. "Harder. Please. More."

Her voice is sure. But her hands, buckled to the rings, are doing something else: the fingers spread wide, and then close, and spread again, over and over, as if feeling for a hand that isn't there. Her toes are curled under. The words say more. The hands say enough.`,
          choices: [
            { label: `Stop the count. Hand flat on her back: "Your words say more. Your hands say enough. Which?"`, read: 'good', text: `Anouk sets the tawse down on the bench and lays her hand flat between Hélène's shoulder blades, on cotton gone warm and damp, and leaves it there. Under her palm Hélène's heart is going like a sewing machine.

"Your words say more," she says, low. "Your hands say enough. When they disagree, I believe the body. Which is it?"

A long silence. Hélène's spread fingers slowly close on the rings. Then her whole back shakes under Anouk's palm, once, twice, and she's crying: not loudly, but all at once, the way ice goes on a river, pulling against the cuffs with each breath and letting them hold her.

"Enough," she says. "Enough. I only wanted to feel something that wasn't him."

"You are," says Anouk. "Feel it. The heat where the leather fell, and the cuffs, and my hand." She doesn't move her hand, and doesn't say anything else, and lets her, until the sobs slow into long shuddering breaths and Hélène goes soft and heavy along the bench, warm all through, held.` },
            { label: `Finish the six exactly as agreed, no harder and no softer, and then stop`, text: `Anouk holds to the count. Five, six, exactly as light as the first four. It's what was agreed, and it's fair.

But at six Hélène lies with her hands still spreading and closing, and her face turned away, and doesn't say a word for a long time.

"Enough," she says at last, very small. "I think it was enough at four."

Anouk unbuckles the cuffs at once and kneels by her head. "I saw your hands," she says. "I should have believed them."` },
            { label: `She said more, clearly, twice: the fifth a shade firmer, as she asked`, read: 'stop', text: `Anouk believes the words. The fifth comes a shade firmer.

Hélène's hands clench to fists on the rings, and her whole body goes rigid along the bench, and her voice comes out high and quick.

"Stop. Stop."

The tawse is down before the second word. Anouk unbuckles both cuffs, quick and steady, and kneels by the bolster where Hélène can see her face, and keeps her hands to herself. "Stopped," she says evenly. "Your hands told me, and I listened to your mouth. That's mine, not yours."` },
          ] },
        after: { text: `Later. The cuffs are off and folded. Hélène lies on the chaise on her side, under the blanket, quiet now, her face blotched and calm, her hair stuck damp to her temple. Now and then she shifts her hips under the blanket, slowly, as if to find the warmth the tawse left and make sure it's still there. Her veil is on the chair by the door, and her eyes keep going to it, and away.`,
          choices: [
            { label: `Water, a glass held to her lips; then her veil, brought to her and laid in her hands slowly, fold by fold`, care: true, text: `Anouk holds the glass and Hélène drinks, one long swallow and then another, like someone surfacing.

Then the veil. Anouk brings it across and lays it in her hands a fold at a time, slowly, until it's all there in her lap.

Hélène looks at it. "I cried for him," she says. "Just now. For the first time since the funeral. Properly."

"I know."

"It didn't feel like the funeral." She runs the net through her fingers. "It felt like mine."` },
            { label: `See to the marks: a cool cloth, arnica, a careful look to make sure there's nothing`, text: `Anouk lifts the blanket to look, and lays a cool cloth there, and fetches arnica. It's careful. It's right, in its way. But there's barely a pink mark, and Hélène lies tense under the attention, and says, "I'd rather not be looked at, I think," and Anouk puts the arnica down.` },
            { label: `Talk it through with her: what she felt, when, why the hands and the words disagreed`, text: `They talk it through, Anouk gently asking, Hélène gently answering, like two women at a committee. It's all true and none of it helps. By the end Hélène is sitting up very straight and explaining her own grief to Anouk in complete sentences, and the evening has gone back into her head where she keeps everything.` },
          ] } },

      // 4 ---------------------------------------------------------------
      { title: `The veil`,
        arrive: `Thursday. Hélène comes up the stair and doesn't lift the veil. She stands at the top in the lamplight, all black, a shape cut out of the dark, and then she unpins it from her hat and holds it out: yards of crape-edged net.

"Use it," she says. "Over my eyes. I've worn it for a year so that people can't see me. I'd like to wear it once so that I can't see."`,
        read1: { text: `She's on the bench in her chemise, sitting up, her bare feet on the boards and her hair already taken down, the veil in both hands in her lap. Black net on white cotton, over her thighs.

"Tie it," she says. "Please." Her voice is low and not quite steady.

But she doesn't hold it out. Her fingers are closed on the net so tight the crape has creased. Her face asks for it to be taken. Her hands won't give it up.`,
          choices: [
            { label: `Don't take it. Have her fold it herself, into a band, while you watch; then you tie it, and check it`, read: 'good', text: `"Fold it," says Anouk. "Yourself. Into a band three fingers wide. Take as long as you need."

Hélène looks at her, and then down, and folds it: once, twice, the long length of the net doubling over and over until it's a dense black band in her lap. Her hands are shaking. By the last fold they're not.

She holds it up. Anouk takes it then, and stands close behind her, and lays it over her eyes, and gathers her loose hair aside over one shoulder to tie it at the back of her head in a flat knot. Her knuckles brush the nape of Hélène's neck. Gooseflesh rises down Hélène's arms, all the way to her wrists. Anouk slides two fingers under the band at the temple.

"How do you find the fit?"

Hélène's lips have parted. Her breasts rise and fall quickly under the thin chemise, and she turns her face blindly towards the warmth of Anouk's hand. "Dark," she says. "And mine."` },
            { label: `Spare her: put the veil aside, and use the black silk over her eyes instead`, text: `Anouk lays the veil gently on the chair and uses the black silk instead. It's kinder, surely.

Hélène sits with the silk over her eyes and her hands empty in her lap, very still.

"Enough," she says. "No. I brought the veil. You've put it on the chair like a coat. That was the point of it."

Anouk takes the silk off at once and fetches the veil back. "Then the veil," she says, and puts it in her hands. "Your way."` },
            { label: `Take it gently but firmly from her and drape it over her whole head, the way she wore it at the graveside`, read: 'stop', text: `Anouk eases the net from her fingers and shakes it out and lets it fall over Hélène's head, the whole of it, as a widow wears it at a graveside.

Hélène makes a sound Anouk hasn't heard from her. "Stop," she says, through the black. "Stop. Take it off. Not like that, not like then."

Anouk lifts it away at once, all of it, and folds it out of sight, and kneels in front of her with her hands on her own knees. "Off. Gone. You're here," she says, steadily. "Not there. Here, on the bench, in my room."` },
          ] },
        read2: { text: `The veil over her eyes, her wrists cuffed to the bench rings, two fingers checked. Anouk has unbuttoned the chemise at the back and eased it down off her shoulders to the waist, and Hélène lies with her back bare to the lamp. Anouk begins slowly: the feather down the length of her spine, so that she shivers and arches after it; the cool cloth between her shoulder blades, the drops running down her sides; her own warm palm on the back of Hélène's neck. Every touch, in the dark, lands twice as hard. Hélène's breath has gone ragged and she's pressing up into each one.

Halfway through, Hélène says a name. Just once, quietly, into the dark of the veil. Then her shoulders start to shake.

"Don't stop," she says. "Please. Don't untie me. Don't stop."`,
          choices: [
            { label: `Don't stop, and don't go on: keep her bound, a hand flat between her shoulders, and say: "I'm here. Cry bound."`, read: 'good', text: `Anouk sets the feather down and lays her hand flat between Hélène's bare shoulder blades, skin to skin, firm, and leaves it.

"I'm here," she says, close, her mouth near Hélène's ear. "Nothing's going to stop. You can cry and still be bound. The cuffs have you. I have you."

Hélène cries. The veil soaks through over her eyes. She pulls once against the cuffs, hard, so that the straps bite, and they hold, and she stops pulling and lets herself be held by them, and the crying goes on a long time and then, slowly, gets quieter. Her back is hot and damp under Anouk's palm. When the last of it has gone out of her, something else comes in: she draws a long slow breath and presses up, very slightly, into the hand, the way a cat leans into a stroking, and lets the breath go on a sound that isn't grief at all.

"He'd have hated this," she says at last, and laughs, wet. "He hated it when I cried."

"He isn't here," says Anouk, and lets her hand travel once down the whole warm length of her spine, slowly, to the gathered cotton at her waist, and rest there. "You are."` },
            { label: `Untie her at once and lift the veil off, so she can see where she is`, text: `Anouk has the cuffs open and the veil off in a moment. Hélène blinks in the lamplight with her face wet and her hands free.

"Enough," she says, almost angry. "No. I asked you not to. I can't cry when I can see. I've never been able to."

Anouk hears it. "Then back," she says, and when Hélène nods, she ties the veil again and buckles the cuffs again, and puts her hand flat on her back.` },
            { label: `Go on as before, the feather and the warmth, gently; give her something else to feel`, text: `Anouk goes on, gently: the feather on her wrist, the warm hand at her nape. Something to feel that isn't grief.

But Hélène's shoulders go on shaking, and the feather feels, to her, like someone talking at a funeral.

"Enough," she says. "Not that now. I'm sorry. I can't feel two things."

Anouk sets the feather down at once and just lays her hand on her back, and waits.` },
          ] },
        after: { text: `Later. The cuffs off, two faint red bands left on her wrists. The veil still over Hélène's eyes, damp now, the knot still tied. She sits wrapped in the blanket on the chaise, her chemise still loose about her shoulders and her skin still warm from the lamp and the crying, and doesn't reach to take it off. She seems to be waiting to see who will.`,
          choices: [
            { label: `Water first, held to her lips while she's still veiled; then untie it slowly and lay it in her hands`, care: true, text: `Water first. Anouk holds the glass to her lips while she's still in the dark, and Hélène drinks the whole of it, slowly, by feel.

Then Anouk unties the knot, and lifts the band away a fold at a time, so the lamplight comes back to her in stages, and lays it in her hands.

Hélène looks at it, damp and creased in her lap. "I'll need a new one," she says. "This one's been used for something else now."

"Keep it," says Anouk. "Wear it, or don't. It's yours to choose."` },
            { label: `Take the veil off for her, quickly, and give her a clean dry one from your stock`, text: `Anouk unties it and whisks it away, and fetches a fresh length of black net from the shop stock, crisp and new, and offers it. Hélène thanks her. But she watches the damp one go into the basket, and asks for it back at the door, and goes down with it crushed in her glove.` },
            { label: `Leave it on her and let her sit veiled in the dark as long as she likes`, text: `Anouk leaves her be, veiled, in the blanket, and goes to bank the fire. It's respectful. But Hélène sits alone in the dark behind a wet veil for twenty minutes, and when she finally pulls it off herself she looks lost, as if she had come up a stair and found no landing.` },
          ] } },

      // 5 ---------------------------------------------------------------
      { title: `Feeling`,
        arrive: `Thursday. Hélène comes up the stair in grey. Half-mourning. Grey silk, grey gloves, and the veil folded small in her reticule, not on her hat.

"My sister was scandalised," she says at the top of the stair, and almost smiles. "A year and a month. I told her I was beginning to feel the weather."

Then she looks at the bench, and her face goes quiet. "Tonight," she says, "I'd like you to do nothing. Can you do that? Hold me so I can't move, and then do nothing at all."`,
        read1: { text: `She's lying on the bench in her chemise, face up for the first time, the bolster under her neck, her arms at her sides, her hair spread dark over the leather. The cotton is fine enough that the lamp shows the shape of her through it, every breath. She has asked for stillness. She is not still.

Her fingers drum once on the leather. Her feet shift. She keeps lifting her head to see what Anouk is doing, and lowering it, and lifting it again. All her life someone has told her what will happen next.`,
          choices: [
            { label: `Bind her slowly, wrists and ankles to the rings, a check at each; then tell her: nothing now, a long count`, need: 'cuffs', read: 'good', text: `"Arms out," says Anouk. "Don't help."

She buckles the cuffs one at a time, slowly: left wrist, right wrist, left ankle, right ankle, clipped to the rings, so that Hélène lies drawn open along the bench with the hem of her chemise riding up her calves. At each one, two fingers under the strap, and the fingers stay a moment. "How do you find the fit?" Four times. Four times Hélène says, "Good," a little lower each time, and by the fourth it's hardly more than breath, and her nipples have tightened under the cotton, and she tests every strap without meaning to.

Then Anouk lays the black silk over her eyes and stands back. "Now nothing will happen," she says. "For a long count. I'll be here, and I'll be watching every breath, and I won't touch you. You don't have to wait for anything. It isn't coming yet."

Hélène's fingers stop drumming.`,
              alt: { label: `Place her limbs yourself, one at a time; tell her: "You're bound by my word. Nothing now, a long count."`, text: `"Arms out," says Anouk. "Don't help."

She lifts each limb and sets it where she wants it, slowly: left wrist flat on the leather, then the right, then each ankle, drawn apart, so that the hem of her chemise rides up her calves. At each one she presses down a moment, firm, her thumb on the bare skin. "There. That's bound. Can you keep it there?" Four times. Four times Hélène says, "Yes, Mistress," a little lower each time, and by the fourth it's hardly more than breath, and her nipples have tightened under the cotton.

Then the black silk over her eyes. "Now nothing will happen," says Anouk. "For a long count. I'll be watching every breath. You don't have to wait for anything. It isn't coming yet."

Hélène's fingers stop drumming.` } },
            { label: `Bind her, then begin at once with the feather, so there's no time for her to fidget`, text: `The cuffs, and then straight away the feather, up the inside of her arm, so she's got something to attend to.

It works, in a way: she stops fidgeting. But she's attending, the way she attends a sermon, and she's waiting for the next touch before the first is finished.

"Enough," she says. "That's what I didn't want. Something happening. I asked for nothing."

Anouk sets the feather down at once. "So you did," she says. "Then nothing."` },
            { label: `Bind her, and talk to her low and steady all the while, so she isn't alone in the waiting`, text: `Anouk binds her and sits close by the bench and talks: low, steady, about the rain and the street and the lamp. A voice to hold on to.

Hélène listens. She holds on to it. That's the trouble: her whole body is listening, leaning toward the words.

"Enough," she says, quite gently. "I'm sorry. You're keeping me company. I wanted to be left in it."

Anouk falls silent at once, mid-word. "Then I'll be quiet," she says, "and still here."` },
          ] },
        read2: { text: `The count is long. The fire settles. A cab goes by below. Anouk sits on the stool by the bench and watches: the rise and fall of the chemise, the cotton drawn over her breasts, the hands open on the leather, the throat.

At first Hélène is still the way a held breath is still. Then, slowly, she's still the way water is. Her breathing slows. Her hands lie open. And then, with nothing touching her at all, the waiting begins to work on her: a flush creeps up from the lace, her lips part, her breath deepens and quickens, and her hips shift once on the leather and are stopped by the ankle cuffs. Past the three hundredth count, a small sound in her throat, and her fingers flex against the cuffs, and her whole body strains, very slightly, up towards a touch that isn't there.

"Please," she says. "Something. Anything. Please."`,
          choices: [
            { label: `Hold the count a little longer. Then one touch only: a fingertip, at the inside of her wrist, and nothing else`, read: 'good', text: `Anouk lets the count run on: ten more, twenty, while Hélène breathes and trembles and waits and bites her lip so as not to beg again. She's aching with it now. It's in every line of her.

Then Anouk leans over the bench, close enough that Hélène must feel the warmth of her, and lays one fingertip on the inside of Hélène's left wrist, just above the cuff, where the pulse is. Nothing else. She doesn't move it.

Hélène's whole body answers. A long shiver goes through her from the wrist to the heels, and her back arches up off the leather against the cuffs, and her breath goes out in a sound that is almost a word. She feels it. All of it. Every ridge of a fingerprint.

"Yes," says Anouk, very low, by her ear. "That's all there is. That's all you need. Let it."

And Hélène does. With nothing but that one fingertip at her pulse and that voice in the dark, she comes apart: a long rising cry, the straps singing at wrists and ankles, shudder after shudder running through her, her eyes wet under the silk. Anouk keeps the finger exactly where it is, steady as a pin, and doesn't take it away until the last shiver has gone out of her and she lies open and gasping and still.

"There," says Anouk.` },
            { label: `She's asked; give her something at once: both your hands, flat and warm, on her shoulders`, text: `Both hands, flat and warm, on her shoulders: generous, immediate.

Hélène gasps, and then, just as fast, it's too much: too wide, too sudden, too many places at once, and the stillness she'd found goes out of her like water out of a basin.

"Enough," she says, shaking. "Too much. All at once, I lost it."

Anouk lifts her hands away at once. "Then we wait again," she says quietly. "And it will be one."` },
            { label: `She wants something sharp after the long nothing: the tawse, one light stroke on the thigh`, read: 'stop', text: `Anouk takes the tawse from the armoire and lays one stroke on her thigh, light.

Hélène jerks against the cuffs. "Stop," she says. "Stop. Not that. Not tonight. That was the old thing."

The tawse is down on the floor before she's finished speaking, and Anouk unclips both wrists, steady, quick, and takes the silk from her eyes so she can see the room. "Stopped," she says. "You're right. That was the old thing. You don't need it any more."` },
          ] },
        after: { text: `Later. The cuffs unbuckled, the silk folded. Hélène sits on the edge of the bench in her chemise with the blanket round her and her bare feet on the floor, still flushed to the throat, her hair tumbled, a last small tremor going through her now and then like the end of a storm. She keeps putting her palm flat on the leather beside her, and lifting it, and putting it down again, as if amazed by the texture of things.

Her grey dress is on the chair. Her veil is in her reticule beside it.`,
          choices: [
            { label: `A glass of water; then hand her the veil, slowly, and wait to see whether she puts it on or away`, care: true, text: `Water first. Hélène drinks it holding the glass herself, both hands, slowly, tasting it. "It's cold," she says, surprised. "I'd forgotten water was cold."

Then Anouk takes the veil from the reticule and holds it out, and waits, and doesn't hurry her.

Hélène takes it, and looks at it a long time, and then folds it smaller, and smaller again, and puts it away in her pocket.

"I felt that," she says at the door, as if it were news. "All of it."

"I know," says Anouk. "I watched you."` },
            { label: `Dress her yourself, carefully, the grey silk and the gloves, and pin her hat on`, text: `Anouk dresses her: the grey bodice, the hooks, the gloves buttoned at the wrist, the hat pinned. It's careful work. But Hélène stands through it with her hands out like a doll, and the texture of things goes out of her face as the layers go on. By the hat she's back behind glass.` },
            { label: `Sit with her and ask her to put it into words: what she felt, and how much`, text: `"Tell me," says Anouk. "What did it feel like?"

Hélène tries. She's an educated woman and the words are there, but each one she finds seems to shrink it. After five minutes she stops, and looks at her own wrist, and says, "Smaller than it was. Talking makes it smaller." She doesn't say anything else.` },
          ] } },
    ],
  };

  // ---------------------------------------------------------------- Clémence: furniture
  A3.PATHS.clemence = {
    stopped: `"Stop," Clémence said, and Anouk stopped, at once, and the room went still. She has made one decision tonight, and it was the right one, and it was hers to make. Nothing else needs deciding.`,
    bye: [
      `At the door Clémence draws on her gloves and settles her violet hat, and glances at the clock out of long habit, and then at Anouk.

"Eleven," says Anouk, as the clock begins to strike, before she can say it. "The cab at the corner. Wednesday."

"Wednesday," says Clémence, and goes down the stair at exactly the right pace to be home on time.`,
      `At the door Clémence turns back and stands quite still, close, her face tipped up a little, waiting to be told something. Her hands are folded at her waist. She doesn't move them. She doesn't move at all.

Anouk lets her wait, one breath, two, near enough to share them. Then she straightens the violet hat a quarter of an inch, to an angle Clémence would never have chosen. "Like that," she says. "All the way home. Go."`,
      `"Tell me," Clémence whispers at the door. "Tell me what to do."

"Hands behind you. Fold them. Keep them there." Clémence obeys at once, as she obeys everything here, and lifts her face, and Anouk kisses her: unhurried, certain, a thing decided and done, the way you'd sign a letter. Clémence goes soft against nothing, her hands still folded at her back.

Anouk ends it, and steps away, and looks at the clock. "Eight minutes to," she says, quite composed. "Your sister will be expecting you home."`,
    ],
    evenings: [
      // 1 ---------------------------------------------------------------
      { title: `The footstool`,
        arrive: `Wednesday. Clémence Roy arrives at half past eight exactly, in her violet hat, and at the top of the stair her eyes go round the room the way they must go round every room she enters: the fire wants making up, the chaise is at a slight angle to the hearth, there is a teacup on the mantel that should not be there.

Then she remembers where she is, and stands very straight, and waits to be told.`,
        read1: { text: `Anouk has told her: tonight she'll be a footstool. She's in her chemise and one petticoat, on the hearthrug, her stays left folded on the chair with her gown, and before she's even on her knees she's asking.

"How long? Should I face the fire or away from it? Would you like a cushion under your feet, or is the — only, I don't want to get it wrong, and if I knew—"

Her voice is brisk and capable, the voice that gives the cook her orders. But without her stays she keeps putting a hand to her own waist, as if she'd mislaid something there, and the other hand is twisting the hem of her chemise, round and round, baring an inch of stockinged knee and hiding it again.`,
          choices: [
            { label: `Answer nothing. Place her yourself: a folded blanket under her knees, her hands set, her back levelled with your palm`, read: 'good', text: `Anouk doesn't answer a single question. She folds a blanket and lays it on the rug. "Down." Clémence goes down onto her hands and knees on it. Anouk moves her right hand two inches out, then her left, sets her knees apart on the blanket, and lays a palm flat on the small of her back, through the thin cotton, until it's level. The skin there is very warm. Clémence goes still under it as if she'd been pinned.

Then Anouk sits in the high-backed chair, opens her book, and rests both stockinged feet on Clémence's back, crossed at the ankle, their whole weight.

Clémence's mouth opens on another question, and closes. The twisting has stopped: there's nothing in her hands to twist. Under Anouk's heels a long breath goes out of her, and then another, and a flush comes up the back of her neck, under the pinned hair, and doesn't go down.` },
            { label: `Answer every question patiently, so she knows exactly what to expect, and then begin`, text: `Anouk answers each one, kindly and fully: an hour, facing the fire, no cushion, she'll be told if she's needed. Clémence nods at every answer, filing it.

By the time she's on her knees she has the whole evening mapped, and she's carrying it, minute by minute, like a dinner for twelve.

"Enough," she says, ten minutes in, very low. "Please don't tell me things. I'll only arrange them."

Anouk closes her mouth on the next answer. "Then you'll hear nothing more," she says. "Hold still."` },
            { label: `Tell her she may arrange herself however she's most comfortable; it's her first evening`, text: `"However you like," says Anouk gently. "Be comfortable. It's your first evening."

Clémence looks at her as if she'd been handed the household accounts. She tries the rug one way, and then another, and moves the cushion, and moves it back.

"Enough," she says at last, sitting back on her heels. "I'm sorry. I can't. Not if it's up to me."

"No," says Anouk, getting up. "That was my mistake. It isn't up to you. Down."` },
          ] },
        read2: { text: `Most of an hour. The fire talks to itself, and its heat has come through the chemise along Clémence's side until the cotton clings to her ribs. Anouk turns the pages of her book at an even pace, and doesn't look down, and the weight of her feet rests on Clémence's back, rising and falling with her breath.

She has been watching all the same. She's been watching the wrists. For the last ten minutes they've been trembling, very slightly, and Clémence's elbows have begun to lock. A bead of sweat has run from her hairline to the point of her chin and hangs there. Her breathing has gone careful. She won't say a word. She would rather fall flat than ask for anything.`,
          choices: [
            { label: `Don't look up. Lift one foot and say, as you turn a page: "Down onto your forearms." Then read on`, read: 'good', text: `Anouk turns a page, lifts one foot an inch, and says without looking up, as if remarking on the weather: "Down onto your forearms."

Clémence goes down. Her arms fold under her onto the blanket; her back settles, lower and easier, the long curve of it sinking, the chemise drawn tight across it. Anouk sets her feet on it again, one heel resting low now, in the hollow just above the petticoat's band, and reads on.

There's a pause. Then Clémence's whole body shivers once, from the neck down, under Anouk's heels: she's understood that she was being watched the whole time. That her wrists were noticed before she'd noticed them herself. It goes through her like heat. Anouk feels it through her stockings, the back under her feet gone suddenly warmer, and hears a small sound escape into the blanket and be swallowed.

She doesn't say anything. She breathes out, long and slow, and stays exactly where she's put, flushed to the nape.` },
            { label: `Close the book, put your feet down, and ask her gently how she's holding up`, text: `Anouk closes the book and sets both feet on the floor and leans down. "How are you holding up? Are your wrists all right? Would you like to stop?"

Three questions. Clémence lifts her head, and her face, which was blank and peaceful, fills up with answering.

"I'm quite well," she says, brisk. "Thank you. Enough, though, please. Don't ask me things."

Anouk sits back. "No more questions," she says, and puts her feet back. "Forearms. Down."` },
            { label: `Read on. She hasn't said a word; the hour's nearly up and she can bear a few more minutes`, read: 'stop', text: `Anouk reads on, and lets the hour run.

At the fifty-second minute Clémence's right wrist gives, all at once, and she lurches sideways under Anouk's feet with a gasp.

"Stop," she says. "Stop, I'm sorry, I can't—"

Anouk's feet are on the floor before the second word, and she's on her knees on the rug, easing Clémence down onto her side on the blanket. "Stopped. Lie still. You've nothing to be sorry for," she says, quite steadily. "I saw your wrists and kept reading. That was mine."` },
          ] },
        after: { text: `Ten o'clock. Clémence sits wrapped in a blanket on the chaise, flushed from her hairline to the open neck of her chemise, a pink crease on each knee from the blanket's fold. She sits a little forward, as if she can still feel exactly where the heels rested. She's holding her wrists in her lap and looking at the clock on the mantel. She has an hour before she must go down the stair, and Anouk can see her beginning to plan them.`,
          choices: [
            { label: `Take the evening over to its end: tell her exactly what she did well; then dress her, and tell her the way home`, care: true, text: `"You were a very good footstool," says Anouk, and sits beside her. "Steady. Warm. Level. You never fidgeted once after the first minute, and you didn't ask for anything, and when I moved you, you went exactly where I put you."

Clémence goes pink to the ears.

Then Anouk dresses her, hook by hook, and while she does it she tells her: "You'll go down at eleven. The cab at the corner. You'll tell your husband your sister sends her love. Then you'll go to bed, and you won't look at tomorrow's menus until tomorrow."

"Yes, Mistress," says Clémence. She looks as if she's been given a present she didn't have to choose.` },
            { label: `Let her rest and talk about her week; she has an hour; she can choose how to spend them`, text: `"Rest," says Anouk. "Talk, if you'd like. The time's yours."

Clémence talks: the cook, the boy's Latin master, a dinner on Saturday. She is very good company and organises the whole hour beautifully. She goes down the stair at eleven precisely, back in charge of everything.` },
            { label: `Dress her quickly and get her into a cab in good time, to be safe`, text: `Anouk dresses her briskly and has her down the stair at half past ten, in good time. It's safe. Clémence thanks her and goes, a little dazed, with twenty minutes in hand that she'll fill by rearranging something on the way home.` },
          ] } },

      // 2 ---------------------------------------------------------------
      { title: `The table`,
        arrive: `Wednesday. Clémence comes up the stair at half past eight with her watch pinned at her breast, as always, and her eyes go to the clock on the mantel, and she checks one against the other.

"Two minutes fast," she says, of the clock. Then she flushes. "I'm sorry. Habit."

On the table by the chair Anouk has set out the tea tray: pot, cup, saucer, sugar.`,
        read1: { text: `She's on the blanket on the hearthrug in her chemise, on her forearms and knees, her back flat, the thin cotton drawn taut from her shoulders to her hips. "The tray," says Anouk. Clémence goes still.

Then: "How long will you need me? I can manage an hour, I'm sure. Only, if you tell me how long, I'll know how to pace it."

She's already glancing sideways at the clock, her cheek against her own bare forearm. She runs a household to the minute. She will run this to the minute too, if she's let.`,
          choices: [
            { label: `Take out your watch, open it, look, and set it face-down on the mantel. "I'll know. You won't."`, read: 'good', text: `Anouk takes her watch from her pocket, opens it, looks, and sets it face-down on the mantelpiece. Then she turns the clock to the wall.

"I'm timing you," she says. "I'll know how long. You won't. You won't need to."

Clémence stares at the back of the clock. For a moment something like panic crosses her face: she hasn't not known the time since she was nineteen. Then it goes, and her back settles flat as a board, and she shuts her eyes.

Anouk sets the tray on it. Clémence feels the weight arrive, the cool of it through the cotton, the small chime of the cup in its saucer, and makes a sound in her throat she doesn't seem to know she's made. Anouk pours. The warmth of the tea comes down slowly through the tray into her back, and her shoulders loosen under it. Anouk sits. The tea doesn't so much as tremble.` },
            { label: `An hour, then; she says she can, and it's good for her to have a mark to aim for`, text: `"An hour," says Anouk. "By the clock."

Clémence nods, and the tray goes on, and she holds it beautifully. But Anouk can see her counting. Her eyes keep sliding to the mantel, and her lips move at the quarters.

At forty minutes she says, quietly, "Enough. I'm sorry. I'm doing it like the household. I'm managing it."

Anouk turns the clock to the wall at once. "Then don't," she says. "It's mine now."` },
            { label: `Be gentle with her: a short time, ten minutes only, so she can't possibly fail`, text: `"Only ten minutes," says Anouk. "Just to begin."

Clémence holds the tray for ten minutes, perfectly. When Anouk lifts it off, she sits back on her heels and looks almost hurt.

"Enough," she says. "Ten minutes. As if I might break. Everyone at home already thinks I'll break if they tell me anything."

Anouk hears it. "Down," she says. "Again. And this time I won't tell you how long."` },
          ] },
        read2: { text: `A long time. Anouk drinks her tea from the cup on Clémence's back, and sets it down in the saucer, and reads; and each time the little weight lifts and returns, Clémence's back takes it. A table doesn't need to be looked at.

But she does look, over the top of the page. The small of Clémence's back has begun to dip, a little, the way a shelf bows under books. The cup has slid a quarter-inch towards the edge of the tray. Clémence knows. She's holding her breath to keep it level, and her shoulders are shaking with the effort, and the cotton has gone damp between her shoulder blades and clings there, so that Anouk can see every breath she isn't taking.`,
          choices: [
            { label: `Lift the cup, drink, set it back; then one fingertip at the dip in her back: "Here." And read on`, read: 'good', text: `Anouk lifts the cup off the tray, drinks, and sets it down again in the exact centre of the saucer. Then she leans forward and lays one fingertip on the small of Clémence's back, just where it's dipping, through the damp cotton, and leaves it there a long moment, quite still.

"Here," she says. "Breathe. A table can breathe."

Clémence breathes out, shaking. The dip comes up under the fingertip, level, and stays. Anouk draws the fingertip away slowly, an inch down the line of her spine before it lifts, and goes back to her book.

Under the tray, Clémence's shoulders stop shaking. Something else has begun instead: a slow heat, climbing the back of her neck and into her hair. She has been noticed, and touched, and corrected, and not taken off duty. She breathes through parted lips, and her knees draw together on the blanket, very slightly, before she remembers she's a table and goes still. The tea doesn't move again.` },
            { label: `Take the tray off her back now; she's done well enough and needn't struggle`, text: `Anouk lifts the tray off and sets it on the floor. "That's enough of that," she says kindly. "You did well."

Clémence stays on her forearms a moment with nothing on her back, and her face crumples a little.

"Enough," she says. "No, I mean, please put it back. I wasn't finished. I was nearly—"

Anouk sets the tray back on her at once, level, and sits. "Then you're not finished," she says. "Hold."` },
            { label: `Steady her by giving her more to hold: the teapot too, so the weight is even across her back`, read: 'stop', text: `Anouk lifts the teapot and sets it down on the tray beside the cup, to balance the weight.

The heat of it comes through the tray and the chemise at once, and Clémence's back jerks, and the cup rattles.

"Stop," she says. "Stop, it's hot, please—"

Anouk has the pot off before the second word and the tray off a moment after, and kneels on the rug beside her, her palm on the floor between them, not on her. "Stopped. Off. You're not burnt," she says steadily, having looked. "That was careless of me. Not of you."` },
          ] },
        after: { text: `Ten o'clock. The tray on the table again, the tea cold. Clémence sits on the chaise in the blanket, rolling her shoulders. The blanket keeps slipping from one of them, and through the cotton Anouk can see a faint red line across her back where the edge of the tray sat; Clémence keeps reaching round to touch it. She's looking at the back of the clock, which is still turned to the wall. She's dying to know. She won't ask.`,
          choices: [
            { label: `Tell her: how long she held, how level, how well. Then dress her and give her the hour she'll be home`, care: true, text: `Anouk picks up her watch from the mantel and looks at it, and then at Clémence.

"Fifty-one minutes," she says. "Level the whole time but once, and you corrected that the moment I asked. My tea never spilled. You were the best table I've ever drunk from."

Clémence puts her hand over her mouth. Her eyes are bright.

Anouk dresses her, hook by hook, and turns the clock round only when she's done. "Eleven. You'll walk to the corner. You'll be home at half past exactly, and you won't look at the hall clock when you go in. You'll know."` },
            { label: `Don't tell her the time at all. Leave it a mystery; she doesn't need to know`, text: `Anouk leaves the clock to the wall and doesn't say. It seems true to the evening. But at the door Clémence checks her watch, as she has every hour of her life, and does the subtraction in her head, and takes the number home herself, and nobody has told her it was good.` },
            { label: `Turn the clock round and show her; let her see the time for herself`, text: `Anouk turns the clock round. Clémence looks, and calculates, and says, "Fifty-one minutes, then," and nods, as if checking a butcher's bill. It's accurate. It's hers. It's a number, not praise, and she files it with all the others.` },
          ] } },

      // 3 ---------------------------------------------------------------
      { title: `The lamp`,
        arrive: `Wednesday. Rain. Clémence comes up the stair with her violet hat spotted with it and her skirts damp at the hem, and the first thing she says, at the top, is, "Your lamp wants trimming. It's smoking." Then she stops, and goes red, and says, "I'm sorry."

Anouk has a bodice to finish tonight: black silk, close work, a row of tiny hooks.`,
        read1: { text: `Clémence kneels on the hearthrug in her chemise beside Anouk's chair, her stockings still damp at the ankle from the rain, and Anouk puts the oil lamp into her hands: brass, warm, heavy, the glass chimney sooting at one side. Its heat rises straight up under her chin.

At once Clémence is busy with it: turning the wick down to stop the smoke, tilting it to throw the light where the hooks are, shifting her knees to get the angle right. She's very good at it. Every adjustment is exactly what a good housekeeper would make.`,
          choices: [
            { label: `Take the lamp back. Trim the wick yourself; set it in her hands where you want it. "The light is mine."`, read: 'good', text: `Anouk takes the lamp out of her hands. Clémence lets it go, surprised.

Anouk trims the wick herself, unhurried, until the flame stands clean. Then she sets the lamp back in Clémence's hands, base on her palms, chimney level with her own work, and moves her elbows an inch in to her sides, bare forearms against her own ribs. The lamp sits just below her breasts now. Its heat comes up through the cotton, and the light from beneath gilds her throat and the underside of her chin.

"There," she says. "Where I put it, it stays. You don't tilt it, you don't trim it, you don't think about the light. The light is mine. You only hold it."

Clémence looks down at the lamp in her hands as if she'd never seen one. Then she goes still, quite still, and the light stops moving. Only her breath moves, and the lamp's heat on her, and the slow pink it draws up from the lace of her chemise to her jaw.` },
            { label: `Let her manage the light; she's good at it, and it's useful to you`, text: `Anouk lets her. Clémence is excellent: she follows the needle with the light, anticipates the next hook, turns the flame down when it smokes.

After half an hour Anouk realises she's doing the bodice with a very efficient assistant, and the assistant is working harder than she is.

"Enough," says Clémence, low, when Anouk glances at her. "I'm sorry. I'm doing it again. I'm running it."

"So you are," says Anouk. "Give it here." She trims the wick, and puts it back in her hands, still.` },
            { label: `Thank her for the trimming, and put the lamp on the table; have her simply kneel and watch`, text: `"Thank you," says Anouk, and sets the lamp on the table. "Kneel there. Watch me sew."

Clémence kneels. With nothing to hold, her hands go to her lap and start smoothing her chemise, over and over. Her eyes follow the needle and she's thinking, Anouk can see, about the next hook, and the one after.

"Enough," she says after a while. "I'm sorry. I'd rather be holding something. I'd rather be of use."

Anouk puts the lamp back into her hands. "Then be of use. Still."` },
          ] },
        read2: { text: `Forty minutes. Twenty-three hooks done. The lamp is heavier now than it was, and Clémence's forearms have begun to tremble, very finely. The flame shivers with them. The light on the black silk trembles where Anouk is working.

The chimney's heat has had forty minutes at her. The chemise clings damp at her breastbone, and a drop of sweat runs from the hollow of her throat and down out of sight under the lace. Clémence's lips are pressed tight. She won't ask. She'd hold it till her arms broke.`,
          choices: [
            { label: `Say nothing about her arms. Move your own work closer and lower: "Down. Elbows on your knees." Sew on`, read: 'good', text: `Anouk doesn't look at her arms. She shifts her chair a few inches nearer, and lowers the bodice in her lap, and says, as if it were for the sake of the sewing: "Down. Elbows on your knees. There."

Clémence lowers the lamp. Her elbows find her knees. The weight goes into her bones instead of her arms, and the flame stops trembling, and the light lies steady on the silk again.

Anouk sews on. Hook, and hook. She hasn't taken the work off Clémence; she's only moved the furniture. Clémence understands it. Her face, in the lamplight, goes very soft, and her lips part, and stay parted.

Anouk is near enough now that between one hook and the next she can lay the backs of two fingers against Clémence's flushed cheek, briefly, the way you'd test an iron, and go back to her needle. The first time, Clémence's breath stops. The second, she leans into it a quarter of an inch, and catches herself, and holds the lamp level. By the thirtieth hook she's trembling again, and it isn't the weight.` },
            { label: `Take the lamp from her: "That's enough. You've done very well. Set it down."`, text: `"That's enough now," says Anouk. "Set it down. You've done beautifully."

Clémence hesitates, the lamp still in her hands.

"Enough," she says, low. "I don't want to be done. Not yet. I only needed— I don't know what I needed."

Anouk sees it. She doesn't take the lamp. She moves her chair nearer instead, and lowers her work. "Elbows on your knees," she says. "Hold it there."` },
            { label: `You need more light for the last fine hooks: "Higher. Hold it up by my shoulder."`, read: 'stop', text: `"Higher," says Anouk, threading a fine needle. "By my shoulder. I need more light for these."

Clémence lifts the lamp. Her arms shake hard, and the chimney tilts, and the flame flares up the glass.

"Stop," she says, with a sharp edge of fear. "Stop, I'll drop it—"

Anouk has the lamp out of her hands and onto the table in one movement, and then she's on one knee beside her, hands on her own knee, not touching her. "Stopped. It's down. It's safe," she says, quite even. "I asked too much of tired arms with a flame in them. That's mine."` },
          ] },
        after: { text: `Ten o'clock. The bodice is finished: forty hooks, every one true. Clémence sits in the blanket on the chaise, her chemise still clinging where the lamp warmed it and a red flush across her collarbones that hasn't begun to fade, with her hands in her lap, palms up, looking at them as if they belonged to someone else. They still smell of lamp oil.`,
          choices: [
            { label: `Bring her the finished bodice to see: "Every hook. Your light." Then dress her, and send her home`, care: true, text: `Anouk brings the bodice over and lays it across Clémence's knees, the row of hooks shining.

"Every one of those," she says, "was set by your light. I couldn't have done the last ten without it. You held it exactly where I put it, and you didn't move it once."

Clémence touches one hook with her fingertip, very lightly. "I made that," she says, wondering. "And I didn't decide a single thing."

"No. You were the lamp." Anouk dresses her, and settles the hat. "Eleven. The cab. Your sister is very well."` },
            { label: `Rub the ache out of her arms and shoulders, briskly and well, before she goes`, text: `Anouk works the ache out of her forearms and shoulders, firm and practical, the way a dresser would. Clémence thanks her. It helps the ache. But she goes down the stair talking about arnica and whether her maid will notice, back in charge of her own body, as if the hour had been an errand.` },
            { label: `Tell her she can choose what she'd like to hold next week: the lamp again, or something lighter`, text: `"Next week," says Anouk, "you choose. The lamp again, or something lighter."

Clémence opens her mouth, and closes it, and Anouk watches a whole week of deciding settle back onto her shoulders. "The lamp," she says, quite crisply, "would be best." She's right. She shouldn't have had to say it.` },
          ] } },

      // 4 ---------------------------------------------------------------
      { title: `Noticed`,
        arrive: `Wednesday. Clémence comes up the stair at twenty-five to nine: five minutes late, for the first time ever. Her hat is crooked. She has a dinner for fourteen tomorrow, she says, the senior partner and his wife, and the fish has not come.

"I'm sorry," she says. "I'm sorry. I'm all to pieces."`,
        read1: { text: `She's on her knees on the hearthrug in her chemise, on her forearms, Anouk's footstool again, the hem rucked high on her thighs from getting down too fast. Anouk's feet are on her back, and her book is open.

But Clémence isn't still. Under Anouk's heels, her back is busy: tiny shifts, a held breath, then a let one. Her lips are moving. She's planning the dinner. Turbot or sole, the seating, the senior partner's wife beside whom.`,
          choices: [
            { label: `Close the book. "Tell me the dinner. All of it, once." Listen; then: "It's mine now. You've nothing to hold."`, read: 'good', text: `Anouk closes the book. "Tell me the dinner," she says. "All of it. Once, from the beginning. Then you won't say it again."

Clémence tells it, into the rug: the fish, the soup, the seating, the senior partner's wife on the host's right, the flowers. It takes four minutes.

"Good," says Anouk, when she stops. "I've heard it. It's mine now. I'm holding it. You've nothing to carry until you go down the stair."

A long pause. Then the back under her heels goes slack and heavy, all at once, the way a sack goes when you set it down. The breath that leaves her is long and shuddering, very nearly a moan; her hips settle, and her cheek goes down onto the blanket. Anouk opens her book again, and lets her heels sink.` },
            { label: `Tell her firmly to stop thinking about it: here, she thinks of nothing`, text: `"Stop thinking about it," says Anouk. "Here, you think about nothing."

Clémence tries. Anouk can feel her trying: the back goes stiff with the effort.

"Enough," she says, muffled. "I'm sorry. I can't stop because I'm told to. It only makes me think of it harder."

Anouk sets the book down. "Then don't stop," she says. "Tell it to me instead."` },
            { label: `Let her settle in her own time; read, and don't press her, and she'll come round`, text: `Anouk reads, and waits for her to come round.

She doesn't. Twenty minutes later the dinner is still going on under Anouk's heels: the turbot, the sole, the seating, rearranged and rearranged.

"Enough," says Clémence at last, near tears. "I'm sorry. I can't get out of it by myself. That's why I came."

Anouk closes the book at once. "Then I'll get you out," she says. "Tell me the dinner."` },
          ] },
        read2: { text: `An hour. She's been perfect: still, warm, level under Anouk's feet, her breathing slow, gone so heavy and soft with stillness that Anouk can feel her heartbeat through her stockinged soles. The chemise has ridden up; the backs of her thighs are bare above her garters, rosy from the fire. Anouk turns a page, and without looking down, says quietly, once:

"You're very good at this."

Under her heels, the whole of Clémence goes rigid. Then her back straightens, a fraction, and stiffens, and lifts: she's trying harder. Being good, at once, like a girl told she's top of the class. Her breath has gone shallow and careful.`,
          choices: [
            { label: `Press your feet down, heavier, and say it again, as quietly: "Not better. Just as you were. That's what I meant."`, read: 'good', text: `Anouk lets her feet grow heavier, pressing the lifted back gently down to where it was.

"Not better," she says, just as quietly, still not looking. "Just as you were. That's what I meant. That's what I was praising."

A pause. Then Clémence's back sinks under her heels, an inch, and stays. A shiver goes through her, long and slow, and her breath, when it comes, comes out ragged.

Anouk turns a page. Then she leans, without looking down, and lays one hand on the back of Clémence's bare thigh, the way you'd rest a hand on the arm of a chair. "Still," she says. "Furniture doesn't move."

Clémence doesn't move. It costs her everything. Anouk reads on, and her hand travels, unhurried, up under the hem of the chemise, and stays, and Clémence holds level under the weight of her feet, her fingers knotted in the blanket and her breath breaking against it.

"Just as you are," says Anouk, low, to the page, and keeps her there, and keeps her there, until being still is the hardest thing Clémence has ever done. Then: "Now." And Clémence comes apart without moving at all, shuddering in place, a long broken sound going into the wool, while Anouk's feet hold her down and level through every wave of it.

Afterwards Anouk can feel, through her stockinged feet, that she's crying a little, quite silently. She turns a page. She doesn't say it a third time. Once, repeated, was exactly enough.` },
            { label: `Put the book down and talk to her about it: what she felt when she heard it, and why`, text: `Anouk puts the book down and takes her feet away and leans forward. "What did you feel," she asks, "when I said it?"

Clémence comes up onto her hands, and thinks, and starts, carefully, to explain. By the third sentence she's a notary's wife at a dinner party, being interesting.

"Enough," she says, stopping herself. "Sorry. I'm doing it again. I'd rather just have heard it."

Anouk puts her feet back. "Then hear it," she says. "Down."` },
            { label: `Turn to her, set the book aside, kneel to her level, and tell her warmly all the ways she's wonderful`, read: 'stop', text: `Anouk sets the book down and gets down onto the rug beside her, close, and begins: how wonderful she is, how lovely, how still, how clever—

Clémence's face, a foot from hers, has gone scarlet with something that isn't pleasure. She's being looked at, all of her, all at once, the centre of the room.

"Stop," she says. "Stop. Please. I can't— not to my face."

Anouk is back in her chair in a breath, and the book is open, and her eyes are on the page. "Stopped," she says, quite level. "Too much, too close. Lie still. I'm reading."` },
          ] },
        after: { text: `Ten o'clock. Clémence sits on the chaise in the blanket, her hair half down her back, her bare legs drawn up under her and her cheeks still flushed, with her hat in her lap, turning it round and round by the brim. She keeps almost saying something and not saying it.

At last: "I wish I could keep it. What you said. Somewhere I could look at it. But they read my letters, and my drawers, and—" She stops.`,
          choices: [
            { label: `Don't write it down. Have her say it back to you, word for word, until she has it by heart`, care: true, text: `"Then you won't keep it on paper," says Anouk. "Say it back to me. What I said."

Clémence goes red. "You said I was very good at this."

"Again."

"You said I was very good at this." Quieter.

"Again. And the rest."

"You said I was very good at this," says Clémence, very low, "and that I didn't have to be better. Only as I was."

"Good. Now it's yours. Nobody can read it." Anouk settles the hat on her head, at an angle of her own choosing. "Eleven. The cab."` },
            { label: `Write it on a card in your neat hand for her to keep, tucked in her glove`, text: `Anouk writes it on a small card: You are very good at this. Clémence takes it as if it were a jewel, and tucks it into her glove, and at the door Anouk sees her face change. She'll have to burn it before she goes in. They both know it. She goes down holding her glove shut.` },
            { label: `Remind her gently that she'll remember it; dress her and see her into the cab`, text: `"You'll remember it," says Anouk kindly, and dresses her. It's true; she will. But she'll remember it the way she remembers everything, filed between the fish and the flowers, and by Friday it'll be a thing someone once said.` },
          ] } },

      // 5 ---------------------------------------------------------------
      { title: `Put away`,
        arrive: `Wednesday. Clémence comes up the stair at half past eight exactly, and stops at the top.

In the corner by the stove, out of the draught, there's something new: a low pallet, a folded eiderdown, a cushion in faded violet velvet. Anouk's own old shawl lies folded on top, the grey wool one she wears in the workroom in winter.

"What's that?" says Clémence. And then, because she's learning: "No. Don't tell me."`,
        read1: { text: `Later. An hour as a footstool, still and warm under Anouk's heels until she was soft all through with it, and then: "Up." Clémence stands on the hearthrug in her chemise, waiting, swaying a little, her knees printed pink from the blanket and her hair coming loose at the nape.

"Now," says Anouk, "I'm going to put you away."

Clémence looks at the corner, and her breath catches, and Anouk watches the colour go down her throat under the lace. She doesn't move. She can't, Anouk sees: she has no idea how one goes about being put away, and for once in her life she's waiting to be shown how.`,
          choices: [
            { label: `Fold her into her place piece by piece: knees, then hands, then her brow on the velvet; then the shawl over her`, read: 'good', text: `Anouk walks her to the corner, a hand at the small of her back. "Kneel." Clémence kneels on the pallet. "Sit back on your heels." She does. "Fold forward." Anouk lays a hand between her shoulders and guides her down, slowly, feeling the long muscles give one by one, until her brow rests on the velvet cushion, her arms folded under her, her whole body a small neat bundle in the corner. Anouk smooths the chemise down over her hips and tucks the hem in round her bare heels, tidy as a fold of tissue.

Then she shakes out the grey shawl, warm from hanging by the stove, and lays it over her, from her head to her heels, and tucks it in round the edges, the way you'd put good linen away in a press with lavender.

"There," she says, her palm resting flat on the wool over the curve of Clémence's back. "Put away. Kept. Nobody will move you but me."

Under the wool, Clémence lets out a breath that seems to go on forever, and Anouk feels her shiver, once, the whole length of her, at the word kept.` },
            { label: `Let her go to the corner and settle herself however feels right; it's her place`, text: `"It's your place," says Anouk. "Settle yourself."

Clémence goes to the pallet, and kneels, and sits, and lies down, and gets up, and moves the cushion an inch to the left, and then back.

"Enough," she says at last, standing by the stove. "Please. Put me there. If I choose how, it's only another room I'm arranging."

Anouk goes to her at once. "Then I'll put you," she says. "Kneel."` },
            { label: `Turn her to face the corner, hands behind her back, as a girl is stood in a schoolroom`, read: 'stop', text: `Anouk walks her to the corner and turns her to face it, standing, her hands clasped behind her, the way a girl is stood in a schoolroom for talking.

Clémence goes rigid. Her face, turned to the angle of the wall, flushes dark. That's not being kept. That's being put out.

"Stop," she says. "Stop, please. I haven't done anything wrong."

Anouk turns her round by the shoulders at once, gently, so her back is to the wall and she can see the room. "No. You haven't," she says, quite steady. "That was a punishment, and you weren't due one. Come and sit."` },
          ] },
        read2: { text: `The fire. The scratch of Anouk's pen in her ledger. Under the grey shawl in the corner, Clémence has been still for forty minutes, a small kept shape, breathing slow, warm in the dark under Anouk's own wool with the smell of the workroom all round her.

Then the clock on the mantel strikes the quarter past ten, and the shape under the shawl stirs. Anouk sees her head lift, very slightly, under the wool. She knows exactly what time it is. She always knows. She's beginning, already, to count the minutes to eleven.`,
          choices: [
            { label: `Don't move. Say, across the room, without looking up: "I have the time. I'll take you out when it's time."`, read: 'good', text: `Anouk doesn't get up. She dips her pen and says, across the room, without looking up from the ledger:

"I have the time. I'll take you out when it's time, and not before. You're put away. Things that are put away don't know what time it is."

The head under the shawl goes still. Then, slowly, it settles back down onto the velvet, and the shape of her softens all along its length under the wool.

At twenty-five to, Anouk blots the page and crosses the room and kneels by the corner. She doesn't lift the shawl. She lays one hand flat on the wool between Clémence's shoulders, and slides the other under its edge, under the hem of the chemise, onto warm skin. "Don't move," she says. "Things that are put away keep still."

Clémence keeps still. Anouk can feel what it costs: the breath hitching under her palm, a long tremble starting in her thighs, small sounds lost in the velvet. Anouk takes her time over it, all of it, since she's the only one who knows how much there is, and brings her up slowly, and holds her at the very top, folded and hidden and shaking, until Clémence is whispering please into the cushion with every breath. "Yes," says Anouk. "Now." And Clémence comes undone under the grey wool, in her place, with Anouk's hand pressing her steady through every shudder, and never once lifts her head.

At a quarter to exactly, she's breathing like someone asleep, though Anouk is fairly sure she isn't.` },
            { label: `Stop the clock on the mantel, so there's nothing to hear and nothing to count`, text: `Anouk gets up and opens the clock's glass and stills the pendulum with her finger. The room goes quiet.

Under the shawl, Clémence lifts her head properly now. "Enough," she says, muffled. "Please. No. Now I don't know at all, and I have to be home at half past, and—"

Anouk starts the clock again at once. "Then I'll keep the time," she says, "and you won't. That's different. Lie down."` },
            { label: `She's anxious about the hour; take her out now, in good time, to set her mind at rest`, text: `Anouk goes over and lifts the shawl off, and gives her a hand up. "In good time," she says kindly. "So you needn't worry."

Clémence stands blinking by the stove, out of her place, with half an hour left in the evening and nowhere to be.

"Enough," she says, very quietly. "I wasn't finished being kept. I'm sorry. Could I— could you put me back?"

Anouk folds her down again at once, and the shawl over. "Back you go," she says.` },
          ] },
        after: { text: `A quarter to eleven exactly. Anouk kneels by the corner and lays a hand on the grey wool. Under it, Clémence is quite still, folded and warm and loose all through, a damp curl stuck to her temple where it shows at the shawl's edge, her breath slow against the velvet, waiting to be taken out the way she was put in: by someone else.`,
          choices: [
            { label: `Take her out as carefully as you put her in: the shawl lifted, unfolded slowly, praised; dressed; told her way home`, care: true, text: `Anouk lifts the shawl off a fold at a time, slowly, the way you'd take something precious out of a drawer, and lays it round Clémence's shoulders instead. Then she unfolds her: a hand to her shoulder to bring her up, her hands drawn out from under her, her knees eased straight.

"You kept beautifully," she says. "Not a sound. Not a stir after the quarter. Exactly where I put you."

She dresses her by the stove, hook by hook, and settles the violet hat, and takes back the shawl last of all.

"Wednesday, your place will be here," she says. "Nobody else uses it. Now: the cab at the corner, home at half past, and to bed."

Clémence goes down the stair like a woman carrying something very full, carefully.` },
            { label: `Lift the shawl off briskly and help her up; she has fifteen minutes and must dress`, text: `Off with the shawl, a hand up, the clothes from the chair. Quick, practical, in good time. Clémence dresses herself in ten minutes flat, efficiently, and the kept thing in the corner turns back into Madame Roy one hook at a time. She is home at half past exactly.` },
            { label: `Let her come out of the corner in her own time; she'll know when she's ready`, text: `Anouk waits, kneeling. Clémence, who has to be home at half past, lifts the shawl off herself at once, and gets up, and starts on her hooks. She was ready to be taken out. Instead she had to decide to come out, and the deciding comes back into her shoulders before she's at the door.` },
          ] } },
    ],
  };

  // ---------------------------------------------------------------- Berthe: protocol and permission
  A3.PATHS.berthe = {
    stopped: `"Stop," Berthe said, and Anouk stopped, at once, and put down what was in her hand, and said nothing at all about it. No mark against anyone. Not in this room. The gloves were on the table, waiting for whenever Berthe wanted them.`,
    bye: [
      `At the door Berthe buttons her gloves to the wrist, every button, and is a schoolmistress again from the knuckles up. "Saturday," she says. "Nine o'clock."

"Nine," says Anouk. "Exactly. Or not, as you like." Berthe almost smiles at that, and goes down the stair at a perfectly regulated pace.`,
      `At the door Berthe stops, gloves half buttoned, and leans in an inch toward Anouk, and then another, until her breath is on Anouk's mouth. And there she stops, trembling, waiting to be told she's done it wrong.

Anouk doesn't tell her. She touches her cheek, very lightly, with the backs of two fingers, and steps back. "That was beautifully untidy," she says. "Goodnight, Berthe."`,
      `"I wanted to kiss you," Berthe says at the door, all in one breath, the way she'd confess a spelling mistake.

"I know. Hands folded. In front of you, like the front row at prayers." Berthe folds them, gloved and tight, and Anouk kisses her: slowly, and not at all correctly, and Berthe makes a small astonished sound and doesn't unfold her hands.

Anouk ends it, and stands back, and does up the last button at her wrist. "Quite wrong," she says. "Full marks. Go home."`,
    ],
    evenings: [
      // 1 ---------------------------------------------------------------
      { title: `The gloves`,
        arrive: `Saturday. Berthe arrives at nine exactly, by the church clock, gloves buttoned to the wrist, and stands on the threshold with her umbrella furled and her back very straight.

She doesn't come in. She waits. Anouk shuts the door, and turns the key once, and pauses, and turns it again.

Only then does Berthe step forward onto the rug, as if the second turn of the lock had laid a floor down for her to stand on.`,
        read1: { text: `"Here are the rules," says Anouk. "You'll ask before you sit, before you speak, before you look up from the floor. Your gloves come off when I say. Not before."

"Yes, Mistress." Berthe stands with her hands folded in front of her, eyes lowered, perfectly still. She has learned the rules in the time it took to say them. Anouk walks once round her, slowly, and hears her breath shorten as she passes behind.

The grey wool is buttoned to the chin, every hook of the bodice in its eye, the collar starched to a blade. Not an inch of her showing but her face. And under the high collar, where it doesn't quite meet her jaw, a pulse going hard enough to see.

Her gloved fingers keep worrying at the third button on her left wrist. Turning it. Turning it back. As if her hands were asking a question the rest of her wouldn't.`,
          choices: [
            { label: `"Hold out your hands." Unbutton her gloves yourself, button by button, and lay them on the table`, read: 'good', text: `"Hold out your hands."

Berthe holds them out, palms down, as a girl holds them out for inspection. Anouk takes the left wrist in her hand and unbuttons the glove, one button at a time, slowly, and at every button the kid gives back a little more of her: the pale inside of the wrist, the blue vein, the place where the pulse is. Anouk lays her thumb on it, and feels it jump. Then she draws the glove off finger by finger, and lays it on the table. Then the right.

"From now on, I take them off," she says. "You don't. You don't have to decide when."

Berthe looks at her bare hands as if she'd never seen them in company before. They're trembling. She looks, Anouk thinks, as if she'd been undressed to the skin, and in a way she has. Her breath goes out of her, long and slow and not quite steady, and the line of her shoulders softens by a quarter of an inch, which on Berthe is a landslide.` },
            { label: `Tell her she may take her gloves off whenever she feels ready; there's no hurry`, text: `"Take them off whenever you're ready," says Anouk kindly. "There's no hurry here."

Berthe's hands go still. She looks at them. A minute passes, and another. The third button doesn't move.

"Enough," she says at last, very low. "I'm sorry. I can't. Not if it's left to me. Then it's a decision, and I'll get it wrong."

"Then it isn't left to you," says Anouk, at once. "Hold out your hands."` },
            { label: `Have her recite the rules back to you, word for word, and correct her where she slips`, read: 'stop', text: `"Say them back to me," says Anouk. "Word for word."

Berthe says them back. She says "before I speak" where Anouk said "before you speak," and Anouk corrects it, and Berthe begins again from the top, faster, flawless, the way a girl recites to the inspector with her heart in her mouth.

"Stop," she says, halfway through the second time. "Stop, please. That's my classroom. I'm in my own classroom."

Anouk stops at once, and sits down, so as not to stand over her. "Then we'll leave it. You did nothing wrong. Nothing at all."` },
          ] },
        read2: { text: `The gloves on the table. Berthe stands bare-handed by the high-backed chair, and the air of the room on her wrists seems to bother her more than any rule. She asks, as the rules say she must.

"May I sat, Mistress?"

She hears it as soon as it's out. Sat. Her face goes scarlet from the collar up, and the scarlet goes on down, under the starch, where Anouk can't see it but can very well imagine. She doesn't move. She stands with her bare hands clenched at her sides and her eyes on the floor and her breath held tight under her stays, waiting for the correction, the way she has waited for it, Anouk thinks, every day of her life since she was six. Waiting for it the way some women wait to be kissed.`,
          choices: [
            { label: `Let it stand. Answer the question as asked, "Yes. Sit," and say nothing else at all about it`, read: 'good', text: `"Yes," says Anouk. "Sit."

That's all. Berthe waits. The correction doesn't come. She waits a moment longer, as if it might be late.

Then she sits, very slowly, on the edge of the chair, and looks up without asking, and Anouk lets that stand too. She comes close, close enough that her skirts brush Berthe's knees, and tips Berthe's chin up with one finger, and keeps it there.

"I heard it," says Anouk, low. "I don't mind. Nothing happens here when you get things wrong, except that I see it. I see all of it."

Berthe shivers, once, from the nape of her neck down. She puts her bare hands flat on her knees, pressing the grey wool hard, and stares up at Anouk over the top of her spectacles, her lips parted, and something in her face comes unpinned.` },
            { label: `Correct it gently, "Sit, not sat," and then let her sit`, text: `"Sit," says Anouk gently. "Not sat. Yes, you may."

"Thank you, Mistress. Sit." Berthe sits, and from then on every word is perfect, clipped, checked twice before it leaves her mouth. She hardly breathes between sentences.

"Enough," she says at last, quite suddenly. "I'm sorry. I'm doing it again. I came here so as not to do it."

Anouk hears it, and wishes she could take the correction back. "Then I won't correct another word tonight. Not one."` },
            { label: `Laugh, warmly, to show her it doesn't matter in the least`, text: `Anouk laughs, warm and quick, to take the sting out of it.

Berthe flinches as if she'd been struck with a ruler. "Enough," she says, stiffly. "I know it was absurd. Enough."

"No. I wasn't laughing at you." Anouk is serious at once. "That was clumsy of me. You may sit. And the word you said is perfectly welcome here, in any tense you like." Berthe sits, but it takes her a long while to look up again.` },
          ] },
        after: { text: `Eleven o'clock. Berthe sits now on the chaise, with a cup of tea she was allowed to choose, still pink above the collar. Her bare hands look strange to her, folded in her lap. Now and then she touches the inside of one wrist with the fingers of the other, where Anouk's thumb was, as if the pulse there were new.

The gloves lie on the table. Soon it'll be time to go down into the street.`,
          choices: [
            { label: `Button her gloves back on for her yourself, slowly, every button, before you turn the lock`, care: true, text: `"Hold out your hands," says Anouk.

She fits the left glove on, finger by finger, and buttons it, slowly: one, two, three, four. Then the right. She takes her time over every button, as if there were nothing in Paris to do tonight but this.

"There," she says. "I took them off, and I put them back. You didn't have to manage either."

Berthe looks at her buttoned wrists, and then up at Anouk, and her eyes are wet behind her spectacles. "Nobody's ever done up my buttons," she says. "Not since I was four."` },
            { label: `Hand her the gloves and turn the lock, so she can be on her way before the omnibus stops`, text: `Anouk hands her the gloves and turns the lock, once, twice. Berthe buttons them in five seconds flat, perfectly, without looking, and the evening shuts behind her like the lid of a desk.` },
            { label: `Tell her, in detail, everything she did well tonight, as a sort of report`, text: `"You did very well," says Anouk, and goes through it: the rules learned at once, every request correctly phrased. Berthe listens with her head on one side, the way she'd listen to the inspector, and thanks her, and is marked, again.` },
          ] } },

      // 2 ---------------------------------------------------------------
      { title: `Left-handed`,
        arrive: `Saturday. The lock, twice. The gloves, taken off by Anouk.

On the table: a schoolgirl's copybook, ruled, a steel pen, an inkwell, a sheet of blotting paper. Berthe looks at them with something very like relief. This, at least, she knows how to do.

"Write me a line," says Anouk. "I am permitted to be untidy. Ten times."`,
        read1: { text: `Berthe reaches for the pen with her right hand.

"With your left," says Anouk.

Berthe goes still. A flush starts at her ears. Then she takes the pen in her left hand, and dips it, and begins. The first word is a ruin. She frowns at it, and bites her lip. The second she draws, rather than writes, very slowly, letter by letter, like an engraver, until it's nearly as neat as her own hand.

Anouk stands behind her chair, near enough that Berthe must feel the warmth of her at her back, and says nothing. Berthe's shoulders are drawn up tight as a seam pulled on the bias. Her right hand has crept to the edge of the copybook to steady it. She is making the wrong hand behave. The whole room is quiet but for the scratch of the nib and her breathing, which she is trying to make behave as well.`,
          choices: [
            { label: `Set a pace: tap the table, steadily, and tell her one word to every tap, and no stopping`, read: 'good', text: `Anouk leans over her shoulder and begins to tap the table with one finger, steady as a metronome, close by the copybook. "One word to every tap," she says, just by Berthe's ear. "Don't stop. Don't go back."

Berthe tries to keep it neat, and can't, not at that pace. The letters lurch. The nib catches and spatters. A blot, then another, fat and black, sinking into the page.

"Good," says Anouk, at the first blot, low and warm against her neck. "Good," at the second. "Faster. Keep going."

The tapping quickens and Berthe goes with it. By the sixth line she is breathing fast and shallow against her stays, and her mouth has come open, and there's a fine damp shine at her temple under the scraped-back hair. A little sound escapes her at the bottom of each line, half gasp, half protest, and she doesn't stop for it. Her left hand is running away across the page like something let out of a box, and the rest of her is shaking to follow.` },
            { label: `Let her take all the time she needs; it's her page, and she should do it her own way`, text: `Anouk lets her take her time. Berthe takes forty minutes over two lines, and they are very nearly perfect, and she is miserable.

"Enough," she whispers, setting the pen down. "Look. I've made it neat. I can't stop making it neat."

"Then I'll stop you," says Anouk, and takes the page, and turns to a clean one. "Again. And this time I'll set the pace."` },
            { label: `Put her right hand behind her back and tell her to keep it there, so it can't help`, read: 'stop', text: `"Your right hand," says Anouk, "behind your back. Keep it there."

Berthe puts it there, and her whole body goes rigid, and the pen in her left hand stops dead in the middle of a word.

"Stop," she says, white. "Stop. Please. They did that. When I was small. Not that."

Anouk is round the table at once, and stops a pace away, and keeps her own hands still. "Bring it back. Both hands where you like. I didn't know, and it's done now. Nothing more tonight."` },
          ] },
        read2: { text: `Ten lines, blotted and crooked and racing downhill to the right. Berthe sits looking at the page, still breathing hard, her collar damp at the edge where it meets her throat, her left hand flat on the blotter, the fingers inky to the second knuckle.

"This was my hand, you know," she says quietly, not looking up. "Until I was six. Mademoiselle Gros tied it to the back of the chair with a tape until it learned to give up. I'd forgotten that. I'd forgotten it was mine."

The hand on the blotter is trembling, very slightly. Anouk covers it with her own, and feels it turn under her palm, slowly, until it lies open, and Berthe's whole body seems to follow it, leaning back into the chair, into Anouk, as if something long held had been let go.`,
          choices: [
            { label: `"Then it's waited a long time. Write one more line, whatever it likes, and I'll say 'Good' at every blot"`, read: 'good', text: `"Then it's waited a long time," says Anouk. "Give it a line of its own. Whatever it likes. I won't read over your shoulder until it's done."

Berthe dips the pen. She writes slowly at first, then not slowly at all. Blots. A crossing-out. A word run off the edge of the ruling.

"Good," says Anouk, at every one, her hand resting on the nape of Berthe's neck, just above the starch, thumb on the bare skin there, her eyes on the curtain and not the page. "Good. Good."

Each time she says it Berthe's breath catches, and the pen digs harder, and the shiver runs down under Anouk's hand and all the way to her boots. By the end she's flushed to the hairline and biting her lip to keep quiet, and failing, and nobody corrects her for it.

When it's done she turns the copybook round. In a large, uneven, childish hand, it says: <em>Berthe. Berthe. Berthe. Mine.</em>

"Good," says Anouk, and means it more than she has meant anything this week.` },
            { label: `Tell her how wicked it was of Mademoiselle Gros, and how sorry you are she was treated so`, text: `"That was wicked of her," says Anouk, with feeling. "To do that to a child—"

"Enough," says Berthe, quickly, her hand closing. "Please. She's dead. It's only a hand. I'd rather not have pity, I think."

Anouk stops at once. "Then no pity. Only the page." She pushes it back across the table, and the pen after it. "It's still your hand. Go on, if you like."` },
            { label: `Take the pen gently away: she's done enough for one night; let the hand rest`, text: `"That's enough for tonight," says Anouk gently, and takes the pen. "Let it rest."

Berthe looks at her empty left hand. "Enough," she says, quietly. "I mean, no. Please. I'd like to go on. It's only just started."

Anouk gives the pen straight back. "Then go on. I was being careful of you. You don't need me to be careful just now."` },
          ] },
        after: { text: `The page is drying on the blotter. Berthe sits back, loose in the chair as Anouk has never seen her, still warm in the face, a strand of hair stuck to her damp temple. Her left hand is inky to the second knuckle, black under the nails. She looks at it with alarm, as if it were evidence, and glances at the basin in the corner.`,
          choices: [
            { label: `Forbid her to wash it. Button her gloves on over the ink, so she goes home with it where nobody can see`, care: true, text: `"No," says Anouk, when she half rises toward the basin. "Leave it."

She takes the left glove and works it on over the ink, finger by stained finger, and buttons it. Then the right.

"You'll go home with ink on your hand," she says. "Under your glove, where nobody in Paris can see it. You'll sleep with it. On Monday you can scrub it off before prayers. Until then, it's there, and it's yours, and only you and I know."

Berthe holds her gloved hand against her chest all the way to the door, as if she were carrying something warm.` },
            { label: `Wash her hand clean for her in the basin, gently, so she needn't worry about it`, text: `Anouk washes the ink off at the basin, warm water and soap, very gently. Berthe thanks her. Her hand comes out pink and spotless, and she looks at it with something like regret before she buttons her glove over it.` },
            { label: `Give her the pumice and soap, and the towel, and let her see to it herself`, text: `Berthe scrubs her hand at the basin with the pumice until it's raw and clean, briskly, thoroughly, the way she makes the girls scrub theirs. Not a mark left. She dries each finger in turn.` },
          ] } },

      // 3 ---------------------------------------------------------------
      { title: `Out of tune`,
        arrive: `Saturday. The lock, twice. The gloves.

There's no piano upstairs, and Anouk doesn't need one. "You teach the little ones their songs," she says. "Tonight you'll sing for me."

Berthe's hand goes to her reticule, where Anouk knows there's a tuning fork, because Berthe told her once, with some pride, that she has never sung a false note in front of a pupil in eleven years.`,
        read1: { text: `"Au clair de la lune," says Anouk. "Badly."

Berthe opens her mouth. The first note comes out a perfect thin clear A. She tries to bend the next and her voice slides back to true like a drawer closing on its runners. She tries again. True. True.

She's gone pink with effort, and she can't get her breath: she's laced too tight to sing from anywhere but the top of her chest, and Anouk, who has fitted a great many bodices, can see every short hitch of it against the grey wool. Her hand has found the tuning fork in her reticule and is holding it, out of pure habit, as if for comfort.`,
          choices: [
            { label: `Take the tuning fork, set it on the mantel, and give her an exact order: every third note flat, and you'll count`, read: 'good', text: `Anouk holds out her hand, and Berthe gives up the tuning fork. Anouk sets it on the mantelpiece, out of reach.

"Every third note flat," she says. "Not a little. Flat. I'll count the threes. Begin."

An order, Anouk thinks, not an invitation. Berthe can obey an order.

"Wait. Stand still." Anouk steps behind her and unhooks the bodice from the collar down to the shoulder blades, hook by hook, and slips her fingers under to the laces of the stays and draws the bow, and lets out an inch, and another. Berthe stands rigid through all of it, breathing in little sips, her nape gone scarlet. Anouk lays a palm flat on her back, over the thin cotton of the chemise, where the ribs are. "Now breathe. Into my hand. Then sing."

And she does. The breath comes deep, the first in years perhaps, and her back swells under Anouk's palm, and she makes a small sound at the size of it. "Au clair—" true, true, flat, horribly. "De la—" true, true, flat. Her eyes go wide at the sound of it. Anouk counts the threes against her ribs with her fingertips, a press for every one, and Berthe shivers at every press and every sour note, and by the second verse she has begun to laugh between the lines, breathless and helpless and leaning back into the hand.` },
            { label: `Tell her to forget about right and wrong, and just sing however she likes`, text: `"Forget right and wrong," says Anouk. "Sing however you like."

Berthe stands in the middle of the rug with her mouth open and nothing comes out at all.

"Enough," she says, at last, distressed. "I'm sorry. I don't know how to sing however I like. I don't know what that would be."

Anouk sees it at once. "Then you won't have to know. I'll tell you exactly how badly. Give me the tuning fork."` },
            { label: `Open the window to the street, and tell her to sing it out to Montmartre`, read: 'stop', text: `Anouk lifts the sash. Cold air, cab wheels, somebody laughing at the corner by the café. "Sing it out," she says. "To Montmartre. Let them hear."

Berthe goes white. "Stop," she says. "Stop. Shut it. Please. Somebody will hear."

Anouk shuts the window at once, and draws the curtain across it, and turns back to her, steady. "It's shut. Nobody heard anything. This room is the only room. I forgot that, and I won't again."` },
          ] },
        read2: { text: `The third verse. Berthe is singing every third note flat on order, pink to the collarbone, breathless, her bodice open down the back and slipping, and very nearly enjoying it.

And then her voice cracks: a real crack, unordered, on the high note of "ma plume," a ridiculous yelp like a boy in the choir.

She stops dead, hand flying to her throat. That one wasn't asked for. She stands frozen on the rug, her chest rising and falling, the loosened grey wool sliding a little off one shoulder, waiting.`,
          choices: [
            { label: `"That too. Good. Again, from there," as warmly as you praised the ones you ordered`, read: 'good', text: `"That too," says Anouk, at once. "Good. That was the best one yet. Again, from 'ma plume.'"

Berthe stares at her. "But you didn't order that one."

"I'm ordering it now. From 'ma plume.'" Anouk takes the hand away from Berthe's throat and lays her own there instead, lightly, fingers along the side of the neck where the collar has come open. "I want to feel it break."

Berthe sings it again, and the crack comes again, worse, under Anouk's fingers, and she laughs outright in the middle of it, a real laugh, high and helpless, and Anouk says "Good," into her ear, and she sings it a third time just to hear it said. And a fourth. By then the singing is hardly singing: it's breath, and a broken note, and a sound under it that has nothing to do with the song, and her head has tipped back onto Anouk's shoulder.

"Good," says Anouk, and keeps her there, trembling, at the very top of the note, and doesn't let her come down from it yet.` },
            { label: `"That one doesn't count; I didn't order it. From the top, and only the threes flat"`, text: `"That one doesn't count," says Anouk. "I didn't order it. From the top. Only the threes."

Berthe starts again, carefully. Now there's a right way to be wrong, and she's frightened of getting that wrong too.

"Enough," she says, after a verse. "I'm sorry. Now I'm listening for the mistakes I'm not allowed. Enough."

"Then there aren't any," says Anouk at once. "Every mistake you make is allowed. All of them. Go on."` },
            { label: `Applaud her, and tell her she should sing like that at the school concert`, text: `Anouk applauds, and laughs. "You should sing it like that at the school concert."

Berthe's face closes like a fan. "Enough," she says. "Please don't. Not the school. Not here."

Anouk stops, and sits. "No. Not the school. That was careless of me. Nobody hears it but me." She waits. "Will you sing me the last verse?"` },
          ] },
        after: { text: `Berthe sits on the chaise in the blanket, her bodice still unhooked beneath it and her stays let out, breathing slow and deep as if she'd only just been shown how. Her spectacles are fogged from the tea. She keeps touching her throat where Anouk's fingers were, as if checking it's still the same one.`,
          choices: [
            { label: `Honey in her tea, her spectacles taken off and folded, and tell her you heard every note and minded none`, care: true, text: `Anouk stirs honey into a fresh cup, for the throat, and then takes off Berthe's spectacles herself, folds them, and sets them on the table. Without them Berthe's face is softer, and younger, and nobody has seen it in years.

"Whatever came out of you tonight," says Anouk, "I heard every note of it. And I didn't mind a single one."

Berthe drinks her tea, blind and pink, and begins, slowly, to smile. "I'll remember that," she says. "On Monday. In front of the whole first form. And nobody will know."` },
            { label: `Tell her she has a lovely voice really, and needn't worry`, text: `"You've a lovely voice really," says Anouk. "When you sing properly." Berthe thanks her, and believes her, and the evening tidies itself back into right and wrong.` },
            { label: `Give her the tuning fork back, and see her down the stair before her voice goes`, text: `Anouk hands back the tuning fork. Berthe puts it in her reticule at once, exactly where it lives, and buttons her gloves, and goes down the stair humming, faintly, in tune.` },
          ] } },

      // 4 ---------------------------------------------------------------
      { title: `Permission`,
        arrive: `Saturday. The lock, twice. And tonight, Anouk tells her, every single movement must be asked for. To take off her hat. To unpin her collar. To fold her hands. To look up.

"And I'll say yes," says Anouk, "or I'll say no. And you won't know which."

Berthe's lips part. "Yes, Mistress," she says. She sounds, for the first time since Anouk has known her, almost excited.`,
        read1: { text: `An hour of asking. "May I take off my hat, Mistress?" Yes. "May I sit?" Not yet. "May I look at you?" Yes. "May I unpin my cuffs?" No. "May I wet my lips?" A long pause; then yes, and she does it as if it were the most indecent thing she has ever done. She asks beautifully, every time, as if each question were a small exact gift, and every yes goes through her like a touch, and every no seems to go through her more. She's warm in the face. Her breath has gone shallow under the grey wool and stayed there.

Then her eye falls on Anouk's shawl, thrown over the arm of the chaise, one corner trailing on the floor.

"May I straighten your shawl, Mistress?" she asks. "It's crooked."

Her fingers are already curling toward it. It's costing her, Anouk can see: a thing that's wrong, a foot away, and she not allowed to put it right.`,
          choices: [
            { label: `"No." Nothing more. Let the shawl lie crooked, and have her look at it`, read: 'good', text: `"No," says Anouk.

Just that. No reason. Berthe's fingers stop.

"Look at it," says Anouk. "Go on. Look at it lying there crooked."

Berthe looks. The corner trails on the floor. Her breathing quickens; her hands open and close at her sides. Anouk comes and stands behind her, not touching, close enough that Berthe can feel her there, and says into her hair, "Hands still." The hands go still, slowly, and stay still, and the effort of keeping them so runs up her arms and into her shoulders and sets her trembling all over, finely, like a wire.

She goes on looking, and something in her face shifts, as if she's discovering that the world goes on exactly as before, with one corner of one shawl on the floor, and that being made to bear it is the sweetest thing that has happened to her in years.

"It's still crooked," she says, wonderingly, and her voice is not quite steady.

"Yes. And nobody has died." Anouk lets her stand in it a while longer, aching, before she says, "Good."` },
            { label: `"Yes, if it's bothering you," and let her straighten it`, text: `"Yes," says Anouk, "if it's bothering you."

Berthe straightens it, quickly and perfectly, and stands back, and for a moment she's relieved. Then she isn't.

"Enough," she says, uncertain. "I shouldn't have. I'm sorry. I did what I always do. I came here so I'd have to stop."

"Then I'll undo it," says Anouk, and pulls the corner crooked again. "And next time I'll say no."` },
            { label: `Refuse, and explain carefully why it's good for her to leave things undone`, text: `"No," says Anouk. "And here's why." She explains: that the shawl doesn't matter, that it's good practice, that the habit of correction can be unlearned.

Berthe listens politely. "Enough," she says, when Anouk pauses. "I know why. I'm a teacher. I could give that lesson myself. I'd rather just be told no."

"Then no," says Anouk, and stops explaining. "Look at it."` },
          ] },
        read2: { text: `Later. Berthe has been standing for the better part of two hours, here, and before that since seven this morning at the blackboard. She has asked for nothing for herself. Every question has been about a hat, a pin, a shawl. And all of it, every yes and every no, has been gathering in her: in the flush that has crept above her collar, in the breath snagging under her stays, in the way she can no longer quite look at Anouk's hands.

Now she asks, very properly: "May I sit, Mistress?"

Her voice is steady. Her knees are not. Anouk sees her sway, a little, and catch herself, and stand straighter, as if swaying were a fault.`,
          choices: [
            { label: `"Yes." At once, and the chair brought to her, and her collar unpinned while she sits`, read: 'good', text: `"Yes," says Anouk, at once, and brings the chair to her rather than make her walk to it. "Sit. Lean back."

Berthe sits. Her knees give a little on the way down. Anouk unpins her collar for her, without being asked, and draws it off, and undoes the hooks beneath, one and two and three, down to where the chemise shows white at the top of the stays. Berthe lets her head fall back against the chair with her eyes shut, and her throat lies bare in the firelight, flushed and beating.

"When your body asks before you do," says Anouk, "the answer is always yes. That's the one rule here you don't have to learn. I'll keep it for you."

She lays her palm on that bare throat, and lets it slide, slowly, down over the cotton, and rest there, over the hard rise and fall. Berthe makes a sound she has plainly never made in her life. Her hands grip the arms of the chair. Her knees part a little under the grey skirt, and she goes scarlet at it, and doesn't close them.

"May I—" she says, and can't finish. "Mistress. May I—"

"Ask properly."

Anouk's hand goes lower, over the wool, and presses, and Berthe arches up off the chair to meet it, and has to begin the question three times before she gets it out whole, her voice breaking on every word. "May I, please. Please. May I."

Anouk keeps her there for one long breath more, until she is shaking from her shoulders to the toes of her buttoned boots, straining toward the hand and not taking a thing without leave. Then, very low, "Yes."

And Berthe comes apart at the word, as if it were the only thing she had been waiting for all her life: crying out, her head thrown back, her fingers white on the chair arms, shuddering again and again under Anouk's steady hand, which stays exactly where it is until the very last of it.` },
            { label: `"No. Not yet." Keep the protocol strict a little longer; it's what she came for`, read: 'stop', text: `"Not yet," says Anouk.

Berthe nods, and stands straighter, and sways again, worse. Her hand goes out for the back of the chair and misses.

"Stop," she says, faintly. "Stop. I'm sorry. I'm going to fall."

Anouk has her by the elbows and into the chair before she's finished saying it, and kneels in front of her, steady. "You're sitting. It's stopped. When your words and your knees disagree, I'm meant to believe your knees. I didn't. That's mine."` },
            { label: `Have her ask again, more humbly, before you say yes`, text: `"Ask me again," says Anouk. "More humbly."

Berthe asks again, beautifully, with a little bow of the head. Her knees tremble under her skirt.

"Enough," she says, before Anouk can answer, with a crack in it. "Enough, please. I can't do it beautifully any more. I'm too tired."

"Then you don't have to," says Anouk at once, and brings the chair. "Sit. The answer was always going to be yes."` },
          ] },
        after: { text: `Berthe in the chair by the fire, collar undone, bodice open at the throat, the flush only slowly going down from her breastbone. Her hat and gloves are on the table, her shawl-straightening hands lying open in her lap, and every so often a small aftershiver goes through her and she lets it. She is very tired, and very still, and she keeps glancing at the crooked shawl on the chaise as if checking that it's still allowed.`,
          choices: [
            { label: `Kneel and unbutton her boots, set her feet on the stool, and tell her: "Ask me for anything now. It's all yes"`, care: true, text: `Anouk kneels and unbuttons her boots, one button at a time, and draws them off, and sets her stockinged feet on the footstool by the fire.

"Ask me for anything now," she says. "It's all yes, for the rest of the night."

Berthe thinks for a long time. Then she says, "May the shawl stay crooked? Till I've gone?"

"Yes."

"May I— may I put my feet nearer the fire?"

"Yes."

She does, and sighs, and wriggles her toes in her stockings, which Anouk is fairly sure she hasn't done in front of another person since the Empire.` },
            { label: `Release her from every rule at once: no more asking, just talk, as friends`, text: `"That's the end of the rules," says Anouk. "Just talk, now." Berthe tries, and is pleasant, and keeps stopping halfway into a sentence as if to ask whether she may finish it. Without the rules she doesn't know where the edges are.` },
            { label: `Hot milk, her hat and gloves handed to her, and the cab called before the hour`, text: `Hot milk, her hat, her gloves, a cab at the corner. It's thoughtful. Berthe drinks the milk and goes, very upright, and on the stair Anouk hears her stop for a moment to rest.` },
          ] } },

      // 5 ---------------------------------------------------------------
      { title: `The blot`,
        arrive: `Saturday. The lock, twice. The gloves.

On the table, in the lamplight, lies a single sheet of paper Berthe knows at once: her own letter, the first one, the one that began <em>Mademoiselle. I teach the senior girls</em>. Ruled. Engraved-looking. One very small blot at the bottom, uncorrected.

Beside it, fresh paper, the steel pen, the inkwell.

"You'll write it again," says Anouk. "And this time it'll be the true one."`,
        read1: { text: `Berthe begins to copy it, and her hand, without being told, goes perfect. The ruled lines, the upright letters, every stroke the twin of the one before. She can't help it. It's what her hand does.

Anouk stands at her shoulder and watches every stroke, and Berthe feels her watching: it shows in the colour climbing her neck, in the way her free hand has pressed itself flat to her own breastbone, over the grey wool, as if to hold something in.

She reaches the place at the bottom of the page where the blot was, and stops, pen raised.

A drop of ink is gathering at the nib, fat and trembling. She holds it there, and doesn't breathe, and doesn't let it fall. Her whole body is held with it, taut from the wrist to the small of her back. She's looking at Anouk, and her eyes behind the spectacles are begging.`,
          choices: [
            { label: `Say, quietly: "Let it fall."`, read: 'good', text: `Anouk makes her wait. She lets the drop swell, and tremble, and Berthe's breath go thin and fast, until the wrist holding the pen is shaking and a small pleading sound has come out of her without leave.

"Let it fall," says Anouk quietly.

Berthe lets it fall, and a breath falls out of her with it, long and shuddering, as if it were something much larger she'd been given leave for.

It lands on the clean paper and spreads, a big round black blot, three times the size of the old one. She stares at it. Her mouth opens.

"Good," says Anouk, close at her ear. "That's a very good blot."

And Berthe laughs, shakily, flushed to the roots of her hair, and dips the pen again, and the rest of the letter isn't perfect at all. The lines go uphill. A word is crossed out. Her hand has remembered it's allowed, and the rest of her, Anouk thinks, watching the pulse at her throat, is not far behind.` },
            { label: `Tell her she may blot it or not, entirely as she chooses`, text: `"Blot it or don't," says Anouk. "Entirely as you choose."

The drop trembles at the nib. Berthe holds it there until her wrist shakes.

"Enough," she says, finally. "Please. Enough. I can't choose it. If I choose it, it's a mistake. If you tell me to, it's a—" She stops. "Tell me."

"Let it fall," says Anouk, at once. And she does.` },
            { label: `Reach over and shake the pen yourself, so the blot falls and she needn't do it`, text: `Anouk reaches across and taps the pen, and the drop falls, and spreads.

Berthe looks at the blot as if it belonged to someone else. "Enough," she says, quietly. "That's yours. It isn't mine. I'd like— may I make my own?"

Anouk takes her hand away at once. "Yes. I'm sorry. Make your own." Berthe dips the pen, and holds it, and, after a long moment, lets it fall.` },
          ] },
        read2: { text: `The new letter, finished. It's untidy, uphill, blotted twice, and halfway down, where the old one said <em>I require correction</em>, Berthe has crossed that out and written in her left hand, large and crooked: <em>I require permission.</em>

She signs it, B. L., and sets down the pen, and pushes the page across the table toward Anouk, and folds her hands, and waits to be marked. She sits very upright to wait. But her breath is coming quick under her stays, and her lips are parted, and her folded hands are pressed hard into her lap, and Anouk knows exactly what it is she is waiting for, and that it isn't red ink.`,
          choices: [
            { label: `Read it once, silently; then open the violet book and lay it inside, under her mark, unmarked`, read: 'good', text: `Anouk reads it once, silently, all the way through. She doesn't say anything about the blots. She doesn't say anything at all.

Then she unlocks the violet book, and turns to Berthe's page, with its three little marks in violet ink, and lays the letter inside, and closes the book on it, and locks it.

"That's kept," she says. "Not marked. Kept. As it is."

Berthe looks at the locked book for a long time. "Nobody's ever kept anything of mine," she says, "that hadn't been corrected first."

Anouk comes round the table, and stands behind her chair, and unhooks her collar, and the bodice hooks beneath it, one by one. "Keep your hands folded," she says. "Exactly so. Don't help."

Berthe keeps them folded. Anouk's hand lies at her bared throat and then goes down, slow, over the cotton and the busk of the stays, and comes to rest over her hands, and through them, through the wool, presses, and holds. Berthe's head goes back against Anouk's skirts. She breathes in sharply, and again, and her knees come apart a little under the grey skirt, and she doesn't ask whether they may.

"You came to be marked," says Anouk, very low, and doesn't let up, and doesn't hurry. "You won't be. You'll be kept. Like this. As you are."

Berthe is trembling all through now, straining up into the pressure, her spectacles askew, a pin sliding loose from her hair. "Mistress. May I—"

"You needn't ask. Not tonight." Anouk bends to her ear. "Let it fall."

And Berthe does: all at once, with a long broken cry she makes no attempt to tidy, arching in the chair, coming apart against the steady hand with her own hands still folded under it, exactly as she was told, and shaking, and shaking, until Anouk feels the last of it go out of her and holds her a long while after, the way you'd hold a page down to let the ink dry.` },
            { label: `Write "Good" across it, in red, with a flourish, the way she'd mark a copybook`, read: 'stop', text: `Anouk takes the red ink, and with a flourish writes <em>Très bien</em> across the top, the way you'd mark a girl's best copybook.

Berthe sees the red on her page, and goes white to the lips.

"Stop," she says. "Stop. Don't mark it. Please. It isn't homework."

Anouk lays the pen down at once, and leaves the page where it is, and keeps her hands still. "It isn't. You're right. I'll not touch it again. We'll stop here."` },
            { label: `Ask her to read it aloud to you, now, so she can hear it said`, text: `"Read it to me," says Anouk. "Aloud."

Berthe picks it up, and reads the first line, and her voice goes into the schoolroom register, crisp and correct, and she hears it, and stops.

"Enough," she says. "I'm sorry. I can't. I can only read it like a dictation. Enough."

"Then don't read it," says Anouk, and takes the page gently from her. "It doesn't need to be heard. It only needs to be kept."` },
          ] },
        after: { text: `Late. Berthe sits by the fire with her ink-stained left hand in her lap and her spectacles off, her collar unhooked and her throat still pink above the open bodice, breathing slow and easy as a woman asleep. Her hair, for the first time, is a little loose at one side where a pin has come out. She hasn't noticed. Or she has, and has let it stay.`,
          choices: [
            { label: `Leave the pin where it fell, and button her gloves on for her, slowly, over the ink`, care: true, text: `Anouk sees the pin on the rug, and leaves it there.

When it's time, she holds out her hand for Berthe's, and fits the left glove on over the inky fingers, and buttons it, slowly, one, two, three, four. Then the right.

"Your hair's come down a little," she says. "On the left. You can leave it, under your hat. Nobody will see."

Berthe touches it, and doesn't pin it up. "The letter," she says, at the door, gloved. "Will it be kept?"

"Kept," says Anouk.` },
            { label: `Give her the letter back to keep herself, at home, in her own desk`, text: `"You should have it," says Anouk, and unlocks the book and hands her the letter. Berthe takes it, and holds it, and grows quieter and quieter. At home, Anouk thinks too late, there's a landlady and a mother, and a desk that's searched.` },
            { label: `Pin her hair up neatly for her, so she's fit for the street, and call a cab`, text: `Anouk pins the loose strand back up, neatly, so she'll be fit for the street, and calls a cab. Berthe thanks her, and touches the place where her hair was down, and it's as if the evening had been tidied away.` },
          ] } },
    ],
  };

  // ---------------------------------------------------------------- Margot: service and correction
  A3.PATHS.margot = {
    stopped: `"Stop," Margot said, and Anouk stopped, at once, and took her hands away and held them where Margot could see them. Nobody is in trouble now. Not Margot, not anyone. That is what the word is for.`,
    bye: [
      `At the door Margot puts the pincushion back on her left wrist, the way Lefort's girls all wear it, and looks at it there as if it belonged to someone else. "Sunday," she says.

"Sunday," says Anouk. "Come as you are. I'll find out what you've done."`,
      `At the door Margot turns back, very close, chin up, the way she stands when she's about to be insolent. She isn't. She only looks at Anouk's mouth, and waits, and doesn't know what she's waiting for.

Anouk lays a hand along her jaw, light, for one moment, and takes it away. "Not tonight," she says. "But I saw that, too. I see everything you do."`,
      `"I want to kiss you," says Margot at the door. "And that isn't cheek. I checked."

"I know it isn't. Hands on the banister. Both." Margot grips the rail behind her, knuckles white, and Anouk kisses her: unhurried, exact, the way she'd set a sleeve she meant to keep. Margot doesn't move a finger.

Anouk ends it, and steps back, and straightens Margot's collar. "Good," she says. "That one you did perfectly. Go home."`,
    ],
    evenings: [
      // 1 ---------------------------------------------------------------
      { title: `Twenty needles`,
        arrive: `Sunday. Margot comes up the stair still in her work dress from Lefort's, the pincushion on her wrist and the sketchbook under her arm, and doesn't sit down when she's offered the chair.

"Give me something to do," she says. "Anything. I'm no good sitting with nobody telling me. I've been told what to do since I was eleven. I don't know what my hands are for when nobody's watching them."`,
        read1: { text: `Anouk sets out a paper of needles, a reel of white cotton and a square of felt under the lamp. "Twenty," she says. "Threaded, knotted, laid in a row. Then wait." Then she stays where she is, at Margot's shoulder, close enough that Margot must feel the warmth of her through the work dress.

Margot threads them at Lefort's pace, which is fast enough to make a forewoman smile. Nineteen in a row, each thread the same length, each knot the same size. The back of her neck goes pink above her collar, and stays pink.

The twentieth she lays at the end of the felt unthreaded, its empty eye turned up to the lamp. Then she folds her hands in her lap, takes a breath that lifts the whole front of her bodice, and looks, not at the needles, but at Anouk.`,
          choices: [
            { label: `Pick up the twentieth needle, hold it to the light, and tell her plainly that you saw it was on purpose`, read: 'good', text: `Anouk picks up the twentieth needle and turns it in the lamplight, slowly, so the empty eye shows.

"That one was on purpose," she says. "Your hands don't miss an eye. I've watched them."

Margot's colour comes up from her collar to her hair. She doesn't deny it. Her lips part, and she swallows, and Anouk watches that too.

"Thread it," says Anouk. She tips Margot's chin up with one finger, and holds it there, and waits until Margot's breath catches. "And listen. Next Sunday, if you spoil something on purpose, there'll be a consequence, and you'll know beforehand what it is. Yes?"

A long breath, warm across Anouk's knuckles. "Yes, Mistress." Anouk lets her chin go. Margot threads the needle without looking at it, her fingers not quite steady for the first time all evening, and her eyes never leave Anouk's face.` },
            { label: `Praise the nineteen warmly, and thread the twentieth yourself without remark`, text: `"Very good," says Anouk, and threads the twentieth herself, kindly, as if it were a slip.

Margot watches the thread go through the eye, and something in her face goes flat and polite, the face Lefort's girls wear at the end of a long day.

"Enough with the needles, I think," she says. "Enough. It doesn't matter."

Anouk looks at her, and then at the needle, and understands too late. She draws the thread out again and lays it back on the felt, eye up. "It does matter," she says. "I was wrong. You did that on purpose, didn't you?"` },
            { label: `Pull all nineteen threads and tell her to start again, properly this time`, read: 'stop', text: `"Careless," says Anouk, and pulls the threads out one by one. "All twenty. Again. Properly."

It's the forewoman's voice, word for word, and Anouk hears it as it leaves her. So does Margot. She goes white to the lips.

"Stop," she says. "Stop. Not that. I get that all week."

Anouk sets the needles down at once and folds her hands, and her voice doesn't change at all. "Then not that. Thank you for telling me. Nothing's spoiled."` },
          ] },
        read2: { text: `Later. A muslin toile on the form, and Margot on her knees at the hem, pinning to Anouk's chalk line. She's good, Anouk thinks: a true eye, quick fingers, no fuss. A strand of hair has come loose at her nape and clings there in the warmth of the fire, and her sleeves are pushed up past the elbow, her forearms bare.

Then a pin slips and goes into the ball of her thumb. A bead of blood on the muslin. Margot jerks her hand back and looks up at Anouk at once, chin out, half defiant and half braced, as if she's waiting to be told what that will cost her.

Her shoulders are rounded with tiredness. She's been at Lefort's tables since six this morning, Sunday or not.`,
          choices: [
            { label: `Take the pin from her, look at the thumb, and tell her plainly that this one wasn't a choice`, read: 'good', text: `Anouk takes the pin out of her fingers and turns her hand to the lamp, holding her by the wrist, her own thumb resting on the pulse there. A pinprick, nothing more. The pulse under her thumb is quick.

"That wasn't on purpose," she says. "That was a tired hand. I don't punish anything that isn't a choice. Not here. Not ever."

Margot stares at her. "How can you tell?"

"The needle, you looked at me first. This, you looked at the blood first." Anouk dabs the muslin with cold water from the basin, and then, without hurry, the small bead on Margot's thumb, and keeps the hand a moment longer than she needs to. "I watch. That's all it is."

Margot bends back to the hem, slower now. Her shoulders come down an inch, and every so often she touches her thumb with her fingertips, where Anouk held it.` },
            { label: `Treat it as the same game: "Another one? You're keeping me busy tonight"`, text: `"Another one?" says Anouk, amused. "You're keeping me busy."

Margot's face changes. "That one wasn't— I didn't mean that one." She holds her thumb. "Enough. Please. That one was real."

Anouk drops the tone at once and kneels beside her, level. "Then I was wrong, and I'm sorry. Let me see it." A pinprick, a dab of cold water. "A real slip is just a slip. Nothing follows from it. Go on when you're ready."

Margot goes on. She glances up more often, after that, to see which way Anouk is reading her.` },
            { label: `Stop the work at once, bind the thumb, and sit her by the fire to rest`, text: `Anouk takes the pins away, binds the thumb in clean linen, and settles her by the fire with a cushion at her back.

Margot sits for five minutes with her bandaged hand in her lap, looking at the unfinished hem. "Enough," she says at last. "It's a pinprick. I've had a thousand. I'd rather finish, if it's all the same."

Anouk gives her back the pins. "Then finish. I fussed. You're not made of glass." Margot kneels to the hem again, and is quietly, visibly relieved to have her hands back.` },
          ] },
        after: { text: `Eleven o'clock. Margot sits on the chaise with the sketchbook on her knee, unopened, her bandaged thumb resting on the cover, as if she'd like to show it to someone and doesn't dare. She has unpinned her collar in the heat of the fire, and her throat is flushed where it was hidden.`,
          choices: [
            { label: `Make tea, sit beside her, and look through her sketchbook properly, page by page, telling her what's good`, care: true, text: `Anouk makes tea, and sits, and holds out her hand for the book. Margot gives it up as if she were handing over a letter.

Lefort's seams, Lefort's sleeves, Anouk's own bodice from the fitting room. And then, at the back, a page of sleeves nobody has made yet.

"These are yours," says Anouk. "This one's better than anything on Lefort's forms. The fullness is in the right place. Look." She shows her, line by line.

Margot looks at her own drawing as if she'd never seen it. "Nobody's ever looked at them," she says.` },
            { label: `Give her bread, cheese and sugared orange peel, and send her home early to rest before Monday`, text: `Bread, cheese, a little wine, the sugared orange peel in its twist of paper. It's sensible: Lefort's girls start at six. Margot eats, and thanks her, and goes down the stair with the sketchbook still shut under her arm.` },
            { label: `Tell her the needles were good work, and book her for next Sunday`, text: `"Good work tonight," says Anouk, writing in the book. "Next Sunday, at eight." Margot nods, and buttons her jacket, and puts the sketchbook away in her bag, unopened.` },
          ] } },

      // 2 ---------------------------------------------------------------
      { title: `The bad cut`,
        arrive: `Sunday. On the table: a length of silk faille, dove grey, a real remnant and a good one, the paper pattern for a bodice back pinned to it, and Anouk's own shears laid beside it.

"You'll cut that," says Anouk. "On the grain. And here are the terms, before you touch it. If you spoil anything on purpose tonight, you'll go over my knee, petticoats turned up, for a count of five, with my hand, over your drawers. Then the corner. Yes, or no?"

Margot looks at the silk, and at the shears, and at Anouk, and a small smile starts at one corner of her mouth. "Yes, Mistress."`,
        read1: { text: `She cuts beautifully: long clean strokes, the shears flat to the table, the way Anouk would cut it herself. Down the centre back, round the waist. She has taken off her jacket to work, and in her shirtwaist, bent over the table, every stroke draws the cotton tight across her shoulder blades.

Then, at the curve of the armhole, the blades turn and go straight off the line, across the grain, a clean wrong cut through the middle of the piece.

Margot lays the shears down, very neatly, handles toward Anouk. She folds her hands. She's breathing fast, her bodice rising and falling with it, and her eyes are bright, and she's watching Anouk's face to see what it will do.`,
          choices: [
            { label: `Say "That was on purpose," then ask her to confirm the count you agreed, and keep to it exactly`, read: 'good', text: `"That was on purpose," says Anouk. "Five, as we agreed. Skirt off, and fold it. Yes?"

"Yes, Mistress." The hooks give one by one under her fingers. She steps out of the skirt and folds it, badly for once, because her hands are shaking.

Anouk sits in the high-backed chair and places her across her knee, and turns her petticoats up, one by one, neatly, as she'd turn back a hem. Only the thin cotton of her drawers now, and the warmth of her coming through it. She sets Margot's hands on the chair leg. "Hold there."

Five, with the flat of her hand, unhurried, counted aloud. The first makes Margot gasp, more surprise than hurt. By the third the sting has turned to heat, spreading under the cotton, and she has stopped bracing against it and started, very slightly, to lift to meet it. She counts with Anouk, a beat behind, and by the end her voice isn't quite her own. Anouk's voice never rises. It's attention, not temper, and Margot can hear the difference.

After the fifth Anouk lets her palm rest where it landed, warm on warm, a long moment, and feels Margot go still and breathless under it.

"Up. The corner, five minutes." Margot goes, scarlet to the ears, and stands there with her hands folded behind her over the heat of it, and Anouk thinks she has never seen anyone look so thoroughly seen.` },
            { label: `Let it pass with a dry remark: "Expensive, that," and hand her the shears back`, text: `"Expensive, that," says Anouk dryly, and hands her the shears.

Margot takes them. Her face falls, by degrees, the way a cake falls when the oven door is opened.

"Enough," she says. "No. I mean— never mind. It doesn't matter. Enough."

Anouk hears it. She takes the shears back out of her hand and lays them down. "It does matter," she says. "I said there'd be a consequence, and I meant it. I let it go because it was easier. That was my mistake, not yours."` },
            { label: `Raise the count to ten, for what that silk cost`, read: 'stop', text: `"That faille cost eleven francs," says Anouk. "Ten, not five."

Margot goes still. Her face shuts like a drawer. Lefort fines her girls for every spoiled length, by the metre, out of their wages.

"Stop," she says. "Stop. We said five. That's Lefort. That's money."

She's right, and Anouk knows it before she's finished saying it. She sits back at once, hands open, and her voice is steady. "We said five. You're right. A count is a count, and I broke it. Nothing more happens tonight."` },
          ] },
        read2: { text: `The corner. Margot stands with her face to the wall where the screen meets it, hands clasped behind her, still pink, her petticoats fallen back down over the warmth Anouk left there. She shifts her weight from foot to foot, and stops herself, and shifts again. Anouk sits with her sewing in the lamplight and lets the clock tick.

Three minutes in, Margot turns her head, just slightly, and looks back over her shoulder. Not defiant. Quick and anxious. Checking.`,
          choices: [
            { label: `Say, without looking up: "Face the wall. I'm watching. I haven't stopped."`, read: 'good', text: `"Face the wall," says Anouk, without looking up from her seam. "I'm still watching. I haven't stopped for one moment."

Margot turns back. Her shoulders drop, the whole length of her back loosening, as if something she'd been carrying all week had been lifted off. A breath goes out of her that's almost a sound. Anouk watches her press her knees together under the petticoats, and ease them, and hold herself still, because she's been told to.

That's it, Anouk thinks. Not the five. This. To know someone is still looking at her when she can't see them, and to burn with it.

At five minutes exactly she says, "Come here," and Margot comes, flushed from her throat to her hair, and her face is calm, and her eyes are very dark.` },
            { label: `Pretend not to notice, and keep sewing in silence, to keep the corner strict`, text: `Anouk keeps her eyes on her needle and says nothing. A strict corner is a silent one.

Margot looks back again. And again. Her breathing goes quick and uneven. "Enough," she whispers to the wall, not sure anyone hears. "Enough. Are you there?"

Anouk sets down her sewing at once. "I'm here. I'm watching. I never stopped." She goes and stands behind her, close, not touching. "Two more minutes. I'll count them with you."` },
            { label: `End the corner early: she's taken it well, and call her out to sit by the fire`, text: `"That'll do," says Anouk gently. "Come and sit."

Margot comes, and sits, but she keeps glancing back at the corner as if she'd left something in it. "Enough for tonight," she says, after a while, flat. "I'd like to go home."

Anouk sees it. She'd cut the thing short, and it was Margot's, and now it's unfinished. "Next time," she says, "you'll stand the full five. I'll see to it."` },
          ] },
        after: { text: `Midnight. Margot on the chaise with the spoiled faille across her lap, smoothing the bad cut with one finger as if she could heal it. She sits a little carefully, a little to one side, and every time she moves she remembers, and colours.

"It was good silk," she says. "I don't know why I did that."`,
          choices: [
            { label: `Sit beside her and show her how to save the piece, and tell her how you knew it was on purpose`, care: true, text: `"I know why," says Anouk, and sits, and takes the pattern paper. "Look. Turn it, piece it here, under the arm, and it makes a sleeve. Nobody will ever know."

They work it out together on the table, Margot's chalk and Anouk's pins.

"And I knew it was on purpose," Anouk says, "because your hands don't make that mistake. You cut like someone who's been doing it since eleven. You're good. That's how I could tell."

Margot looks at the chalked sleeve for a long time. Then she laughs, a real one, the first tonight.` },
            { label: `Tell her the silk doesn't matter at all, and give her wine, bread and sugared peel`, text: `"It's a remnant," says Anouk. "It doesn't matter in the least." Wine, bread, the sugared peel.

Margot eats, and folds the silk carefully, and leaves it on the chair when she goes, as if it doesn't matter.` },
            { label: `Fold the silk away, put the kettle on, and talk about the shop`, text: `Anouk puts the faille away in the armoire and talks about the week: a christening robe, the price of thread. Margot listens politely and answers, and doesn't look at the armoire again.` },
          ] } },

      // 3 ---------------------------------------------------------------
      { title: `The apron`,
        arrive: `Sunday. Anouk hands her a plain holland apron, her own, from the hook in the workroom. "Tonight you're my girl. Whatever I need: fetch, fold, kneel at the hem. Every pin placed wrong on purpose goes on the slate. Five marks fill it. What's on the slate, you'll pay, over my knee, at the end. Yes?"

Margot ties the apron on with a flourish and drops a curtsy a shade too deep to be respectful. "Yes, Madame."

Not Mistress. Madame. Exactly the way Lefort's girls say it behind Lefort's back.`,
        read1: { text: `A walking skirt for a client on the form, the hem chalked. Margot kneels to it with the pins in her mouth, the apron strings drawn tight round her waist, her skirt spread on the boards behind her.

"Shall I do it Lefort's way, Madame," she says round the pins, "or properly?" And she sets the first three a finger's width below the chalk, looking up through her lashes at Anouk with each one, slow, so there can be no mistaking it.

Then she waits, pin in hand, to see what Anouk will do with that.`,
          choices: [
            { label: `Take the chalk and make three marks on the slate, where she can see them, and say nothing at all`, read: 'good', text: `Anouk picks up the chalk and makes three marks on the slate. Click, click, click. She props the slate on the mantelpiece where Margot can see it from the hem, and goes back to her own sewing without a word.

Margot looks at the slate for a long moment. Her lips part. Anouk sees the moment she understands what each mark is: three, over Anouk's knee, at the end of the evening. Her breath goes short, and her hand goes to the front of the apron and presses there, flat, and stays.

She takes the three pins out, and sets them again, exactly to the line. Then the next, and the next, all the way round, perfect. Every so often she glances at the slate, and colours, and shifts on her knees, and goes back to work.

Three marks. Each one says: I saw you. Each one says: later.` },
            { label: `Laugh, and give it back to her: "Lefort's way, by all means. I'd love to see it"`, text: `Anouk laughs and leans against the table. "Lefort's way, by all means. Show me."

Margot shows her, pin by wrong pin, with a running commentary on Lefort's forewoman, and it's very funny, and gets louder, and then suddenly isn't funny at all.

"Enough," she says, sitting back on her heels. "It's just talking. You're just— enough."

Anouk straightens. She'd been a friend, and Margot didn't come for a friend. "Pin it to the line," she says, quietly, in the other voice. "I'm watching." Margot bends to the hem at once.` },
            { label: `Kneel beside her and correct each pin as she places it, patiently, as you'd teach an apprentice`, text: `Anouk kneels beside her. "Here. To the chalk. Like this." She moves each pin as Margot sets it, patient and clear.

Margot lets her, for a while. Then she sits back. "Enough. I know where the line is, Madame. I've known since I was twelve."

Anouk sees it at once: of course she knows. That was the whole point. "So you do," she says, and gets up, and takes the chalk to the slate instead. "Then I'll stop teaching you, and start counting."` },
          ] },
        read2: { text: `Two hours of it: kneeling, fetching the iron, folding the finished hems in tissue, the kettle, the lamp. Three marks on the slate and no more; after the third, Margot did everything perfectly, and every time she passed the mantelpiece she looked at them. By the end she's damp at the temples and pink to the collar, and not from the iron.

Now Anouk sits in the high-backed chair. "Three, as on the slate. Over my knee, petticoats up. Yes?"

"Yes, Mistress." She steps out of her skirt and folds it, and then adds, pert, chin up, her voice not quite steady: "Only three? Lefort's forewoman would have given me twenty."`,
          choices: [
            { label: `"I'm not Lefort's forewoman." Three, exactly as on the slate, then wipe the slate clean in front of her`, read: 'good', text: `"I'm not Lefort's forewoman," says Anouk. "Hands on the chair leg."

She places her across her knee, turns the petticoats up, and gives her three, with the flat of her hand, over her drawers, counted aloud and unhurried. Not one more. After each Margot makes a small sound into the rug that has nothing to do with pain.

After the third Anouk doesn't let her up. She rests her palm where the heat is, and Margot pushes back into it before she can stop herself, and goes scarlet.

"Is that what you want?" says Anouk. "Say it."

"Yes, Mistress." Barely a breath. "Please."

"Then hold the chair leg, and don't let go."

Her hand moves, slow, over the warm cotton and then under it, sure as a hand that knows a seam by touch. Margot tries to be quiet and can't; tries to hold still and can't do that either. Anouk keeps her steady with the other hand flat between her shoulder blades and murmurs, "Good. Just like that," until Margot shudders along the whole length of her and cries out into the rug and comes apart, her hands still locked exactly where they were put.

Anouk holds her there until the last tremor has gone, and smooths the petticoats down.

"Up." Margot gets up, flushed and bright-eyed and unsteady on her feet. Anouk gives her the cloth. "Wipe the slate."

Margot wipes it, three marks, gone. She stands looking at the clean black slate in her hands as if it were the first time anything in her life had been paid off in full.` },
            { label: `Add one more for the cheek, since she's asking for it`, read: 'stop', text: `"Four, then," says Anouk. "One for the cheek."

Margot goes rigid across her knee. "Stop," she says. "Stop. That's not what we agreed. The slate said three."

Anouk lets her up at once, and sits back, and keeps her hands still in her own lap. "You're right," she says, steadily. "It said three. A count is set before, not during, and I changed it. That's mine, not yours. We stop here."` },
            { label: `Let her off the three: she's worked so hard all evening, it seems unfair`, text: `"You've worked hard," says Anouk. "We'll call it square."

Margot stares at her, skirt over her arm. "Enough," she says slowly. "No. Wait. Enough of that. You can't— it's on the slate."

Anouk stops, and looks at her properly. "Tell me, then."

"I want it paid," says Margot. "I want it finished."

"Then it'll be finished. Three, as written." And it is, and afterwards Margot wipes the slate herself.` },
          ] },
        after: { text: `The apron off and folded on the table. Margot sitting on the edge of the chaise in her shirtwaist, flushed, tired, very straight, the way girls sit in Lefort's workroom when they're waiting to be told whether they've done enough. Her hair has come half down at one side. Her fingers are still curled a little, as if round the chair leg, and she hasn't noticed.`,
          choices: [
            { label: `Give her tea, and tell her every task she did well tonight, one by one, and that you counted all of them`, care: true, text: `Anouk brings tea, and sits across from her, and counts on her fingers.

"Forty-one pins to the line. Six hems folded, tissue between, not a crease. The iron fetched hot and set on its stand. The lamp trimmed before I asked. Three pins wrong on purpose, and I saw those too." She sets her cup down. "I see all of it. The good as well."

Margot holds her cup in both hands and doesn't drink. "You counted the right ones?"

"Every one."

Then she drinks, and her shoulders come down, and stay down.` },
            { label: `Make her take off her boots and put her feet up; she's been on her knees for hours`, text: `Boots off, feet on the stool, a cushion behind her. It's kind. Margot sits with her feet up and her hands fidgeting in her lap, waiting for someone to say something she can't name, and nobody does.` },
            { label: `Thank her warmly: she was a great help tonight`, text: `"You were a great help," says Anouk warmly. Margot smiles, and says she's glad, and puts on her jacket. A great help is what Lefort says on Saturdays before she docks the wages.` },
          ] } },

      // 4 ---------------------------------------------------------------
      { title: `Caught`,
        arrive: `Sunday. When Margot has gone behind the screen to hang her jacket, Anouk's tailor's chalk is gone from the table. When she comes out, her face is a picture of innocence so perfect it could be sold in a shop.

"I'll take the chalk back, please," says Anouk. Margot produces it from her pocket, slowly, smiling.

"Five," says Anouk. "And tonight you'll count them aloud. If you lose the count, we start again from one. Yes?"

"Yes, Mistress." The smile hasn't gone anywhere.`,
        read1: { text: `Over Anouk's knee, her petticoats turned up over her back, nothing between Anouk's hand and her but the thin cotton of her drawers, her hands set on the chair leg where Anouk put them.

"One, Mistress," she says, and the breath goes out of her with it. "Two, Mistress." The heat is already spreading under the cotton; she shifts against Anouk's knee, and catches herself. A breath. "Four, Mistress."

She's skipped three. Deliberately, Anouk can tell: her whole back is listening, waiting to find out whether anyone is counting but her.`,
          choices: [
            { label: `Rest your hand flat on her back and say, mildly, "Three comes after two. From the beginning"`, read: 'good', text: `Anouk rests her hand flat on the small of Margot's back, still, and lets the weight of it settle. Under her palm she can feel Margot's breath, quick, and the heat of her through the shirtwaist.

"Three comes after two," she says mildly. "From the beginning, as agreed."

There's a pause. Then Margot laughs, once, into the rug, helplessly, and her whole body loosens over Anouk's knee and gives itself up.

"One, Mistress," she says, and this time she counts every one of the five, clear and exact, though by four the number comes out on a moan and by five she's lifting to meet the hand. Sting laid on sting until she's burning with it, trembling, aching for more than the hand. Anouk doesn't hurry and doesn't raise her voice, and when it's done she keeps her palm there, warm and heavy, and gives her nothing more. Not tonight. Margot makes a small sound of protest into the rug, and Anouk hears it, and is pleased.

She caught her, and Margot knows it.` },
            { label: `Let it pass: five is five either way, and she's counting`, text: `Anouk lets it go. Five is five, and she gives them, and Margot counts on to six without remark.

When she gets up her face is flat. "You didn't notice," she says. "Enough. It doesn't matter. Enough for tonight."

"I noticed," says Anouk, too late, quietly. "I let it pass. That was wrong of me, when we'd agreed. I'll keep the count properly next time, I promise you."` },
            { label: `Stop, with her still across your knee, and tell her at some length about honesty`, read: 'stop', text: `Anouk stops, and keeps her there, and begins to explain: that a count is a promise, that cheating it cheats them both, that honesty is the one thing she asks for here.

It's all true. It's also exactly the sound of a lecture delivered over a girl who can't get up.

"Stop," says Margot into the rug, sharp. "Stop. Let me up."

Anouk lets her up at once, and sits back, and her voice is level. "Up you come. No more tonight. Nothing's wrong between us. I'll be quiet now."` },
          ] },
        read2: { text: `The corner afterwards. Five minutes, face to the wall, her petticoats down over the burn of it, her hands clasped at the small of her back where she can feel the heat through two layers of cotton.

Halfway through, Margot says to the wallpaper, very low, almost not meaning to say it out loud: "Nobody ever started again before. They shout, and then it's over, and they've forgotten by dinner."

Her shoulders are trembling. Not crying, quite. Close.`,
          choices: [
            { label: `Go and stand behind her, close, not touching, and say: "I'll always start again. I don't forget"`, read: 'good', text: `Anouk puts down her sewing and goes and stands behind her, close enough to be felt, not touching: close enough that her breath stirs the loose hair at Margot's nape.

"I'll always start again," she says, low, near her ear. "I don't forget, and I don't get bored, and I don't shout. If you cheat a count, I'll notice. If you get it right, I'll notice that."

Margot breathes in, shakily, and out. The trembling goes out of her shoulders a little at a time. Anouk lays one hand flat between her shoulder blades, and Margot leans back into it with her whole weight, as if into a wall that would hold.

"Two minutes more," says Anouk. "I'll stand here for them."

She stands there for them, and Margot rests against her hand the whole time, warm through the shirtwaist, breathing with her. At the end Margot turns round, and her face is wet and perfectly calm.` },
            { label: `Leave her be: the corner is the corner, and she'll settle in her own time`, text: `Anouk keeps to her chair. The corner is the corner.

The trembling gets worse, not better. "Enough," says Margot, very small, to the wall. "Enough. Please."

Anouk is across the room at once. "Come out. You're done. Here." She sits her on the chaise and kneels in front of her. "I'm here. I heard what you said. I was letting you be, and that wasn't what you needed."` },
            { label: `Call her out, and make her laugh about the chalk and the innocent face`, text: `"Come out," says Anouk, smiling. "That face, when you gave me the chalk. You should be on the stage."

Margot comes out, and tries to laugh, and can't. "Enough," she says. "Don't. Not that, not now. I meant it."

Anouk stops smiling at once. "I know you did. I'm sorry." She sits her down. "Say it again, then. I'm listening properly this time."` },
          ] },
        after: { text: `On the chaise, the blanket round her shoulders, a glass of water in her hands. She sits on a cushion, gingerly, and winces, and then doesn't seem to mind at all. The chalk lies on the table between them, where Margot gave it back.`,
          choices: [
            { label: `Tell her plainly the moment you saw she'd skipped three, and why you started again; then the sugared peel`, care: true, text: `"I knew before you said four," says Anouk. "You took a breath, after two, and your back went still. Like a girl about to jump a puddle."

Margot stares at her. "You saw that?"

"If I'd let it go, you'd have known I let it go. And then you'd have known I wasn't really counting." Anouk unwraps the sugared orange peel and holds out the paper. "I'm always counting."

Margot takes a piece, and holds it, and starts, slowly, to smile.` },
            { label: `Praise her for taking it so well, and leave it there`, text: `"You took that very well," says Anouk. Margot nods, and drinks her water. It's true, and it's kind, and it isn't what she wanted to hear. She keeps looking at the chalk.` },
            { label: `Bread and cheese and wine, and talk about Lefort's new winter patterns`, text: `Bread, cheese, wine, and Lefort's winter patterns, which Margot describes with great accuracy and spite. It's a pleasant hour. Neither of them mentions the count.` },
          ] } },

      // 5 ---------------------------------------------------------------
      { title: `Good`,
        arrive: `Sunday. On the table, laid out exactly as on her first evening: a paper of needles, a reel of white cotton, the square of felt under the lamp. And beside them, the dove-grey faille, pieced, and a pattern for a cuff.

"Twenty," says Anouk. "Then the cuff, on the grain. Same terms as always."

Margot looks at the table for a long time. "Yes, Mistress," she says, and doesn't smile.`,
        read1: { text: `Twenty needles, threaded, knotted, in a row. All twenty. The cuff, cut so true to the grain you could follow a single thread down its edge.

Margot lays the shears down, handles toward Anouk, and folds her hands. There's nothing for anyone to catch. She did it beautifully, for once, on purpose.

And now she sits there with nothing to hide behind, looking at Anouk, her breath shallow, a pulse beating visibly at the side of her throat above her collar, and her hands are white at the knuckles.`,
          choices: [
            { label: `Look at every needle, one by one, measure the cut with the tape, and name exactly what's right`, read: 'good', text: `Anouk picks up each needle and looks at it under the lamp. All twenty, slowly, while Margot holds her breath. Then the tape measure along the cuff, drawn out inch by inch, unhurried, the way she'd measure a client's waist.

"Twenty," she says. "Every thread the same length, to the half-centimetre. Every knot the same. The cuff's on the grain to the thread, and you notched it where I'd have notched it." She lays the tape down, and lays her hand along Margot's cheek. "That's beautiful work. I saw all of it."

Margot's eyes fill, abruptly. She turns her face into Anouk's palm, just slightly, and a shiver goes all the way down her. "You looked," she says. "You looked at the good one too."

"I always look."` },
            { label: `Hunt for a fault anyway, so she gets the count she's used to`, text: `Anouk runs her eye down the row. "That thread's long," she says, at the ninth.

Margot looks at it. Then at Anouk. "Enough," she says quietly. "It isn't. You know it isn't."

Anouk looks again. It isn't. "No," she says. "It's perfect. I was looking for a reason to give you what you're used to, instead of what you did." She puts the needle back in its place. "Forgive me. Let me look at them properly."` },
            { label: `Say "Good," warmly, and set her straight on to the next task`, text: `"Good," says Anouk warmly. "Now the other cuff."

Margot picks up the shears, and then puts them down again. "Enough," she says. "You didn't even look at them. Enough."

Anouk stops. She's right. "No, I didn't," she says. "Sit. I'll look now. All twenty."` },
          ] },
        read2: { text: `It's quiet. The needles in their row; the cuff on the table. Margot can't settle. She keeps glancing at the shears, and at the faille, and her hand moves toward the shears an inch and stops. She's flushed and restless, crossing and uncrossing her ankles under her skirt, wound tight as a spring with nowhere to go.

She wants to spoil something, Anouk thinks. Anything. Just to make the evening safe again, to put it back into a shape she knows: the count, the sting, the hand. She doesn't yet believe she can have the rest of it without paying for it first.`,
          choices: [
            { label: `Move the shears out of her reach, and fold her hands in her lap under yours: "No. Let it be good"`, read: 'good', text: `Anouk lifts the shears and sets them on the mantelpiece, out of reach. Then she takes Margot's hands and folds them together in her lap, and lays her own over them, firm.

"No," she says. "You don't get to spoil this one. Sit with it. Let it be good."

Margot sits. It's harder for her than any count, Anouk can see that. Her breath comes fast, then slower, then slow.

"Nobody's ever—" she says, and stops.

"I know," says Anouk. She lifts Margot's hands and sets them on the edge of the seat, one each side of her, and presses them there. "Those stay. Nothing to earn tonight. Nothing to pay for. Only this. Yes?"

"Yes, Mistress." A whisper.

Anouk kneels and draws her skirt back over her knees, slow, the way she'd turn back a hem on the form, and lays a warm hand on her thigh above the stocking, and waits until Margot stops bracing for a blow that isn't coming. Then she gives her the rest of it, unhurried, with nothing owed: her hand under the petticoats and her voice saying "Good," and "Good," and "That's it, let it be good," until Margot is arching on the seat with her knuckles white at its edge and her head thrown back, and comes apart with a cry like something let out of a cage.

Afterwards Anouk sets the petticoats straight and stays kneeling, her hands over Margot's. "I'm here," she says. "It's still good. It'll still be good tomorrow."` },
            { label: `Let her spoil something, and then give her the five she seems to want`, text: `Anouk lets her. Margot snips the corner off the faille, deliberately, and looks up, and Anouk sets the terms and places her over her knee.

At two she says, "Enough. Enough. I don't want it. I don't know what I want."

Anouk lets her up at once and sits her down. "Then we won't. That was the old shape, and you didn't come for it tonight. Sit with me." Margot sits, shaking a little, the snipped corner in her fist.` },
            { label: `Tell her she's done so well that she clearly doesn't need correcting any more`, read: 'stop', text: `"You've done so well," says Anouk warmly. "I don't think you need correcting any more at all."

It's meant as praise. Margot hears something else: a woman being let go. Her face goes white.

"Stop," she says. "Stop. Don't say that. Don't."

Anouk stops at once, and doesn't take it back in a rush, and doesn't explain. She only kneels in front of her, empty-handed, steady. "I've stopped. Nobody's sending you anywhere. Your Sundays are here as long as you want them."` },
          ] },
        after: { text: `Late. The needles still in their row on the felt. Margot on the chaise with her sketchbook open on her knee, not drawing, her hair coming down, her cheeks still warm, looking at the cuff on the table as if it might vanish.`,
          choices: [
            { label: `Thread your own needle from her twenty, set her cuff into the bodice you're making, and tell her it will be worn`, care: true, text: `Anouk takes the first needle from Margot's row, and the cuff, and the grey bodice from the form, and sits down to set it in.

"This is for a client on the rue Lepic," she says, sewing. "She'll wear your cuff to the Opéra. Nobody will know whose it is but you and me."

Margot watches every stitch. After a while she picks up her pencil and starts to draw: the bodice, the cuff, Anouk's hands working.

"I'm going to make a whole one," she says. "My own. And bring it."

"I'll look at every seam," says Anouk.` },
            { label: `Give her a little more than the fee back, as a present for such good work`, text: `Anouk presses a five-franc piece into her hand. "For good work." Margot looks at the coin as if she'd been paid by Lefort, and puts it in her pocket, and thanks her politely.` },
            { label: `Put the needles and the cuff away tidily, and see her down the stair`, text: `The needles back in their paper, the cuff in the armoire. It's all very tidy. Margot glances back at the closed armoire door at the top of the stair.` },
          ] } },
    ],
  };

  // ---------------------------------------------------------------- Adèle: posture and display
  A3.PATHS.adele = {
    stopped: `"Stop," Adèle said, and Anouk stopped, at once. Adèle stood in the middle of the floor with her chin up, waiting to be scolded, the way she has waited after every mistake since she was nine. Nobody scolds her. Nothing is spoiled.`,
    bye: [
      `At the door Adèle rolls her shoulders back and down, the way she does in the wings before an entrance, and pins her hat on straight. "Monday," she says.

"Monday," says Anouk. "And eat something before you sleep. Bread. Not an apple."

Adèle laughs, as if nobody has ever suggested it.`,
      `At the door Adèle turns, and rises onto her toes without meaning to, so that her face is suddenly level with Anouk's and very close. They're both surprised. She doesn't reach out. Her hands stay folded at her waist, the way they hold them in class.

Anouk lays one hand flat between her shoulder blades, steadying her, a breath apart, and then sets her back down on her heels. "Feet on the ground," she says. "Go home."`,
      `"May I?" Adèle whispers at the door. She has learned to ask.

"Hands behind your back. Hold your elbows." Adèle does it with a dancer's exactness, and stands, and doesn't move a finger, and Anouk kisses her: brief, and gentle, and entirely unhurried. It is Anouk who steps back.

"There," she says, and straightens the girl's collar. "Now go home and eat your supper."

Adèle lets out the breath she has been holding all week.`,
    ],
    evenings: [
      // 1 ---------------------------------------------------------------
      { title: `First position`,
        arrive: `Monday. Adèle comes up the side stair smelling of rosin and the rehearsal room, with a string bag over her arm: her pointe shoes, the satin grey at the toes where she has darned them, because she didn't know whether she would need them.

"I didn't know what to bring," she says in the doorway. "Tell me what to do. I'm better when somebody tells me."`,
        read1: { text: `Coat off, boots off. Anouk stands her on the hearthrug in her stockings. "First position. I'll count. You hold it until I say release. Yes?"

"Yes, Mistress." Her heels snap together, her feet turn out, her arms round low in front of her: flawless, instant, twelve years of it.

And she's holding it the way you hold a door shut against a wind. Her jaw is locked. Her breath is stuck high under her collarbones, lifting the lace at her neck in quick small catches, and there is a flush coming up out of her collar that has nothing to do with the fire. The shaking has gone down into her knees, under the hem of her skirt, where she thinks nobody will see it.

Anouk sees it. She stands close enough that Adèle can feel her there, and doesn't touch her yet.`,
          choices: [
            { label: `Count aloud, slow, with one fingertip on her breastbone: "Breathe here. I'm holding the count."`, read: 'good', text: `Anouk lays one fingertip on her breastbone, lightly, the way she'd mark a point on a toile.

"Breathe down to here," she says. "You hold the position. I hold the count. You don't have to hold both. One. Two."

For a moment nothing. Then Adèle's breath finds the finger, and drops to it, and stays, warm under the one small point of contact. Anouk can feel her heart through the bodice, going like a bird's.

By the twentieth count her jaw has unlocked and her lips have parted. By the fortieth the shaking has gone out of her knees and somewhere else, somewhere Anouk can't see, and Adèle's eyes have half closed, and each slow number seems to land in her like a hand. She sways towards the fingertip without moving her feet.

"Sixty," says Anouk, very low, close to her ear. "Good."

Adèle makes a small sound at the word, and goes pink to the hairline, and doesn't know where to look.` },
            { label: `Correct the details: chin a little lower, elbows softer, feet turned out a little less`, text: `"Chin down. Softer in the elbows. Less turn-out; you're not on stage."

Adèle corrects every point the instant it's given, and with every correction she grows tighter, more exact, more frightened. It's class. It's the ballet master with his stick.

"Enough," she says at last, very fast, staring at the wall. "I'm sorry. Every correction makes me hold it harder."

Anouk stops at once. "Then nothing's wrong with it. Nothing at all. Just stand. I'll count."` },
            { label: `Tell her it's perfect, and let her hold it as long as she likes`, text: `"Perfect," says Anouk. "Hold it as long as you like."

Adèle holds it. She holds it for ten minutes, then fifteen, waiting for a word that doesn't come, because she has never in her life been allowed to decide when something ends. Her calves begin to tremble.

"Enough," she says at last, in a small voice. "Please. Tell me when to stop. I can't decide it."

"Then I decide," says Anouk. "Ten more. And then you're done."` },
          ] },
        read2: { text: `"Sixty," says Anouk. "And release."

Adèle doesn't. Her feet stay in first, her arms stay rounded. Her calves are trembling now, visibly, through the stockings, and there's a sheen at her temples where the hair is coming loose. Her breath has gone ragged and she's trying to hide that too.

"I can hold it longer, Mistress," she says brightly. "Really. I can hold it all night."`,
          choices: [
            { label: `Believe her legs, not her words: lower her arms yourself and walk her out of it`, read: 'good', text: `Anouk takes her wrists, one in each hand, and holds them a moment where they are: the pulse racing under her thumbs, the arms gone heavy and hot with effort. Then she lowers them to Adèle's sides. She sets a hand at the small of her back, through the damp cotton of her bodice, and walks her two steps off the rug, out of the position, like leading someone out of cold water.

"I said release," she says. "That means I've taken it from you. It isn't yours to hold anymore."

Adèle looks down at her own feet, side by side, ordinary, as if they belonged to somebody else. "Oh," she says, and the word comes out on a shiver. Her knees give a little, and Anouk takes her weight against her arm and sits her down on the rug before they decide for her. For a moment Adèle leans into that arm with her eyes shut, breathing hard, as if she'd danced the whole act.

"When your words and your body disagree," says Anouk, "I believe the body. Remember that."` },
            { label: `She asks for more; allow it, a count of thirty`, text: `"Thirty more, then."

Adèle holds. At twenty-two her right calf seizes, hard, and she folds over it with a gasp she tries to swallow.

"Enough," she says through her teeth. "Enough, I'm sorry, it's only a cramp, it happens."

Anouk is already kneeling, pressing her thumb into the knot until it lets go. "It happens because nobody believes your legs," she says. "From now on I do. When you say longer and they say no, I'll listen to them."` },
            { label: `Praise her strength and ask for more of it: "Then show me. Relevé, and hold."`, read: 'stop', text: `"Then show me," says Anouk. "Relevé. And hold."

Adèle's face changes, all at once: this is the voice in the rehearsal room, the one that never says enough. She rises, and her heels come down again, hard.

"Stop," she says. "Stop. I'm sorry. Not that. I get that all day."

Anouk stops at once, and steps back, and her voice doesn't change at all. "Then not that. Flat feet. Sit down on the rug. That's all you have to do now."` },
          ] },
        after: { text: `Adèle on the hearthrug in her stockings, knees drawn up, arms wrapped round them, still warm in the face, her calves twitching now and then like a sleeping cat's. She keeps touching the place on her breastbone where the fingertip was. She looks like someone who has put down a heavy trunk and doesn't know what to do with her hands now they're empty.

After a minute she starts to reach for her boots.`,
          choices: [
            { label: `Forbid the boots. A blanket, a cushion, bread and cheese, and the worst posture she can manage`, care: true, text: `"Leave the boots," says Anouk. "Lie down. On the cushion. Slouch."

Adèle stares at her.

"The worst posture you can manage. I'm told dancers are hopeless at it."

Adèle tries. She's hopeless at it. She lies down on the rug as if on a stage, then remembers, and sags, a shoulder at a time, until she's a heap of blanket with a face at one end. Anouk puts bread and cheese by her hand and sits in the chair and sews.

Adèle eats lying down, crumbs and all, giggling at herself. "My mother would die," she says.` },
            { label: `Help her into her boots and walk her down to a cab; she has class at nine`, text: `Boots, coat, hat, and down the stair to a cab at the corner. It's sensible. She has class at nine. But on the stair Anouk watches her shoulders come up again, one step at a time, until she's holding herself exactly as she was when she came.` },
            { label: `Sit with her and talk about the solo, to give her courage`, text: `Anouk asks about the solo, kindly, and Adèle answers, and with every answer she sits a little straighter. By the time she's describing the entrance she's sitting bolt upright on the rug, hands folded, holding herself up again, as if the ballet master had come in.` },
          ] } },

      // 2 ---------------------------------------------------------------
      { title: `The mannequin`,
        arrive: `Monday. Adèle arrives early and waits on the landing until the clock downstairs strikes, because early is a kind of mistake too. The rehearsal went badly: the ballet master had her repeat the same entrance eleven times, and on the eleventh he only sighed.

"Don't let me decide anything tonight," she says. "Not one thing."`,
        read1: { text: `Down to her chemise and one petticoat, with permission asked and given: the stays unlaced and laid over the chair, the bodice folded on top. Without them she looks smaller, and bare at the arms and throat, and the cotton is thin enough that the lamp finds the shape of her through it. Gooseflesh rises along her forearms. Anouk stands her in the middle of the floor.

"I'm going to place you," she says. "Every part. You don't move anything I haven't moved. Yes?"

"Yes, Mistress."

Anouk lifts her right arm by the wrist, her other hand cupping the bare elbow, and sets it at the height of her shoulder, palm down, the fingers just so. It stays. Good. And then Adèle's left arm, which Anouk hasn't touched, rises on its own to match it. Habit: she's finishing the pose before she's given it.`,
          choices: [
            { label: `Put the left arm back where it was, without a word, and begin again, slower`, read: 'good', text: `Anouk takes the left wrist and lowers it to her side again. She doesn't say anything. Then she lowers the right one too, and starts from the beginning: the right arm, lifted and set. Then a long pause. Then the chin, tilted with one finger.

"Only what I place," she says. "Nothing else is yours to move."

The left arm twitches, and stays down. Adèle draws a long breath. Anouk's hand goes to her waist, through the chemise, and turns her a quarter inch towards the window; then to the nape of her neck, under the loose hair, to lengthen it. Adèle's breath catches each time and she doesn't move.

By the third limb she has stopped guessing. By the fifth she's waiting, actually waiting, for the next touch, the way a form waits for the cloth, and wanting it: her skin goes up in gooseflesh a moment before each hand arrives, and her nipples have drawn tight under the cotton, and she's too still to hide either. When Anouk's palm smooths down the length of her spine to settle her hips, she lets out a breath that shakes all the way down.` },
            { label: `Let it go: she guessed well, so carry on from there`, text: `Anouk lets it go. Adèle anticipates the next part, and the next, and the pose builds itself, quickly, beautifully, out of her own training, while Anouk merely nods.

"Enough," says Adèle after a while, without moving. "I'm sorry. It's only class again. I'm doing it, not you."

Anouk takes the whole pose apart, limb by limb, and lets her stand there empty. "Then I'll do it," she says. "From the start. You'll wait for me."` },
            { label: `Correct her sharply: "Did I tell you to move that?"`, read: 'stop', text: `"Did I tell you to move that?"

It comes out in the wrong voice: crisp, cold, the voice of a man with a stick in a rehearsal room. Adèle flinches as though she'd been struck, and her arms drop.

"Stop," she says. "Stop. Please. Not that voice."

Anouk stops, and steps back, out of her space, and lets her own voice go low and steady. "Not that voice. Not here. Never here. I'm sorry."` },
          ] },
        read2: { text: `She's placed: arms at their angles, chin tilted to the window, one foot pointed out in front of her, the toe just touching the floor. Anouk walks round her slowly, the way she walks round a toile on the form.

Adèle's eyes follow her, anxious, waiting for the verdict. She's flushed from the throat down to where the lace of the chemise begins, and every place Anouk's hands have been seems to stay warm on her, like marks in chalk. The pointed foot has begun to tremble, very slightly, at the ankle.`,
          choices: [
            { label: `Inspect her in silence; set the foot flat, move one wrist by a fingertip, and leave her: "Stay as I've left you"`, read: 'good', text: `Anouk looks at her for a long time, without a word. Then she kneels and takes the pointed foot in her hand, the arch, the bare ankle, and sets it down flat beside the other, and her palm rests a moment on the back of Adèle's calf before she stands. She moves Adèle's left wrist a quarter of an inch with one fingertip, and draws that fingertip on, slowly, down the inside of the bare arm to the elbow, and away.

"Good," she says, close. "Stay as I've left you."

And she sits down in the high-backed chair and takes up her sewing.

For a minute Adèle doesn't understand. Then she does: there's no verdict coming. She's finished. She's been made, and put where she belongs, like the forms downstairs under their muslin. Her eyes close.

She stands like that for an hour. The ache comes up in her shoulders and goes down into her thighs and turns into something warmer, and her breath goes slow and deep, and once or twice, when the needle stops, she sways towards the sound of it like a plant to a window. She wants, plainly; it's there in her parted lips and the colour in her skin. She doesn't move, because she hasn't been moved. She doesn't tremble once.` },
            { label: `Tell her, at length, everything that's beautiful about the pose`, text: `Anouk tells her: the line of the arm, the angle of the head, the long back. It's all true.

Adèle listens the way a girl listens to her marks being read out. Her pointed foot shakes harder.

"Enough," she says at last. "I'm sorry. It's like the examinations. I keep waiting for the part where it's wrong."

Anouk stops at once. "There isn't one. Put your foot down. Flat. Now stay."` },
            { label: `Ask whether she's comfortable, and if she'd like to change anything`, text: `"Are you comfortable? Would you like to change anything?"

Adèle's face crumples a little. "Enough," she says. "Please don't ask me. You said I wouldn't have to decide."

"So I did," says Anouk, and doesn't ask again. She kneels, and sets the trembling foot flat on the floor herself. "There. Now you stay as I've left you."` },
          ] },
        after: { text: `An hour, by the clock downstairs. Anouk takes her out of the pose in the order she put it together, a limb at a time, her hands slow on each one, until Adèle is standing in the middle of the room in her chemise with her arms hanging, blinking, as if she's just been woken. She's warm all over and a little unsteady, and her skin still looks touched.

She looks down at her feet. They're aching; they always ache.`,
          choices: [
            { label: `Set a basin of warm water by the fire and let her tend her own feet in it, while you sit by and sew`, care: true, text: `Anouk fills the basin from the kettle, salts it, and sets it by the chaise with a towel and a roll of fresh lint.

"Sit," she says. "Feet in. Take as long as you like."

Adèle unwinds the bandages from her toes herself, wincing, and puts her feet in the water, and lets out a sound she'd never make in front of the other girls. Anouk doesn't watch. She sews. She passes the scissors when asked, and the lint, and nothing else.

"Nobody's ever told me to sit down," says Adèle after a long time, "while my feet were in the water. My mother always made me do my stretches at the same time."` },
            { label: `Rub her neck and shoulders, where all that holding must have gone`, text: `Anouk stands behind her and works the knots out of her shoulders, firmly, kindly. Adèle bears it politely, and holds very still, and thanks her. It's what the masseuse at the Opéra does before a performance: one more person working on her body to make it ready. It isn't rest.` },
            { label: `Dress her quickly and send her home to bed; she's dancing in the morning`, text: `Chemise, stays, petticoats, bodice, boots, all quick and correct. Adèle's home by eleven, as she should be. Her feet ache all the way down the hill.` },
          ] } },

      // 3 ---------------------------------------------------------------
      { title: `The pin fitting`,
        arrive: `Monday. Adèle comes up the stair with news she doesn't want: the costume for the solo will be fitted at the Opéra on Wednesday. The costumier's girls talk across her as if she were a form. One of them stuck her last season and didn't say sorry.

"I want to be fitted," she says. "Here. Properly. So I know what it's meant to feel like."`,
        read1: { text: `A length of unbleached toile over the screen, the velvet case open on the table. Adèle in her chemise and one petticoat, on the square of carpet in the lamplight.

"I'm going to fit you," says Anouk. "Arms a little out from your sides. Stand as you'd stand. How you stand is how it'll fit. Yes?"

"Yes, Mistress."

Anouk lays the toile over her shoulders, cool and stiff against her bare arms, and sets the first pin at the shoulder seam, her knuckles brushing the warm skin at the side of Adèle's neck. Adèle draws in her breath, and holds it, and her waist goes in an inch. It's how she stood for Lefort's bodice, the one built for a woman who doesn't breathe.`,
          choices: [
            { label: `Before the second pin, a hand flat on her ribs: "Breathe out. I'm fitting the woman who breathes."`, need: 'pins', read: 'good', text: `Anouk doesn't set the second pin. She lays her hand flat on Adèle's ribs, over the toile.

"Breathe out," she says. "All the way. Into my hand. I'm fitting the woman who breathes, not the one who's holding it in."

Adèle lets the breath go, slowly, and her ribs open under Anouk's palm, and her whole body leans a fraction into the hand. Then Anouk pins to that: pin by pin, down the side seam, close but never tight, each pearl head a finger apart. Each pin means her fingers under the cloth, against the thin chemise, the cool steel sliding past a hair's breadth from skin. Adèle stands for every one with her lips parted. By the sixth she's stopped counting them and started waiting for them.

At the tenth pin she slips two fingers under the cloth, against her side, and leaves them there. "How do you find the fit?"

"I can breathe in it," says Adèle, wondering, and her breath proves it, quick and deep against Anouk's fingers. "I can breathe."`,
              alt: { label: `Before you mark it, a hand flat on her ribs: "Breathe out. I'm fitting the woman who breathes."`, text: `Anouk doesn't take up the chalk. She lays her hand flat on Adèle's ribs, over the toile.

"Breathe out," she says. "All the way. Into my hand. I'm fitting the woman who breathes, not the one who's holding it in."

Adèle lets the breath go, slowly, and her ribs open under Anouk's palm, and her whole body leans a fraction into the hand. Then Anouk fits to that, with tailor's chalk and the flat of her hand, smoothing the toile to her and marking every seam where it falls: down her side, in at the waist, over the swell of her hip, slow, as if she had all night. Adèle stands for it with her eyes closed and colour climbing her throat.

She slips two fingers under the cloth, against her side, and leaves them there. "How do you find the fit?"

"I can breathe in it," says Adèle, wondering, and her breath proves it, quick and deep against Anouk's fingers. "I can breathe."` } },
            { label: `Fit her as she's standing; let her feel for herself what holding her breath does`, text: `Anouk fits her as she stands, close to the held-in waist.

It takes ten minutes for Adèle to understand what she's doing to herself. Then she has to breathe, and the toile bites.

"Enough," she says. "It's too tight. I did that, didn't I. I always do that."

Anouk loosens it at once, all down the side. "You did. And now we'll do it again with you breathing. Out. All the way."` },
            { label: `Talk to her while you work, about Wednesday, to take her mind off it`, text: `"Tell me about the costume. What colour? Who designed it?"

Every question about Wednesday sends Adèle's breath higher. By the fourth she's hardly breathing at all.

"Enough," she says. "Please. Don't talk about Wednesday. I came here so it wouldn't be Wednesday."

Anouk stops at once. "Then it isn't. It's Monday, and you're in my room, and there's only this. Breathe out."` },
          ] },
        read2: { text: `Forty pins. The toile follows her now like water poured over her, close at the back, easy at the ribs, and under it she's warm and flushed and quite still, held in the shape of Anouk's hands. Every breath presses her against forty small points of steel and lets her go again. Anouk slips two fingers between cloth and chemise at the side.

"How do you find the fit?"

"Perfect, Mistress," Adèle says at once.

But there's a pin under her left arm that's caught wrong. Anouk can see the point of it pressing her skin. Adèle hasn't flinched. Dancers don't.`,
          choices: [
            { label: `Find the pin, take it out, set it again, then ask once more: "How do you find the fit?"`, read: 'good', text: `Anouk finds it without a word, draws it out, and sets it again, an inch further from the skin.

"You said perfect," she says. "Your arm said otherwise. In this room I believe the arm." She slips her two fingers under the cloth again. "Now. How do you find the fit?"

Adèle has to think about it. Nobody has ever asked her twice. "Tight under the left arm," she says slowly. "A little. And easy at the back." A pause, and her voice drops. "And your hand's there. I can feel it everywhere the pins are."

"Good," says Anouk. "That's the truth." And she doesn't take the hand away. She moves it, slow, the width of one pin, down towards Adèle's waist, and stops. Adèle makes a sound she has never made in a fitting room.

"Still," says Anouk, against her ear. "You're pinned. If you move, they'll catch."

So Adèle stands in forty pins and Anouk's one hand, trembling all down her length and not daring to sway, aching, kept there, until her breath is nothing but small broken sounds. Then Anouk takes the hand away, and Adèle sobs once, from wanting, and says, "Safe. It feels safe."` },
            { label: `Take her at her word and kneel to pin the hem`, text: `Anouk takes her at her word, and kneels, and begins the hem.

Halfway round, very quietly: "Enough. I'm sorry. Wait. There's a pin. Under my arm."

Anouk is on her feet at once. She finds it, and draws it out, and sets it right, and is ashamed she missed what was in front of her. "Next time you tell me the moment it pricks," she says. "That isn't complaining. That's the fitting."` },
            { label: `Since it's perfect, tell her she'll stand in it an hour, quite still, as she will on Wednesday`, read: 'stop', text: `"Then you'll stand in it for an hour, quite still. As you will on Wednesday."

Adèle's face goes white. The pin under her arm, the hour, the costumier's girls talking over her head: it's all there at once.

"Stop," she says. "Stop. I can't. There's a pin."

Anouk stops at once. Without a word she draws the pin out, and then the others, one by one, quickly and carefully, until the toile falls away. "There," she says, steady. "Nothing's holding you. Nothing at all."` },
          ] },
        after: { text: `The pins come out one by one, into the velvet case, and the toile comes off in pieces and goes over the screen. Adèle stands in her chemise with faint pink lines on her skin where the seams were, as if she'd been drawn on, and a flush under them that hasn't gone down. Her chemise clings damp at the small of her back.

She's shivering a little, now it's over, and still half on the edge of something, and doesn't know which of those the shiver is.`,
          choices: [
            { label: `Wrap her in the eiderdown on the chaise, with bread, cheese and orange peel, and let her sit any way she likes`, care: true, text: `Anouk takes the eiderdown off the bed and wraps her in it, all of her, the way you'd wrap a parcel for the post, and puts her on the chaise with a plate in her lap: bread, a corner of cheese, sugared orange peel.

"Sit any way you like," she says. "Badly, if possible."

Adèle ends up sideways, her legs over the arm of the chaise, the eiderdown up to her ears, eating orange peel with her fingers. She looks about twelve.

"On Wednesday," she says, with her mouth full, "I'm going to think about this."` },
            { label: `Look her over carefully for any marks the pins left, and dab each one`, text: `Anouk looks her over by the lamp, the shoulder, the side, the underarm, and dabs a spot of witch hazel on the one place the pin broke the skin. It's right to do. But it's one more inspection, and Adèle stands for it like a girl in a medical, and the shivering gets worse.` },
            { label: `Hang the toile on the form for next week and send her home early to rest`, text: `Anouk hangs the toile on the form to keep the shape, and sends her home before ten, to rest for Wednesday. Adèle goes, obediently. She isn't going to rest. She's going to lie awake rehearsing.` },
          ] } },

      // 4 ---------------------------------------------------------------
      { title: `Looked at`,
        arrive: `Monday. Adèle comes up the stair with her hair already half down and her hands deep in her muff.

"On stage," she says, before her coat is off, "two thousand people look at me, and all I can think of is what they're seeing wrong. My arms. My neck. My feet. My mother in the third row with her opera glass." She swallows. "I want to be looked at. Without doing anything. I don't know if that's a thing a person can want."

"It is," says Anouk.`,
        read1: { text: `The high-backed chair in the middle of the room, the lamp on the table beside it. Adèle in her chemise, barefoot, on the square of carpet in front of it, her hair down her back, nothing under the cotton. The lamp is behind her and she knows exactly what it shows: the long line of her through the cloth, her legs, the dark of her nipples. She doesn't cover herself. She's been told not to.

"I'm going to look at you," says Anouk, sitting. "For a count of three hundred. You won't pose, or point, or smile. You'll stand there and be looked at. Yes?"

"Yes, Mistress."

Within ten counts her feet have slid into fifth. Her chin has lifted. She has found where the light falls, and turned her face into it. She's performing, beautifully, without knowing she's doing it.`,
          choices: [
            { label: `Break off the count and take the performance away: feet parallel, hands loose, chin down. Then start again from one`, read: 'good', text: `"Wait," says Anouk, mildly, and gets up. She sets Adèle's feet side by side, parallel, plain as a schoolgirl's. Loosens her hands. Lowers her chin with one finger, out of the light.

"Not for an audience," she says, sitting again. "For me. I'm the only one here, and I've seen you dance. I don't need you to. One."

Twice more the feet creep into position, and twice more Anouk stops, and sets them back, kneeling, her hands warm round each bare ankle, and begins again at one, without a trace of impatience. The third time, they stay.

Adèle stands there, plain, ordinary, and looked at. Anouk's eyes go over her slowly, throat, shoulders, the shape of her under the chemise, her hips, her bare feet, and back up, and Adèle can feel the look land everywhere it goes, like a hand that doesn't touch. Her face is scarlet. So is her throat, and the skin under the lace, and her breath has gone short and shallow, and her nipples stand hard against the cotton where Anouk can plainly see them, and she can do nothing about any of it but stand.` },
            { label: `Let her pose if it helps her, and look at her anyway`, text: `Anouk lets it be. Adèle holds a lovely pose for three hundred counts, the light in her face, and it's like watching her through the gallery rail.

"Enough," she says at the end, dropping her arms. "I'm sorry. That was only the stage again. You weren't looking at me. You were looking at the pose."

Anouk nods. "Then we'll do it again without one. Feet parallel. Chin down. From one."` },
            { label: `Bring the lamp close to her face, so you can see her properly`, read: 'stop', text: `Anouk lifts the lamp from the table and holds it up, close to her face, to see her properly.

Adèle's eyes go wide and blind, the way they do in the footlights: a wall of light, and nothing behind it but the dark and the people in it.

"Stop," she says. "Stop. Please. Put it down."

Anouk sets the lamp down at once, back on the table, turned low. "Down," she says, steady. "It's down. It's only me here. Nobody behind it."` },
          ] },
        read2: { text: `One hundred and forty. Feet parallel, hands open at her sides. Anouk hasn't spoken. She's only looking, steadily, the way she'd look at a length of silk to see how it hangs.

Adèle's face is burning. Her eyes are wet. She's trembling in long slow waves from her shoulders to her bare feet, and her thighs are pressed together under the chemise, and her hands are open at her sides because that's where they were put, though every line of her wants to curl round herself and hide. "Please," she whispers. "Say something. Tell me what's wrong with it."`,
          choices: [
            { label: `Keep looking, and keep counting aloud: "Nothing's wrong. I'm still looking. One hundred and forty-one."`, read: 'good', text: `"Nothing's wrong," says Anouk. "I'm still looking. One hundred and forty-one."

She doesn't look away. She doesn't soften it. She goes on counting, low and level, so that Adèle can hear she's still there and still hasn't found a fault, at one hundred and fifty, at two hundred.

Somewhere past two hundred Adèle begins to cry, quietly, without moving her hands to wipe her face, because she hasn't been told she may. Anouk lets her. She looks at her crying, too.

At two hundred and fifty Anouk gets up, still counting, and stands close in front of her, near enough to feel and not touching. "Hands where they are."

At two hundred and seventy she lays her palm flat over the chemise, low on Adèle's belly, and holds it there, warm and still, and keeps counting, and keeps looking. Adèle's breath breaks. She sways into the hand, and can see herself being watched, and can't look away, and that is what undoes her. At two hundred and ninety Anouk presses, and says, very low, "Let me see it." Adèle comes apart where she stands, open-handed, shaking, crying out with her face in full view, and Anouk holds her up by that one hand and doesn't look away from any of it.

"Three hundred." Adèle is still standing, just, plain and wet-faced and entirely seen, and something in her shoulders has let go that Anouk didn't know was holding.` },
            { label: `Give her one small correction, since she asks for one`, text: `"Your left shoulder is a little high."

Adèle drops it at once, and breathes out, relieved: here at last is what she knows. Then her face changes.

"Enough," she says. "No. I'm sorry. That's what I always get. I thought, here, there wouldn't be anything."

"There isn't," says Anouk. "I took it back. The shoulder is perfectly all right. One hundred and forty-one."` },
            { label: `Look away to spare her, and finish the count with your eyes on the fire`, text: `Anouk turns her eyes to the fire and counts on.

Adèle stands it for a minute, alone in the middle of the room. Then: "Enough," she whispers. "Please. If you're not going to look at me, I can't do it. It's worse."

Anouk looks back at once, straight at her, and keeps looking. "I'm here. I won't look away again. One hundred and sixty."` },
          ] },
        after: { text: `"Three hundred." Adèle sinks down onto the carpet where she stands, as if someone has cut her strings, and sits there with her face in her hands, her chemise twisted round her damp legs, aftershocks still going through her now and then like hiccups. Her shoulders are flushed rose all the way to the straps.

Being looked at was the hard part. Now she doesn't know where to put herself.`,
          choices: [
            { label: `A blanket and a cushion, then turn your chair to the fire and sew with your back to her, for as long as she likes`, care: true, text: `Anouk drops a blanket over her and a cushion beside her, and then she turns the high-backed chair round to face the fire, and sits with her back to the room, and takes up her sewing.

"Nobody's looking now," she says, over her shoulder. "Not even me. Stay as long as you like."

Behind her she hears Adèle lie down, and pull the blanket over her head, and laugh once, shakily, into the cushion. Then nothing, for nearly half an hour: a girl lying in a heap on the floor, unwatched, without any shape to hold at all.

"Thank you," she says at last, muffled. "I didn't know I needed that half too."` },
            { label: `Tell her how lovely she looked, so she knows it was worth it`, text: `"You were lovely," says Anouk. "Every minute."

Adèle tries to smile, and can't quite. It's meant kindly. But it's a review, and she has had a great many reviews, and she flinches from it as from a draught.` },
            { label: `Hold up the glass so she can see herself as you saw her`, text: `Anouk brings the hand glass. Adèle looks into it for a second, and looks away: a dancer sees only faults in a glass. She thanks Anouk, politely, and sits up straight, and starts to pin up her hair.` },
          ] } },

      // 5 ---------------------------------------------------------------
      { title: `The line`,
        arrive: `Monday. Adèle comes up the stair having eaten, because Anouk asked her to, and says so at once, proudly, like a girl showing her homework. She isn't shaking at the bottom of the stair. She starts to shake at the top.

"Fifth," she says in the doorway. "The arms. That's where it lives. Twelve years of holding them up over my head and smiling." She swallows. "Can you take that? Is that a thing you can take?"`,
        read1: { text: `Chemise, one petticoat, bare feet. Anouk stands her in the middle of the room under the beam, and before she's asked, Adèle's arms are already rising into fifth: the oval over her head, the fingers not quite meeting.

She's holding them herself. The lifted arms draw the chemise up and tight across her, so the hem rides above her knees and the cotton pulls flat over her breasts and ribs, and the lamplight finds every line of her. Her shoulders creep up toward her ears with the effort, and the shaking goes into her elbows, and a bead of sweat runs down the inside of one bare arm, and her face sets into the smile.`,
          choices: [
            { label: `Cuff her wrists and fasten them high to the hook in the beam, at the height of her fifth: "Let go. Let it hold you."`, need: 'cuffs', read: 'good', text: `"May I?" says Anouk, with the cuffs in her hand. "Yes, Mistress." She buckles them on, broad and soft, and fastens them by their short chain to the iron hook in the beam, at the very height of the girl's own fifth, so that the line is exactly where Adèle would hold it.

Two fingers under each cuff. "How do you find the fit?"

"Snug," says Adèle. "Good."

"Now let go," says Anouk. "Don't hold them. Let the leather hold them."

It takes a long time. Adèle tests it first, a small pull, and the chain answers from the beam with a soft chink, and the leather takes her, and a shiver goes down her from her wrists to her heels. Then her shoulders drop, an inch, two, and her full weight settles into the cuffs, stretching her long and bare-armed under the beam, her back arching a little with it, and she makes a small sound of pure astonishment that goes on into something lower. She pulls again, just to feel it hold.

"It's got me," she whispers. "I can't get down."

"No," says Anouk. "You can't."`,
              alt: { label: `Stand behind her and take both her wrists in one hand, high, at the height of her fifth: "Give me the weight."`, text: `Anouk steps in behind her, and takes both her wrists in one hand, and holds them there, high, at the very height of Adèle's own fifth, so that the line is exactly where she'd hold it herself.

"How do you find the hold?"

"Firm," says Adèle. "Good."

"Now let go," says Anouk. "Don't hold them up. I've got them. Give me the weight, all of it."

It takes a long time. Adèle tests it first, a small pull, and Anouk's grip doesn't give at all, and a shiver goes down her from her wrists to her heels. Then her shoulders drop, an inch, two, and the weight of her arms comes down into Anouk's grip, stretching her long and bare-armed in front of her, and she makes a small sound of pure astonishment that goes on into something lower.

"You've got me," she whispers. "I can't get down."

"No," says Anouk, at her ear. "You can't."` } },
            { label: `Lower her arms and tell her she needn't hold anything up tonight`, text: `Anouk takes her wrists and brings her arms down. "You needn't hold them up at all tonight."

Adèle stands with her arms at her sides, and they won't stay there; they float, and lift, and fold, and twitch toward first, toward second, with nowhere to go.

"Enough," she says, miserable. "I'm sorry. It's worse. They don't know where to be if nobody's holding the line."

"Then somebody will," says Anouk. "Up. Into fifth. And this time I'll hold it."` },
            { label: `Have her hold fifth herself for a count of sixty first, so the rest after is earned`, read: 'stop', text: `"Hold it yourself first," says Anouk. "Sixty. Then I'll take it."

Adèle's face goes still. It's the rehearsal room again, the long holds, the ballet master's slow count, the promise of rest that always moves further off.

"Stop," she says. "Stop. Please. I've earned it all day."

Anouk stops at once, and takes her wrists, and lowers her arms gently to her sides. "You have," she says, steady. "You don't have to earn anything here. I'm sorry."` },
          ] },
        read2: { text: `The line held for her, high, exactly where she'd hold it: the weight of her arms given over, a little more with every breath. Her head drops forward and her hair falls round her face. Her shoulders hang loose for the first time in twelve years, and the long stretch of her has begun to burn, slow and deep, from her wrists down through her sides, and she's breathing into it with her mouth open, flushed to the waist of her chemise.

Then the tremor comes back. Not nerves: her whole body, knees and all. Her eyes fly open. "I'm falling," she says. "I'm going to fall. I've never stood like this. I don't know how."`,
          choices: [
            { label: `A hand flat between her shoulder blades: "You're not falling. I've got the line. Let your knees go if they want to."`, read: 'good', text: `Anouk lays one hand flat between her shoulder blades, warm and heavy, and keeps the line where it is.

"You're not falling," she says. "I've got the line. It's mine now, not yours. Let your knees go if they want to. Nothing will happen."

Adèle's knees go. Only a little: the soft bend of a girl who has stopped standing to attention. She hangs there, held from above and steadied from behind, and the shaking changes. It stops being fear and goes warm and slow, and her head falls back, and she pulls once against the line, only to feel it hold her.

Anouk lets her palm travel, slowly, from between the shoulder blades round over the damp cotton, to rest low on Adèle's belly, and holds her there, between the line and the hand. "Nothing to hold. Only this."

Adèle strains up into the stretch, arching, and Anouk keeps her there, unhurried, until she's trembling at the very top of it and saying please with no breath behind it. "Now," says Anouk, and presses, and Adèle comes apart hanging from the line, crying out, shuddering from her wrists to her bare heels, all that held strength let go at once. Anouk holds her through every wave of it.

Afterwards she hangs there, loose as wet silk, and starts to laugh and cry at once.

"Oh," she says. "Oh, is this what everybody else feels like?"` },
            { label: `She's frightened: bring her straight down`, text: `Anouk brings her arms down at once, and Adèle stands blinking, steadied, cheated.

"Enough," she says. "No, I mean, I'm sorry, I didn't want to come down. I only didn't know what it was. I think it was letting go."

"Then we'll go back up," says Anouk. "Slowly. And this time I'll tell you that it's letting go before it happens."` },
            { label: `Count for her, as on the first evening, to steady her`, text: `"One," says Anouk. "Two."

It steadies her. It steadies her right back into holding: at the first number her knees lock and her shoulders come up to meet it.

"Enough," says Adèle. "No counting. I don't want to hold anything tonight. Not even a count."

"Then no count," says Anouk, and stops, and lays a hand between her shoulder blades instead. "There's nothing to keep. I've got it."` },
          ] },
        after: { text: `Down from the line at last, a little at a time, her arms brought down by Anouk's hands as if they were somebody else's. Adèle stands in the middle of the floor with them hanging loose at her sides and her hair come down, swaying a little, her chemise clinging damp to her back, flushed from her throat to her bare feet. She's looking at her own wrists in the lamplight, at the faint red bands where the line held her, and touching them as if they were something she'd been given.`,
          choices: [
            { label: `Chafe her wrists and shoulders warm, then let her lie on the rug in any shape she falls into, with the plate`, care: true, text: `Anouk chafes her wrists warm, one and then the other, and then her shoulders, until the blood comes back pink. Then she lets go.

"Lie down," she says. "Any shape. Whichever one you fall into."

Adèle falls into a terrible shape: one arm flung out, one knee up, her head half off the cushion. She doesn't fix it. Anouk puts the plate within reach (bread, cheese, the orange peel) and sits in the chair beside her and doesn't say a word about posture all night.

"I'm going to dance on Wednesday," says Adèle to the ceiling, "and the whole time I'm going to know my arms can be held."` },
            { label: `Ask her to try a few steps now, to see how her arms feel`, text: `Adèle gets up obligingly and tries a port de bras across the rug. Her arms are beautiful. And by the second phrase she's holding them again, and smiling the stage smile, as if the evening had been a rehearsal for something.` },
            { label: `Dress her and send her straight home to bed, so she's rested for Wednesday`, text: `Stays, petticoats, bodice, coat. Anouk sends her off to bed by ten, for Wednesday's sake. It's sensible. Adèle goes down the stair with her shoulders exactly where they were when she came up.` },
          ] } },
    ],
  };

  // ---------------------------------------------------------------- Hortense: play and tease
  A3.PATHS.hortense = {
    stopped: `"Stop," Hortense said, perfectly level, and Anouk stopped, at once. For a moment Hortense sat very straight, as if waiting for a bill to be presented. None is. Nothing is spoiled, and nobody in this room is going to be cross with her.`,
    bye: [
      `At the door Hortense draws on her gloves, finger by finger, and sets her hat at exactly the right angle without a glass. She is flawless again in under a minute; it's a little frightening to watch.

"Mademoiselle," she says, in the voice from her father's dinners. Then, a fraction lower: "Friday."

"Friday," says Anouk.`,
      `At the door Hortense turns back, chin up, very close, and looks at Anouk's mouth with frank interest, as if it were a point of order. Her hands stay politely at her sides. She has been told about hands.

"You'd make me ask," she says. "Three times at least."

"At least." Anouk lifts her chin a quarter of an inch with one finger, and holds it there, a breath apart, while Hortense forgets to breathe. Then she lets go. "Go home. Behave at dinner."

"Never," says Hortense, and goes down the stair laughing.`,
      `"May I?" says Hortense at the door, with enormous dignity, and then spoils it by grinning.

"Hands behind you. Hold your gloves." Hortense grips them behind her back, both hands, like a girl hiding a stolen cake, and Anouk kisses her: unhurried, deliberate, exactly as long as Anouk chooses. Hortense laughs into it once, softly, and stops laughing.

Anouk ends it, and steps back, and sets the girl's hat straight. "There," she says. "Now you've something to keep a straight face about at dinner."`,
    ],
    evenings: [
      // 1 ---------------------------------------------------------------
      { title: `Forfeits`,
        arrive: `Friday. Hortense comes up the side stair in grey kid gloves and a hat with a single, very correct, feather. At the top she pauses, and lets her shoulders drop half an inch, deliberately, the way another woman might kick off her shoes.

"I have never," she says, "played a game I wasn't certain of winning. My father says it's the only way to play. I'm told that tonight this will be held against me."`,
        read1: { text: `The table cleared and the lamp set on it, and the two chairs drawn up close, so close their knees nearly meet beneath it. Anouk explains the game. Hortense will keep a perfectly straight face while Anouk talks. Every smile costs a forfeit, laid on the table: a glove, a hairpin, a shoe. "And after the shoes," says Anouk mildly, "there are other things that come off."

Hortense's colour rises, very slightly, at the top of her collar. "Yes, Mistress," she says, and folds her hands, and puts on the face she wears in the gallery of the Chamber.

Anouk begins, gravely, with the Guadeloupe deputy's cheese. Hortense doesn't smile. She doesn't smile for four whole minutes, not a flicker. She's superb at this. That's the trouble: she's winning, and it's the same face she wears everywhere else.`,
          choices: [
            { label: `Get worse on purpose: deliver the cheese's funeral oration, solemnly, in the voice of a bishop`, read: 'good', text: `Anouk lays down the cheese as a subject and takes it up as a corpse.

"We are gathered," she says, in a voice of profound episcopal sorrow, "to commit to the earth a Brie of the Republic. It served its Department faithfully. It was frequently compared to a monument. It never once complained."

Hortense's mouth goes thin. Her nostrils flare. "Beloved of deputies," Anouk goes on, "mourned by a cheesemonger in the rue de Buci, it leaves a rind." And Hortense makes a noise like a kettle and puts her face in her hands.

"Glove," says Anouk, without smiling. "Slowly. A finger at a time."

Hortense peels it off as she's told, finger by finger, shaking with laughter, and lays it on the table. Her bare hand looks suddenly very naked in the lamplight; she keeps glancing at it, and at Anouk watching it, and going pink. She has never been so pleased to lose anything.` },
            { label: `Tell her kindly that she's allowed to laugh here; she doesn't have to win`, text: `"You're allowed to laugh," says Anouk gently. "You needn't win."

Hortense looks at her with perfect courtesy. It's the look you'd give a hostess who has just explained the fish knife.

"Enough," she says, quite kindly. "If I'm allowed to, it isn't a game. It's charity."

Anouk takes it back at once. "Then you're not allowed. Not under any circumstances. Begin again. The cheese was a Brie."` },
            { label: `Declare she smiled, though she didn't, and take a glove`, text: `"You smiled. Glove."

"I did not," says Hortense, and she didn't, and her face cools by a degree. Being accused of a fault she hasn't committed is not a joke to her; it's a Tuesday.

"Enough," she says. "That isn't fair. And it isn't funny."

Anouk hands the glove back at once. "No. It wasn't either. You win that round. I'll have to do better."` },
          ] },
        read2: { text: `A quarter of an hour later the table is laid with forfeits, side by side, perfectly straight, because Hortense lays them there herself: both gloves, three hairpins, her left shoe.

She's laughing so hard that her hair has come down on one side, and the top hook of her collar has given way, and she's flushed from her throat to her ears, one stockinged foot tucked up under her like a schoolgirl's. And then she catches sight of herself in the dark window, and stops dead, and her hand flies up to the fallen coil to put it right.

The face is coming back. Anouk can watch it happen.`,
          choices: [
            { label: `Forbid it: "Leave it. That's a forfeit too. Your hair belongs to the table."`, read: 'good', text: `"Leave it," says Anouk. "Hand down. That's a forfeit too. The pin in your fingers, on the table, with the others."

Hortense stares at her, with her hand still at her hair. Then, very slowly, she takes the pin out of the coil she was mending, and lays it on the table beside the three others, straight.

The rest of her hair comes down. She looks at herself in the window, a young woman with her hair half down and one shoe off, in a room where nobody can see her, and something goes out of her face that has been there since she was six.

Anouk comes round the table and gathers the loose hair in one hand, all of it, heavy and warm, and lays it forward over Hortense's shoulder. Her knuckles brush the bare nape of her neck on the way. Hortense stops laughing for exactly one breath. Gooseflesh runs down under her collar, and her lips part, and she doesn't move at all.

Then Anouk sits down again, and Hortense laughs, louder than before, and a little shakily.` },
            { label: `Pause the game so she can tidy herself, and then begin again`, text: `"Take a moment," says Anouk. "Put it right. We'll begin again."

Hortense puts it right, perfectly, in under a minute, without a glass. The game resumes. But the face has come back with the hair, and the cheese isn't funny anymore.

"Enough for tonight, I think," she says presently, quite pleasantly, reaching for her gloves.

Anouk pushes the gloves back across the table. "No. My mistake. Take the pins out again. All of them. The game isn't over."` },
            { label: `Tease her: "Careful, Mademoiselle. Somebody might see you."`, read: 'stop', text: `"Careful, Mademoiselle," says Anouk. "Somebody might see you."

It's meant as a joke. It lands like a slap. Somebody always does see her; it's the first thing she knows about every room.

"Stop," says Hortense, very evenly. "Stop. Not that one."

Anouk stops at once, and sits back, and lets her own voice go plain. "Not that one. Nobody sees you here. That was clumsy of me, and I'm sorry."` },
          ] },
        after: { text: `The game is over. Hortense is on the rug in her stockings with her back against the chaise, hair down, collar undone, the flush still standing in her throat, cheeks wet, still hiccuping. Now and then she touches the back of her neck, absently, where Anouk's knuckles went. The forfeits wait on the table, straight as soldiers.

She looks at them, and at the clock, and her hand drifts toward the hairpins.`,
          choices: [
            { label: `Let her stay untidy as long as she likes, with wine and orange peel, and put her own gloves on badly at the end`, care: true, text: `"Leave them," says Anouk, and pours her a glass of wine, and sets the dish of orange peel on the rug beside her. "There's no hurry. Nobody's waiting."

Hortense stays exactly as she is, hair down, one shoe on, for nearly an hour, and talks: about the convent, about a nun who sneezed in threes, about a cousin in Fort-de-France who can whistle through a blade of grass. She laughs out loud. Nobody tells her not to.

At the end she puts her gloves on herself, badly, the left one on the right hand, and laughs again, and then fixes it. Anouk gives her the glass only for the hat. Outside is outside.` },
            { label: `Pin her hair up yourself, quickly and perfectly, so she needn't worry about it`, text: `Anouk pins her hair up for her, quickly and well, a dressmaker's hands. Hortense is flawless again in five minutes, and thanks her very graciously, the way she'd thank a maid. The evening closes over like water.` },
            { label: `Hand back each forfeit in order, and call her a cab`, text: `Hairpins, shoe, gloves, in order, and a cab from the corner. It's correct. Hortense dresses herself back into perfection on the landing, a piece at a time, and goes down the stair as if she'd been out to dine.` },
          ] } },

      // 2 ---------------------------------------------------------------
      { title: `Waiting`,
        arrive: `Friday. Hortense comes up the stair with a book under her arm: <em>Les Trois Mousquetaires</em>, a battered convent copy with the bookplate scratched out.

"I read it under the bedclothes," she says, "nine times. With a candle. Sister Marie-Joseph confiscated it twice." She sets it on the table, very pleased with herself. "You can't possibly make me wait for anything in it. I know how it all ends."`,
        read1: { text: `Anouk in the high-backed chair, the book open on her knee. Hortense on the low stool in front of her, so close that her skirts spill over the toes of Anouk's boots, hands folded in her lap, shoes off, as instructed, her stockinged feet tucked together on the warm boards.

Anouk reads aloud, slowly, in a voice pitched low enough that Hortense has to lean in for it, and stops in the middle of the best sentence on the page, and waits.

The first time, Hortense laughs. The second time she finishes the sentence herself, from memory, word for word, and raises her eyebrows in triumph.`,
          choices: [
            { label: `Close the book on your finger and wait, saying nothing, until she asks nicely for the rest`, read: 'good', text: `Anouk closes the book on her finger, and folds her hands on it, and looks at Hortense with mild interest, and says nothing whatever.

Hortense holds the look for ten seconds. Twenty. At forty she begins to fidget, and at a minute she says, "Oh, very well. I apologise for interrupting."

Anouk waits.

"Please go on," says Hortense, outraged.

"Please go on, Mistress."

"Please go on, Mistress."

Anouk reaches out and lifts her chin with one finger, and studies her face a while, quite unhurried, the parted lips, the pink climbing out of her collar, until Hortense's breath goes short and she forgets entirely what she was outraged about.

Then Anouk lets go, opens the book, turns over eleven pages, and begins in the middle of a completely different chapter. Hortense's howl of protest can probably be heard in the street.` },
            { label: `Read on as though she hadn't spoken; don't give her the satisfaction`, text: `Anouk reads on. Hortense finishes the next sentence too, and the next, a little ahead of her each time, until they're reciting it together like a catechism.

"Enough," says Hortense at last, laughing, but flat underneath. "If I can finish them, you may as well give me the book. You're letting me off."

"Then you're not let off," says Anouk, and closes it. "We'll start again. And you'll wait."` },
            { label: `Tell her coolly that well-brought-up girls don't interrupt`, read: 'stop', text: `"Well-brought-up girls," says Anouk coolly, "don't interrupt."

It's the voice of a nun in a long grey corridor, and Hortense goes perfectly still, hands folded, eyes lowered: the face of a girl at the convent who has heard that sentence a hundred times, always for her.

"Stop," she says quietly. "Stop. Not that voice. I had ten years of it."

Anouk stops at once. "Not that voice," she says, plain and steady. "Never here. I'm sorry."` },
          ] },
        read2: { text: `Twenty minutes in. Anouk has stopped at "and d'Artagnan, drawing his sword, turned to face" and has been sitting there, pleasantly, for a full minute.

Hortense is quivering on her stool. Her colour is high and her lips are parted, and she's breathing as if she'd run up the stair; she has been pressing her knees together for some time without knowing it. "If you don't finish that sentence," she says, "I shall put on my hat and go home."

She makes no move at all toward her hat. She's leaning so far forward she's in danger of falling off the stool.`,
          choices: [
            { label: `"Then go," pleasantly. Turn a page, and wait`, read: 'good', text: `"Then go," says Anouk pleasantly. "Your hat's on the chair." She turns a page, and reads the first half of a sentence on it, and stops.

Hortense doesn't go. She sits there and seethes and laughs, and seethes, and at last says, through her teeth, "Please."

Anouk waits.

"Please, Mistress. I'm begging. Look at me. I'm begging over d'Artagnan."

"That's better," says Anouk. She lays her free hand on the back of Hortense's neck, under the loosening hair, her thumb just behind the ear where the pulse is going like a bird's. Then she turns back the page, and finishes the sentence, word by word, very slowly, with her thumb moving in time.

Hortense lets out a breath as if she'd been under water, and it comes out shaking. She leans into the hand. She shivers, all down her back, and doesn't laugh, and for a long moment it isn't about d'Artagnan at all.

"Next chapter," says Anouk, and takes her hand away, and Hortense makes a small, indignant, wholly undignified sound.` },
            { label: `Finish the sentence; she asked`, text: `Anouk finishes it.

Hortense blinks at her, and deflates, a little, like a soufflé. "Oh," she says. "Enough, then. You weren't supposed to do what I said. Everyone does what I say, if I say it nicely enough. I hoped you wouldn't."

"Noted," says Anouk, and stops in the middle of the next sentence, and doesn't move again for two minutes.` },
            { label: `Hand her the book and make her read aloud, stopping where you say`, text: `Hortense reads beautifully: clear, quick, every voice different, the musketeers swaggering, the Cardinal silky. It's a performance. She could give it at her father's table.

"Enough," she says, after a page, and shuts it. "I'm sorry. That's me entertaining. I do that at dinner four nights a week."

Anouk takes the book back at once. "Then you'll listen. And wait. And not get what you want."` },
          ] },
        after: { text: `The book is shut on its ribbon at a page Hortense will never forgive. She is on the hearthrug with her stockinged feet up on the stool, hair coming down, collar open at the throat because it was too warm, still flushed, one hand pressed to the back of her own neck, and she's still outraged, and still laughing, and trying to decide which.`,
          choices: [
            { label: `Let her complain about you at length, loudly, feet up, with wine, while you agree with nothing`, care: true, text: `"Go on," says Anouk, and pours her a glass of wine. "Say it. All of it."

Hortense says it. She sits up, and puts her feet up again, and gives a long, loud, splendidly unfair speech about tyranny, and Dumas, and women who stop at commas, with gestures. Her voice rises well past what's allowed at any dinner in Paris. Nobody hushes her.

"No," says Anouk, at the end of every point, and sews.

When it's over Hortense lies flat on the rug and laughs at the ceiling until she has hiccups. "Oh," she says. "I've never been allowed to be that rude in my life."` },
            { label: `As a reward, read her the rest of the chapter properly, all the way through`, text: `Anouk reads her the rest of the chapter, all of it, properly, with every sentence finished. Hortense listens with her chin on her knees, and thanks her very nicely. But it was the waiting she came for, and the end of the chapter is only the end of the chapter.` },
            { label: `Gloves, hat, a cab, and the book back in her hand`, text: `Gloves, hat, a cab, the book under her arm. It's tidy. Hortense goes, perfectly composed, with the book held a little too tight, and the laugh still stuck somewhere in her chest with nowhere to go.` },
          ] } },

      // 3 ---------------------------------------------------------------
      { title: `Blindfold`,
        arrive: `Friday. Hortense comes up the stair slowly. Her father gave a dinner last night for twenty-two, and she sat at the foot of his table for four hours being looked at by every one of them.

"Two ministers," she says, taking off her hat, "a bishop, and a man from the Colonial Office who complimented my French. Three times." She sets the hat down very carefully. "Tonight I should like not to see a single face. Not even yours. Especially not yours; you'd make me laugh."`,
        read1: { text: `Hortense on the chaise, sitting up, her hands in her lap. Her dinner-grey silk is over the screen, where Anouk told her to put it, and she's in her chemise and stays and a single petticoat, her arms bare to the shoulder, a little cold, a little shy of it. Anouk with the violet ribbon over her fingers.

"I'm going to cover your eyes," she says. "And then you're going to tell me where I am. Yes?"

"Yes, Mistress."

But as the ribbon comes near, her shoulders go rigid. For a woman who's watched in every room in Paris, there's one thing worse than being looked at: not knowing who's looking.`,
          choices: [
            { label: `Tie the ribbon soft, telling her exactly where you are as you do it, and then stop telling her`, need: 'ribbon', read: 'good', text: `"I'm in front of you," says Anouk, and lays the ribbon over her eyes. "Now I'm beside you. Now behind. That's the knot." Two fingers under the silk at her temple. "How do you find the fit?"

"Soft," says Hortense. She can feel Anouk's breath stir the small hairs at her temple. "Dark. You're behind me."

"I was," says Anouk, from across the room.

Hortense's mouth falls open, and her shoulders come down, and she laughs. Once she knows the game is that she won't know, the not knowing isn't frightening anymore. It's maddening. It's wonderful. Gooseflesh lifts all down her bare arms, and she sits with her face turned up toward a room she can't see, listening for the next board, lips parted.`,
              alt: { label: `Have her shut her eyes and cover them with her own hands, telling her where you are, then stop telling her`, text: `"Shut your eyes," says Anouk. "Hands over them. If you peek, it's a forfeit. I'm in front of you. Now beside you. Now behind."

"You're behind me," says Hortense, palms pressed to her eyes. She can feel the warmth of Anouk at her back, or thinks she can.

"I was," says Anouk, from across the room.

Hortense's mouth falls open, and her shoulders come down, and she laughs. Once she knows the game is that she won't know, the not knowing isn't frightening anymore. It's maddening. It's wonderful. Gooseflesh lifts all down her bare arms, and she sits with her face turned up toward a room she can't see, listening for the next board, lips parted.` } },
            { label: `Cover her eyes, then say nothing at all, and let the dark do its work`, text: `Anouk covers her eyes, and steps away, and says nothing.

The silence goes on. Hortense sits stiller and stiller, listening for footsteps, for breath, for the creak of a board, the way she listens in a drawing room for what's said behind her.

"Enough," she says at last, sharply. "Say something. I don't like a room I can't hear."

"I'm by the fire," says Anouk at once. "I won't go quiet again. Now: where am I?"` },
            { label: `Cover her eyes, then check with her every minute that she's all right`, text: `Anouk covers her eyes, and then asks: "Are you all right?" And a minute later: "Still all right?" And again.

"Enough asking," says Hortense, laughing, but with an edge. "I'm all right. I said yes. You sound like my father's secretary. Play."

"Then I'll play," says Anouk, and doesn't ask again. "Where am I?"` },
          ] },
        read2: { text: `The game. "Where am I?" Hortense points. Wrong. The coal scuttle. Wrong again: the window, the bed, the armoire, the coal scuttle a second time, to her fury. Anouk moves round the room like a cat on the boards.

Hortense is laughing so hard she can barely point. One strap of her chemise has slid down her arm, her stays creak with every gasp, and she's pink to the edge of the lace. And then, with a little cry of triumph, she reaches out into the air toward Anouk's voice, both hands, to catch her.`,
          choices: [
            { label: `Step back out of reach, take her wrist, and set her hand back in her lap: "Hands point. They don't catch."`, read: 'good', text: `Anouk steps back, out of reach, and takes Hortense's wrist, lightly, and lays her hand back in her lap.

"Hands point," she says. "They don't catch. Catching is a forfeit. Guess again."

"That's not in the rules!"

"It is now. I make the rules. And the forfeit is this." Anouk finds the place just under her ribs, over the cotton, and tickles, mercilessly. Hortense shrieks and folds up and kicks, and keeps her hands exactly where she was told to keep them through all of it, which makes it worse.

"Where am I?" Wrong. The forfeit again. Wrong eleven times more, and by the end she's lying on her back on the chaise, helpless, breathless, laughing at the ceiling she can't see.

"New rule," says Anouk, low and close in front of her, so she can hear exactly where the voice is. "I'll keep talking. But you'll tell me where I am." A fingertip at the inside of her wrist. "Wrist," gasps Hortense, laughing. The hollow of her throat. "Throat." Along the bare top of her shoulder, where the strap has gone. "Shoulder." The laughing thins out. The lace at her breast, lightly, through the cotton, and her breath stops altogether. "There," she whispers.

It isn't funny now. Anouk's hand goes slowly down over the chemise, over the stays, and under the hem of the petticoat to the stockinged knee, and up. Hortense's hands clench, and stay put. "Please," she says, very small, and then not small at all: "Please, oh, please, I'll guess properly, I'll—"

"Hush. You needn't guess. You know where I am."

She does. Anouk keeps her there, slow, unhurried, while the girl arches up off the chaise and trembles and begs in three languages, and then gives her all of it. Hortense comes undone with a cry she has never let out in any room in Paris, and Anouk holds her through it, one hand flat on her racing heart, until the shaking eases. Then, with her eyes still shut tight in the dark, Hortense begins helplessly to laugh.` },
            { label: `Let her win one, so she doesn't lose heart`, text: `Anouk lets a board creak under her foot, on purpose, by the fire. Hortense points straight at her.

"Enough," she says, and her laugh goes thin. "You let me. I could hear you let me. I'm let win at everything. I didn't come here to be let."

"Then you won't be," says Anouk, already somewhere else. "Where am I?"` },
            { label: `Come up close behind her without a sound, and whisper in her ear`, read: 'stop', text: `Anouk moves in close behind her, silent, and says in her ear, very low, "Here."

Hortense starts violently. For one moment she isn't in the game at all: she's in a corridor, or a drawing room, with someone standing too close behind her whom she didn't hear come in.

"Stop," she says, sharp and white. "Stop."

Anouk steps away at once, across the room, and speaks plainly from there. "I'm by the fire. Far off. You can take it off whenever you like."` },
          ] },
        after: { text: `The ribbon off at last, or her hands down. Hortense blinks in the lamplight with her eyes watering, her hair disarranged, her chemise rumpled and still sliding off one shoulder, a flush gone all the way down under the lace. She is still breathing as if she'd run. She looks around the room at the coal scuttle as if it had personally betrayed her.`,
          choices: [
            { label: `Let her lie with her eyes shut and laugh, while you list every wrong guess back to her`, care: true, text: `"Lie back," says Anouk. "Eyes shut, if you like. Nobody's here but me."

Hortense lies back on the chaise with her eyes shut and her hands over her face, and Anouk, sewing, reads her the list: "The coal scuttle. The window. The armoire. The coal scuttle. The bed. The coal scuttle."

"Three times," says Hortense, appalled, into her hands.

"Three times. You also pointed at the ceiling once."

Hortense laughs until she cries, and lies there afterwards like a girl in a hayfield, not caring where her arms are, with her stockinged feet crossed on the bolster.` },
            { label: `Tell her she played beautifully, and was a very good sport`, text: `"You were a very good sport," says Anouk. "You played beautifully."

Hortense sits up and straightens her skirt and says, "Thank you, Mademoiselle," and it's the voice she uses to ministers' wives. A very good sport is what she is at every dinner in Paris.` },
            { label: `Do up her hair again, carefully, and send her home before it's late`, text: `Anouk puts her hair right, carefully, and sends her home by eleven. Hortense thanks her, and goes, and is quiet in the cab, still rubbing at one eye where the dark was.` },
          ] } },

      // 4 ---------------------------------------------------------------
      { title: `The argument`,
        arrive: `Friday. Hortense comes up the stair at a run, which she has never done before, and arrives breathless at the top with her hat crooked.

"I have a proposition," she says, "and I intend to win it. I rehearsed it in the cab. The proposition is this: that punctuality is the highest of the civic virtues." She takes off her gloves with a flourish. "I'm never late. I've never once been late. I'm going to destroy you."`,
        read1: { text: `Hortense in the chair, Anouk opposite. She has taken off her jacket for the purpose and turned back her cuffs to the elbow like a laundress, and her bare forearms are already pink with excitement. Before the argument has even begun, Hortense's hands are already up: sketching the shape of her opening, pointing, slicing the air into paragraphs. She argues the way her father speaks in the Chamber, with her whole arm.

She sees Anouk watching them, and laughs, and keeps on doing it.`,
          choices: [
            { label: `Cuff her wrists together, resting in her lap: "Your hands are excused from the debate."`, need: 'cuffs', read: 'good', text: `"May I?" says Anouk, with the cuffs in her hand.

Hortense looks at them, and at her own hands, and goes slowly pink, to the ears and down under her collar. "Yes, Mistress."

The cuffs go on, broad and soft against the bare insides of her wrists, and are fastened to each other, so that her hands lie together in her lap like a pair of gloves. Two fingers under each, slow, where the skin is thinnest. "How do you find the fit?"

"Unjust," says Hortense, rather breathless. "Snug. Unjust."

"Your hands are excused from the debate," says Anouk. "You may begin."

Hortense begins, and her shoulders jerk with every point she can't make with her arms, and every time the cuffs catch her up short she feels it, and her breath stumbles between clauses. She starts to laugh before the end of her first sentence, and goes on flushing all through it.`,
              alt: { label: `Have her fold her hands in her lap on her gloves: "Let go of them and you forfeit the point."`, text: `"Hands in your lap," says Anouk. "Fold them on your gloves. If you let go of the gloves, you forfeit the point you're making."

Hortense looks at her own hands, and goes slowly pink, to the ears and down under her collar. "Yes, Mistress."

She folds them. They stay there, together, like a pair of gloves themselves, her knuckles whitening on the kid. "Unjust," she says, rather breathless. "Perfectly unjust."

"You may begin."

Hortense begins, and her shoulders jerk with every point she can't make with her arms, and every time her hands try to rise she has to hold them down herself, and her breath stumbles between clauses. She starts to laugh before the end of her first sentence, and goes on flushing all through it.` } },
            { label: `Let her keep her hands; it's only fair to let her argue her own way`, text: `Anouk lets her argue her own way. Hortense is formidable: quick, crushing, exact, every point landed with a gesture like a gavel. She wins in four minutes.

"Enough," she says, sitting back, disappointed. "I won. That's no fun at all. I win everywhere."

"Then you won't win here," says Anouk. "Hands in your lap. We'll begin again, and you'll do it without them."` },
            { label: `Each time her hands rise, hold them down yourself`, text: `Each time her hands come up, Anouk puts them back in her lap, firmly, and each time they come up again. It turns into a wrestling match over the debate, and the debate gets lost.

"Enough," says Hortense, laughing but exasperated. "I can't think with you chasing my hands about. Give them somewhere to be."

"Very well," says Anouk. "In your lap. Folded. They stay there or you lose the point."` },
          ] },
        read2: { text: `Half an hour in. Anouk has taken the outrageous side, that punctuality is a vice and an insult to one's hostess, and defended it with total gravity. Hortense, hands still in her lap, has been rocking forward in her chair, furious and delighted. Two buttons at her throat have come undone in the heat of it, her hair is slipping its pins, and her wrists are pink where she has been pulling.

And now she has her. Hortense sees it: one clean point, unanswerable, and Anouk's whole position falls. Her eyes go bright with it. Her breast lifts under the thin lawn. She draws breath to make it.`,
          choices: [
            { label: `Disallow it before she can make it: "Point refused. You were smiling."`, read: 'good', text: `"Point refused," says Anouk, before she's said a word of it. "You were smiling."

Hortense's mouth falls open. "I hadn't even made it!"

"You were going to make it smiling. The Chair can tell. Refused."

"That," says Hortense, "is the most corrupt ruling I have ever heard, and I have sat through a budget debate." And she laughs, helplessly, with her hands trapped in her lap, rocking, until she nearly falls off the chair.

Anouk rises, and comes round in front of her, and tips her chin up with one finger. "The Chair," she says, "will now examine the evidence." And she traces, with one fingertip, the flush where the open buttons are: down the side of Hortense's throat, along her collarbone, to the edge of the lawn, and no further.

Hortense stops laughing. Her mouth opens. Her hands strain in her lap, and her whole body leans after that fingertip when it lifts away. "Oh," she says. "Oh, that's not fair either."

"Overruled," says Anouk, sitting down again. "Next point."

She has lost an argument. She has lost it outrageously, in a way nobody in the Chamber would dare. It's the best thing that has happened to her all year.` },
            { label: `Concede the point gracefully; she earned it`, text: `"A fair point," says Anouk. "I concede it."

Hortense sits back, victorious, and her face falls a little. "Oh," she says. "Enough, then. You weren't supposed to let me win. I could have won at home."

"Noted," says Anouk. "Next point. And you'll lose this one, I warn you."` },
            { label: `Win it properly: answer her with a real point from the Chamber, one she can't answer`, read: 'stop', text: `Anouk answers her with a real point: something from the newspapers, about the colonies and their deputies and who gets listened to in the Chamber.

The room changes. Paris walks in through the shut door. Hortense goes still, and her hands lie very quiet in her lap.

"Stop," she says. "Stop. That's outside. That isn't allowed in here."

Anouk stops at once. "You're right," she says, steady. "That door's shut. I opened it, and I shouldn't have. It's shut again."` },
          ] },
        after: { text: `Her hands free again, the cuffs back in the armoire or the gloves set aside. Hortense sits flushed and hoarse with arguing and laughing, collar open, the pink still standing along her collarbone, her wrists aching pleasantly from all that holding still, and her hands keep twitching in her lap, full of every gesture she wasn't allowed.`,
          choices: [
            { label: `Let her make every gesture she was denied, all at once, wildly, while you say only "No"`, care: true, text: `"Go on," says Anouk. "All of them. Now."

Hortense stands up and gives her entire argument again in dumb show, with her arms: the opening, the rebuttal, the unanswerable point, a gesture of utter contempt for the Chair. She points, slices, flings, appeals to an invisible gallery. Her hair comes down. She knocks a cushion off the chaise.

"No," says Anouk, sewing, at the end of every gesture.

At the last one Hortense collapses on the chaise in a heap, arms flung out, and laughs until she can hardly breathe. Afterwards she pulls on her gloves, both crooked, and leaves them that way all the way to the door.` },
            { label: `Tell her she argued brilliantly and would make a fine deputy herself`, text: `"You'd make a better deputy than your father," says Anouk, and means it.

Hortense smiles and thanks her, graciously, the way she thanks the men at dinner who say the same thing with less meaning. It's a compliment for the drawing room. It belongs to the drawing room.` },
            { label: `Rub her wrists briskly, help her into her gloves, and see her to a cab`, text: `Anouk rubs the stiffness out of her wrists, quick and practical, and buttons her gloves for her, and walks her down to a cab. It's all correct. Hortense sits in the cab with her hands folded perfectly in her lap, as they were all evening.` },
          ] } },

      // 5 ---------------------------------------------------------------
      { title: `Ask three times`, noBye: true,   // the kiss is the evening; no second one at the door
        arrive: `Friday. Hortense comes up the stair unusually quiet, and stands on the landing taking off her gloves much more slowly than they need.

"I've decided to be good tonight," she says. "Entirely. No arguments. No interrupting. You'll be bored to tears." She lays the gloves on the table, side by side, and doesn't look up. "I have a question to ask you later. I've been practising it."`,
        read1: { text: `An hour of being good, and she is: shoes and stockings off, her bodice unhooked and laid over the screen because Anouk said so, on the stool by the fire in her chemise and petticoat, while Anouk sews. The firelight lies along her bare arms and shows through the cotton. She doesn't interrupt once. She doesn't fidget. It's unbearable to watch.

Then, with tremendous dignity, hands folded: "Mistress. May I kiss you?"

It's the first time she's asked it in so many words. She looks as if she has walked out onto a stage.`,
          choices: [
            { label: `"Ask again." And go back to your sewing as if nothing had been said`, read: 'good', text: `"Ask again," says Anouk, and bites off a thread, and goes back to the seam.

Hortense stares at her. Then she understands, and the dignity cracks right across, and she laughs.

"Oh, you are wicked," she says. Then she gets off the stool and kneels on the hearthrug, hand on her heart, like a tenor at the Opéra-Comique: "Mistress. Light of the Rue des Trois-Frères. May I—" and can't finish it for laughing. Her chemise has slid off one shoulder in the flourish. She doesn't notice. Anouk does, and lets her see it noticed, one long unhurried look, and Hortense goes scarlet from the hairline down.

"That wasn't asking," says Anouk, sewing. "That was singing. Again."

The third time she tries it in convent Latin, and gets the verb wrong, and that's not asking either.` },
            { label: `"Yes," at once. She's asked so nicely`, text: `"Yes," says Anouk.

Hortense blinks. "Oh," she says. "Enough, wait. That's all? I had a speech. I had a whole speech prepared."

"Then I've changed my mind," says Anouk, and goes back to her seam. "Make the speech. Ask again."

Hortense's face lights up with outrage. That's better.` },
            { label: `Ask her why she wants to; make her explain it first`, text: `"Why?"

Hortense opens her mouth to explain, and finds she's giving evidence, as if to a committee.

"Enough," she says, and her hands tighten in her lap. "If I have to explain it, I'd rather not have it. I explain everything, everywhere."

"Then don't explain," says Anouk at once. "Just ask again. Better than that."` },
          ] },
        read2: { text: `Midnight. She's asked in every way she can think of: with a speech, on her knees, in bad Latin, in the voice of the Guadeloupe deputy, and laughed so hard at each that it didn't count.

Now she isn't laughing. She's on the stool in front of Anouk's chair, her hair half down her back, the chemise still off her shoulder, trembling a little though the fire is hot on her skin. She lifts her face and says, low, plain, with nothing held back:

"Please. Mistress. May I."`,
          choices: [
            { label: `Cuff her hands behind her and check the fit; then kiss her when you choose, and end it, composed`, need: 'cuffs', read: 'good', text: `"Hands behind you," says Anouk, and buckles the cuffs on, and fastens them. Two fingers under each. "How do you find the fit?"

"Perfect," says Hortense, and for once it's the truth.

Anouk makes her wait. A long breath. Another. Then she bends, and kisses her: slowly, deliberately, exactly as long as Anouk chooses. Hortense makes a small sound and holds absolutely still, her hands locked behind her.

Anouk doesn't stop there. She keeps the kiss, and lays one hand at the girl's bare throat, and lets it travel, unhurried, down over the cotton, over the fast rise and fall of her, and lower, and stays. Hortense gasps against her mouth. The cuffs jerk taut behind her; her back arches; her bare toes curl on the hearthrug.

"Please," she breathes, and it isn't a joke, and it isn't a speech, and Anouk doesn't make her ask again. This one she simply gives. She holds her at the edge only as long as it takes Hortense to stop thinking altogether, and then takes her over it, and Hortense comes apart on the stool in the firelight with a long, broken cry into Anouk's mouth, shaking, straining, her hands still locked obediently behind her.

Anouk ends it, and straightens, and sits back in her chair, composed.

"Asked properly," she says. "Three times, at least."

Hortense opens her eyes, dazed, flushed to the collarbone, and starts to laugh, very softly, and can't stop.`,
              alt: { label: `"Hands behind you. Hold your elbows." Then kiss her when you choose, and end it, composed`, text: `"Hands behind you," says Anouk. "Hold your elbows. Don't let go."

Hortense does it at once, gripping her own elbows behind her back.

Anouk makes her wait. A long breath. Another. Then she bends, and kisses her: slowly, deliberately, exactly as long as Anouk chooses. Hortense makes a small sound and holds absolutely still, her hands clamped behind her.

Anouk doesn't stop there. She keeps the kiss, and lays one hand at the girl's bare throat, and lets it travel, unhurried, down over the cotton, over the fast rise and fall of her, and lower, and stays. Hortense gasps against her mouth. Her fingers dig into her own elbows; her back arches; her bare toes curl on the hearthrug.

"Please," she breathes, and it isn't a joke, and it isn't a speech, and Anouk doesn't make her ask again. This one she simply gives. She holds her at the edge only as long as it takes Hortense to stop thinking altogether, and then takes her over it, and Hortense comes apart on the stool in the firelight with a long, broken cry into Anouk's mouth, shaking, straining, still gripping her elbows behind her as if her life depended on it.

Anouk ends it, and straightens, and sits back in her chair, composed.

"Asked properly," she says. "Three times, at least."

Hortense opens her eyes, dazed, flushed to the collarbone, and starts to laugh, very softly, and can't stop.` } },
            { label: `Make her ask once more; she's so close to the perfect asking`, text: `"Once more," says Anouk.

Hortense laughs, but the laugh doesn't reach all the way. "Enough," she says. "Please. Three was the bargain. I've asked a dozen times. I meant that one."

"You did," says Anouk at once. "I heard it. That was the one. Hands behind you." And Hortense puts them there.` },
            { label: `Lean in close, and pull back at the last moment, to tease her one more time`, read: 'stop', text: `Anouk leans in, close, closer, and at the very last moment sits back again with a dry little smile, as she has done all evening.

But it isn't the evening anymore. Hortense's face, open for once, shuts like a fan.

"Stop," she says. "Stop. Not now. I meant that."

Anouk stops at once, and doesn't smile, and doesn't lean in again. "You did," she says, steady and low. "And I made a joke of it. That was wrong. We'll stop here."` },
          ] },
        after: { text: `Later. Hands free, the cuffs away or her elbows let go. Hortense sits on the hearthrug with her back against the leg of Anouk's chair (not touching her; an inch off) with her hair down and her face very warm, the chemise still off one shoulder and the flush not yet gone from her throat. Every so often a last small shiver goes through her, and she smiles at the fire as if it had told her a secret.`,
          choices: [
            { label: `For once, let her have the last word, and concede the whole evening to her`, care: true, text: `"Well?" says Anouk. "You may have the last word. Tonight only."

Hortense considers it with great seriousness. Then she says, to the fire, "I won."

"You did not."

"I asked three times. I asked twelve. I was magnificent. I won."

"Very well," says Anouk. "You won."

Hortense turns and stares at her, and then laughs so hard she has to lie down on the rug, and says "I won" several more times to the ceiling, louder each time, in a voice no dinner in Paris has ever heard. She puts her gloves on lying down, both wrong, and doesn't fix them.` },
            { label: `Explain, gently, that it was a game, and only a kiss, so she doesn't make too much of it`, text: `"It was a game," says Anouk gently. "And a kiss. Don't make more of it than it is."

Hortense nods, at once, gracefully, as if she'd been reminded of a rule of precedence. "Of course," she says. She's very good at being reminded. It's the one thing she was hoping not to need here.` },
            { label: `Talk briskly of next Friday, to bring her gently back down to earth`, text: `"Next Friday," says Anouk, briskly, "you'll lose an argument about Dumas."

"I expect so," says Hortense, and smiles, and gets up to find her hat. She goes back down to earth very quickly. She's always been good at landing.` },
          ] } },
    ],
  };

  // ================================================================ ANOUK: THE PROFILE PAGE
  // Who the player is. It grows: facts, people and the women of the book appear as they're learned or met.
  // need tokens: anything has() understands, plus act:1…act:5 and epi (the epilogue has been reached).
  DC.PROFILE = {
    name: `Anouk Deschamps`,
    roles: [
      { need: [], text: `Seamstress, Dressmaker, Mistress.` },
    ],
    looks: `Dark hair in a working coil by day, a loose braid at night. Iris at the wrists and throat. Hands worn by shears and pins. She wears what she makes.`,
    tired: [`Rested`, `Well enough`, `Tired`, `Exhausted`, `At the end of herself`],
    hunger: [`Fed`, `Could eat`, `Hungry`, `Light-headed`, `Hasn't eaten properly in days`],
    restNote: {   // how she rests, act by act (shown under the tiredness bar)
      1: `To rest: end a day with three hands unused. A Sunday at Camille's clears it all.`,
      2: `To rest: get through a week without sewing late.`,
      3: `To rest: end a week with three evening hands unused.`,
      4: `To rest: end a week with six hands unused. Cancelling a night upstairs gives back three, and the woman will understand.`,
    },
    hungerNote: `She overworks and forgets to eat. When she's hungry she tires faster, and Rosa notices before she does.`,
    facts: [
      { need: [], text: `She grew up in factory poverty. As a small child she worked a treadle beside her mother.` },
      { need: [], text: `Her mother is dead. She was Rosa's friend. "The light was the one thing the foreman couldn't dock from our wages."` },
      { need: [], text: `Her younger sister Camille worked beside her at the drapery factory. Camille is married now, and lives an hour away by train.` },
      { need: [], text: `She wants one thing above all: that no man can ever order her back to the machines.` },
      { need: [], text: `She likes women. Pretending otherwise has never made her more professional.` },
      { need: ['rosa'], text: `Rosa has known her since she was a small girl at the treadle, and watched her grow up "far too pretty for safety."` },
      { need: ['act:2'], text: `She has a shop, and her name is over the door. The lease is hers.` },
      { need: ['act:2'], text: `She teaches through cloth. "The cloth is telling you where to look."` },
      { need: ['act:2'], text: `She quotes bad news like a price: flat, exact, and then on to what can be done.` },
      { need: ['act:3'], text: `She started the violet work at the factory, after hours. It paid her way out, and the first lease.` },
      { need: ['act:3'], text: `Upstairs she touches; she directs. Nobody touches her. Nobody has ever been allowed to.` },
      { need: ['act:3'], text: `She asks permission at every stage, checks the bindings with two fingers, and sets counts.` },
      { need: ['act:3'], text: `She never sleeps in the room upstairs, not with someone in it. She keeps watch.` },
      { need: ['partner'], text: `Rosa is her partner. The sign always said <em>et Cie</em>. Now it means someone.` },
      { need: ['machine'], text: `She owns a sewing machine. She hasn't decided whether it owns her.` },
      { need: ['seen:a4_commissaire'], text: `The commissaire of the quarter keeps a list of every house with late visitors. Hers is on it now.` },
      { need: ['seen:a4_paper'], text: `Her mother's mother came from somewhere east of Strasbourg. She doesn't think about it from one year to the next.` },
      { need: ['seen:a5_camille'], text: `She visits Camille only when Camille's husband is away. Camille never asks her to come when he is home.` },
      { need: ['said'], text: `She is not ashamed of a single franc. She's said it aloud now, and Rosa has written it in the books.` },
      { need: ['epi'], text: `No lover has ever stayed. She has never wanted one to. Not yet.` },
    ],
    people: [
      { id: 'rosa', need: ['rosa'], name: `Rosa Tessier`, lines: [
        { need: ['partner'], text: `Her partner. Keeps the daybook, the ledger, and Anouk fed. Rarely hugs anyone; the factory taught them both that affection delays the hands.` },
        { need: [], text: `Her mother's oldest friend. Blunt, economical, kind, and always carrying bread.` } ] },
      { id: 'camille', need: [], name: `Camille`, lines: [
        { need: ['seen:a5_camille'], text: `Her sister. A solemn little girl and a new baby, a cold kitchen, and a blue preserves jar behind the flour that neither of them mentions.` },
        { need: [], text: `Her younger sister. Dark eyes, hair always escaping its pins. Married, an hour away by train. Writes when she can.` } ] },
      { id: 'pruvost', need: [], name: `Monsieur Pruvost`, lines: [{ need: [], text: `The landlord. Expects the rent on the quarter day, and expects to be disappointed. So far he has been wrong.` }] },
      { id: 'lefort', need: ['seen:lefort'], name: `Madame Lefort`, lines: [{ need: [], text: `The grand house on the rue de Provence. Undercuts her prices, turns away the wrong sort of client, and has never once been afraid of the rent.` }] },
      { id: 'bernadette', need: ['ever:bernadette'], name: `Bernadette Morel`, lines: [{ need: [], text: `At the irons. Burn scars on both wrists, from a laundry. Says almost nothing. The best presser on the hill.` }] },
      { id: 'pauline', need: ['ever:pauline'], name: `Pauline Garnier`, lines: [
        { need: ['fired:pauline'], text: `Let go in January, with a shrug and a joke. "Send for me at Easter. I'll come. Probably."` },
        { need: [], text: `Fast, very fast, and careless with a seam. Talks as quickly as she sews.` } ] },
      { id: 'sidonie', need: ['ever:sidonie'], name: `Sidonie Roux`, lines: [
        { need: ['fired:sidonie'], text: `Let go in January. "It was the best work I've done."` },
        { need: [], text: `Fine embroidery, trained on the Rue de la Paix. Proud, expensive, and let go there for answering back.` } ] },
      { id: 'hortense', need: ['hortense:gown', 'client:hortense:none'], name: `Hortense Bellance`, lines: [{ need: [], text: `A deputy's daughter, flawless in every room. A sapphire gown for her father's reception. Lefort turned her away; the milliner sent her up the hill.` }] },
    ],
    // the women upstairs, as Anouk thinks of them (shown with their mark; the book itself keeps no names)
    women: {
      vivienne: `Comes to be held. A sea captain's wife, alone nine years in twelve. Wants to be allowed to make the tea.`,
      helene: `Comes to be held still and made to feel. A widow; grief has shut out every softer sensation.`,
      berthe: `Comes for protocol. A schoolmistress who takes off her gloves only after the lock turns twice, and needs to be told to be wrong.`,
      clemence: `Comes to be furniture. Runs a notary's household to the minute, and for one hour decides nothing at all.`,
      adele: `Comes to be held in position. A dancer whose nerves need somewhere to go.`,
      margot: `Comes to serve, and to misbehave, and be caught. Lefort's girl, learning what she wants.`,
      hortense: `Comes to play. Flawless everywhere else; here she's allowed to lose, and to laugh out loud.`,
    },
    gone: `She didn't come back.`,
    eat: { label: `Sit down and eat`, done: [`She eats bread and soup at the cutting table, and feels the floor come back under her.`, `Rosa puts a plate in front of her and stands there until it's empty.`, `Bread, cheese, an apple. She hadn't noticed how hungry she was.`] },
  };

  return DC;
})();
