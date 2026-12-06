# Performance

Android emulator: Pixel 4a, API 36, Expo Go development build. The catalogue loaded and the detail overview opened. With emulator Wi-Fi and mobile data disabled, the cached list and offline banner remained visible; connectivity was restored afterwards. See `screenshots/android-list.png`.

`adb shell dumpsys meminfo host.exp.exponent` reported 300,555 KiB total PSS while the app was running. This includes Expo Go, is not a release-build measurement, and exceeds the assignment's 150 MB target. An Android production export produced a 2.6 MB Hermes bundle (26 additional assets). A short emulator scroll sample from `gfxinfo` recorded 16 frames, 14 janky, with median 73 ms. This small software-rendered Expo Go sample does not prove release performance, and does not meet the 60 fps target. A release build profile remains necessary.

FlatList now uses an initial render of 6, batches of 8, and a 5-viewport window. Queued or in-flight image downloads are canceled when their component unmounts. These settings can trade memory for blank rows on fast scroll and need release-device validation.

iOS simulator: EAS Release build `dd54d774-6b6c-4a99-b041-14f836ca697a`, iPhone 17 simulator, iOS 26.0. The catalogue loaded successfully. The simulator process RSS sampled using `ps` was 235,136 KiB (approximately 230 MiB); RSS is not directly comparable to the physical-device memory target. An Instruments App Launch trace was captured, but the exported lifecycle table contained no timing rows, so time to interactive was not established. A subsequent layout-only change fixed clipping in the group-filter row. A release-device startup, scrolling and memory profile is still needed.

The later EAS simulator Release build `44925279-4d8d-41aa-80a8-68bbf30f7d37` also loaded the cached catalogue and displayed the group filters. A `ps` sample approximately three seconds after launch reported 296,112 KiB RSS (approximately 289 MiB). This is a simulator process measurement, not physical-device memory or an interactive-startup measurement. Scrolling FPS and the under-3-second interactive target remain unverified.

After memoizing list rows, EAS simulator Release build `61307509-aa50-4183-9eed-33b6257a03cf` loaded the cached list. A `ps` sample approximately three seconds after launch reported 303,280 KiB RSS (approximately 296 MiB). These isolated simulator RSS samples are not controlled benchmarks and do not demonstrate a memory improvement. The memoization is intended to avoid rerendering unchanged rows during screen state changes; frame-rate impact has not been measured. Physical-device release profiling remains necessary for all three targets.

After reducing the list window and adding image-download cancellation, simulator Release build `9db36257-832a-4ee1-9a11-fffdce57f599` loaded the cached list. A `ps` sample at approximately three seconds was 265,984 KiB RSS (about 260 MiB). The samples are single simulator observations under uncontrolled conditions, not proof of a reduction or of meeting the 150 MB physical-device target. A short Android Expo Go sample after the change showed 22 of 22 frames classified as janky; software rendering, workload and sample size prevent comparison to a release target. No reliable interactive-startup or sustained scrolling FPS measurement was captured.

## Physical Android release measurement

Samsung SM-S948B, Android 17, EAS APK build `eca696ed-a972-4399-bbb3-47bce1ab3383`, 6 December 2026. The catalogue was synced before testing. Two `am start -W -S` cold launches reported Android `TotalTime` of 124 ms and 194 ms. This is the system's first-display timing, not React Native time to interactive. A subsequent launch plus UI hierarchy capture took 3,109 ms end-to-end and showed cached breed rows; hierarchy capture overhead prevents concluding whether the interactive target was met.

After resetting `gfxinfo`, ten automated swipes and the subsequent capture produced 807 frames, three reported janky (0.37%), median 14 ms, 90th/95th percentile 17 ms, and 99th percentile 19 ms. The collection interval also included time outside the swipes, and Android's deadline-based jank statistic is not a direct sustained FPS measurement. It does not establish 60 fps across the whole catalogue.

`dumpsys meminfo` reported 269,984 KiB PSS near startup and 235,898 KiB PSS after the second scroll run (approximately 264 and 230 MiB respectively); both exceed 150 MB. These are point samples, not a peak or full-session profile. Android Studio profiler screenshots and a repeatable time-to-interactive and sustained-FPS trace remain outstanding.

For a follow-up baseline, the same Release app was force-stopped and relaunched with cached data; after ten seconds it reported 188,745 KiB PSS (about 184 MiB). A subsequent experimental Release build `74e0041c-04e9-49a1-830b-33257c0adc4d` requests RGB decoding for list thumbnails on Android and early resizing on iOS. The device disconnected before the comparison, so its effect and visual quality remain unverified. The decoder may ignore the requested format, and RGB decoding can reduce color precision or omit transparency.

On reconnecting the Samsung on 6 December 2026, the experimental build was installed over the existing app and measured with the cached catalogue. Android reported 154 ms to first display, followed by a point sample of 202,589 KiB PSS (about 198 MiB). After ten automated swipes, `gfxinfo` reported 475 frames, 2 deadline-janky (0.42%), median 17 ms and 95th percentile 18 ms; a subsequent memory sample was 229,063 KiB PSS (about 224 MiB), including 88,708 KiB attributed to graphics. These samples exceed the 150 MB target, are not a controlled comparison, and do not establish sustained 60 fps or interactive startup time. Android Studio reported that Android platform 36 was missing when opening the APK; profiler screenshots remain outstanding. This experimental build predates the per-breed offline download feature.

### Samsung display resolution comparison

The release with the smaller list window, EAS build `bf3db4ac-9753-48c9-ba32-baf5affb9610`, was tested twice at each resolution with the cached catalogue. Each run cold-launched the process, swiped ten times through the list, entered a breed gallery, swiped three times horizontally, and returned to the list. The run order was 1440p, 1080p, 1080p, 1440p. The 1080p override reduced both display size and density by 25% to preserve the layout dimensions. The original 1440 × 3120 size and 600 dpi were restored and verified.

| Display | Highest sampled total PSS across each run | Window buffers reported by `gfxinfo` | List deadline-janky frames |
| --- | --- | --- | --- |
| 1440 × 3120 | 312,525 and 310,946 KiB (305 and 304 MiB) | 72,160 KiB in both runs | 6/631 and 3/636 |
| 1080 × 2340 | 196,885 and 198,817 KiB (192 and 194 MiB) | 40,288 KiB in both runs | 2/640 and 4/627 |

Both resolutions exceeded 150 MB. The 1080p override reduced the reported window buffers by 31,872 KiB (31 MiB). The larger change in total PSS also includes shifts in other memory categories. A post-flow 1440p snapshot showed 72,160 KiB EGL, 58,524 KiB GL, and 87,284 KiB native heap PSS. These are sampled measurements. Short-lived peaks may be higher, and the frame counts do not establish sustained FPS.

A further 1440p comparison used the same flow on wider-window build `30242e6a-806a-45de-a055-e67555811018` and then repeated it on the smaller-window build. The highest samples were 236,911 KiB (231 MiB) and 312,896 KiB (306 MiB), respectively. The smaller window did not demonstrate a memory benefit in this comparison. Both builds used the horizontal gallery.

### Samsung memory isolation

A separate release APK (`de52d68d-5d5f-48ff-bbb4-18d7f33a6c3e`) tested four modes on the same phone at 1440p. The blank mode was confirmed in the device UI. Each other mode ran the same list and horizontal gallery workflow once.

| Mode | Highest sampled total PSS | Highest gallery sample |
| --- | --- | --- |
| Blank React Native screen | 125,423 KiB (122 MiB) | — |
| Catalogue and gallery with photos disabled | 246,395 KiB (241 MiB) | 237,626 KiB (232 MiB) |
| Regular catalogue and gallery | 311,233 KiB (304 MiB) | 306,451 KiB (299 MiB) |
| Explicit decode caps and at most three adjacent gallery photos | 343,660 KiB (336 MiB) | 277,052 KiB (271 MiB) |

Photos were a significant part of the measured footprint, and the text-only flow still exceeded the assignment budget. The explicit decode experiment lowered the gallery sample and raised the highest sample across the whole flow. This experimental decoder was kept out of the app. The vertical gallery uses the smaller source files directly.

### Vertical gallery release

EAS release `d37abe97-d916-49cf-94b4-c66ead9e8fa6` was installed and tested on the Samsung. It uses 144 dp previews in a vertical list. One checked API photo had a 200 × 200 thumbnail and a 450 × 600 medium variant. Both Android and iOS production bundles exported successfully. On the Android emulator, a saved gallery still displayed its previews after both Wi-Fi and mobile data were disabled. Networking was restored after the test.

| Display | Highest sampled total PSS | Highest gallery sample | List deadline-janky frames |
| --- | --- | --- | --- |
| 1440 × 3120 | 319,221 KiB (312 MiB), during startup | 305,390 KiB (298 MiB) | 3/638 |
| 1080 × 2340 | 191,130 KiB (187 MiB), during startup | 188,496 KiB (184 MiB) | 2/638 |

The 1080p run had a lower sampled peak than either horizontal-gallery 1080p run. The 1440p peak was higher than both original horizontal-gallery runs and occurred before entering the gallery. These are single runs of the new build. They do not establish a repeatable overall memory reduction or satisfy the 150 MB target. The phone was restored to its original resolution and density, with the vertical gallery release installed.

### 60 fps scrolling target

Android Perfetto FrameTimeline captured actual SurfaceFlinger presentation times for the app's main window on the same Samsung release at 1440 × 3120. The test counted distinct presented frames in four scripted active-scroll windows per screen. Each window excluded the first and last 350 ms of its gesture. The list used the cached catalogue. The Alaskan Klee Kai gallery was opened by deep link and scrolled in both directions.

| Screen, default display settings | Presented frames | Mean during active scroll | Fewest frames in a complete one-second window | 95th-percentile presentation gap |
| --- | ---: | ---: | ---: | ---: |
| Breed list | 1,597 in 13.33 s | 119.8 fps | 119 | 8.33 ms |
| Vertical gallery | 1,594 in 13.34 s | 119.5 fps | 118 | 8.33 ms |

The list was tested again with a temporary 60 Hz peak refresh rate at the same resolution. It presented 804 frames in 13.38 seconds of active scrolling (60.09 fps). Each complete measured second contained 60 frames and the 95th-percentile presentation gap was 16.67 ms. Point memory samples after launch and after scrolling were 283,091 KiB (276 MiB) and 268,085 KiB (262 MiB) PSS. The 150 MB target was exceeded even at the 60 Hz setting. The phone's previous refresh rate setting was restored and verified.

These results cover the scripted Android gestures on this phone. iOS sustained frame rate remains unmeasured.

### Full catalogue traversal and cached startup

On the Samsung, release `d37abe97-d916-49cf-94b4-c66ead9e8fa6` scrolled from Alaskan Klee Kai to Tibetan Mastiff across the unfiltered 283-breed catalogue. Perfetto matched 2,624 presented frames in 21.95 seconds of active swipe windows, averaging 119.54 fps. The lowest measured swipe was 110.71 fps and the 95th-percentile presentation gap was 8.33 ms. The desktop screenshots show the [FrameTimeline recording](profiling/android-full-list.jpg) and [PSS samples during the traverse](profiling/android-scroll-memory.jpg). PSS peaked at 336,740 KiB (329 MiB), above the target. Sampling ran alongside the trace and does not capture every transient allocation.

In a separate cached cold-launch trial of the same release, the app accepted a tap in Search and showed the keyboard within 1.58 seconds of the launch command. This establishes an upper bound for that interaction in one trial. The newer compact-index release has not yet been measured on the Samsung.
