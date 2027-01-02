# How to play

[Back to README](../README.md)

Choose **Classic Mode** or **Excavation Mode** on the title screen. Each mode
has its own save.

## Classic Mode

- On launch, the title screen offers **CONTINUE GAME** (only when a save exists)
  or **NEW GAME**. It also shows your best record, which is kept even after a
  new game. Gameplay stays paused until you choose.
- Use the compact **?** button in the title bar to open **Help**, a quick summary
  of the objective, bits, shields, pulses, offline progress and Reboot. It pauses
  the game while open; close it with **CLOSE** or Escape. The System Intro still
  opens automatically on **NEW GAME** and the first run, and there is no replay
  button.
- A new game or Reboot starts with no pulses. Click (or tap) bits yourself until
  you can buy your first **Normal Pulse** in the Shop for 20 CPU Cycles. Each
  pulse (an electric ball) bounces on its own and breaks bits. Buying a Cell,
  Chip or Bank architecture still gives one free pulse of the new tier.
- Click (or tap) a bit to break it yourself.
- A `1` gives 3 CPU Cycles. A `0` gives 1 CPU Cycle.
- Each Cell uses one of 10 cyclic visual bit patterns on a 32 x 24 grid.
  Only the 512 active bits count; empty pattern holes have no bit and let pulses pass.
- From Cell 3, some bits are **protected**. They have a steel frame and one pip
  for each hit they can still take. They pay more: reward x their health.
  Deeper Cells have more of them, and tougher ones (up to 6 hits).
- **Shields** are steel plates over a rectangle of bits. They block pulses,
  clicks and blasts. Every hit or click knocks off the nearest **Pin**. With no
  Pins left the plate is loose, and the next hit drops it, exposing the bits.
- Use the four tabs on the right (below the game on small screens). **Shop** sells
  upgrades in three sections. **Permanent Pulses** shows Normal Pulse with its
  **+ Damage**, **+ Speed** and **+ Size** upgrades nested below, and Blast Pulse
  with its own **+ Damage**, **+ Speed** and **+ Size** upgrades nested below;
  each group of sub-upgrades appears after the first pulse of that type.
  **Temporary Pulses** shows the Piercing Pulse purchase (with **Auto-buy**) and
  its **+ Damage**, **+ Speed** and **+ Size** upgrades nested below after the
  first temporary Piercing Pulse. **Manual Click** comes last with Click Size
  and Click Bonus. The three main pulse buttons show a pulse icon. Sub-upgrades
  stay visible for the rest of the run once unlocked. Upgrade prices stretch
  across the whole run: the first minutes stay cheap
  and fast, while finishing every capped upgrade takes tens of millions of CPU
  Cycles spread over thousands of Cells. A temporary
  **Piercing Pulse** lasts until the current Cell is cleared: buy up to three per
  Cell, or turn on **Auto-buy** to buy one when each new Cell starts. Blast still
  breaks a 3 x 3 area.
- **Arch.** shows the four architecture tiers in order: **Bit Architecture**
  (the classic 32 x 24 board of 512 bits), **Cell Architecture** (a 4 x 4 Chip
  of 16 Cells), **Chip Architecture** (an 8 x 8 Chip of 64 Chips) and **Bank
  Architecture** (a 5 x 2 Bank of 10 Banks). Each card shows its state
  (Completed, Active, Ready or Locked), requirements and cost. Buying the Ready
  tier switches the board and pulses to that tier, removes all previous pulses,
  resets the new tier's pulse stats and gives one free pulse. Higher tiers have
  their own shop group after the first pulse and their own pulse icons. The Bank
  tier starts with already completed Banks from the current run.
- **Awards** shows 19 goals in four groups. Each one pays CPU Cycles once
  when completed and shows a short notice on screen.
- **System** unlocks **Reboot** after you clear Bank 00 (64 KB). Rebooting starts a
  fresh run from Cell 1 and earns BIOS Chips for the memory cleared this run:
  the square root of the cleared KB (8 chips at 64 KB, 25 at 640 KB). Each chip
  adds a permanent +4% CPU Cycles bonus, including click bonuses and offline
  progress (achievement rewards stay fixed). Reboot keeps your BIOS Chips, cycle
  bonus, reboot count, achievements, best record, closed tips and settings, but
  resets the Cell, CPU Cycles, shop upgrades, click bonuses and Piercing, and
  removes temporary and Blast pulses. A confirmation dialog pauses the game and
  lists what resets and what you keep before you confirm.
- Clear Cell 10,240 to finish the System and open the **victory** modal: a short
  closing dialogue with the pixel portrait and a summary of Cells cleared
  (10,240 / 10,240), BIOS Chips including pending ones, Reboots and lifetime CPU
  Cycles. **REBOOT SYSTEM** reboots right away (25 BIOS Chips at 640 KB) without
  a confirmation dialog. **TITLE SCREEN** saves the completed run and returns to
  the menu, where **CONTINUE GAME** reopens the victory modal and **NEW GAME**
  starts over from scratch (only the best record remains). If offline progress
  reaches 640 KB, collect the offline summary first; victory opens right after.
- Click the **Location** card in the HUD to open the **640K RAM Map**. It starts
  with the whole System, and you can zoom into Banks, Chips and Cells. Right-click
  or use the breadcrumbs to zoom out. Gameplay pauses while the map is open; click
  the active Cell to go back to play.
- Protected bits slow down special pulses: a Blast Pulse only explodes when
  the first bit breaks, and a Piercing Pulse hits each bit once per pass.
  Clicks always do 1 damage.
- Clear all 512 active bits to move to the next Cell.
- The game is saved in your browser (`localStorage`) every 5 seconds, after each
  purchase and when you leave the page, with the last moment the page was
  visible. Pulses restart from the bottom.
- Sounds start after your first click or key press (a browser rule). Use the
  **Sound** button at the top to turn them off; the choice is remembered.
- Use the **EN | ES** selector next to the Sound button (also inside the title
  screen) to switch between English and Spanish. The whole interface changes
  instantly without reloading or losing progress, and the choice is remembered.
- **Reset game** erases the save. Click it twice to confirm.
- After at least 1 minute away, **CONTINUE GAME** estimates the progress made
  while the page was closed, up to 8 hours at 65% efficiency, and shows a summary
  to collect. Only permanent pulses of the active architecture tier count.

## Excavation Mode

- Choose **EXCAVATION MODE** on the title screen, then **NEW GAME** or
  **CONTINUE GAME** when an Excavation save exists.
- Instead of separate boards, mine one 2560 x 2048 map of 5,242,880 bits. You
  start with an 8 x 6 cave and no pulses. Click or tap a nearby bit to mine it;
  manual mining can reach bits within two map positions of the excavated area.
  A `0` gives 1 CPU Cycle and a `1` gives 3 CPU Cycles.
- Drag the map to pan without mining. Use the mouse wheel over the map to
  zoom around the pointer, or the **+** and **-** buttons to zoom. **CENTER**
  takes the camera back to the starting position.
- In **Shop**, buy a Normal Pulse for 20 CPU Cycles to start automatic mining.
  Normal and Blast Pulses are permanent; Piercing Pulses last 18 seconds.
  Each pulse type unlocks its own Damage, Speed and Size upgrades after the
  first purchase. **Click Size** increases the manual mining area;
  **Click Bonus** adds a CPU Cycle per manual bit per upgrade level.
- The Excavation HUD shows bits excavated, KB liberated, completion percentage
  and CPU Cycles. The **System** tab shows Excavation statistics and has its own
  **Reset excavation** button, which requires a second click to reset the run.
  The Classic Architecture tab is not used in Excavation.
- Excavation saves its map, CPU Cycles, pulse types, upgrade levels and
  achievements in its own browser save. It saves periodically during play and
  after shop purchases. Use **RETURN TO TITLE** to save before leaving, then
  choose Excavation and **CONTINUE GAME** to resume. Starting or resetting an
  Excavation run does not erase Classic progress.

[Back to README](../README.md)
