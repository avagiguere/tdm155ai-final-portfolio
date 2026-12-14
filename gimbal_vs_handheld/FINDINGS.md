# Gimbal vs. Handheld on Gliding Surfaces

**Source footage**
- **Gimbal:** IMG_0526 (Harvard rink, indoor ice, iPhone 17)
- **Handheld phone:** IMG_2434, IMG_2412, IMG_2840 (frozen lake), IMG_3321, IMG_3330 (ski slope)

## Files in this folder
| File | What it shows |
|---|---|
| `01_gliding_follow_side_by_side.mp4` | 6 s of each method while gliding and following people: gimbal (rink), phone (lake ice), phone (ski snow) |
| `02_hard_moments_side_by_side.mp4` | 4 s of each method at its roughest: gimbal fast pan, phone puck chase, phone selfie flip while skiing |
| `clips/A–E` | Matched 6 s gliding clips (720×1280, 30 fps, with audio) |
| `clips/S1–S3` | Matched 4 s "stress test" clips |

## How shake was measured
I tracked motion in every frame with ffmpeg's `vidstabdetect`. From that I computed:
- **Camera motion:** how far the image moves per frame, on average. This counts intentional pans and follows.
- **Shake:** the frame-to-frame motion left over after smoothing out the intended path (RMS, in pixels at 360 px wide). This is the jitter you notice.
- **Vertical shake:** the up-and-down part of that jitter, which comes from strides, bumps, and pushes.
- **Shake per unit motion:** shake divided by camera motion. Lower means smoother for how much the camera is moving.

| Clip | Method / surface | Shake | Vertical | Camera motion | Shake ÷ motion | Frames with shake over 3 px |
|---|---|---|---|---|---|---|
| A | Gimbal / rink ice | 3.9 | 1.6 | **15.6** | **0.25** | 20% |
| B | Phone / lake ice | 0.4 | 0.3 | 1.5 | 0.30 | 0% |
| C | Phone / lake ice | 0.4 | 0.2 | 0.6 | 0.71 | 0% |
| D | Phone / ski snow | 3.0 | 1.2 | 8.9 | 0.34 | 23% |
| E | Phone / ski snow | 0.6 | 0.3 | 1.2 | 0.50 | 0% |
| S1 | Gimbal / fast pan | 8.9 | **2.6** | 20.9 | 0.43 | 48% |
| S2 | Phone / snow, selfie flip | 19.9 | 13.7 | 18.1 | 1.10 | 83% |
| S3 | Phone / ice, puck chase | 8.6 | 6.3 | 16.2 | 0.53 | 83% |

## Key findings

### Similarities
1. **Gliding already acts like a dolly.** While the operator was simply gliding, the handheld clips were very smooth: shake of about 0.4–0.6 and no shaky frames (clips B, C, E). Skates and skis remove the up-and-down bob that walking puts into footage. That supports your hypothesis.
2. **Both methods break down in the same moments:** fast whip pans, turning the camera to film yourself, and pointing down at the puck or snow. Even the gimbal had nearly half its frames shaky in its roughest stretch (S1).
3. **Both keep the subject in frame when following** someone ahead at a steady distance (A, B, D).

### Differences
1. **The gimbal lets you move the camera and still stay smooth.** In clip A the camera moves about 10× more than in the handheld gliding clips (15.6 vs. 1.5). It sweeps around players at ice level and still has the lowest shake for its motion (0.25). Handheld footage only stays smooth when you hold the phone still and let the glide carry the shot.
2. **The gimbal mostly removes vertical shake.** Across the whole gimbal video, side-to-side shake (4.9) is much larger than vertical shake (1.7). The handheld lake clips are the reverse (for example IMG_2412: 0.8 side-to-side vs. 2.6 vertical). In the hard moments, vertical shake was 2.6 for the gimbal versus 6.3–13.7 for the phone.
3. **Where the gimbal still shakes, it is side-to-side.** That comes from the motor catching up during fast pans, not from bumps. It looks like a smooth whip rather than jitter, which reads as intentional.
4. **Handheld footage gets shaky quickly when you do something.** Adjusting your grip, reaching for the puck, or flipping to selfie made clips go from 0.4 to 8.6–19.9 shake within a second.
5. **Low camera angles:** the gimbal clip holds a steady view near ice level while skating right beside players. The handheld clips stay at chest height and further back.

## What to highlight in your presentation
- **Headline:** *"On ice and snow, the surface stabilizes the phone and the gimbal stabilizes the operator."* Gliding gives you smooth motion forward. The gimbal gives you freedom to pan, circle, and go low without shake.
- Show `01_gliding_follow_side_by_side.mp4` first. All three look good, which surprises people and proves the gliding-surface idea.
- Then show `02_hard_moments_side_by_side.mp4`. That is where the gimbal earns its cost.
- Include the **shake ÷ motion** number. Raw shake alone makes the still handheld clips look "better" only because the camera barely moved.
- Mention the **vertical vs. side-to-side** split. It explains *why* gimbals work (they cancel vertical bounce and tilt).

## Caveats (be upfront about these)
- **The phones differ.** The gimbal clip was shot on an iPhone 17 and the handheld ski clips on an iPhone 15. The lake clips' metadata doesn't name the device. Both iPhones have built-in stabilization, so this compares gimbal + iPhone stabilization against iPhone stabilization alone.
- **The locations differ:** an indoor rink (smooth, Zamboni-cleaned, even lighting) versus a cracked outdoor lake and groomed slopes. A fair test would film both methods on the same surface, doing the same move.
- **There is only one gimbal clip,** and it is the only one with aggressive camera moves. Some of the difference comes from shooting style as well as the equipment.
- The numbers are relative. They are useful for comparing these clips with each other, not as absolute measures.
- **Next time:** film the same 10 s skating follow twice (gimbal, then handheld) on the same ice and phone. Do the same on skis.
