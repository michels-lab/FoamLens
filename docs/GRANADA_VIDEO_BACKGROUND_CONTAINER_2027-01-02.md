# Granada — original scientific video background lifecycle and serialized playback proof (2027-01-02)

Base: `5bfbc5e2b6b302991cb98cb443bdf61cb6b11308`. Stable public v1.8.40 unchanged. Progress remains 8/15 (53%). The owner reported export slowing/stopping outside the foreground and playback stutter. The existing #498 fixed wall-clock capture; do not regress that implementation.

## Reproduced source gaps and corrections
- Existing per-frame `vaDelay(0)` used a timer even while minimized; source negative with a timer trap reproduced the dependency. Posted MessageChannel tasks now yield without waiting on paint or zero-delay timers; close both ports. Native WebView2 still owns its background environment switches; synthetic scheduling is not a physical proof.
- MP4 metadata was after mdat; move moov before media, recompute the one-chunk offset, verify serialized timescale, duration, sample table, contiguous payload and absence of composition offsets/fragments for the FoamLens fixed-clock output. Generic imported MP4 count validation remains unchanged.
- WebM previously verified signature, first-frame decode and duration but not serialized cluster clocks/count. Verify the generated one-track layout, timecode scale, duration, dimensions, track/default duration, every original timestamp/block and complete payload boundaries before save. Keep explicit AVI fallback and actual encoding clock.
- Mirror real preparing/rendering frame count in dialog and background job, explain finalizing/validating, preserve cancel/restore and scientific annotations. Native smoke now requires both progress surfaces and fixed-container evidence when MP4/WebM is used.

## Executed local
Node v24: 43/43 on animation-avi-fallback and scientific-annotations tests (includes FFmpeg/ffprobe decoding 201 distinct synthetic AVC/VP8 frames at 30 FPS; packet timestamps, duration 6.70 s and decoded frame hashes preserved; AVI decode; corrupt MP4 clocks/offset/size, WebM timestamp/count/truncation, cancellation and hidden scheduler negative). Exact main files downloaded via authenticated GitHub connector; actual git network access had certificate failure. No private case data used. Windows native gate pending.

Independent #529: fixed outdated stress test fixtures to require actual list closure, preserve 220k/24k/64-state stress and reject excess/missing values; 11/11 real Node locally. Original failure run 53271726732 step "Stress-test large incremental datasets"; corrected head 790b7057584801f4b6f4d6fabd2fa105f6619796. No release or owner visual acceptance claimed.
