import { useState } from 'react'
import socket from '../socket'

function JoinGamePage({ onBack, onLobby }) {
  const [code, setCode] = useState('')
  const [nickname, setNickname] = useState('')
  const [error, setError] = useState('')

  function handleJoin() {
    setError('')
    socket.emit('join_room', { code: code.trim(), name: nickname.trim() }, (res) => {
      if (res.ok) {
        onLobby({ room: res.room, isHost: false, playerName: nickname.trim(), scores: {} })
      } else {
        setError(res.error)
      }
    })
  }

  return (
    <div className="page-overlay">
      <div className="card">
        <button className="back-btn" onClick={onBack}>← Takaisin</button>
        <h2>Liity peliin</h2>

        <div className="form-group">
          <label htmlFor="code">Liittymiskoodi</label>
          <input
            id="code"
            type="text"
            className={`input code-input ${error ? 'input-error' : ''}`}
            placeholder="Esim. XK7R2"
            value={code}
            onChange={e => { setCode(e.target.value.toUpperCase()); setError('') }}
            maxLength={5}
            autoFocus
            autoComplete="off"
            spellCheck={false}
          />
          {error && <span className="input-error-msg">{error}</span>}
        </div>

        <div className="form-group">
          <label htmlFor="join-nickname">Nimimerkkisi</label>
          <input
            id="join-nickname"
            type="text"
            className="input"
            placeholder="Kirjoita nimimerkkisi..."
            value={nickname}
            onChange={e => setNickname(e.target.value)}
            maxLength={20}
          />
        </div>

        <button
          className="btn btn-primary"
          disabled={!code.trim() || !nickname.trim()}
          onClick={handleJoin}
        >
          Liity
        </button>
      </div>
    </div>
  )
}

export default JoinGamePage
