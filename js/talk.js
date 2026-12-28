'use strict';
// ======================================================================
//  How people talk. Every person is either casual or formal (50/50, fixed per person), and answers in their
//  own register: small talk, "seen anything unusual?", where to eat, where to get gas, the time, goodbyes.
//  Replaces life.js's talkLines (this file loads later).
// ======================================================================
function talkRegister(a) { if (!a.reg) a.reg = ((a.id || 1) * 2654435761 >>> 0) % 100 < 50 ? 'casual' : 'formal'; return a.reg; }
const TALK_REG = {
  casual: {
    open: { morning: ['Mornin\'.', 'Yo.', 'Hey, what\'s up?', 'Ugh, too early for this.', 'Mm? Oh, hey.'], day: ['Yeah?', 'Sup.', 'Hey man.', 'What\'s good?', 'Hm? Oh, hey.', 'Yo, what\'s up?'], evening: ['Ayy, evening.', 'Hey — long day, huh?', 'Yo.', 'What\'s up?'], night: ['Bro, it\'s late.', 'Uh… hey?', 'You good?', 'Yo, you scared me.'] },
    small: ['Traffic on Kessler was straight up gridlock this morning.', 'My landlord raised the rent AGAIN. Third time, man.', 'I keep meaning to hit that taco truck on Fifth.', 'They\'re digging up the road again. Every. Summer.', 'Somebody\'s been parked on the hydrant all week, lol.', 'Buses in this city run on vibes, I swear.', 'My sister moved downtown. Pays double for half the space. Wild.', 'You seen that new tower going up? Like sixty floors.', 'Lost my keys twice this week. I\'m cooked.', 'The diner on Fifth? Best pie. Don\'t tell nobody.', 'Gas is like four bucks now. Insane.', 'I\'m just tryna get home, man.', 'My phone\'s at 2%. Pray for me.', 'You ever just walk around to clear your head? Same.', 'This city never shuts up, huh.', 'Bro I been on hold with the cable company for an hour.'],
    unusual: ['Yeah — the gas prices. Daylight robbery.', 'Nah.', 'Nah, not really.', 'Hmm… nah.', 'Bro, a guy was yelling at a pigeon earlier. Does that count?', 'Nah, same old same old.', 'Unusual? In this city? Everything\'s unusual.', 'Some dude was jogging in a full suit. In a SUIT.', 'Cops been everywhere today, idk why.', 'Honestly? My landlord being nice. That was weird.', 'Nah, just the usual chaos.'],
    suv: ['I mean… maybe, like, this weird-ahh black SUV? Kept circling the block.', 'Yeah, actually — black SUV, tinted windows, parked outside the lab for like an hour.', 'Some guys in a black SUV were taking pics of the Helix gate. Sus.'],
    wanted: ['Yeah bro, sirens all day. Something went down.', 'Cops are stopping everybody. Wild.', 'Heard there was shooting a few blocks over. I\'m staying in.', 'Helicopter\'s been circling for like an hour.'],
    raid: ['Yo, you hear about the Helix lab? Dudes with rifles, in broad daylight!', 'They say the robbers took something outta that lab. Creepy.', 'My cousin said the whole lab went on lockdown. Crazy.'],
    time: t => pick([`It's like ${t}.`, `Uh, ${t}? Ish.`, `${t}, bro.`, `Bout ${t}.`]),
    food: ['That taco truck on Fifth, no cap.', 'Burger Barn. Don\'t overthink it.', 'Honestly? Gas station hot dogs hit different at 2am.', 'Slice House. Get the pepperoni.', 'Cluck Shack if you\'re broke, the diner if you\'re not.'],
    gas: h => pick([`Gas? Uh… ${h}`, `Yeah, ${h} Prices are crazy tho.`]),
    bye: ['Ight, later.', 'Peace.', 'Take it easy.', 'Yeah, see ya.', 'Ight, bet.'],
  },
  formal: {
    open: { morning: ['Good morning.', 'Morning. Can I help you?', 'Good morning — lovely day, isn\'t it?'], day: ['Good afternoon.', 'Hello. Can I help you?', 'Yes? How can I help?', 'Excuse me — yes?'], evening: ['Good evening.', 'Evening. Is everything all right?', 'Good evening. Heading home?'], night: ['Good evening. It\'s rather late.', 'Hello. Is something the matter?', 'Oh — you startled me.'] },
    small: ['The traffic on Kessler Avenue was dreadful this morning.', 'My rent has gone up again. Third time in two years.', 'I\'ve been meaning to try the new restaurant on the corner.', 'They\'re resurfacing the road again, I see.', 'The buses have been terribly unreliable lately.', 'Have you seen the new tower they\'re building? Sixty floors, I\'m told.', 'The diner on Fifth Street does a wonderful pie.', 'Fuel prices are simply absurd at the moment.', 'I do enjoy a walk at this time of day.', 'The city has changed a great deal in the last few years.', 'I\'m on my way to a meeting, I\'m afraid.', 'They say it may rain later.'],
    unusual: ['Now that you mention it, the petrol prices have been outrageous.', 'No, I can\'t say I have.', 'Not particularly, no.', 'Nothing out of the ordinary, I\'m afraid.', 'There have been a great many police cars about today.', 'Only the traffic, which is always unusual in its awfulness.', 'No — although the street lights on my road have been out all week.', 'I\'m afraid not. I keep to myself.'],
    suv: ['Well — there was a black SUV parked across the street for quite some time. I thought it odd.', 'A black SUV has been circling the block. The same one, I believe.', 'Some men in a dark SUV were photographing the Helix building. I assumed they were surveyors.'],
    wanted: ['I heard sirens throughout the district. I believe something serious has happened.', 'The police have been stopping people. I would be careful.', 'There\'s been a helicopter overhead for some time.'],
    raid: ['Have you heard about the Helix Institute? Armed men, in broad daylight. Shocking.', 'I understand the robbers took something from that laboratory. Most unsettling.', 'The news says the institute is under investigation.'],
    time: t => pick([`It's ${t}.`, `It's just about ${t}.`, `${t}, I believe.`]),
    food: ['The diner on Fifth Street is very good.', 'There\'s a pleasant café on the corner — Bean There, I think it\'s called.', 'I\'m partial to the Slice House myself.', 'The Copper Kettle does a decent lunch.'],
    gas: h => pick([`Fuel? ${h}`, `Certainly. ${h}`]),
    bye: ['Good day to you.', 'Take care.', 'Goodbye.', 'Have a pleasant evening.'],
  },
};
// life.js's TALK_SMALL keeps its place-specific lines (flats, offices, hotel, rain, night); they're mixed in
function talkLines(a) {
  const reg = talkRegister(a), R = TALK_REG[reg], h = SKY.h, tod = h < 5 || h >= 22 ? 'night' : h < 11 ? 'morning' : h < 18 ? 'day' : 'evening', kind = typeof INTERIOR !== 'undefined' && INTERIOR.on ? INTERIOR.tower.kind : null;
  const small = R.small.slice(); if (SKY.rain > .3 && !kind) small.push(...TALK_SMALL.rain); if (tod === 'night') small.push(...TALK_SMALL.night); if (kind && TALK_SMALL[kind]) small.push(...TALK_SMALL[kind]); if (DIST.cur === 'lab') small.push(...TALK_SMALL.lab);
  const news = WANTED.stars ? R.wanted : G.raidDone ? R.raid.concat(R.unusual.slice(0, 4)) : !G.suvSent ? R.unusual.concat(R.suv, R.suv) : R.unusual;
  const r = seeded((a.id || 1) * 7919 + Math.floor(G.time / 60)), pk = L => L[Math.floor(r() * L.length)];
  return { reg, open: pk(R.open[tod]), small: () => pick(small), news: () => pick(news), time: () => R.time(todStr()), bye: () => pick(R.bye),
    extra: [['Know anywhere good to eat?', () => pick(R.food)], ['Where can I get gas around here?', () => R.gas(typeof nearestGasHint === 'function' ? nearestGasHint(a.x, a.z) : 'No idea.')]] };
}
