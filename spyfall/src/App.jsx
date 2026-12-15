import { useState, useEffect } from 'react'
import HomePage from './pages/HomePage'
import CreateGamePage from './pages/CreateGamePage'
import JoinGamePage from './pages/JoinGamePage'
import GameScreen from './pages/GameScreen'
import GuessWhoGameScreen from './pages/GuessWhoGameScreen'
import BattlegroundGameScreen from './pages/BattlegroundGameScreen'
import LobbyPage from './pages/LobbyPage'
import socket from './socket'
import './index.css'

function App() {
  const [page, setPage] = useState('home')
  const [gameInfo, setGameInfo] = useState(null)
  const [lobbyInfo, setLobbyInfo] = useState(null)

  useEffect(() => {
    socket.on('game_started', (info) => {
      setGameInfo(info)
      setPage('game')
    })

    socket.on('returned_to_lobby', ({ room, scores }) => {
      setLobbyInfo(prev => ({ ...prev, room, scores }))
      setPage('lobby')
    })

    return () => {
      socket.off('game_started')
      socket.off('returned_to_lobby')
    }
  }, [])

  if (page === 'home') {
    return <HomePage onCreateGame={() => setPage('create')} onJoinGame={() => setPage('join')} />
  }
  if (page === 'create') {
    return <CreateGamePage onBack={() => setPage('home')} onLobby={(info) => { setLobbyInfo(info); setPage('lobby') }} />
  }
  if (page === 'join') {
    return <JoinGamePage onBack={() => setPage('home')} onLobby={(info) => { setLobbyInfo(info); setPage('lobby') }} />
  }
  if (page === 'lobby' && lobbyInfo) {
    return (
      <LobbyPage
        room={lobbyInfo.room}
        isHost={lobbyInfo.isHost}
        playerName={lobbyInfo.playerName}
        scores={lobbyInfo.scores}
        onBack={() => setPage('home')}
      />
    )
  }
  if (page === 'game' && gameInfo) {
    if (gameInfo.gameMode === 'guesswho') {
      return <GuessWhoGameScreen gameInfo={gameInfo} onReturnToLobby={() => socket.emit('return_to_lobby')} />
    }
    if (gameInfo.gameMode === 'battleground') {
      return <BattlegroundGameScreen gameInfo={gameInfo} onReturnToLobby={() => socket.emit('return_to_lobby')} />
    }
    return <GameScreen gameInfo={gameInfo} onReturnToLobby={() => socket.emit('return_to_lobby')} />
  }

  return null
}

export default App
