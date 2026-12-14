import { lines, type TalkLine } from './dsl'

/** Floors, weather, time, the party, and the species. */
export const WORLD_LINES: TalkLine[] = [
  // Floors.
  ...lines('clear', 'floor:1', 'The Wet Stairs, done. My socks did not survive.', 'Every step on this flight is a different kind of slippery.', 'Rats in the drains. Rats on the stairs. Rats in my boot, once.'),
  ...lines('clear', 'floor:2', 'Slime on my sleeve. Slime in my hair. Slime has opinions about personal space.', 'The vaults are clear. The smell will take longer.'),
  ...lines('supply', 'floor:2', 'The slime ate our oil. I watched it do it. Send {ask}.'),
  ...lines('clear', 'floor:3', 'Somebody built these traps with love. Mean love.', 'Smuggler marks on the wall. Arrows to nothing. Or to something we missed.'),
  ...lines('extraction', 'floor:3', 'The floor clicked. Floors should not click.'),
  ...lines('clear', 'floor:4', 'Shelves of drowned ledgers. Somebody owed somebody a lot of money.', 'The Stacks are quiet. Paper quiet. I hate paper quiet.'),
  ...lines('supply', 'floor:4', 'Everything down here is wet, including the bread. Send {ask}, wrapped.'),
  ...lines('clear', 'floor:6', 'There are street signs down here. Street signs, under the street.', 'Old doorsteps, old windows, old Kesh. Nobody lives here. Something does.'),
  ...lines('extraction', 'floor:6', 'The understreet keeps turning corners that were not there before.'),
  ...lines('clear', 'floor:7', 'The vault door was open. That was the worrying part.', 'Broken locks everywhere. Something got in before us. Or out.'),
  ...lines('clear', 'floor:8', 'The Old Gate. The warden is still standing. Empty, and still standing.', 'We are as deep as Kesh goes. I think. I hope.'),
  ...lines('extraction', 'floor:8', 'The armour is moving and there is nobody in it. I would like to leave now.'),
  ...lines('retreat', 'band:under', 'Below the King, the dark is older. We are not old enough yet.'),
  ...lines('clear', 'floor:9', 'The doors were open. The acolytes were waiting. They are not waiting now.', 'Water to the knee, and the candles still lit under it.'),
  ...lines('clear', 'band:gardens', 'Someone has been oiling these sluices.', 'The river used to run above our heads.'),
  ...lines('retreat', 'band:gardens', 'Follow the copper pipe back to the glasshouse.'),
  ...lines('clear', 'floor:10', 'One of the pews had legs. Pews should not have legs.', 'Kneel, said the chapel. We did not.'),
  ...lines('clear', 'floor:11', 'The choir has stopped singing. I liked it better when they were singing, honestly.'),
  ...lines('clear', 'floor:12', 'Every reliquary bit somebody. The bones inside were very small.'),
  ...lines('clear', 'floor:13', 'The bell rope moved on its own the whole way up.', 'Up the tower, under the river. My ears hurt.'),
  ...lines('extraction', 'band:chapel', 'The water is rising with the hymn. We need to go.'),
  ...lines('supply', 'band:chapel', 'Everything here smells of wax and river. Send {ask}, and something dry.'),
  ...lines('retreat', 'band:chapel', 'The chapel wants us to kneel. Not today.', 'Too many candles, not enough of us.'),
  ...lines('boss', 'band:abbess', 'The Abbess is down. The bell rang once more on its own, then stopped.', 'She tolled for the drowned city. Nobody tolls for her.', 'Somebody take the bell. No, leave the bell. Leave the bell.'),
  ...lines('boss', 'band:abbess arch:glory', 'Ring it for me! Somebody ring it for me!'),
  ...lines('boss', 'band:abbess arch:cautious', 'Do not touch the bell. Do not look at the bell. Walk.'),
  ...lines('retreat', 'band:shallow', 'Turned back on the shallow stairs. Do not tell anyone.'),

  // The boss floor.
  ...lines('boss', '', 'The King is down. Nobody touch the crown yet.', 'It wore a crown. It should not have worn a crown.', 'The throne room is quiet. Quiet is new.'),
  ...lines('boss', 'arch:glory', 'Write it down. Write it all down. I was there.'),
  ...lines('boss', 'arch:greedy', 'Right. Who gets the crown? I am only asking.'),
  ...lines('boss', 'arch:cautious', 'Is it dead? Check again. Check from further away.'),
  ...lines('boss', 'arch:loyal', 'Everyone still here? Then that is the real win.'),
  ...lines('boss', 'arch:hothead', 'Long live nobody!'),
  ...lines('boss', 'arch:sunny', 'We did it! We actually did it! Somebody hold me up.'),
  ...lines('boss', 'arch:tinkerer', 'The crown has a hinge. Why does a crown have a hinge?'),
  ...lines('boss', 'arch:bold', 'Bigger than the stories. Fell the same way.'),
  ...lines('boss', 'kingdead', 'Another king? They keep crowning the same rat.', 'It came back. They always come back. So do we.'),

  // Weather on the way home.
  ...lines('home', 'weather:rain', 'Wet below, wet above. Kesh is consistent.', 'Rain. Good. The Cellars were getting jealous.'),
  ...lines('home', 'weather:snow', 'Snow! It is clean! Nothing down there is clean!', 'Cold up here. I almost miss the damp. Almost.'),
  ...lines('home', 'weather:fog', 'Fog on the street. I came up and the dark came with me.', 'Somebody light a lamp. The street forgot to.'),
  ...lines('home', 'weather:storm', 'A storm. The stairs were safer, and that is saying something.', 'Thunder. I flinched. Do not tell anyone I flinched.'),
  ...lines('home', 'weather:clear', 'Sky! I forgot it was that colour.', 'Sunlight on the cobbles. Let me stand here a moment.'),
  ...lines('home', 'weather:cloudy', 'Grey sky, warm tavern. That is a fair trade.'),
  ...lines('home', 'species:mirefolk weather:snow', 'Snow. The street has turned into a cold marsh. I approve, mostly.'),
  ...lines('home', 'species:stonebound weather:storm', 'Lightning likes stone. I have stood in worse.'),
  ...lines('home', 'season:winter', 'Winter. The tavern is warm. That is all I know.', 'Frost on my eyebrows. I am a decoration now.'),
  ...lines('home', 'season:spring', 'Spring. The street smells of yeast and wet stone. Lovely.'),
  ...lines('home', 'season:summer', 'Summer on the street. Someone is selling cold cider. I want all of it.'),
  ...lines('home', 'season:autumn', 'Leaves in the gutter, soup in the pot. Autumn is honest.'),

  // Night.
  ...lines('clear', 'night', 'Night up top. Does not matter down here. Except it does. Everything is worse at night.', 'The rats are bolder after dark. So am I.'),
  ...lines('extraction', 'night', 'It is night up there, and the night is down here too.'),
  ...lines('home', 'night', 'Back under the stars. They look fake after the Cellars.', 'The tavern lights are on. Best sight in Kesh.'),

  // What the flare asks for.
  ...lines('supply', 'want:gear arch:bold', 'If you send anything, send something with an edge.'),
  ...lines('supply', 'want:gear arch:hothead', 'I need a sharper knife and a quieter party. The knife will do.'),
  ...lines('supply', 'want:gear', 'My blade has more notches than edge. Send {ask}.', 'The straps on my coat gave up on floor {floor}. Send {ask}.'),
  ...lines('supply', 'want:food arch:hothead', 'Someone ate the last meal on the stair. Send another before I start a vote.'),
  ...lines('supply', 'want:food arch:loyal', 'If the cart can carry a meal, someone back here needs it more than I do.'),
  ...lines('supply', 'want:food', 'The bread is gone and the mushrooms down here are looking at us. Send {ask}.', 'Hungry heroes make brave mistakes. Send {ask}.'),
  ...lines('supply', 'want:potion arch:loyal', 'We are sharing one tonic between too many hands.'),
  ...lines('supply', 'want:potion arch:sunny', 'We are all right. A tonic would make us righter.'),
  ...lines('supply', 'want:potion', 'Something bit {friend} and the bite is going a funny colour. Send {ask}.', 'The bandages are wet and so are we. Send {ask}.'),

  // How the hero is doing.
  ...lines('supply', 'hungry', 'We have been running on nothing for two floors now. Send {ask}, please.', 'My stomach has started its own flare.'),
  ...lines('clear', 'hungry', 'Cleared on an empty belly. Do not let it become a habit.'),
  ...lines('home', 'morale:low', 'Do not ask how it went. Give me a minute.', 'I need a meal and a nicer day.'),
  ...lines('home', 'morale:high', 'What a run. I could go back down right now. I will not. But I could.', 'Good day. Good stairs. Good company.'),
  ...lines('clear', 'morale:low', 'Another one. I suppose.'),
  ...lines('extraction', 'hp:low', 'I am leaking, quite a lot. This is me asking nicely.'),
  ...lines('home', 'veteran', 'I have walked these stairs more than the street. The street feels like visiting.', 'Another run. They blur now. Good ones blur too.'),
  ...lines('home', 'green', 'I came back! I actually came back. Is it always like that?', 'My hands have stopped shaking. Mostly.'),
  ...lines('clear', 'green', 'Was that good? That felt good. Was it good?'),

  // The party.
  ...lines('clear', 'solo', 'Just me and the lamp. The lamp is a poor listener.', 'Talking to myself again. I am good company.'),
  ...lines('home', 'solo', 'Next time, send me with someone. The echo is lonely.'),
  ...lines('clear', 'full', 'Four of us, one corridor. Somebody is always standing on my foot.', 'Plenty of hands. Not enough elbow room.'),
  ...lines('clear', 'company', '{friend}, nice swing.', 'Behind you, {friend}. No, the other behind.', 'Good work, {friend}. Do not let it go to your head.'),
  ...lines('home', 'company', '{friend} snores in the tunnels. I would like that on the record.', 'Ask {friend} about the slime. Actually, do not.'),
  ...lines('clear', 'arch:hothead with:cautious', 'You can stop checking the corners now. I checked them. Loudly.'),
  ...lines('clear', 'arch:cautious with:hothead', 'Could we not shout at the next one? Just as an experiment?'),
  ...lines('clear', 'arch:greedy with:loyal', 'You can have my share of the hugging. I will take your share of the loot.'),
  ...lines('clear', 'arch:sunny with:hothead', 'You are doing wonderfully. Please stop kicking the walls.'),
  ...lines('home', 'arch:glory with:glory', 'Fine. You can be in the second verse.'),
  ...lines('clear', 'species:goblin with:stonebound', 'Walking behind a stonebound is like walking behind a wall that complains.'),
  ...lines('clear', 'species:corvi with:greedy', 'You saw the shiny. I saw it first. We both know it.'),

  // Species, in place of the old asides.
  ...lines('home', 'species:goblin', 'The tunnels fit a goblin. They do not fit the rats.', 'Goblin rule: if it is not nailed down, it is a tool.', 'My grandmother lived down there. Not those floors. Similar ones.'),
  ...lines('home', 'species:human', 'A human learns these stairs by the blisters.', 'I miss windows. I never thought about windows before.', 'I wrote to my mother. I told her I work at an inn.'),
  ...lines('home', 'species:burrowkin', 'Burrowkin do not leave a hole half-dug, or a friend half-down.', 'Who is cooking? I am cooking. Stand aside.', 'I would have dug that tunnel straighter.'),
  ...lines('home', 'species:corvi', 'A corvi can hear a coin decide to be lost.', 'I have a rumour for you. It costs a button.', 'The pigeons on the roof owe me money.'),
  ...lines('home', 'species:mirefolk', 'The damp is a cousin. The teeth in it are not.', 'The drains hum. I hum back. We are friends now.', 'Dry is nice, but only in small amounts.'),
  ...lines('home', 'species:stonebound', 'Stone remembers this cellar. The rest of the party only visits.', 'I remember when this street was a field. Briefly.', 'Hurry is a human word. I am learning it.'),
  ...lines('clear', 'species:stonebound band:under', 'I know this wall. I was a wall near here, once.'),
  ...lines('clear', 'species:corvi', 'Three coins, one ring, a nice pebble. Good floor.'),
  ...lines('clear', 'species:burrowkin', 'I could make a lovely kitchen out of this vault.'),
  ...lines('clear', 'species:mirefolk band:shallow', 'Ah. Wet. Finally.'),
  ...lines('clear', 'species:goblin', 'Smaller than me, meaner than me. Not as clever as me.'),
  ...lines('clear', 'species:human', 'I will tell my friends about this one. They will not believe me.'),
]

/** Small phrase pools, used as {[name]} inside lines. */
export const PHRASES: Record<string, string[]> = {
  curse: ['Rot and rivets', 'Mould take it', 'Drains and damnation', 'By the King’s left tooth'],
  food: ['a barley meal', 'something hot', 'bread that is not wet', 'anything with gravy'],
  rat: ['rats', 'whiskered things', 'the squeakers', 'the bilge lot'],
}
