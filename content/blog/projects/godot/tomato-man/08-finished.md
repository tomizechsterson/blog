+++
title = "And That's a Wrap for Tomato Man"
date = 2026-01-05T12:05:00
description = "We've gone far enough with this one"

[taxonomies]
tags = ["godot", "devlog", "tomato-man", "platformer"]

[extra]
summary = "Wrapping up Tomato Man: enemies that take two hits, sounds and music, and a look back at reaching the tutorial-sized goal."
+++

This looks to me like a fine place to put a bow on this project. Since last time, we've enhanced the enemy interaction a bit,
and added sounds and music. Specifically, regarding the enemies, they now take two hits to be defeated[^1], and the mushroom
now hides after being hit. Also, most of the things that can happen in the game have their respective sound play when they
happen, so we're looking, and even sounding, a lot more like a game now.

With this last achievement, I believe we're now easily in tutorial-size territory, which was the original goal all along. We
may not have implemented everything in our Now Next Never[^2], but I think we still did quite good. This plays like a game,
has acceptable handling, and even has a closed loop. There's also a couple glaring bugs (don't attack _too_ much...), which
honestly, would be weird if there wasn't.

So this was fun; it was a thing. I'm pretty sure I'm better at this Godot stuff than before, thankfully. Hopefully, I'll
find something else to do now, and further hopefully, it'll be even remotely blog-worthy. There are a few possibilities in
my head at the moment, so some good ol' fashioned analysis paralysis is in my near future. I'll make working through that my
next priority, so while I do that - until next time!

[^1]: Had to make use of the hit sound and animations somehow

[^2]:
    Sure, technically, we did implement the Now, but if I only said "Next Never", we'd miss out on some alliteration, and
    we can't have that
