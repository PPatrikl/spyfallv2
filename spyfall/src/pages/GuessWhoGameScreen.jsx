import { useEffect, useState } from 'react'
import socket from '../socket'

function formatTime(seconds) {
  const minutes = Math.floor(seconds / 60).toString().padStart(2, '0')
  const remainder = (seconds % 60).toString().padStart(2, '0')
  return `${minutes}:${remainder}`
}

function GuessWhoGameScreen({ gameInfo, onReturnToLobby }) {
  const [cardMinWidth, setCardMinWidth] = useState(150)
  const [cardStates, setCardStates] = useState({})
  const [crossedHistory, setCrossedHistory] = useState([])
  const [pinnedPeople, setPinnedPeople] = useState(() => new Set())
  const [opponentCrossedPeople, setOpponentCrossedPeople] = useState(() => new Set())
  const [sortCrossedToEnd, setSortCrossedToEnd] = useState(false)
  const [guessResult, setGuessResult] = useState(null)
  const [replyPlayerName, setReplyPlayerName] = useState(null)
  const [timerSeconds, setTimerSeconds] = useState(null)
  const [gameOutcome, setGameOutcome] = useState(null)
  const selectedGuess = Object.entries(cardStates).find(([, state]) => state === 'candidate')?.[0] ?? null
  const canGuess = !gameOutcome && (!replyPlayerName || replyPlayerName === gameInfo.playerName)
  const lastCrossedPerson = [...crossedHistory].reverse().find(name => cardStates[name] === 'crossed')
  const opponentCrossedCount = opponentCrossedPeople.size
  const remainingPeople = gameInfo.people.filter(person => !opponentCrossedPeople.has(person.name))
  const remainingPeopleCount = remainingPeople.length
  const boardPeople = sortCrossedToEnd
    ? [...gameInfo.people].sort((a, b) => {
      const aPriority = pinnedPeople.has(a.name) ? 0 : cardStates[a.name] === 'crossed' ? 2 : 1
      const bPriority = pinnedPeople.has(b.name) ? 0 : cardStates[b.name] === 'crossed' ? 2 : 1
      return aPriority - bPriority || gameInfo.people.indexOf(a) - gameInfo.people.indexOf(b)
    })
    : gameInfo.people

  useEffect(() => {
    function handleGuessResult(result) {
      setGuessResult(result)
    }

    function handleReplyStarted({ playerName, seconds }) {
      setReplyPlayerName(playerName)
      setTimerSeconds(seconds)
    }

    function handleTimerUpdate({ seconds }) {
      setTimerSeconds(seconds)
    }

    function handleGameOver(outcome) {
      setGameOutcome(outcome)
    }

    function handleOpponentCrossedPeople({ personNames }) {
      setOpponentCrossedPeople(new Set(personNames))
    }

    socket.on('guess_who_guess_result', handleGuessResult)
    socket.on('guess_who_reply_started', handleReplyStarted)
    socket.on('guess_who_timer_update', handleTimerUpdate)
    socket.on('guess_who_game_over', handleGameOver)
    socket.on('guess_who_opponent_crossed_people', handleOpponentCrossedPeople)
    return () => {
      socket.off('guess_who_guess_result', handleGuessResult)
      socket.off('guess_who_reply_started', handleReplyStarted)
      socket.off('guess_who_timer_update', handleTimerUpdate)
      socket.off('guess_who_game_over', handleGameOver)
      socket.off('guess_who_opponent_crossed_people', handleOpponentCrossedPeople)
    }
  }, [])

  useEffect(() => {
    const personNames = Object.keys(cardStates).filter(personName => cardStates[personName] === 'crossed')
    socket.emit('guess_who_crossed_people', { personNames })
  }, [cardStates])

  function toggleCard(personName) {
    if (!canGuess) return
    const currentState = cardStates[personName] ?? 'normal'
    const nextState = currentState === 'normal'
      ? 'crossed'
      : currentState === 'crossed'
        ? 'candidate'
        : 'normal'

    if (nextState === 'crossed') {
      setCrossedHistory(history => [...history.filter(name => name !== personName), personName])
    } else if (currentState === 'crossed') {
      setCrossedHistory(history => history.filter(name => name !== personName))
    }

    setCardStates(previous => {
      const next = { ...previous }

      if (nextState === 'candidate') {
        Object.keys(next).forEach(name => {
          if (next[name] === 'candidate') next[name] = 'normal'
        })
      }
      if (nextState === 'normal') delete next[personName]
      else next[personName] = nextState
      return next
    })
  }

  function undoLastCross() {
    if (!lastCrossedPerson) return
    setCardStates(previous => {
      const next = { ...previous }
      delete next[lastCrossedPerson]
      return next
    })
    setCrossedHistory(history => history.filter(name => name !== lastCrossedPerson))
  }

  function togglePin(personName) {
    setPinnedPeople(previous => {
      const next = new Set(previous)
      if (next.has(personName)) next.delete(personName)
      else next.add(personName)
      return next
    })
  }

  return (
    <main className="guess-who-game">
      <header className="guess-who-header">
        <div>
          <p className="guess-who-eyebrow">Kahden pelaajan peli</p>
          <h1>Arvaa kuka</h1>
        </div>
        <div className="guess-who-players">
          {gameInfo.players.map((player, index) => (
            <span className="guess-who-player" key={`${player.name}-${index}`}>
              <span className="player-dot" />
              {player.name}
            </span>
          ))}
        </div>
      </header>

      <section className="guess-who-controls" aria-label="Kierroksen hallinta">
        {timerSeconds !== null ? (
          <div className={`game-timer ${timerSeconds <= 0 ? 'done' : 'running'}`}>
            <span className="game-timer-display">{formatTime(timerSeconds)}</span>
            <span className="game-timer-status">
              {replyPlayerName === gameInfo.playerName
                ? 'Sinun vuorosi arvata'
                : `Pelaajan ${replyPlayerName} vuoro arvata`}
            </span>
          </div>
        ) : (
          <p className="guess-who-turn-hint">
            {replyPlayerName
              ? `Pelaaja ${replyPlayerName} saa vielä arvata.`
              : 'Merkitse kuvia napsauttamalla ja arvaa vastustajan salainen henkilö.'}
          </p>
        )}
        <button
          className="btn btn-primary guess-who-guess-btn"
          disabled={!canGuess || !selectedGuess}
          onClick={() => socket.emit('guess_who_guess', { personName: selectedGuess })}
        >
          Arvaa
        </button>
        {gameInfo.isHost && (
          <button className="guess-who-lobby-btn" onClick={onReturnToLobby}>
            Palaa aulaan
          </button>
        )}
      </section>

      {guessResult && (
        <p className={`guess-who-announcement ${guessResult.correct ? 'correct' : 'incorrect'}`} role="status">
          Pelaaja {guessResult.playerName} arvasi henkilöä {guessResult.personName}{' '}
          {guessResult.correct ? 'oikein!' : 'väärin.'}
          {guessResult.correct && !replyPlayerName && ' Vastustajalla on 30 sekuntia aikaa arvata.'}
        </p>
      )}

      {gameOutcome && (
        <p className="guess-who-announcement game-over" role="status">
          {gameOutcome.outcome === 'tie'
            ? 'Molemmat pelaajat arvasivat oikein — tasapeli!'
            : `Pelaaja ${gameOutcome.winnerName} voitti!`}
        </p>
      )}

      <section className="guess-who-board-section">
        <div className="guess-who-board-heading">
          <div>
            <h2>Vastustajan salainen henkilö</h2>
            <p>Punainen poistaa vaihtoehdon, sininen valitsee arvauksen. Napsautus kierrättää värit.</p>
          </div>
          <div className="guess-who-board-tools">
            <div className="guess-who-zoom" aria-label="Kuvien koko">
              <button
                aria-label="Pienennä kuvia"
                className="guess-who-zoom-btn"
                disabled={cardMinWidth <= 110}
                onClick={() => setCardMinWidth(width => Math.max(110, width - 20))}
                type="button"
              >
                −
              </button>
              <span className="guess-who-zoom-value">{Math.round(cardMinWidth / 150 * 100)}%</span>
              <button
                aria-label="Suurenna kuvia"
                className="guess-who-zoom-btn"
                disabled={cardMinWidth >= 270}
                onClick={() => setCardMinWidth(width => Math.min(270, width + 20))}
                type="button"
              >
                +
              </button>
            </div>
            <button
              aria-checked={sortCrossedToEnd}
              className={`guess-who-sort-toggle ${sortCrossedToEnd ? 'active' : ''}`}
              onClick={() => setSortCrossedToEnd(enabled => !enabled)}
              role="switch"
              type="button"
            >
              Ruksatut alas
              <span className="guess-who-sort-switch" aria-hidden="true" />
            </button>
            <button
              className="guess-who-undo-btn"
              disabled={!lastCrossedPerson}
              onClick={undoLastCross}
              type="button"
            >
              Peruuta ruksitus
            </button>
            <div className="guess-who-board-status" aria-live="polite">
              <span>Vastustaja ruksasi: <strong>{opponentCrossedCount}</strong></span>
              <span className="guess-who-remaining">
                Jäljellä: <strong>{remainingPeopleCount}</strong>
                <details className="guess-who-remaining-help">
                  <summary aria-label="Näytä vastustajan jäljellä olevat henkilöt">
                    <svg aria-hidden="true" viewBox="0 0 20 20">
                      <circle cx="10" cy="10" r="8.5" />
                      <path d="M10 8.5v5M10 5.5v.2" />
                    </svg>
                  </summary>
                  <div className="guess-who-remaining-tooltip">
                    <strong>Vastustajalla jäljellä</strong>
                    {remainingPeople.length > 0 ? (
                      <ul>
                        {remainingPeople.map(person => <li key={person.name}>{person.name}</li>)}
                      </ul>
                    ) : (
                      <p>Kaikki henkilöt on ruksattu.</p>
                    )}
                  </div>
                </details>
              </span>
            </div>
            <span className="guess-who-board-count">{gameInfo.people.length} henkilöä</span>
          </div>
        </div>
        <div className="guess-who-board" style={{ '--guess-who-card-min-width': `${cardMinWidth}px` }}>
          {boardPeople.map(person => {
            const state = cardStates[person.name] ?? 'normal'
            const isSecretPerson = person.name === gameInfo.secretPerson
            const isOpponentCrossed = opponentCrossedPeople.has(person.name)
            const isPinned = pinnedPeople.has(person.name)
            const originalIndex = gameInfo.people.indexOf(person)
            return (
              <div
                className={`guess-who-card ${state === 'crossed' ? 'crossed' : ''} ${state === 'candidate' ? 'guess-candidate' : ''} ${isSecretPerson ? 'own-secret-person' : ''} ${!canGuess ? 'disabled' : ''}`}
                key={person.name}
              >
                <button
                  aria-label={`${person.name}${isSecretPerson ? ', sinun salainen henkilösi' : ''}${state === 'crossed' ? ', poistettu vaihtoehto' : state === 'candidate' ? ', valittu arvaukseksi' : ''}${isOpponentCrossed ? ', vastustaja on poistanut vaihtoehdon' : ''}`}
                  aria-pressed={state === 'candidate'}
                  className="guess-who-card-main"
                  disabled={!canGuess}
                  onClick={() => toggleCard(person.name)}
                  type="button"
                >
                  <span className="guess-who-card-number">{(originalIndex + 1).toString().padStart(2, '0')}</span>
                  <span className="guess-who-portrait" aria-hidden="true">
                    <img src={`/images/guess-who/${person.image.split('/').map(encodeURIComponent).join('/')}`} alt="" />
                  </span>
                  <span className={`guess-who-card-name ${isSecretPerson ? 'own-secret-person-name' : ''}`}>{person.name}</span>
                  {isSecretPerson && <span className="guess-who-secret-mark">Sinun henkilösi</span>}
                  {state === 'candidate' && <span className="guess-who-selected-mark">Arvaus</span>}
                </button>
                <button
                  aria-label={`${isPinned ? 'Irrota' : 'Kiinnitä'} ${person.name}`}
                  aria-pressed={isPinned}
                  className={`guess-who-pin ${isPinned ? 'pinned' : ''}`}
                  onClick={event => {
                    event.stopPropagation()
                    togglePin(person.name)
                  }}
                  onKeyDown={event => event.stopPropagation()}
                  title={isPinned ? 'Irrota kuva' : 'Kiinnitä kuva paikalleen'}
                  type="button"
                >
                  <svg aria-hidden="true" viewBox="0 0 24 24">
                    <path d="M16 3H8l1 6-3 3v2h6v7h2v-7h6v-2l-3-3 1-6Z" />
                  </svg>
                </button>
                {isOpponentCrossed && <span className="guess-who-opponent-cross" aria-hidden="true">×</span>}
              </div>
            )
          })}
        </div>
      </section>
    </main>
  )
}

export default GuessWhoGameScreen
