import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState, type KeyboardEvent, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import { useShallow } from 'zustand/react/shallow'
import { ErrorBoundary } from '../../components/ErrorBoundary.tsx'
import { Icon } from '../../components/Icon.tsx'
import type { ViewPreset } from '../../engine/camera.ts'
import { Timeline } from '../../engine/timeline.ts'
import { getModel } from '../../lib/content.ts'
import { pick } from '../../lib/localize.ts'
import type { Locale } from '../../schema/common.ts'
import type { Entry } from '../../schema/entry.ts'
import type { AircraftModel } from '../../schema/model.ts'
import { prefersReducedMotionNow, useIsDark, useReducedMotion } from '../../stores/preferences.ts'
import { AnnotationCaptions } from './AnnotationCaptions.tsx'
import { PlaybackControls } from './controls/PlaybackControls.tsx'
import { ViewToolbar } from './controls/ViewToolbar.tsx'
import { selectToggles, useDisplaySettings } from './displaySettings.ts'
import type { ViewRequest } from './scene/CameraRig.tsx'
import { StaticIllustration } from './StaticIllustration.tsx'
import { useAnimationClip } from './useAnimationClip.ts'
import { isWebGLAvailable } from './webgl.ts'

const ViewerCanvas = lazy(() => import('./ViewerCanvas.tsx'))

function Overlay({ children }: { children: ReactNode }) {
  return <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 p-4 text-center text-sm text-muted">{children}</div>
}

/**
 * 3D illustration of an entry with playback, view and display controls.
 * One timeline drives every object, so all controls stay in sync.
 */
export function ManeuverViewer({ entry, lang, backTo = '/' }: { entry: Entry; lang: Locale; backTo?: string }) {
  const { t } = useTranslation()
  const animationId = entry.animation?.id
  const clipState = useAnimationClip(animationId)
  const reducedMotion = useReducedMotion()
  const dark = useIsDark()
  const display = useDisplaySettings(useShallow(selectToggles))
  const [webgl] = useState(isWebGLAvailable)
  const [view, setView] = useState<ViewRequest>({ preset: 'default', nonce: 0 })
  const [canvasKey, setCanvasKey] = useState(0)
  const [contextLost, setContextLost] = useState(false)
  const [fullscreen, setFullscreen] = useState(false)
  const containerRef = useRef<HTMLDivElement>(null)

  const models = useMemo(() => entry.aircraft.map(getModel).filter((m): m is AircraftModel => Boolean(m)), [entry.aircraft])
  const [modelId, setModelId] = useState(models[0]?.id)
  const model = models.find((m) => m.id === modelId) ?? models[0]

  const clip = clipState.clip
  const timeline = useMemo(() => {
    if (!clip) return null
    const { speed, loop } = useDisplaySettings.getState()
    // Autoplay unless the user asked for reduced motion (read once when the clip loads).
    return new Timeline({ duration: clip.duration, fps: clip.fps, speed, loop, playing: !prefersReducedMotionNow() })
  }, [clip])

  useEffect(() => () => timeline?.pause(), [timeline])

  const requestView = useCallback((preset: ViewPreset) => setView((v) => ({ preset, nonce: v.nonce + 1 })), [])

  // Native fullscreen where supported, otherwise a fixed full-viewport layout (e.g. iOS Safari).
  useEffect(() => {
    const onChange = () => setFullscreen(document.fullscreenElement === containerRef.current)
    document.addEventListener('fullscreenchange', onChange)
    return () => document.removeEventListener('fullscreenchange', onChange)
  }, [])
  const toggleFullscreen = useCallback(() => {
    const element = containerRef.current
    if (!element) return
    if (document.fullscreenElement) void document.exitFullscreen()
    else if (fullscreen) setFullscreen(false)
    else if (element.requestFullscreen) element.requestFullscreen().catch(() => setFullscreen(true))
    else setFullscreen(true)
  }, [fullscreen])
  useEffect(() => {
    if (!fullscreen || document.fullscreenElement) return
    const onKey = (event: globalThis.KeyboardEvent) => event.key === 'Escape' && setFullscreen(false)
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [fullscreen])

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (!timeline || event.target !== event.currentTarget) return
    const step = event.shiftKey ? timeline.getState().fps : 1
    const actions: Record<string, () => void> = {
      ' ': () => timeline.toggle(),
      ArrowLeft: () => timeline.stepFrames(-step),
      ArrowRight: () => timeline.stepFrames(step),
      Home: () => timeline.seek(0),
      r: () => requestView('default'),
      R: () => requestView('default'),
      f: toggleFullscreen,
      F: toggleFullscreen,
    }
    const action = actions[event.key]
    if (action) {
      event.preventDefault()
      action()
    }
  }

  const name = pick(entry.name, lang)
  if (!animationId) return null
  if (!webgl) return <StaticIllustration entry={entry} lang={lang} notice={t('viewer.noWebgl')} />

  const trackLabels = clip?.tracks.map((track) => (track.label ? pick(track.label, lang) : name)) ?? []
  const annotationTexts = entry.annotations.map((a) => pick(a.text, lang))
  const retry = () => {
    setContextLost(false)
    setCanvasKey((k) => k + 1)
    clipState.retry()
  }
  const errorPanel = (message: string) => (
    <Overlay>
      <Icon name="alert" className="size-8 text-danger" />
      <p>{message}</p>
      <div className="flex gap-2">
        <button type="button" className="btn btn-primary" onClick={retry}>
          {t('viewer.retry')}
        </button>
        <Link to={backTo} className="btn">
          {t('entry.back')}
        </Link>
      </div>
    </Overlay>
  )

  return (
    <div
      ref={containerRef}
      className={
        fullscreen
          ? 'fixed inset-0 z-50 flex flex-col overflow-auto bg-surface'
          : 'overflow-hidden rounded-lg border border-line bg-surface'
      }
    >
      <div
        className={`relative ${fullscreen ? 'min-h-[50vh] flex-1' : 'aspect-[4/3] sm:aspect-video'}`}
        style={{ background: dark ? '#0d1117' : '#eef2f6' }}
        tabIndex={0}
        role="application"
        aria-roledescription={t('viewer.roleDescription')}
        aria-label={t('viewer.canvasLabel', { name })}
        aria-describedby={`shortcuts-${entry.id}`}
        onKeyDown={onKeyDown}
      >
        {clipState.status === 'loading' ? (
          <Overlay>
            <span role="status">{t('viewer.loading')}</span>
          </Overlay>
        ) : null}
        {clipState.status === 'error' ? errorPanel(t('viewer.loadError')) : null}
        {contextLost ? errorPanel(t('viewer.contextLost')) : null}
        {clip && timeline && !contextLost ? (
          <ErrorBoundary key={canvasKey} fallback={() => errorPanel(t('viewer.loadError'))}>
            <Suspense
              fallback={
                <Overlay>
                  <span role="status">{t('viewer.loading')}</span>
                </Overlay>
              }
            >
              <ViewerCanvas
                mode="viewer"
                clip={clip}
                timeline={timeline}
                model={model}
                palette={dark ? 'dark' : 'light'}
                trackLabels={trackLabels}
                display={display}
                annotations={entry.annotations}
                annotationTexts={annotationTexts}
                view={view}
                reducedMotion={reducedMotion}
                ariaLabel={t('viewer.canvasLabel', { name })}
                onContextLost={() => setContextLost(true)}
              />
            </Suspense>
          </ErrorBoundary>
        ) : null}
        <div className="absolute right-2 top-2 flex gap-1">
          <button type="button" className="btn-icon bg-surface/80 backdrop-blur" onClick={() => requestView('default')}>
            <Icon name="reset" title={t('viewer.resetView')} />
          </button>
          <button type="button" className="btn-icon bg-surface/80 backdrop-blur" onClick={toggleFullscreen}>
            <Icon name={fullscreen ? 'exitFullscreen' : 'fullscreen'} title={fullscreen ? t('viewer.exitFullscreen') : t('viewer.fullscreen')} />
          </button>
        </div>
      </div>
      {timeline ? <PlaybackControls timeline={timeline} /> : null}
      {timeline && display.annotations && entry.annotations.length ? (
        <AnnotationCaptions annotations={entry.annotations} timeline={timeline} lang={lang} />
      ) : null}
      <ViewToolbar
        onView={requestView}
        activeView={view.preset}
        models={models}
        modelId={model?.id}
        onModel={setModelId}
        lang={lang}
        hasAnnotations={entry.annotations.length > 0}
      />
      <p id={`shortcuts-${entry.id}`} className="border-t border-line px-3 py-2 text-xs text-muted">
        {t('viewer.shortcuts')}
      </p>
    </div>
  )
}
