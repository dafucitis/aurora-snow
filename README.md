# Aurora Snow

An animated backdrop mod for the Claude desktop app (Code tab).

A winter night behind the chat. Separate aurora curtains drift across the sky, green at their lower edge and fading up into blue, violet or deep red. Two hang low over the hills and two hang higher up, and they wander and change colour slowly. Below, two snowy ridges are lined with tall spruces carrying snow on their branches, and the hills and trees pick up a dim glow from whichever curtain is overhead. Snow falls through all of it in five layers, from a fine distant dust to big soft flakes drifting past close up, blown about by slow gusts.

![Aurora Snow: green, blue and red aurora curtains over snowy hills lined with spruces, snow falling](media/scene.jpg)

<p align="center">
  <img src="media/snowfall.webp" width="400" alt="Snow falling past snow-laden spruces with a green glow on the hills">
  <br><em>Snow falling, close up</em>
</p>

The pictures above are drawn from the same maths as the mod; in the app the chat sits on top, with light frosted glass behind the text.

Free to use, made by [Well Plaid](https://www.youtube.com/@wellplaid).

## Install

**In the Claude desktop app:** click **+** next to the prompt box, then **Plugins**, then **Add marketplace**, and enter:

```
dafucitis/aurora-snow
```

Then **Add plugin** and pick **aurora-snow**.

**From a Claude Code terminal session:**

```
/plugin install aurora-snow --marketplace dafucitis/aurora-snow
```

Answer `y` to add the marketplace, then pick a scope (user scope is the default).

**From a shell:**

```
claude plugin install aurora-snow --marketplace dafucitis/aurora-snow
```

After installing, fully quit the Claude app (right-click its icon in the system tray or menu bar and choose Quit) and open it again.

## Notes

- The moving backdrop draws in the desktop and mobile apps. A terminal session has no backdrop to draw on, so there it does nothing.
- It runs on the graphics chip, not the processor. On a slow graphics chip the app draws it at a slightly lower resolution; the aurora and snow are soft, so it's hard to notice.
- If your system is set to reduce motion, you get a still picture of the same scene.
- If your computer gets very busy, the app may pause the animation and show that still picture instead. Quit and reopen the Claude app to start it moving again.
- Only one backdrop shows at a time. If you have another backdrop mod installed, disable it to see this one.

## License

MIT
