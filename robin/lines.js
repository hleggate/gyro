// Tough Crowd: everything anybody says.
(function (root) {
  'use strict';

  // The robin's sets. The last beat is the punchline (or, for 'quiet', the end of something that isn't a joke).
  // type: what he wants back. stage: how well he has to know you first.
  const BITS = [
    // --- laughs ---
    { stage: 0, type: 'laugh', beats: ["So I land on this hillside.", "Guy's out here forking over a steaming pile of garbage.", "Where I'm from you wait an hour for that and they call it brunch."] },
    { stage: 0, type: 'laugh', beats: ["People hear me sing at dawn. They go, aww, he's so happy.", "Happy? I'm yelling at the guy in the next hedge.", "That's not a song. That's a zoning dispute."] },
    { stage: 0, type: 'laugh', beats: ["Every year they put me on the Christmas cards.", "The snow, the little log, the big red chest.", "Not one dime. My agent's a pigeon."] },
    { stage: 0, type: 'laugh', beats: ["Your heap gets to sixty degrees. Sixty!", "My first apartment never got to sixty.", "And that was in Fahrenheit."] },
    { stage: 0, type: 'laugh', beats: ["I weigh eighteen grams. Soaking wet, with a coat on.", "I've had parking tickets that could take me in a fight."] },
    { stage: 0, type: 'laugh', beats: ["The worm. No arms, no legs, no eyes.", "Five hearts!", "Five. My landlord, they're still looking for the first one."] },
    { stage: 1, type: 'laugh', beats: ["The American robin. Big guy. You seen him?", "He's not even a robin. He's a thrush.", "He's a thrush with a publicist."] },
    { stage: 1, type: 'laugh', beats: ["You people love a mushroom.", "It comes up overnight, in the dark, out of a pile of manure.", "I know a guy like that. He's in real estate."] },
    { stage: 1, type: 'laugh', beats: ["I'm on a ledge, forty floors up. Beautiful evening.", "Fella opens a window. He goes, don't do it, you've got so much to live for.", "I said pal, this is how I get to work."] },
    { stage: 1, type: 'laugh', beats: ["You know about cuckoos? Lays an egg in your nest and leaves. You raise it.", "Kid's four times your size. Eats all day. Never says thank you.", "Then you find out it's a cuckoo."] },
    { stage: 1, type: 'laugh', beats: ["My mother calls at five in the morning.", "I say Ma, it's the dawn chorus. Everybody's calling.", "She says, and yet I only hear from your sister."] },
    { stage: 2, type: 'laugh', beats: ["Doctor says to me, you gotta watch what you eat.", "I said Doc, I do.", "If I don't watch it, it goes back in the ground."] },
    { stage: 2, type: 'laugh', beats: ["I looked at a nest in the city. Third-floor gutter.", "No roof, no door, a cat on the lease.", "I said I'll take it. There were nine guys behind me."] },
    { stage: 2, type: 'laugh', beats: ["The wren. Half my size, twice as loud.", "Sings like she's being evicted.", "I said sweetheart, there's a microphone. She said, there's a what?"] },
    { stage: 2, type: 'laugh', beats: ["The swallows left for Africa. Every year. Six thousand miles.", "They said Murray, come. Sunshine, all the flies you can eat.", "I said I'd love to, but I finally got parking."] },
    { stage: 3, type: 'laugh', beats: ["I told the wren I've been working with a guy.", "She says, what's he like?", "I said picture a scarecrow that owns a kettle."] },
    { stage: 3, type: 'laugh', beats: ["You talk to that heap more than you talk to people.", "I'm not judging.", "I've met people."] },
    { stage: 3, type: 'laugh', beats: ["I like it here. It's quiet. You can hear yourself think.", "I gotta be honest with you.", "I was better off with the traffic."] },
    // --- groans ---
    { stage: 1, type: 'groan', beats: ["Why did the mushroom get invited to every party?", "Because he's a fun guy."] },
    { stage: 1, type: 'groan', beats: ["You hear what Beethoven's doing these days?", "Decomposing."] },
    { stage: 1, type: 'groan', beats: ["I played a compost heap once.", "The crowd was rotten.", "But they warmed up."] },
    { stage: 2, type: 'groan', beats: ["I went out with a mushroom for a while.", "Nice enough. Good listener.", "There just wasn't any spore-k."] },
    { stage: 2, type: 'groan', beats: ["My cousin opened a club in your worm bay.", "Tiny place. No cover.", "It's very underground."] },
    { stage: 2, type: 'groan', beats: ["You've only the three beds in that shed.", "You ever think of expanding?", "No, I get it. There isn't mushroom."] },
    { stage: 3, type: 'groan', beats: ["I asked the owl if he'd open for me.", "He said, who?", "I said exactly. That's why you're opening."] },
    // --- not a joke ---
    { stage: 3, type: 'quiet', beats: ["We hold a territory on our own, robins. All winter. That's how it's done.", "You sing at everybody to keep away.", "And then they do."] },
    { stage: 4, type: 'quiet', beats: ["Most of us get the one winter, you know. Two if you're lucky.", "I'm not telling you so you'll be nice about it.", "I just figured somebody oughta know I was here."] },
    { stage: 4, type: 'laugh', beats: ["The wren says, he's a person, Murray. He'll want something.", "I said the man owns a fork and a hat. What's he gonna want?", "She says, a better hat."] },
  ];

  // What he says after you react.
  const REACT = {
    perfect: ["There it is.", "See? That's a laugh. You people have to be trained.", "He's alive! Ladies and gentlemen, the dirt guy.", "Good. Right on it. You ever do this for a living?", "Thank you. Try the worms."],
    good: ["Okay. A little slow on the pickup, but okay.", "I'll take it.", "You had to run that one past the committee, huh?"],
    late: ["That's from the last joke, right?", "Welcome back. We missed you.", "I've had faster laughs by post."],
    silence: ["Tough crowd.", "I've played cemeteries with more going on.", "Is this thing on? Is he on?", "Nothing. The turnips laughed."],
    early: ["I wasn't finished!", "Let me land the plane, pal.", "You're laughing at the setup. The setup! That's just information."],
    wrongLaugh: ["You laughed? At that? That's a groan. Have some standards.", "No, no. A pun, you groan. It's a sign of respect."],
    wrongGroan: ["You groaned? That was my closer!", "That's a groan? I've cut guys off for less."],
    heard: ["…Thanks for not laughing.", "…Yeah. Okay. Good. You got anything to eat?"],
    misread: ["That one wasn't a joke, pal.", "Not every pause is for you."],
  };

  // When you go up a stage.
  const STAGE_UP = {
    1: "Alright. I'm moving up a few rows. Don't read into it.",
    2: "And quit calling me Robin. That's my species. I don't call you Primate. It's Murray.",
    3: "I'm gonna sit on the barrow now. It's not a hug. It's a barrow.",
    4: "I'm doing the next one from your hat. Great view. Smells like soup.",
    5: "Okay. Come down to the worm bay and put your hand out. Before I think about it.",
  };
  const PUN_TIP = "Heads up, I do puns too. You don't laugh at a pun. You groan.";

  // Heckling from the fence: what's wrong with the hillside right now.
  const HECKLE = {
    small: ["That's not a heap. That's a place mat. Put something on it!", "I've left bigger piles than that on a windscreen."],
    brown: ["It's all leaves! It needs greens. Peelings, grass. Buy it a salad.", "Too many browns. That heap's got the get-up-and-go of a sofa."],
    dry: ["It's dry. I've had moister bagels. Water it.", "You could light that heap with a harsh word. Water!"],
    soggy: ["It's soup. You made soup. Put some leaves in it and turn it.", "That heap's so wet a duck just asked me about schools."],
    smelly: ["You smell that? Ammonia. Too many greens. Get some leaves in there.", "It smells like the subway in August. More browns!"],
    airless: ["It can't breathe in there. Turn the heap.", "When's the last time you turned that? It's gone flat as my nephew's act."],
    fork: ["That heap's done. Fork it over to the worm bay. The worms are asking for you.", "It's cooked. Move it to the worm bay. What are you waiting for, a waiter?"],
    ripe: ["You got mushrooms ready in the shed. Go. Pick. Money.", "The shed's full of ripe mushrooms and you're standing here. With me. I'm flattered. Go."],
    floppy: ["Your mushrooms are going floppy. I've seen firmer handshakes.", "Pick the mushrooms! They're hanging there like wet hats."],
    mist: ["The shed's dry. Mist it. They're mushrooms, not biscuits.", "Mist the shed. There's caps in there cracking worse than my cousin's act."],
    sell: ["You got a full crate there. The gate's thataway. It's called commerce.", "Sell the crate. You can't pay a landlord in fungus. I tried."],
    sow: ["Heap's roasting. Perfect for doing straw. Get some oysters on in the shed.", "Fifty-five and up in that heap! Go sow some oysters while it's hot."],
    hungry: ["I can hear worms. Get the fork. I got a new five minutes.", "There's dinner in that worm bay and I'm in the mood to talk. Dig."],
    noworms: ["We're low on worms. No worms, no show. I got a rider.", "Let the worms get on with it a while. More compost, more worms."],
    hot: ["Look at that steam. Now that's a heap.", "That heap's hotter than a cab with the windows stuck."],
    idle: ["Nice hill. You ever think of putting a deli on it?", "So this is it, huh? The view. It just does that all day?", "What do you do for fun up here? Don't say compost."],
    guests: ["Look at this. An electric tank, and nobody in it's wearing socks.", "You got visitors at the gate. One of them's hugging it."],
    hand: ["Worm bay. Your hand. Let's go, I'm on a schedule.", "I said put your hand out. I'm not gonna say it a third time. I might."],
    left: ["The hippies left. They reviewed the lane. Two stars."],
    rain: ["Oh, terrific. Rain. On me, specifically."],
    start: ["Hey! Dirt guy! You gonna feed that heap or just stand there breathing?"],
  };

  // The rich hippies.
  const GUESTS = ["Saffron, who sold an app", "Caspian, formerly a hedge fund", "Juniper, who breathes for a living", "Tarquin, between yachts", "Oriel, a crypto shaman", "Fern, who owns most of a valley"];
  const QUESTIONS = [
    { q: "Does the heap know it's a heap?", honest: "It's mostly bacteria. They're busy.", woo: "It knows that you know.", dry: "It hasn't said.",
      rWoo: "\"It knows that you know.\" I gotta go lie down.", rDry: "\"It hasn't said.\" Write that down! That's mine now." },
    { q: "What does the heap vibrate at?", honest: "It's hot, that's all. Sixty degrees on a good day.", woo: "A low G. You felt it in the car.", dry: "Depends who's on the tractor.",
      rWoo: "A low G. The only G in this field is the price.", rDry: "Ha! The tractor. I like it." },
    { q: "I brought my own water. It's been blessed.", honest: "Grand. We want it damp as a wrung-out sponge.", woo: "Pour it on the north corner, facing your mother.", dry: "I'll put it with the rain.",
      rWoo: "Facing his mother! I haven't faced mine since March.", rDry: "\"With the rain.\" You see? Short. Beautiful." },
    { q: "How do the mushrooms feel about being picked?", honest: "That's only the fruit. The living part's in the straw.", woo: "They volunteer. You'll sense which ones.", dry: "None of them's ever complained twice.",
      rWoo: "They volunteer. Sure. Like jury duty.", rDry: "Never complained twice! Dark. I love it." },
    { q: "What's the ratio of leaves to intention?", honest: "Thirty parts carbon to one of nitrogen. Mostly leaves.", woo: "Three of intention. I sell it by the jar.", dry: "I never weighed an intention.",
      rWoo: "By the jar! He's selling empty jars! …How much?", rDry: "You never weighed one. Terrific." },
    { q: "Is that little bird a spirit guide?", honest: "He's a robin. He's here for the worms.", woo: "He was a monk. Assisi, I think.", dry: "He's from Queens.",
      rWoo: "A monk?! With this mouth?", rDry: "QUEENS! Thank you! Somebody tell these people!" },
    { q: "Was this mushroom ethically raised?", honest: "It was raised in that shed there.", woo: "It was sung to by the women of the valley.", dry: "It had a strict upbringing.",
      rWoo: "The women of the valley. There's one. She's got a quad bike.", rDry: "A strict upbringing. In a shed. Same as me." },
    { q: "How long until I'm self-sufficient?", honest: "Start with a bucket and a lid. See how March goes.", woo: "You already are. That's the first module.", dry: "How do you feel about turnips?",
      rWoo: "How many modules are there? Don't tell me. Eleven.", rDry: "Look at his face! Turnips! You killed him!" },
    { q: "What's your morning practice?", honest: "I turn the heap.", woo: "I let the heap turn me.", dry: "Tea.",
      rWoo: "You let the heap turn you. I saw you out here in one slipper.", rDry: "Tea. One word. You know how long it took me to learn that?" },
    { q: "Can I bury my phone in it?", honest: "Paper, peelings, leaves and straw. No phones.", woo: "For one full moon. I'll mind it for you.", dry: "You can. Mine's in there somewhere.",
      rWoo: "He's gonna mind it! Check his pockets!", rDry: "It's been ringing since Tuesday. I thought it was a cricket." },
    { q: "Do you find the solitude healing?", honest: "Some days. Other days it's only quiet.", woo: "What you call solitude, I call the crowd.", dry: "I did till about ten o'clock this morning.",
      rWoo: "The crowd? What crowd? I'm the crowd!", rDry: "Till ten o'clock! What time'd they get here? Ten!" },
    { q: "Would the heap come to my wedding?", honest: "It'd be cold by the time you got it home.", woo: "It would be honoured. There's a travel fee.", dry: "It doesn't get on with crowds.",
      rWoo: "A travel fee. For a heap. I need this man as my agent.", rDry: "Neither do you! That's why it works!" },
  ];
  const R_HONEST = ["Straight answer. Risky.", "You told them the truth. They paid for this?", "Honest. Kind of a waste, but honest."];

  // Hold still: the hand.
  const HAND = [
    { text: "Okay. Hand out. Flat. Like you're checking for rain.", hold: 2.8 },
    { text: "You move, I leave. You hum, I leave and I tell people.", hold: 3 },
    { text: "What's that behind you?", hold: 1.8 },
    { text: "Nothing. I was testing you. Stay there.", hold: 2.6 },
    { text: "I don't do this. I want that on the record. This isn't something I do.", hold: 3.4 },
    { text: "…Okay.", hold: 1.6 },
  ];
  const HAND_SPOOKED = ["Whoa! WHOA. What was that? You twitched!", "And he moves! Unbelievable. From the top."];
  const HAND_LANDED = ["Huh. Warm.", "Eighteen grams, pal. That's all the friend you get.", "…Don't make it weird."];

  const ENDINGS = {
    friend: { title: "Christmas on the hill", text: "It snowed in the night. There's a robin on your hat, and he won't shut up.", quote: "Merry Christmas, pal. I told the wren you're with me." },
    near: { title: "Nearly", text: "Christmas morning. He came as far as the windowsill and did four minutes through the glass.", quote: "I got a thing next door. But same time next year, huh? I'm not saying anything. I'm just saying." },
    far: { title: "A professional acquaintance", text: "Christmas morning. There's a robin on the far fence. He nods. You nod.", quote: "Good hill. Quiet room. I've had worse." },
    none: { title: "Tough crowd", text: "Christmas morning, and he's taken his act to a garden with a bird table.", quote: "It's not you. It's the material. No, it's you." },
  };

  const api = { BITS, REACT, STAGE_UP, PUN_TIP, HECKLE, GUESTS, QUESTIONS, R_HONEST, HAND, HAND_SPOOKED, HAND_LANDED, ENDINGS };
  root.Lines = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
