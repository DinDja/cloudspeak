import Logo from './Logo'

const buildRows = (count) => Array.from({ length: count }, (_, i) => i)

/**
 * Lista de apresentações do apresentador — imita `presentation-group` + `deck-row`
 * (banda de slides, título, meta e botões de ação).
 */
export function LibrarySkeleton({ rows = 3, label = 'Carregando apresentações' }) {
  return (
    <div className="library-skeleton" role="status" aria-label={label}>
      {buildRows(rows).map((i) => (
        <div className="library-skeleton__group" key={i}>
          <span className="voice-skeleton voice-skeleton--stage" />
          <div className="library-skeleton__info">
            <div className="library-skeleton__heading">
              <span className="voice-skeleton voice-skeleton--bar voice-skeleton--bar--long" />
              <span className="voice-skeleton voice-skeleton--count" />
            </div>
            <div className="library-skeleton__actions">
              <span className="voice-skeleton voice-skeleton--button" />
              <span className="voice-skeleton voice-skeleton--button voice-skeleton--button--short" />
            </div>
          </div>
        </div>
      ))}
    </div>
  )
}

/**
 * Linhas de seções salvas — imita `session-row`
 * (checkbox, rádio de status, título + meta, status e ações).
 */
export function SessionRowsSkeleton({ rows: rowCount = 3, label = 'Carregando seções' }) {
  return (
    <div className="session-skeleton" role="status" aria-label={label}>
      {buildRows(rowCount).map((i) => (
        <div className="session-skeleton__row" key={i}>
          <span className="voice-skeleton voice-skeleton--box" />
          <span className="voice-skeleton voice-skeleton--box" />
          <div className="session-skeleton__copy">
            <span className="voice-skeleton voice-skeleton--line voice-skeleton--line--mid" />
            <span className="voice-skeleton voice-skeleton--count" />
          </div>
          <span className="voice-skeleton voice-skeleton--chip" />
          <div className="session-skeleton__actions">
            <span className="voice-skeleton voice-skeleton--box" />
            <span className="voice-skeleton voice-skeleton--box" />
          </div>
        </div>
      ))}
    </div>
  )
}

/**
 * Cards da dashboard de escutas — imita `voice-admin-card`
 * (status, título, meta e ações pequenas).
 */
export function ListeningCardsSkeleton({ rows: rowCount = 4 }) {
  return (
    <div className="listening-skeleton" role="status" aria-label="Carregando escutas">
      {buildRows(rowCount).map((i) => (
        <div className="listening-skeleton__card" key={i}>
          <span className="voice-skeleton voice-skeleton--status" />
          <span className="voice-skeleton voice-skeleton--title" />
          <span className="voice-skeleton voice-skeleton--count" />
          <div className="listening-skeleton__actions">
            <span className="voice-skeleton voice-skeleton--action" />
            <span className="voice-skeleton voice-skeleton--action" />
            <span className="voice-skeleton voice-skeleton--action voice-skeleton--action--short" />
          </div>
        </div>
      ))}
    </div>
  )
}

/**
 * Página completa do workspace — fallback do lazy load da dashboard de escutas.
 * Reaproveita o shell real (`.workspace`) com blocos de shimmer.
 */
export function WorkspacePageSkeleton() {
  return (
    <div className="workspace">
      <aside className="workspace-sidebar">
        <span className="voice-skeleton voice-skeleton--logo" />
        <div className="workspace-skeleton__nav">
          {buildRows(4).map((i) => (
            <span className="voice-skeleton voice-skeleton--nav" key={i} />
          ))}
        </div>
      </aside>
      <div className="workspace-main">
        <div className="workspace-title-row">
          <div>
            <span className="voice-skeleton voice-skeleton--kicker" />
            <span className="voice-skeleton voice-skeleton--h1" />
            <span className="voice-skeleton voice-skeleton--line voice-skeleton--line--mid" />
          </div>
          <span className="voice-skeleton voice-skeleton--button" />
        </div>
        <ListeningCardsSkeleton rows={4} />
      </div>
    </div>
  )
}

/**
 * Página pública de escuta — fallback do lazy load do formulário.
 * Reaproveita o shell real (`.voice-page`) com blocos de shimmer:
 * intro, painel lateral de progresso e campos do formulário.
 */
export function VoiceFormSkeleton() {
  return (
    <div className="fala-app voice-page">
      <header className="voice-header">
        <Logo size="sm" />
        <span className="voice-header__label voice-skeleton voice-skeleton--count" />
      </header>
      <main className="voice-main">
        <div className="voice-layout">
          <div className="voice-intro">
            <span className="voice-skeleton voice-skeleton--kicker" />
            <span className="voice-skeleton voice-skeleton--h1" />
            <span className="voice-skeleton voice-skeleton--line voice-skeleton--line--long" />
            <span className="voice-skeleton voice-skeleton--line" />
            <span className="voice-skeleton voice-skeleton--chip" />
          </div>
          <aside className="voice-sidepanel">
            <section className="voice-sidepanel__card">
              <span className="voice-skeleton voice-skeleton--track" />
              <div className="voice-skeleton__steps">
                <span className="voice-skeleton voice-skeleton--line" />
                <span className="voice-skeleton voice-skeleton--line" />
              </div>
            </section>
            <section className="voice-sidepanel__card voice-sidepanel__card--soft">
              <span className="voice-skeleton voice-skeleton--count" />
              <span className="voice-skeleton voice-skeleton--line voice-skeleton--line--mid" />
            </section>
          </aside>
          <form className="voice-form">
            <div className="voice-form__heading">
              <span className="voice-skeleton voice-skeleton--kicker" />
              <span className="voice-skeleton voice-skeleton--kicker" />
            </div>
            <div className="voice-fields">
              <label className="voice-field">
                <span className="voice-skeleton voice-skeleton--count" />
                <span className="voice-skeleton voice-skeleton--field" />
              </label>
              <label className="voice-field">
                <span className="voice-skeleton voice-skeleton--count" />
                <span className="voice-skeleton voice-skeleton--field" />
              </label>
              <label className="voice-field voice-field--full">
                <span className="voice-skeleton voice-skeleton--count" />
                <span className="voice-skeleton voice-skeleton--field" />
              </label>
            </div>
            <span className="voice-skeleton voice-skeleton--button" />
          </form>
        </div>
      </main>
    </div>
  )
}
