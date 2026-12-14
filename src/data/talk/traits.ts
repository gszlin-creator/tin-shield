import { lines, type TalkLine } from './dsl'

/** Lines that only a hero with a given quirk or injury says. */
export const TRAIT_LINES: TalkLine[] = [
  // Quirks, as they show up in ordinary moments.
  ...lines('clear', 'quirk:ratwise band:shallow',
    'Rats nest left of the drain. Always left. Never ask me how I know.',
    'Heard that one coming three corridors off.'),
  ...lines('supply', 'quirk:ratwise', 'The rats are eating better than us. Send {ask} so I can stop being jealous.'),
  ...lines('home', 'quirk:ratwise', 'I can smell the rat-runs from here. That is not a boast; it is a burden.'),

  ...lines('clear', 'quirk:packrat',
    'Hold on. That was a perfectly good hinge.',
    'I have three pockets left. Two now.'),
  ...lines('home', 'quirk:packrat', 'Before anyone asks: yes, I brought that. No, I do not know why. Yes, I am keeping it.', 'My pack weighs more than me. Worth it.'),

  ...lines('clear', 'quirk:lockear floor:3', 'There was a click under that flagstone. I stepped around it. You are welcome.'),
  ...lines('clear', 'quirk:lockear', 'Wait. Listen. No, it is fine. Go on.', 'The walls are full of little gears. They are nervous today.'),
  ...lines('extraction', 'quirk:lockear', 'I can hear the next trap winding up. It sounds big.'),

  ...lines('extraction', 'quirk:kinguard', '{friend} is behind me and staying there. Send someone or do not, but I am not moving.'),
  ...lines('clear', 'quirk:kinguard', 'Stay behind me, {friend}. Humour me.', 'I took the hit. Do not make a thing of it.'),
  ...lines('home', 'quirk:kinguard', '{friend} owes me nothing. Remind them of that, because they will try.'),

  ...lines('supply', 'quirk:brightkettle hungry', 'We have told every joke we own. A meal would buy us new ones.'),
  ...lines('clear', 'quirk:brightkettle', 'Tea break! There is no tea. Pretend break, then.', 'Chin up, everyone. Mine is up. Look.'),
  ...lines('cope', 'quirk:brightkettle', 'No cart? Then I will just have to be twice as cheerful.'),
  ...lines('home', 'quirk:brightkettle', 'Kettle on. Feet up. Stories out.'),

  ...lines('clear', 'quirk:shinyeye', 'Something glinted. I am going to look. I will be very quick.', 'Found it. It was a button. It was a very good button.'),
  ...lines('supply', 'quirk:shinyeye', 'Send {ask}. Also a bag. I have seen things down here.'),
  ...lines('home', 'quirk:shinyeye', 'That is not a coin in the gutter. I checked. Twice.'),

  ...lines('clear', 'quirk:crownbitter band:under', 'This is where it came from. Whatever wore the crown, it came from here.'),
  ...lines('boss', 'quirk:crownbitter', 'It is still wearing the crown. It is still looking at me.'),
  ...lines('retreat', 'quirk:crownbitter', 'I know what is under the King. I am not ready to meet it yet.'),
  ...lines('home', 'quirk:crownbitter', 'Do not put the crown where I can see it. Please.'),

  ...lines('clear', 'quirk:doorfirst', 'Door. Through. Done. Next door.', 'I was already through before you said wait. What did you say?'),
  ...lines('extraction', 'quirk:doorfirst', 'I went through first. It turns out that was the problem.'),
  ...lines('home', 'quirk:doorfirst', 'First in, first out, first to the bread.'),

  // The moment a quirk is earned.
  ...lines('quirk', 'quirk:ratwise', 'I can hear them now. The rats. All of them. Lovely.', 'Funny. I know where the rats are going to be.'),
  ...lines('quirk', 'quirk:packrat', 'I have started keeping things. Useful things. Probably useful.', 'This pocket is for later. So is this one.'),
  ...lines('quirk', 'quirk:lockear', 'The walls tick. Did they always tick?', 'I can hear the locks thinking.'),
  ...lines('quirk', 'quirk:kinguard', 'I am standing in front from now on. Do not argue.', 'Nobody gets hit while I am closer.'),
  ...lines('quirk', 'quirk:brightkettle', 'I have decided we are having a nice time.', 'Morale is a choice. I choose loudly.'),
  ...lines('quirk', 'quirk:shinyeye', 'Everything down here glints if you look properly.', 'My eyes are very good at the wrong things.'),
  ...lines('quirk', 'quirk:crownbitter', 'It looked at me. The crown. I will not forget it.', 'I do not joke about the King any more.'),
  ...lines('quirk', 'quirk:doorfirst', 'I am through the door before the plan. That is the plan now.', 'Why wait at a door? Doors are for going through.'),
  ...lines('quirk', '', 'Something changed on that floor. I cannot say what yet.'),

  // Injuries in ordinary moments.
  ...lines('extraction', 'injury:limp', 'I cannot outrun this floor on this knee. I would like a better plan than running.'),
  ...lines('retreat', 'injury:limp', 'Going up. Slowly. My knee votes for slowly.'),
  ...lines('home', 'injury:limp', 'The last flight of stairs is the worst one. It always is now.'),
  ...lines('supply', 'injury:cough', 'Send {ask}, and something warm. The damp has found my chest again.'),
  ...lines('home', 'injury:cough weather:rain', 'Rain. My chest knew before the sky did.'),
  ...lines('clear', 'injury:cough', 'Give me a moment. The cough wants a word.'),
  ...lines('clear', 'injury:grip', 'The blade slipped. It still worked. Mostly.'),
  ...lines('supply', 'injury:grip', 'Send {ask}. And a strap for my hand, if anyone has one.'),
  ...lines('home', 'injury:grip', 'I can still hold a mug. Priorities.'),
  ...lines('clear', 'injury:ear band:shallow', 'Rats on the left. I heard them before you saw them.'),
  ...lines('extraction', 'injury:ear', 'Did someone say run? I heard something. Say it again, louder.'),
  ...lines('home', 'injury:ear', 'Was that the bell? I miss the bell now.'),

  // The moment a hurt lands.
  ...lines('injured', 'injury:limp', 'That was the knee. That is going to be the knee for a while.'),
  ...lines('injured', 'injury:cough', 'Swallowed half the sump. My lungs want to file a complaint.'),
  ...lines('injured', 'injury:grip', 'It went through the glove. My hand is not answering properly.'),
  ...lines('injured', 'injury:ear', 'My ear. My ear is somewhere else now.'),
  ...lines('injured', 'hp:low', 'I am still up. Do not ask me how long for.', 'Somebody hold the lamp. I need both hands to stand.'),
]
