# What the Chief needs to know

A player saving up for a room should be able to answer three questions without memorising costs. What am I missing? Is the supply going up or down? Where can I change that? In a fight the equivalent question is whether the warband will survive the next blow.

## Evidence

The [archived Steam listings](https://github.com/NewbieIndieGameDev/steam-insights/tree/4530e75befa1a01da33d77ffaab3d4e76fdaa766) include review totals and selected press excerpts in the reviews archive. The counts below describe reception at capture time. They measure overall recommendations. They cannot tell us how many copies sold or how many players liked a particular interface. Live Steam review access was unavailable.

| Game | Positive / total | What informed this pass |
| --- | ---: | --- |
| [Factorio](https://store.steampowered.com/app/427520/) | 182,615 / 187,852 | Wube’s [chest limit tutorial](https://github.com/wube/factorio-data/blob/593e49b8f91e68af33956524241fa31968f44194/base/prototypes/tips-and-tricks-simulations.lua#L125-L180) sets a capacity inside the chest. In Kesh the same idea belongs beside the workshop output, in units a player can compare with a recipe. |
| [Slay the Spire](https://store.steampowered.com/app/646570/) | 163,033 / 166,614 | Players describe planning around visible enemy intent and praise the clean interface. Show consequences on the choices themselves. |
| [Against the Storm](https://store.steampowered.com/app/1336490/) | 25,484 / 26,815 | PCGamesN highlights depth and pacing. Give the player a production decision that keeps working while attention moves elsewhere. |
| [Mindustry](https://store.steampowered.com/app/1127400/) | 19,309 / 20,162 | The [research dialog](https://github.com/Anuken/Mindustry/blob/19a0f40d44514f4802a8b79770456e7e32e34da0/core/src/mindustry/ui/dialogs/ResearchDialog.java) shows dependency and cost state. A goblin should report the first real obstacle. |
| [OpenTTD](https://store.steampowered.com/app/1536610/) | 12,464 / 12,966 | The [industry window](https://github.com/OpenTTD/OpenTTD/blob/9df61d44903c1fba8e4c693da2e4e9e6742ce4f0/src/industry_gui.cpp#L927-L939) pairs production with the share transported. Pair supply with consumption so a busy workshop can still reveal a deficit. |
| [Through the Ages](https://store.steampowered.com/app/758370/) | 1,914 / 2,106 | Pixelated Cardboard praises the interface and Pocket Tactics singles out the tutorial. Explain the rule beside the decision, including the size of protected reserves. |
| [Winkeltje](https://store.steampowered.com/app/949290/) | 1,470 / 1,652 | Alpha Beta Gamer praises how the intuitive UI supports fast shop management. Make each supply a direct route to its source. |
| [Shattered Pixel Dungeon](https://store.steampowered.com/app/1769170/) | 1,276 / 1,337 | Its [journal](https://github.com/00-Evan/shattered-pixel-dungeon/blob/2c0f83b57a248008c7db2c54f41c8f2a39c03475/core/src/main/java/com/shatteredpixel/shatteredpixeldungeon/windows/WndJournal.java) separates reference material from personal notes. Keep a single current objective distinct from the permanent Chronicle. |

For direct player evidence, see the [Slay the Spire Steam review archive](https://github.com/woctezuma/steam-reviews-data/blob/a96411fdc4d31eaa32ad9ef4ba0f7db8b253d65e/review_646570.json). Within that historical sample, reviews 38267525, 36536744 and 39421642 discuss interface clarity and responsiveness. Reviews 38675422 and 36656342 explain how seeing intent supports preparation. Reviews 38692474 and 38340282 discuss depth and choice. These are qualitative examples. The design decisions below are our interpretation.

## How it plays in Kesh

* **Track one project.** Pin a bunk expansion, new room, renovation or discovery. The note follows you, shows the prerequisite or exact remaining cost and takes you back to the project. Completing that stage retires the note. Tracking never spends supplies.
* **Read the Stores ledger.** One supper cycle spans ten beats. Run those beats on a copy of the tribe with current orders, including recruitment, meals and combat. Show gross output, use and signed change together. Changing orders invalidates the forecast. This is especially useful when a Runesmith is consuming Steel as fast as the Foundry can make it.
* **Give a standing order.** Let the Runesmith keep ten Sigils, then leave the rest of the Steel for construction. Spending Sigils restarts the job. A pause keeps workers in place. Initial production remains unlimited.
* **Compare survival.** Read projected remaining health on Brace and Counter before choosing. Expand the three-turn view for the exchanges behind it. A winning blow prevents retaliation.

## Checks for future passes

At 320 pixels wide, return to a tracked project after changing a workshop limit. Check that the right article is in view, the note clears on purchase and scrolling still works. Compare predicted stock against twenty seconds of unchanged play, including a meal. Verify that a paused workshop spends nothing during offline progress. Watch the Tribe at low and high population with motion enabled and reduced.

## Mobile management and the Fireside Council

I checked the following mobile games using public game sources and archived publisher descriptions. Direct Apple store lookup was unavailable. The counts are historical Steam recommendations from the archive above. They say nothing about current mobile downloads or retention.

| Game and evidence | Design question | Decision in Kesh |
| --- | --- | --- |
| [Fallout Shelter](https://store.steampowered.com/app/588430/) · 63,280 positive out of 71,420. The [publisher description archive](https://github.com/NewbieIndieGameDev/steam-insights/blob/4530e75befa1a01da33d77ffaab3d4e76fdaa766/descriptions.zip) describes resident jobs, training, personal lives and exploring outside the vault. | How do individual people stay meaningful when the settlement grows? | Promote known residents into two visible posts. Players can keep staffing hundreds of workers as groups. A named resident brings their own benefit to a shift. |
| [Stardew Valley](https://store.steampowered.com/app/413150/) · 756,701 positive out of 769,592. The same archive describes changing dialogue, schedules and individual scenes. | Can a player notice a friendship forming before the payoff? | Six pairs get a halfway exchange, a hand-painted scene and a permanent entry about what the player chose. Context changes dialogue after defeat, during hunger and as the dungeon opens. |
| [Unciv on Android](https://play.google.com/store/apps/details?id=com.unciv.app) · [citizen focus and reassignment](https://github.com/yairm210/Unciv/blob/bf3fe836a37b93eefd6cf4ef1f556da486b7a66e/core/src/com/unciv/ui/screens/cityscreen/CitizenManagementTable.kt#L60-L87) | How much work should it take to switch jobs? | Show both posts beside the portrait. State who will be relieved or swapped. Allow the player to staff a missing job with one free worker. |
| [Industry Idle on iOS](https://apps.apple.com/us/app/industry-idle-factory-tycoon/id1554773046) · [policy cost and active state](https://github.com/fishpondstudio/IndustryIdle/blob/2f0cc5092ae1a4a6efd9d99aa07521e2d660666e/assets/Script/UI/PolicyCenterPage.ts#L72-L106) | How do people know what a standing choice is doing? | Put the rate and active state on the post itself. Attribute the actual Hearth contribution in Stores. Surface a blocking production limit in the tracked cost. |
| [Mindustry](https://github.com/Anuken/Mindustry/blob/19a0f40d44514f4802a8b79770456e7e32e34da0/core/src/mindustry/input/MobileInput.java#L226-L288) · mobile confirmation and cancellation | Which taps should require a second decision? | Make reassignment immediate and reversible. Give permanent story decisions a preview, Go back and Write it down. Scouting tells the player what will happen before a boss challenge. |

These sources informed the mechanics and interaction design. The stories, characters, portraits, banners and vignettes belong to the Kesh setting. See the [council review](FIRESIDE.md) for the iteration record.
