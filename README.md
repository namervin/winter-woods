# Winter Woods: a Christmas theme for Claude

A cozy northern woods ski resort behind your Claude chat. It starts in autumn and turns to deep winter as your context window fills up. Compact, and the snow melts.

![Winter Woods in autumn, with low context](assets/autumn.png)
![Winter Woods snowed in, with high context](assets/snowed-in.png)
![New Year fireworks](assets/new-year.png)

## Install

Paste this into Claude Code:

```
Install the mod from https://github.com/namervin/winter-woods without a plugin marketplace.
Clone it to ~/claude-mods/winter-woods (or run git pull there if it exists), then back up
~/.claude/settings.json and add that folder to env.CLAUDE_CODE_PLUGIN_DIRS, keeping any
existing value and using this system's path list separator. Change nothing else, then tell
me to restart Claude.
```

Then quit Claude fully, reopen it, and start a new session. To update later, ask Claude to run `git pull` in that folder.

The scene draws in the Claude desktop and mobile apps. The terminal does not draw themes. It needs a Claude build that supports mods.

## What you get

* **Snow as a context meter.** It builds from 0 to 400k tokens, or to your model's context window if that is smaller. Leaves drop, pines and roofs whiten, drifts bank up around the sign.
* **Day and night.** The sky follows your local clock: sunrise from 6 AM, blue sky from 8 AM, sunset from 5 PM, moon and stars from 7 PM.
* **Melt on compact.** Compacting thaws the scene over a few seconds.
* **Countdown sign.** Christmas and New Year, counted in your local time, rolling over every year.
* **Fireworks.** When the New Year countdown ends, the sky lights up all New Year's Day.
* **A living scene.** Skiers on distant runs, a working chairlift, a log cabin with a turkey dinner in the window, a creek, a deer, birches, a snowman that appears as the snow builds.
* **Warm dark colors** with a frosted panel so your chat stays readable.

## Remove

Ask Claude to remove the winter-woods folder from `CLAUDE_CODE_PLUGIN_DIRS` in `~/.claude/settings.json`, then restart Claude.

## Notes

Unofficial fan project, not affiliated with or endorsed by Anthropic. MIT license.

Keywords: Claude theme, Claude Code theme, Claude Christmas theme, Claude holiday theme, winter theme, snow, countdown.
