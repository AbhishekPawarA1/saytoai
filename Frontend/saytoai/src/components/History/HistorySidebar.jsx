import { memo } from 'react'
import './HistorySidebar.css'

const HistorySidebar = memo(function HistorySidebar({
  sessions,
  activeId,
  isOpen,
  onSelectSession,
  onNewSession,
  onDeleteSession,
  onClose,
}) {
  return (
    <>
      {isOpen && (
        <div
          className="sidebar-backdrop"
          onClick={onClose}
          aria-hidden="true"
        />
      )}

      <aside
        className={`history-sidebar ${isOpen ? 'history-sidebar--open' : 'history-sidebar--closed'}`}
        aria-label="Conversation history"
      >
        <div className="sidebar-top">
          <button
            type="button"
            className="btn-new-chat"
            onClick={onNewSession}
          >
            <span aria-hidden="true">+</span>
            <span>New session</span>
          </button>
        </div>

        <div className="sidebar-section-label">Recent History</div>

        <div className="history-list" role="list">
          {sessions.length === 0 ? (
            <p className="history-empty">No history yet</p>
          ) : (
            sessions.map((item) => {
              const isActive = item.id === activeId
              return (
                <div
                  key={item.id}
                  role="listitem"
                  className={`history-item ${isActive ? 'history-item--active' : ''}`}
                >
                  <button
                    type="button"
                    className="history-item__btn"
                    onClick={() => onSelectSession(item.id)}
                    title={item.title}
                  >
                    <span className="history-item__icon" aria-hidden="true">
                      {item.mode === 'voice' ? '🎙️' : '💬'}
                    </span>
                    <span className="history-item__text">
                      <span className="history-item__title">{item.title}</span>
                      <span className="history-item__meta">
                        {item.mode === 'voice' ? 'Voice' : 'Chat'} · {item.updatedAt}
                      </span>
                    </span>
                  </button>
                  <button
                    type="button"
                    className="history-item__del"
                    onClick={() => onDeleteSession(item.id)}
                    aria-label={`Delete ${item.title}`}
                    title="Delete"
                  >
                    ×
                  </button>
                </div>
              )
            })
          )}
        </div>
      </aside>
    </>
  )
})

export default HistorySidebar
