import { useTranslation } from 'react-i18next'
import { Icon } from '../../../components/Icon.tsx'
import { PLAYBACK_SPEEDS, type PlaybackSpeed, type Timeline } from '../../../engine/timeline.ts'
import { useDisplaySettings } from '../displaySettings.ts'
import { useTimelineState } from '../useTimeline.ts'

function format(seconds: number) {
  return seconds.toFixed(1)
}

/** Play / pause / replay / loop / frame step / timeline scrubbing / speed. */
export function PlaybackControls({ timeline }: { timeline: Timeline }) {
  const { t } = useTranslation()
  const state = useTimelineState(timeline)
  const setSpeed = useDisplaySettings((s) => s.setSpeed)
  const setLoop = useDisplaySettings((s) => s.setLoop)

  const changeSpeed = (speed: PlaybackSpeed) => {
    timeline.setSpeed(speed)
    setSpeed(speed)
  }

  return (
    <div role="group" aria-label={t('viewer.controls')} className="flex flex-wrap items-center gap-x-2 gap-y-2 border-t border-line px-2 py-2 sm:px-3">
      <div className="flex items-center">
        <button type="button" className="btn-icon" onClick={() => timeline.stepFrames(-1)}>
          <Icon name="stepBack" className="size-4" title={t('viewer.stepBack')} />
        </button>
        <button type="button" className="btn-icon" onClick={() => timeline.toggle()}>
          <Icon name={state.playing ? 'pause' : 'play'} title={state.playing ? t('viewer.pause') : t('viewer.play')} />
        </button>
        <button type="button" className="btn-icon" onClick={() => timeline.stepFrames(1)}>
          <Icon name="stepForward" className="size-4" title={t('viewer.stepForward')} />
        </button>
        <button type="button" className="btn-icon" onClick={() => timeline.replay()}>
          <Icon name="replay" title={t('viewer.replay')} />
        </button>
        <button
          type="button"
          className="btn-icon"
          aria-pressed={state.loop}
          onClick={() => {
            timeline.setLoop(!state.loop)
            setLoop(!state.loop)
          }}
        >
          <Icon name="loop" title={t('viewer.loop')} />
        </button>
      </div>
      <label className="flex min-w-40 flex-1 items-center gap-2">
        <span className="sr-only">{t('viewer.timeline')}</span>
        <input
          type="range"
          className="h-2 w-full cursor-pointer accent-[var(--aca-accent)]"
          min={0}
          max={state.duration}
          step={1 / state.fps}
          value={state.time}
          aria-valuetext={t('viewer.timeValue', { current: format(state.time), total: format(state.duration) })}
          onChange={(e) => timeline.seek(Number(e.target.value))}
        />
        <span className="w-20 shrink-0 text-right font-mono text-xs tabular-nums text-muted" aria-hidden="true">
          {format(state.time)} / {format(state.duration)}
        </span>
      </label>
      <label className="flex items-center gap-1.5 text-sm">
        <span className="text-muted">{t('viewer.speed')}</span>
        <select
          className="input w-auto py-1"
          value={state.speed}
          onChange={(e) => changeSpeed(Number(e.target.value) as PlaybackSpeed)}
        >
          {PLAYBACK_SPEEDS.map((speed) => (
            <option key={speed} value={speed}>
              {speed}×
            </option>
          ))}
        </select>
      </label>
    </div>
  )
}
