import { useState, useEffect } from 'react'
import socket from '../socket'
import locations from '../data/locations'
import celebrities from '../data/celebrities'

function formatTime(seconds) {
  const m = Math.floor(seconds / 60).toString().padStart(2, '0')
  const s = (seconds % 60).toString().padStart(2, '0')
  return `${m}:${s}`
}

function GameScreen({ gameInfo, onReturnToLobby }) {
  const { location, role, isSpy, isHost, gameMode, players: initialPlayers, timerSeconds: initialSeconds } = gameInfo
  const isCelebrity = gameMode === 'celebrity'

  const [players] = useState(initialPlayers)
  const [timerSeconds, setTimerSeconds] = useState(initialSeconds)
  const [timerRunning, setTimerRunning] = useState(false)
  const [phase, setPhase] = useState('game')

  // Voting state
  const [votingPlayers, setVotingPlayers] = useState([])
  const [myVote, setMyVote] = useState(null)
  const [liveVoteCounts, setLiveVoteCounts] = useState({})
  const [votedCount, setVotedCount] = useState(0)
  const [totalCount, setTotalCount] = useState(0)

  // Result state
  const [result, setResult] = useState(null)

  // End round voting
  const [endRoundVoteCount, setEndRoundVoteCount] = useState(0)
  const [myEndVote, setMyEndVote] = useState(false)

  // Spy crossout + guess (both modes)
  const [crossedOut, setCrossedOut] = useState(new Set())
  const [guessedItem, setGuessedItem] = useState(null)

  useEffect(() => {
    socket.on('timer_update', ({ seconds, running }) => {
      setTimerSeconds(seconds)
      setTimerRunning(running)
    })
    socket.on('voting_started', ({ players: names }) => {
      setVotingPlayers(names)
      setTotalCount(names.length)
      setPhase('voting')
    })
    socket.on('voting_update', ({ voteCounts, votedCount: vc, totalCount: tc }) => {
      setLiveVoteCounts(voteCounts)
      setVotedCount(vc)
      setTotalCount(tc)
    })
    socket.on('voting_result', (data) => {
      setResult(data)
      setPhase('result')
    })
    socket.on('end_round_votes', ({ count, total }) => {
      setEndRoundVoteCount(count)
      setTotalCount(total)
    })
    return () => {
      socket.off('timer_update')
      socket.off('voting_started')
      socket.off('voting_update')
      socket.off('voting_result')
      socket.off('end_round_votes')
    }
  }, [])

  function castVote(name) {
    // Allow changing vote as long as not all have voted
    if (myVote && votedCount >= totalCount) return
    setMyVote(name)
    socket.emit('cast_vote', { votedFor: name })
  }

  function voteEndRound() {
    if (myEndVote) return
    setMyEndVote(true)
    socket.emit('vote_end_round')
  }

  // 3-state toggle: normal → crossed → guessed → normal
  function toggleItem(name) {
    if (guessedItem === name) {
      setGuessedItem(null)
      socket.emit('spy_guess', { guess: null })
    } else if (crossedOut.has(name)) {
      setCrossedOut(prev => { const s = new Set(prev); s.delete(name); return s })
      setGuessedItem(name)
      socket.emit('spy_guess', { guess: name })
    } else {
      setCrossedOut(prev => new Set([...prev, name]))
    }
  }

  // Spyfall: only crossout (no guess for non-spies), guess for spy
  function toggleLocation(name) {
    if (isSpy) {
      toggleItem(name)
    } else {
      setCrossedOut(prev => {
        const s = new Set(prev)
        s.has(name) ? s.delete(name) : s.add(name)
        return s
      })
    }
  }

  const timerDone = timerSeconds <= 0
  const allVoted = votedCount >= totalCount && totalCount > 0

  return (
    <div className="game-screen">

      {/* Yläpalkki */}
      <div className="game-topbar">
        {players.map((p, i) => (
          <div key={i} className="game-player-chip">
            <span className="game-player-name">{p.name}</span>
            <span className="game-player-score">{p.score}</span>
          </div>
        ))}
      </div>

      {/* Peli */}
      {phase === 'game' && (
        <div className="game-main">
          <div className={`game-timer ${timerRunning ? 'running' : ''} ${timerDone ? 'done' : ''}`}>
            <span className="game-timer-display">{formatTime(timerSeconds)}</span>
            {isHost ? (
              <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', justifyContent: 'center' }}>
                <button className="game-timer-btn" onClick={() => socket.emit('timer_toggle')} disabled={timerDone}>
                  {timerRunning ? 'Pysäytä' : timerDone ? 'Aika loppu' : 'Käynnistä'}
                </button>
                <button className="game-timer-btn end-round-btn" onClick={() => socket.emit('end_round')}>
                  Lopeta kierros
                </button>
              </div>
            ) : (
              <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', justifyContent: 'center', alignItems: 'center' }}>
                <span className="game-timer-status">
                  {timerDone ? 'Aika loppu' : timerRunning ? 'Käynnissä' : 'Pysäytetty'}
                </span>
                <button
                  className={`game-timer-btn end-round-btn ${myEndVote ? 'voted-end' : ''}`}
                  onClick={voteEndRound}
                  disabled={myEndVote}
                >
                  {myEndVote
                    ? `Lopeta (${endRoundVoteCount}/${totalCount || '?'})`
                    : 'Lopeta kierros'}
                </button>
              </div>
            )}
          </div>

          <div className="game-cards">
            <div className={`game-card ${isSpy ? 'spy-card' : ''}`}>
              <span className="game-card-label">{isCelebrity ? 'Julkkis' : 'Paikka'}</span>
              <span className="game-card-value">{location}</span>
            </div>
            {!isCelebrity && (
              <div className={`game-card ${isSpy ? 'spy-card' : ''}`}>
                <span className="game-card-label">Roolisi</span>
                <span className="game-card-value">{role}</span>
              </div>
            )}
          </div>

          {isSpy && (
            <>
              <p className="spy-hint">
                {isCelebrity
                  ? 'Et tiedä julkkista — yritä selvittää kuka se on! Klikkaa kahdesti vihreäksi arvauksesi.'
                  : 'Olet vakooja — selvitä missä olet! Klikkaa kahdesti vihreäksi arvauksesi.'}
              </p>
              <div className="spy-locations">
                <p className="spy-locations-label">
                  1× klikkaus = yliviivaa &nbsp;|&nbsp; 2× = vihreä arvaus (vain yksi)
                </p>
                <div className="spy-locations-grid">
                  {(isCelebrity ? celebrities : locations.map(l => l.name)).map((item, i) => {
                    const name = typeof item === 'string' ? item : item.name
                    const isGuessed = guessedItem === name
                    const isCrossed = crossedOut.has(name)
                    return (
                      <button
                        key={i}
                        className={`spy-loc-btn ${isCrossed ? 'crossed' : ''} ${isGuessed ? 'guessed' : ''}`}
                        onClick={() => isCelebrity ? toggleItem(name) : toggleLocation(name)}
                      >
                        {name}
                      </button>
                    )
                  })}
                </div>
              </div>
            </>
          )}

          {!isSpy && isCelebrity && (
            <div className="spy-hint" style={{ textAlign: 'center' }}>
              Julkkis on <strong>{location}</strong> — älä paljasta!
            </div>
          )}
        </div>
      )}

      {/* Äänestys */}
      {phase === 'voting' && (
        <div className="game-main">
          <div className="voting-header">
            <h2>Aika loppui — äänestä!</h2>
            <p className="voting-sub">Kuka on vakooja?</p>
            <p className="voting-waiting">
              {allVoted ? 'Kaikki äänestäneet!' : `${votedCount} / ${totalCount} äänestänyt`}
              {myVote && !allVoted && <span> — voit vaihtaa ääntäsi</span>}
            </p>
          </div>
          <div className="voting-list">
            {votingPlayers.map((name, i) => {
              const voteCount = liveVoteCounts[name] || 0
              return (
                <button
                  key={i}
                  className={`voting-btn ${myVote === name ? 'voted' : ''} ${allVoted && myVote !== name ? 'dimmed' : ''}`}
                  onClick={() => castVote(name)}
                  disabled={allVoted}
                >
                  <span>{name}</span>
                  <span style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                    {voteCount > 0 && <span className="live-vote-count">{voteCount}</span>}
                    {myVote === name && <span className="voting-check">✓</span>}
                  </span>
                </button>
              )
            })}
            <button
              className={`voting-btn no-spy-btn ${myVote === '__ei_vakoojaa__' ? 'voted' : ''} ${allVoted && myVote !== '__ei_vakoojaa__' ? 'dimmed' : ''}`}
              onClick={() => castVote('__ei_vakoojaa__')}
              disabled={allVoted}
            >
              <span>Ei vakoojaa</span>
              <span style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                {(liveVoteCounts['__ei_vakoojaa__'] || 0) > 0 && (
                  <span className="live-vote-count">{liveVoteCounts['__ei_vakoojaa__']}</span>
                )}
                {myVote === '__ei_vakoojaa__' && <span className="voting-check">✓</span>}
              </span>
            </button>
          </div>
        </div>
      )}

      {/* Tulokset */}
      {phase === 'result' && result && (
        <div className="game-main">
          <div className="result-box">
            <h2 className={
              result.noSpyVoteCorrect ? 'result-caught'
              : result.noSpyVoteWrong ? 'result-escaped'
              : result.isEmptyRound ? 'result-escaped'
              : result.spyGotMajority ? 'result-caught'
              : 'result-escaped'
            }>
              {result.noSpyVoteCorrect ? 'Oikein — ei vakoojaa ollut!'
                : result.noSpyVoteWrong ? 'Väärin — vakooja pääsi pakoon!'
                : result.isEmptyRound ? 'Ei vakoojaa ollut!'
                : result.spyGotMajority ? 'Vakooja kiinni!'
                : result.isTie ? 'Tasapeli — vakooja pääsi pakoon!'
                : 'Vakooja pääsi pakoon!'}
            </h2>

            <div className="result-spies">
              <span className="result-label">{isCelebrity ? 'Julkkis oli' : 'Paikka oli'}</span>
              <span className="result-spy-name">{result.location}</span>
            </div>

            {!isCelebrity && (
              <div className="result-spies">
                <span className="result-label">Vakooja{result.spyNames.length > 1 ? 't' : ''}</span>
                <span className="result-spy-name">
                  {(result.isEmptyRound || result.noSpyVoteCorrect) ? 'Ei ketään' : result.spyNames.join(', ')}
                </span>
              </div>
            )}

            {/* Kaikkien roolit */}
            {!isCelebrity && result.playerRoles && Object.keys(result.playerRoles).length > 0 && (
              <div className="result-roles">
                <span className="result-label">Roolit</span>
                {Object.entries(result.playerRoles).map(([name, r]) => (
                  <div key={name} className="result-role-row">
                    <span>{name}</span>
                    <span className={`result-role ${r === 'Vakooja' ? 'result-role-spy' : ''}`}>{r}</span>
                  </div>
                ))}
              </div>
            )}

            <div className="result-votes">
              <span className="result-label">Äänet</span>
              {Object.entries(result.voteCounts)
                .sort(([, a], [, b]) => b - a)
                .map(([name, count]) => (
                  <div key={name} className="result-vote-row">
                    <span>{name === '__ei_vakoojaa__' ? 'Ei vakoojaa' : name}</span>
                    <span className="result-vote-count">{count} ääntä</span>
                  </div>
                ))}
            </div>

            <div className="result-winner">
              {result.noSpyVoteCorrect ? '🎉 Oikein äänestäneet saivat pisteen!'
                : result.noSpyVoteWrong ? '🕵️ Vakooja sai pisteen!'
                : result.isEmptyRound ? '🤫 Vakoojaa ei ollut — kukaan ei saa pistettä!'
                : result.spyGotMajority ? '🎉 Muut pelaajat saivat pisteen!'
                : result.isTie ? '🕵️ Tasapeli — vakooja sai pisteen!'
                : '🕵️ Vakooja sai pisteen!'}
            </div>

            {result.spyGuess && (
              <div className="result-spy-guess">
                {result.spyGuessedCorrectly
                  ? `✅ Arvaus oikein: ${result.spyGuess} — bonuspiste!`
                  : `❌ Arvaus väärin: ${result.spyGuess}`}
              </div>
            )}

            {isHost
              ? <button className="btn btn-primary" onClick={onReturnToLobby}>Palaa aulaan</button>
              : <p className="voting-waiting">Odotetaan isäntää...</p>
            }
          </div>
        </div>
      )}

    </div>
  )
}

export default GameScreen
