import { useState } from 'react'
import socket from '../socket'

function CreateGamePage({ onBack, onLobby }) {
  const [nickname, setNickname] = useState('')
  const [duration, setDuration] = useState('8')
  const [spyCount, setSpyCount] = useState(1)
  const [error, setError] = useState('')

  function handleCreate() {
    if (!nickname.trim()) return
    socket.emit('create_room', { name: nickname.trim(), duration, spyCount }, (res) => {
      if (res.ok) {
        onLobby({ room: res.room, isHost: true, playerName: nickname.trim(), scores: {} })
      } else {
        setError('Huoneen luonti epäonnistui.')
      }
    })
  }

  return (
    <div className="page-overlay">
      <div className="card">
        <button className="back-btn" onClick={onBack}>← Takaisin</button>
        <h2>Luo peli</h2>

        <div className="form-group">
          <label htmlFor="nickname">Nimimerkkisi</label>
          <input
            id="nickname"
            type="text"
            className="input"
            placeholder="Kirjoita nimimerkkisi..."
            value={nickname}
            onChange={e => setNickname(e.target.value)}
            maxLength={20}
            autoFocus
          />
        </div>

        <div className="form-group">
          <label htmlFor="duration">Kierroksen pituus</label>
          <select
            id="duration"
            className="input select"
            value={duration}
            onChange={e => setDuration(e.target.value)}
          >
            <option value="6">6 minuuttia</option>
            <option value="8">8 minuuttia</option>
            <option value="10">10 minuuttia</option>
            <option value="12">12 minuuttia</option>
          </select>
        </div>

        <div className="form-group">
          <label>Vakoojien määrä</label>
          <div className="spy-count-group">
            {[1, 2].map(n => (
              <button
                key={n}
                className={`spy-count-btn ${spyCount === n ? 'active' : ''}`}
                onClick={() => setSpyCount(n)}
              >
                {n} vakooja
              </button>
            ))}
          </div>
        </div>

        {error && <p className="input-error-msg">{error}</p>}

        <button
          className="btn btn-primary"
          disabled={!nickname.trim()}
          onClick={handleCreate}
        >
          Luo huone
        </button>
      </div>
    </div>
  )
}

export default CreateGamePage
