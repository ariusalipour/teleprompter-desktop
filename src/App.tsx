import { useEffect, useMemo, useRef, useState } from 'react'
import { splitScript } from './features/parser/splitScript'
import type { TeleprompterState } from './types/teleprompter'

const storageKey = 'teleprompter-desktop-state-v2'

const defaultState: TeleprompterState = {
  script: '',
  currentLine: 0,
  fontSize: 30,
  isPlaying: false,
  wordsPerMinute: 160,
  textWidth: 35,
  mirror: false,
}

type AppTab = 'transcript' | 'teleprompter'

function readStoredState(): TeleprompterState {
  try {
    const raw = window.localStorage.getItem(storageKey)

    if (raw === null) {
      return defaultState
    }

    return {
      ...defaultState,
      ...JSON.parse(raw),
    }
  } catch {
    return defaultState
  }
}

function countWords(text: string) {
  const matches = text.trim().match(/\S+/g)
  return matches === null ? 0 : matches.length
}

function getLineDurationMs(text: string, wordsPerMinute: number) {
  const wordCount = Math.max(countWords(text), 1)
  const wordsPerSecond = Math.max(wordsPerMinute, 60) / 60
  const weightedWordCount = Math.pow(wordCount, 0.72)
  return Math.max((weightedWordCount / wordsPerSecond) * 1550, 1400)
}

function formatDuration(ms: number) {
  return `${(ms / 1000).toFixed(1)}s`
}

function App() {
  const [state, setState] = useState<TeleprompterState>(() => readStoredState())
  const [activeTab, setActiveTab] = useState<AppTab>('transcript')
  const [lineProgress, setLineProgress] = useState(0)
  const previousLineIdRef = useRef<string | null>(null)
  const lineProgressRef = useRef(0)

  const parsedLines = useMemo(() => splitScript(state.script), [state.script])
  const clampedIndex = parsedLines.length === 0 ? 0 : Math.min(state.currentLine, parsedLines.length - 1)
  const currentLine = parsedLines[clampedIndex]
  const nextLine = parsedLines[clampedIndex + 1]
  const playbackActive = parsedLines.length > 0 && state.isPlaying
  const currentLineDurationMs = currentLine
    ? getLineDurationMs(currentLine.text, state.wordsPerMinute)
    : getLineDurationMs('', state.wordsPerMinute)
  const currentTextWidth = `${state.textWidth}vw`
  const nextFontSize = `${Math.max(Math.round(state.fontSize * 0.42), 16)}px`

  useEffect(() => {
    const currentLineId = currentLine?.id ?? null

    if (previousLineIdRef.current !== currentLineId) {
      previousLineIdRef.current = currentLineId
      lineProgressRef.current = 0
      setLineProgress(0)
    }
  }, [currentLine?.id])

  useEffect(() => {
    lineProgressRef.current = lineProgress
  }, [lineProgress])

  function resetLineProgress() {
    lineProgressRef.current = 0
    setLineProgress(0)
  }

  useEffect(() => {
    window.localStorage.setItem(storageKey, JSON.stringify(state))
  }, [state])

  useEffect(() => {
    if (activeTab !== 'teleprompter' || !playbackActive) {
      return
    }

    const duration = Math.max(currentLineDurationMs, 1)
    const initialProgress = lineProgressRef.current
    const remainingDuration = Math.max(duration * (1 - initialProgress), 0)
    const startTime = performance.now()

    let frameId = 0
    const timeoutId = window.setTimeout(() => {
      resetLineProgress()
      setState((current) => {
        const nextIndex = Math.min(current.currentLine + 1, parsedLines.length - 1)
        return {
          ...current,
          currentLine: nextIndex,
          isPlaying: nextIndex < parsedLines.length - 1,
        }
      })
    }, remainingDuration)

    const tick = (now: number) => {
      const elapsed = now - startTime
      const nextProgress = Math.min(initialProgress + elapsed / duration, 1)
      lineProgressRef.current = nextProgress
      setLineProgress(nextProgress)

      if (nextProgress < 1) {
        frameId = window.requestAnimationFrame(tick)
      }
    }

    frameId = window.requestAnimationFrame(tick)

    return () => {
      window.clearTimeout(timeoutId)
      window.cancelAnimationFrame(frameId)
    }
  }, [activeTab, clampedIndex, currentLineDurationMs, parsedLines.length, playbackActive])

  useEffect(() => {
    if (activeTab !== 'teleprompter') {
      return
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.target instanceof HTMLTextAreaElement || event.target instanceof HTMLInputElement) {
        return
      }

      if (event.key === 'ArrowDown' || event.key === 'ArrowRight') {
        event.preventDefault()
        setState((current) => ({
          ...current,
          currentLine: Math.max(0, Math.min(current.currentLine + 1, Math.max(parsedLines.length - 1, 0))),
          isPlaying: false,
        }))
      }

      if (event.key === 'ArrowUp' || event.key === 'ArrowLeft') {
        event.preventDefault()
        setState((current) => ({
          ...current,
          currentLine: Math.max(0, Math.min(current.currentLine - 1, Math.max(parsedLines.length - 1, 0))),
          isPlaying: false,
        }))
      }

      if (event.key === ' ') {
        event.preventDefault()
        if (parsedLines.length > 0) {
          setState((current) => ({ ...current, isPlaying: !playbackActive }))
        }
      }

      if (event.key === '+') {
        event.preventDefault()
        setState((current) => ({ ...current, fontSize: Math.min(current.fontSize + 4, 96) }))
      }

      if (event.key === '-') {
        event.preventDefault()
        setState((current) => ({ ...current, fontSize: Math.max(current.fontSize - 4, 28) }))
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [activeTab, parsedLines.length, playbackActive])

  function updateScript(script: string) {
    resetLineProgress()
    setState((current) => ({
      ...current,
      script,
      currentLine: 0,
      isPlaying: false,
    }))
  }

  function resetPosition() {
    resetLineProgress()
    setState((current) => ({
      ...current,
      currentLine: 0,
      isPlaying: false,
    }))
  }

  function setPlayingState(nextPlaying: boolean) {
    if (parsedLines.length === 0) {
      return
    }

    setState((current) => ({
      ...current,
      isPlaying: nextPlaying,
    }))
  }

  function advanceLine(step: number) {
    resetLineProgress()
    setState((current) => ({
      ...current,
      currentLine: Math.max(0, Math.min(current.currentLine + step, Math.max(parsedLines.length - 1, 0))),
      isPlaying: false,
    }))
  }

  return (
    <main className="app-shell">
      <nav className="tab-row" aria-label="Primary views">
        <button
          type="button"
          className={activeTab === 'transcript' ? 'tab-button active' : 'tab-button'}
          onClick={() => setActiveTab('transcript')}
        >
          Transcript
        </button>
        <button
          type="button"
          className={activeTab === 'teleprompter' ? 'tab-button active' : 'tab-button'}
          onClick={() => setActiveTab('teleprompter')}
        >
          Teleprompter
        </button>
      </nav>

      {activeTab === 'transcript' ? (
        <section className="workspace-grid">
          <article className="panel editor-panel">
            <textarea
              className="script-input"
              value={state.script}
              onChange={(event) => updateScript(event.target.value)}
              placeholder="Paste script"
            />

            <div className="editor-options">
              <label>
                <span>F</span>
                <input
                  type="range"
                  min="28"
                  max="96"
                  value={state.fontSize}
                  onChange={(event) => {
                    setState((current) => ({
                      ...current,
                      fontSize: Number(event.target.value),
                    }))
                  }}
                />
                <span>{state.fontSize}px</span>
              </label>
              <label>
                <span>S</span>
                <input
                  type="range"
                  min="80"
                  max="240"
                  step="5"
                  value={state.wordsPerMinute}
                  onChange={(event) => {
                    setState((current) => ({
                      ...current,
                      wordsPerMinute: Number(event.target.value),
                    }))
                  }}
                />
                <span>{state.wordsPerMinute}</span>
              </label>
              <label>
                <span>W</span>
                <input
                  type="range"
                  min="35"
                  max="90"
                  value={state.textWidth}
                  onChange={(event) => {
                    setState((current) => ({
                      ...current,
                      textWidth: Number(event.target.value),
                    }))
                  }}
                />
                <span>{state.textWidth}vw</span>
              </label>
              <label className="checkbox-row">
                <input
                  type="checkbox"
                  checked={state.mirror}
                  onChange={(event) => {
                    setState((current) => ({
                      ...current,
                      mirror: event.target.checked,
                    }))
                  }}
                />
                M
              </label>
              <button type="button" className="primary" onClick={() => setActiveTab('teleprompter')}>
                Teleprompter
              </button>
            </div>
          </article>

          <article className="panel preview-panel">
            <div className="panel-header">
              <span className="panel-count">{parsedLines.length}</span>
              <button type="button" onClick={resetPosition}>
                Reset cue
              </button>
            </div>

            <ol className="line-list">
              {parsedLines.map((line) => (
                <li key={line.id}>
                  <button
                    type="button"
                    className={line.index === clampedIndex ? 'line-card active' : 'line-card'}
                    onClick={() => {
                      setState((current) => ({
                        ...current,
                        currentLine: line.index,
                        isPlaying: false,
                      }))
                    }}
                  >
                    <span className="line-number">{line.index + 1}</span>
                    <span>{line.text}</span>
                  </button>
                </li>
              ))}
            </ol>
          </article>
        </section>
      ) : (
        <section className={`teleprompter-panel panel${state.mirror ? ' mirrored' : ''}`}>
          <header className="teleprompter-toolbar">
            <span className="teleprompter-count">
              {parsedLines.length === 0
                ? '0 / 0'
                : `${clampedIndex + 1} / ${parsedLines.length} · ${formatDuration(currentLineDurationMs)}`}
            </span>
            <div className="toolbar-actions">
              <button type="button" onClick={() => setActiveTab('transcript')}>
                Text
              </button>
              <button type="button" onClick={() => advanceLine(-1)}>
                Prev
              </button>
              <button type="button" onClick={() => setPlayingState(!playbackActive)}>
                {playbackActive ? 'Pause' : 'Play'}
              </button>
              <button type="button" onClick={() => advanceLine(1)}>
                Next
              </button>
              <button type="button" onClick={resetPosition}>
                Reset
              </button>
            </div>
          </header>

          <section className="teleprompter-stage">
            {currentLine ? (
              <>
                <p className="teleprompter-current" style={{ fontSize: `${state.fontSize}px`, maxWidth: currentTextWidth }}>
                  {currentLine.text}
                </p>
                <div className="teleprompter-progress" style={{ maxWidth: currentTextWidth }}>
                  <span className="teleprompter-progress-fill" style={{ transform: `scaleX(${lineProgress})` }} />
                </div>
                {nextLine ? (
                  <p className="teleprompter-next" style={{ fontSize: nextFontSize, maxWidth: currentTextWidth }}>
                    {nextLine.text}
                  </p>
                ) : null}
              </>
            ) : (
              <p className="teleprompter-empty">No script</p>
            )}
          </section>

          <footer className="teleprompter-footer">
            <label>
              <span>S</span>
              <input
                type="range"
                min="80"
                max="240"
                step="5"
                value={state.wordsPerMinute}
                onChange={(event) => {
                  setState((current) => ({
                    ...current,
                    wordsPerMinute: Number(event.target.value),
                  }))
                }}
              />
              <span>{state.wordsPerMinute}</span>
            </label>
            <label>
              <span>F</span>
              <input
                type="range"
                min="28"
                max="96"
                value={state.fontSize}
                onChange={(event) => {
                  setState((current) => ({
                    ...current,
                    fontSize: Number(event.target.value),
                  }))
                }}
              />
              <span>{state.fontSize}px</span>
            </label>
            <label>
              <span>W</span>
              <input
                type="range"
                min="35"
                max="90"
                value={state.textWidth}
                onChange={(event) => {
                  setState((current) => ({
                    ...current,
                    textWidth: Number(event.target.value),
                  }))
                }}
              />
              <span>{state.textWidth}vw</span>
            </label>
          </footer>
        </section>
      )}
    </main>
  )
}

export default App
