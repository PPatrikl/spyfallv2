import { useState, useEffect } from 'react'
import socket from '../socket'
import LocationsList from '../components/LocationsList'
import CelebritiesList from '../components/CelebritiesList'

function LobbyPage({ room: initialRoom, isHost, playerName, scores: initialScores, onBack }) {
  const [room, setRoom] = useState(initialRoom)
  const [scores] = useState(initialScores ?? {})
  const [startGameError, setStartGameError] = useState('')
  const [selectedGuessWhoPerson, setSelectedGuessWhoPerson] = useState(initialRoom.myGuessWhoSelection ?? null)
  const [guessWhoSelectionError, setGuessWhoSelectionError] = useState('')
  const isGuessWho = room.gameMode === 'guesswho'
  const isBattleground = room.gameMode === 'battleground'

  useEffect(() => {
    function handleRoomUpdated(updatedRoom) {
      setRoom(updatedRoom)
      setSelectedGuessWhoPerson(updatedRoom.myGuessWhoSelection ?? null)
      if (updatedRoom.gameMode !== 'guesswho') setGuessWhoSelectionError('')
    }

    socket.on('room_updated', handleRoomUpdated)
    return () => socket.off('room_updated', handleRoomUpdated)
  }, [])

  function handleSettingsChange(duration, spyCount, gameMode, allowEmptyRound) {
    socket.emit('update_settings', {
      duration: isGuessWho || gameMode === 'guesswho' ? undefined : duration,
      spyCount,
      gameMode: gameMode ?? room.gameMode,
      allowEmptyRound: allowEmptyRound ?? room.allowEmptyRound ?? false,
    })
  }

  function handleGuessWhoCategoryChange(category) {
    const nextCategories = {
      real: room.guessWhoCategories?.real ?? true,
      fictional: room.guessWhoCategories?.fictional ?? false,
      [category]: !(room.guessWhoCategories?.[category] ?? (category === 'real')),
    }
    if (!nextCategories.real && !nextCategories.fictional) return

    setGuessWhoSelectionError('')
    socket.emit('update_settings', {
      spyCount: room.spyCount,
      gameMode: 'guesswho',
      guessWhoCategories: nextCategories,
    }, (res) => {
      if (!res?.ok) setGuessWhoSelectionError(res?.error ?? 'Hahmoryhmiä ei voitu vaihtaa.')
    })
  }

  function startGame() {
    setStartGameError('')
    socket.emit('start_game', (res) => {
      if (!res.ok) setStartGameError(res.error)
    })
  }

  function selectGuessWhoPerson(personName) {
    setGuessWhoSelectionError('')
    socket.emit('guess_who_select_person', { personName }, (res) => {
      if (!res?.ok) {
        setGuessWhoSelectionError(res?.error ?? 'Henkilövalintaa ei voitu tallentaa.')
        return
      }
      setSelectedGuessWhoPerson(res.personName)
    })
  }

  const sortedScores = Object.entries(scores).sort(([, a], [, b]) => b - a)
  const hasScores = sortedScores.some(([, s]) => s > 0)
  return (
    <div className={`page-overlay ${isGuessWho ? 'guess-who-lobby' : ''}`}>
      <div className="create-layout">

        {/* Vasen: asetukset */}
        <div className="card">
          <button className="back-btn" onClick={onBack}>← Poistu</button>
          <h2>Aula</h2>

          {/* Pistetaulukko */}
          {hasScores && !isGuessWho && (
            <div className="form-group">
              <label>Pistetilanne</label>
              <div className="scoreboard">
                {sortedScores.map(([name, score], i) => (
                  <div key={name} className={`score-row ${i === 0 ? 'score-leader' : ''}`}>
                    <span className="score-rank">#{i + 1}</span>
                    <span className="score-name">{name}</span>
                    <span className="score-pts">{score} p</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {isHost ? (
            <>
              <div className="form-group">
                <label>Peli</label>
                <div className="game-mode-group">
                  {[
                    ['spyfall', 'Spyfall'],
                    ['celebrity', 'Julkkikset'],
                    ['guesswho', 'Arvaa kuka'],
                    ['battleground', 'Battleground: Crossbows & Catapults'],
                  ].map(([mode, label]) => (
                    <button
                      key={mode}
                      className={`spy-count-btn ${room.gameMode === mode ? 'active' : ''}`}
                      onClick={() => handleSettingsChange(room.duration, room.spyCount, mode)}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              {isGuessWho && (
                <div className="form-group">
                  <label>Hahmoryhmät</label>
                  <div className="guess-who-category-options">
                    <label className="guess-who-category-option">
                      <input
                        checked={room.guessWhoCategories?.real ?? true}
                        onChange={() => handleGuessWhoCategoryChange('real')}
                        type="checkbox"
                      />
                      Aidot
                    </label>
                    <label className="guess-who-category-option">
                      <input
                        checked={room.guessWhoCategories?.fictional ?? false}
                        onChange={() => handleGuessWhoCategoryChange('fictional')}
                        type="checkbox"
                      />
                      Fiktio
                    </label>
                  </div>
                  <p className="guess-who-category-hint">
                    Fiktiiviset hahmot ladataan kansiosta spyfall/public/images/guess-who/fictional.
                    Valitse vähintään yksi ryhmä.
                  </p>
                </div>
              )}

              <div className="form-group">
                <label>Huoneen koodi</label>
                <RoomCodeBtn code={room.code} />
              </div>

              {!isGuessWho && <div className="form-group">
                <label htmlFor="duration">Kierroksen pituus</label>
                <select
                  id="duration"
                  className="input select"
                  value={room.duration}
                  onChange={e => handleSettingsChange(e.target.value, room.spyCount)}
                >
                  <option value="6">6 minuuttia</option>
                  <option value="8">8 minuuttia</option>
                  <option value="10">10 minuuttia</option>
                  <option value="12">12 minuuttia</option>
                </select>
              </div>}

              {!isGuessWho && room.gameMode === 'spyfall' && (
                <>
                  <div className="form-group">
                    <label>Vakoojien määrä</label>
                    <div className="spy-count-group">
                      {[1, 2].map(n => (
                        <button
                          key={n}
                          className={`spy-count-btn ${room.spyCount === n ? 'active' : ''}`}
                          onClick={() => handleSettingsChange(room.duration, n)}
                        >
                          {n} vakooja
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="form-group">
                    <label>Tyhjä kierros</label>
                    <button
                      className={`spy-count-btn ${room.allowEmptyRound ? 'active' : ''}`}
                      style={{ width: '100%' }}
                      onClick={() => handleSettingsChange(room.duration, room.spyCount, room.gameMode, !room.allowEmptyRound)}
                    >
                      {room.allowEmptyRound ? 'Mahdollinen — vakoojaa ei ehkä ole' : 'Ei käytössä'}
                    </button>
                  </div>
                </>
              )}

              <button
                className="btn btn-primary"
                disabled={isGuessWho || isBattleground ? room.players.length !== 2 : room.players.length < 2}
                onClick={startGame}
              >
                Aloita peli
              </button>
              {isGuessWho && (
                <p className="guess-who-lobby-hint">
                  Voit vaihtaa valintaasi pelin alkuun asti. Valitsematta jäänyt henkilö arvotaan pelin alkaessa.
                </p>
              )}
              {startGameError && <p className="input-error-msg">{startGameError}</p>}
            </>
          ) : (
            <>
              <div className="form-group">
                <label>Huoneen koodi</label>
                <div className="room-code-static">
                  <span className="room-code-text">{room.code}</span>
                </div>
              </div>
              {!isGuessWho && <div className="form-group">
                <label>Kierroksen pituus</label>
                <div className="input readonly-field">{room.duration} minuuttia</div>
              </div>}
              {!isGuessWho && room.gameMode === 'spyfall' && <div className="form-group">
                <label>Vakoojien määrä</label>
                <div className="input readonly-field">{room.spyCount} vakooja</div>
              </div>}
              <div className="waiting-banner">
                <span className="waiting-dot" />
                Odotetaan isäntää...
              </div>
            </>
          )}
        </div>

        {/* Keski: pelaajat */}
        <div className="card players-card">
          <h2>Huone</h2>
          <p className="players-count">{room.players.length} / 12 pelaajaa</p>
          <ul className="players-list">
            {room.players.map((p, i) => (
              <li key={i} className={`player-item ${p.name === playerName ? 'player-self' : ''}`}>
                <span className="player-dot" />
                <span className="player-name">{p.name}</span>
                {p.isHost && <span className="player-host-badge">Isäntä</span>}
                {p.name === playerName && !p.isHost && <span className="player-you-badge">Sinä</span>}
                {isGuessWho && (
                  <span className={`guess-who-ready ${p.guessWhoReady ? 'ready' : ''}`}>
                    {p.guessWhoReady ? 'Valmis' : 'Valitsee henkilöä'}
                  </span>
                )}
              </li>
            ))}
          </ul>
        </div>

        {/* Oikea: paikat tai julkkikset */}
        {!isGuessWho && !isBattleground && (room.gameMode === 'celebrity' ? <CelebritiesList /> : <LocationsList />)}

        {isGuessWho && (
          <section className="card guess-who-lobby-board">
            <div className="guess-who-board-heading">
              <div>
                <h2>Valitse salainen henkilösi</h2>
                <p>
                  {selectedGuessWhoPerson
                    ? 'Valintasi on lukittu ja näkyy vihreällä vain sinulle.'
                    : 'Valitse yksi henkilö. Valinta lukittuu heti ja näkyy vihreällä vain sinulle.'}
                </p>
              </div>
              <span className="guess-who-board-count">{room.people?.length ?? 0} henkilöä</span>
            </div>
            {(room.people?.length ?? 0) < 2 ? (
              <p className="guess-who-category-hint">
                Valituissa ryhmissä pitää olla vähintään kaksi kuvaa ennen pelin aloitusta.
              </p>
            ) : <div className="guess-who-board">
              {(room.people ?? []).map((person, index) => {
                const isSelected = selectedGuessWhoPerson === person.name
                return (
                  <button
                    aria-label={`Valitse salainen henkilö ${person.name}`}
                    aria-pressed={isSelected}
                    className={`guess-who-card ${isSelected ? 'selected' : ''}`}
                    key={`${person.name}-${index}`}
                    onClick={() => selectGuessWhoPerson(person.name)}
                  >
                    <span className="guess-who-card-number">{(index + 1).toString().padStart(2, '0')}</span>
                    <span className="guess-who-portrait" aria-hidden="true">
                        <img src={`/images/guess-who/${person.image.split('/').map(encodeURIComponent).join('/')}`} alt="" />
                    </span>
                    <span className="guess-who-card-name">{person.name}</span>
                    {isSelected && <span className="guess-who-selected-mark">Valittu</span>}
                  </button>
                )
              })}
            </div>}
            {guessWhoSelectionError && <p className="input-error-msg">{guessWhoSelectionError}</p>}
          </section>
        )}
      </div>
    </div>
  )
}

function RoomCodeBtn({ code }) {
  const [copied, setCopied] = useState(false)
  function copy() {
    navigator.clipboard.writeText(code)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }
  return (
    <button className={`room-code-btn ${copied ? 'copied' : ''}`} onClick={copy}>
      <span className="room-code-text">{code}</span>
      <span className="room-code-hint">{copied ? 'Kopioitu!' : 'Kopioi'}</span>
    </button>
  )
}

export default LobbyPage
