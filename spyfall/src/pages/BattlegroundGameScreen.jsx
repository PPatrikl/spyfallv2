import { useEffect, useRef, useState } from 'react'
import socket from '../socket'

const units = [
  { id: 'archer', name: 'Jousimiehet', price: 50, maxCount: 8, description: '50 $ / sotilas · ryhmässä enintään 8' },
  { id: 'soldier', name: 'Sotilaat', price: 35, maxCount: 12, description: '35 $ / sotilas · ryhmässä enintään 12' },
  { id: 'cannon', name: 'Kanuuna', price: 1000, maxCount: 1, description: 'Kantama 400 · 100 vahinkoa' },
  { id: 'crossbow', name: 'Varsijousi', price: 700, maxCount: 1, description: 'Kantama 260 · 75 vahinkoa' },
  { id: 'horseman', name: 'Ratsumiehet', price: 100, maxCount: 8, description: 'Liikkuu 25 % nopeammin · kantama 85' },
  { id: 'assassin', name: 'Salamurhaaja', price: 400, maxCount: 1, description: 'Yksi per joukkue · näkymätön · 125 vahinkoa kuninkaalle' },
  { id: 'shaman', name: 'Shamaani', price: 300, maxCount: 1, description: 'Ilmestyy aloitusalueelle · paljastaa salamurhaajan (150 $)' },
]

const weapons = {
  cannon: { range: 400, blastRadius: 26, aimPeriod: 1500, spread: 0.42 },
  crossbow: { range: 260, blastRadius: 16, aimPeriod: 2100, spread: 0.48 },
  archer: { range: 100, blastRadius: 18, aimPeriod: 2800, spread: 0.2 },
  soldier: { range: 50, blastRadius: 18, aimPeriod: 3400, spread: 0.14 },
  horseman: { range: 85, blastRadius: 18, aimPeriod: 2800, spread: 0.2 },
  assassin: { range: 50, blastRadius: 18, aimPeriod: 3400, spread: 0.14 },
  king: { range: 400, blastRadius: 42, aimPeriod: 1000, spread: 0.72 },
}

const PROJECTILE_DURATION = 850

function UnitIcon({ unitType, team }) {
  const isOrc = team === 'orcs'
  const teamColor = isOrc ? '#bd6047' : '#5689c4'

  if (unitType === 'king') {
    return (
      <svg aria-hidden="true" className="battleground-unit-icon" viewBox="0 0 48 48">
        <path d="m8 14 9 7 7-12 7 12 9-7-4 25H12Z" fill="#d7ad45" stroke="#382b15" strokeLinejoin="round" strokeWidth="2.5" />
        <path d="M13 31h22v6H13Z" fill={teamColor} stroke="#382b15" strokeWidth="2" />
        <circle cx="17" cy="15" r="2.5" fill="#fff0ac" />
        <circle cx="24" cy="9" r="2.5" fill="#fff0ac" />
        <circle cx="31" cy="15" r="2.5" fill="#fff0ac" />
      </svg>
    )
  }

  if (unitType === 'horseman') {
    return (
      <svg aria-hidden="true" className="battleground-unit-icon" viewBox="0 0 48 48">
        <path d="M8 31 13 18l12-5 12 7 4 10-8 2-5-7-8 1-4 10H9Z" fill={isOrc ? '#80684c' : '#a78c68'} stroke="#26251f" strokeLinejoin="round" strokeWidth="2" />
        <path d="m19 17 4-8 10 1 5 8-8 3-5-4Z" fill={teamColor} stroke="#26251f" strokeLinejoin="round" strokeWidth="2" />
        <path d="m12 30-2 11m23-10 4 10M22 11l-3-5m14 5 5-4" fill="none" stroke="#26251f" strokeLinecap="round" strokeWidth="3" />
        <path d="M28 11 39 5" fill="none" stroke="#d8c89b" strokeLinecap="round" strokeWidth="2" />
      </svg>
    )
  }

  if (unitType === 'assassin') {
    return (
      <svg aria-hidden="true" className="battleground-unit-icon" viewBox="0 0 48 48">
        <path d="M8 43 11 19 24 6l13 13 3 24Z" fill="#282b31" stroke="#151619" strokeLinejoin="round" strokeWidth="2" />
        <path d="m13 23 11-8 11 8-3 8H16Z" fill={teamColor} stroke="#151619" strokeWidth="2" />
        <path d="m16 25 6 2m10-2-6 2" stroke="#eee7d7" strokeLinecap="round" strokeWidth="2" />
        <path d="m7 17 7 4m27-4-7 4" stroke="#c7cbd0" strokeLinecap="round" strokeWidth="2" />
      </svg>
    )
  }

  if (unitType === 'shaman') {
    return (
      <svg aria-hidden="true" className="battleground-unit-icon" viewBox="0 0 48 48">
        <path d="M12 43 15 25l9-8 9 8 3 18Z" fill={teamColor} stroke="#26251f" strokeLinejoin="round" strokeWidth="2" />
        <path d="M13 24c0-10 5-16 11-16s11 6 11 16l-11-5Z" fill={isOrc ? '#6e824c' : '#c8b98f'} stroke="#26251f" strokeWidth="2" />
        <path d="m24 6 3-4 3 5m7 10 5-6m-5 2 4-1" fill="none" stroke="#d6bd73" strokeLinecap="round" strokeWidth="2" />
        <circle cx="20" cy="24" r="1.7" fill="#f2d982" />
        <circle cx="28" cy="24" r="1.7" fill="#f2d982" />
        <path d="M40 19v26m-3-22 3 3 3-3" fill="none" stroke="#815a35" strokeLinecap="round" strokeWidth="3" />
      </svg>
    )
  }

  if (unitType === 'cannon') {
    return (
      <svg
        aria-hidden="true"
        className="battleground-unit-icon"
        style={isOrc ? undefined : { transform: 'scaleX(-1)' }}
        viewBox="0 0 48 48"
      >
        <path d="m14 27 17-12 6 8-17 12Z" fill={teamColor} stroke="#252522" strokeWidth="2" />
        <circle cx="16" cy="35" fill="#4b453a" r="6" stroke="#201f1b" strokeWidth="2" />
        <circle cx="34" cy="31" fill="#4b453a" r="6" stroke="#201f1b" strokeWidth="2" />
        <circle cx="16" cy="35" fill="#c5ae7c" r="2" />
        <circle cx="34" cy="31" fill="#c5ae7c" r="2" />
      </svg>
    )
  }

  if (unitType === 'crossbow') {
    return (
      <svg aria-hidden="true" className="battleground-unit-icon" viewBox="0 0 48 48">
        <path d="M24 13v25M8 16c5 14 27 14 32 0M8 16h32M10 14l28 8M38 14 10 22" fill="none" stroke={teamColor} strokeLinecap="round" strokeLinejoin="round" strokeWidth="4" />
        <path d="m21 20 11-1-7 8Z" fill="#d8c89b" stroke="#332f27" strokeWidth="1.5" />
      </svg>
    )
  }

  if (unitType === 'archer') {
    return (
      <svg aria-hidden="true" className="battleground-unit-icon" viewBox="0 0 48 48">
        <path d="M12 44 15 27l9-7 9 8 3 16Z" fill={isOrc ? '#65724c' : '#55749a'} stroke="#26251f" strokeWidth="2" />
        <path d="M14 20c0-8 5-13 11-13s11 5 11 13v5H14Z" fill={isOrc ? '#72854d' : '#d5b995'} stroke="#26251f" strokeWidth="2" />
        <path d={isOrc ? 'M15 13 8 4l12 5m5 0 12-5-6 10' : 'M13 17h24'} fill="none" stroke={isOrc ? '#bda16c' : '#ece5d6'} strokeLinecap="round" strokeWidth="3" />
        <path d="M39 13c-8 7-8 17 0 24M39 13l-5 2m5-2-1 5" fill="none" stroke="#d9c89a" strokeWidth="2" />
      </svg>
    )
  }

  return (
    <svg aria-hidden="true" className="battleground-unit-icon" viewBox="0 0 48 48">
      <path d="m10 15 14-8 14 8-2 17-12 10-12-10Z" fill={isOrc ? '#65724c' : '#55749a'} stroke="#26251f" strokeLinejoin="round" strokeWidth="2" />
      <path d="m17 17 7-4 7 4-1 10-6 5-6-5Z" fill={isOrc ? '#a5a277' : '#e0cfaa'} />
      <path d="m8 20 6-4 4 8-6 3m28-7-6-4-4 8 6 3M19 8l5 5 5-5" fill="none" stroke="#d8c89b" strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" />
    </svg>
  )
}

function BattlegroundGameScreen({ gameInfo, onReturnToLobby }) {
  const players = gameInfo.players
  const map = gameInfo.map
  const [selectedUnit, setSelectedUnit] = useState(null)
  const [selectedGroupId, setSelectedGroupId] = useState(null)
  const [selectedGroupCount, setSelectedGroupCount] = useState(null)
  const [assassinMoveMode, setAssassinMoveMode] = useState(false)
  const [splitGroup, setSplitGroup] = useState(null)
  const [placementTarget, setPlacementTarget] = useState(null)
  const [placementCount, setPlacementCount] = useState(1)
  const [aimElapsed, setAimElapsed] = useState(0)
  const [movementOptions, setMovementOptions] = useState(null)
  const [projectileProgress, setProjectileProgress] = useState(null)
  const [playerState, setPlayerState] = useState(gameInfo.battlegroundPlayerState)
  const [battleState, setBattleState] = useState(gameInfo.battlegroundState)
  const aimStartedAt = useRef(0)
  const lastShotRef = useRef(battleState.lastShot)
  const [actionError, setActionError] = useState('')
  const playerIndex = gameInfo.players.findIndex(player => player.name === gameInfo.playerName)
  const team = playerIndex === 0 ? 'orcs' : 'soldiers'
  const phaseOpen = battleState.phase === 'deployment'
  const isMyTurn = battleState.currentPlayerName === gameInfo.playerName
  const canManageReserve = phaseOpen || (battleState.phase === 'battle-roll' && isMyTurn)
  const maxForSelected = units.find(unit => unit.id === selectedUnit)?.maxCount ?? 1
  const selectedReserve = selectedUnit ? playerState.reserve[selectedUnit] : 0
  const aimingGroup = battleState.players.flatMap(player => player.placements)
    .find(placement => placement.id === battleState.aimPlacementId)
  const aimingWeapon = aimingGroup ? weapons[aimingGroup.unitType] : null
  const aimProgress = aimingWeapon ? (aimElapsed % aimingWeapon.aimPeriod) / aimingWeapon.aimPeriod : 0
  const currentAimAngle = aimProgress * Math.PI * 2
  const currentAimRange = aimingWeapon
    ? Math.abs((aimElapsed / aimingWeapon.aimPeriod) % 2 - 1) * aimingWeapon.range
    : 0

  useEffect(() => {
    function handlePlayerState(state) {
      setPlayerState(state)
    }
    function handleBattleUpdate(state) {
      lastShotRef.current = state.lastShot
      setBattleState(state)
    }

    socket.on('battleground_player_state', handlePlayerState)
    socket.on('battleground_update', handleBattleUpdate)
    return () => {
      socket.off('battleground_player_state', handlePlayerState)
      socket.off('battleground_update', handleBattleUpdate)
    }
  }, [])

  useEffect(() => {
    if (!['battle-aim-angle', 'battle-aim-range'].includes(battleState.phase) || !isMyTurn || !aimingWeapon) {
      return undefined
    }
    aimStartedAt.current = performance.now()
    let animationFrame
    function updateAim(now) {
      setAimElapsed(now - aimStartedAt.current)
      animationFrame = requestAnimationFrame(updateAim)
    }
    animationFrame = requestAnimationFrame(updateAim)
    return () => cancelAnimationFrame(animationFrame)
  }, [battleState.phase, battleState.aimPlacementId, isMyTurn, aimingWeapon])

  useEffect(() => {
    const shot = lastShotRef.current
    if (!shot?.id || !shot.from || !shot.impact) return undefined
    let animationFrame
    let clearTimer
    const startedAt = performance.now()
    function animateProjectile(now) {
      const progress = Math.min(1, (now - startedAt) / PROJECTILE_DURATION)
      setProjectileProgress(progress)
      if (progress < 1) animationFrame = requestAnimationFrame(animateProjectile)
      else clearTimer = window.setTimeout(() => setProjectileProgress(null), 400)
    }
    animationFrame = requestAnimationFrame(animateProjectile)
    return () => {
      cancelAnimationFrame(animationFrame)
      window.clearTimeout(clearTimer)
    }
  }, [battleState.lastShot?.id])

  function requestMovementOptions(placementId, freeAssassin = false) {
    setMovementOptions(null)
    socket.emit('battleground_move_options', { placementId, freeAssassin }, result => {
      if (!result?.ok) {
        setAssassinMoveMode(false)
        if (freeAssassin) setSelectedGroupId(null)
        setActionError(result?.error ?? 'Liikkumisruudukkoa ei voitu laskea.')
        return
      }
      setMovementOptions(result)
    })
  }

  function beginAssassinMovement(placementId) {
    setActionError('')
    setSelectedGroupId(placementId)
    setSelectedGroupCount(null)
    setSplitGroup(null)
    setAssassinMoveMode(true)
    requestMovementOptions(placementId, true)
  }

  function buyUnit(unitType) {
    setActionError('')
    socket.emit('battleground_buy', { unitType }, result => {
      if (!result?.ok) {
        setActionError(result?.error ?? 'Ostosta ei voitu tehdä.')
        return
      }
      if (unitType === 'shaman') {
        setSelectedUnit(null)
        setActionError('Shamaani ilmestyi aloitusalueelle.')
      } else {
        setSelectedUnit(unitType)
        setPlacementCount(1)
      }
    })
  }

  function castShamanReveal() {
    setActionError('')
    socket.emit('battleground_shaman_reveal', result => {
      if (!result?.ok) {
        setActionError(result?.error ?? 'Loitsua ei voitu käyttää.')
        return
      }
      setActionError('Vastustajan salamurhaaja paljastuu tämän kierroksen ajaksi.')
    })
  }

  function sellUnit(unitType) {
    setActionError('')
    socket.emit('battleground_sell', { unitType }, result => {
      if (!result?.ok) setActionError(result?.error ?? 'Yksikköä ei voitu myydä.')
    })
  }

  function getMapPoint(event) {
    const bounds = event.currentTarget.getBoundingClientRect()
    return {
      x: (event.clientX - bounds.left) / bounds.width * 1000,
      y: (event.clientY - bounds.top) / bounds.height * 700,
    }
  }

  function isInOwnZone({ x, y }) {
    const insideHorizontalZone = playerIndex === 0 ? x >= 18 && x <= 223 : x >= 777 && x <= 982
    return insideHorizontalZone && y >= 40 && y <= 660
  }

  function handleMapPointerDown(event) {
    if (battleState.phase === 'battle-aim-angle' && isMyTurn) {
      lockAim()
      return
    }
    if (battleState.phase === 'battle-aim-range' && isMyTurn && aimingWeapon) {
      lockAim()
      return
    }
    if (assassinMoveMode && isMyTurn
      && ['battle-move', 'battle-fire-select'].includes(battleState.phase)) {
      if (!movementOptions) {
        setActionError('Odota, että salamurhaajan liikealue latautuu.')
        return
      }
      const point = getMapPoint(event)
      setActionError('')
      socket.emit('battleground_move_assassin', {
        placementId: selectedGroupId,
        ...point,
      }, result => {
        if (!result?.ok) {
          setActionError(result?.error ?? 'Salamurhaajan liikettä ei voitu tehdä.')
          return
        }
        setSelectedGroupId(null)
        setAssassinMoveMode(false)
        setMovementOptions(null)
      })
      return
    }
    if (battleState.phase === 'battle-move' && isMyTurn) {
      if (!selectedGroupId) {
        setActionError('Valitse ensin oma ryhmä klikkaamalla sitä kentällä.')
        return
      }
      if (!movementOptions) {
        setActionError('Odota, että sallitut liikkumisruudut latautuvat.')
        return
      }
      const point = getMapPoint(event)
      setActionError('')
      socket.emit('battleground_move', {
        placementId: selectedGroupId,
        ...(selectedGroupCount === null ? {} : { count: selectedGroupCount }),
        ...point,
      }, result => {
        if (!result?.ok) {
          setActionError(result?.error ?? 'Ryhmää ei voitu liikuttaa.')
          return
        }
        setSelectedGroupId(null)
        setSelectedGroupCount(null)
        setSplitGroup(null)
        setAssassinMoveMode(false)
        setMovementOptions(null)
      })
      return
    }
    if (!canManageReserve || !selectedUnit || selectedReserve < 1) {
      if (canManageReserve && !selectedUnit) setActionError('Valitse ensin yksikkö kartan joukko-valikosta.')
      return
    }
    const point = getMapPoint(event)
    if (!isInOwnZone(point)) {
      setActionError('Voit sijoittaa yksiköitä vain oman joukkueesi aloitusalueelle.')
      return
    }
    setActionError('')
    setPlacementTarget(point)
    setPlacementCount(Math.min(selectedReserve, maxForSelected))
  }

  function confirmPlacement() {
    if (!placementTarget || !selectedUnit) return
    const count = Number(placementCount)
    if (!Number.isInteger(count) || count < 1 || count > Math.min(maxForSelected, selectedReserve)) {
      setActionError('Valitse käytettävissä oleva ryhmäkoko.')
      return
    }
    setActionError('')
    socket.emit('battleground_place', {
      unitType: selectedUnit,
      count,
      ...placementTarget,
    }, result => {
      if (!result?.ok) {
        setActionError(result?.error ?? 'Yksiköitä ei voitu sijoittaa.')
        return
      }
      setPlacementTarget(null)
      if (playerState.reserve[selectedUnit] === count) setSelectedUnit(null)
    })
  }

  function markReady() {
    setActionError('')
    socket.emit('battleground_ready', result => {
      if (!result?.ok) setActionError(result?.error ?? 'Valmiustilaa ei voitu päivittää.')
    })
  }

  function rollDice() {
    setActionError('')
    socket.emit('battleground_roll', result => {
      if (!result?.ok) setActionError(result?.error ?? 'Noppaa ei voitu heittää.')
    })
  }

  function skipMovement() {
    setActionError('')
    setSelectedGroupId(null)
    setSelectedGroupCount(null)
    setSplitGroup(null)
    setAssassinMoveMode(false)
    setMovementOptions(null)
    socket.emit('battleground_skip_move', result => {
      if (!result?.ok) setActionError(result?.error ?? 'Liikettä ei voitu ohittaa.')
    })
  }

  function lockAim() {
    if (battleState.phase === 'battle-aim-angle') {
      socket.emit('battleground_lock_angle', { angle: currentAimAngle }, result => {
        if (!result?.ok) setActionError(result?.error ?? 'Suuntaa ei voitu lukita.')
      })
    } else if (battleState.phase === 'battle-aim-range' && aimingWeapon) {
      socket.emit('battleground_fire', { distance: currentAimRange }, result => {
        if (!result?.ok) setActionError(result?.error ?? 'Laukausta ei voitu ampua.')
        else setSelectedGroupId(null)
      })
    }
  }

  function selectGroup(event, player, placement, count = null) {
    event.stopPropagation()
    if (assassinMoveMode) return
    if (isMyTurn && ['battle-aim-angle', 'battle-aim-range'].includes(battleState.phase)) {
      lockAim()
      return
    }
    if (!isMyTurn || player.name !== gameInfo.playerName) return
    if (battleState.phase === 'battle-move' && placement.unitType === 'assassin') {
      if (battleState.assassinMovedTurn) {
        setActionError('Salamurhaaja on jo käyttänyt lisäliikkeensä tällä vuorolla.')
        return
      }
      beginAssassinMovement(placement.id)
      return
    }
    if (battleState.phase === 'battle-fire-select') {
      setActionError('')
      socket.emit('battleground_select_shooter', { placementId: placement.id }, result => {
        if (!result?.ok) setActionError(result?.error ?? 'Ampujaa ei voitu valita.')
      })
      return
    }
    if (battleState.phase !== 'battle-move') return
    setAssassinMoveMode(false)
    setSelectedGroupId(placement.id)
    setSelectedGroupCount(count)
    requestMovementOptions(placement.id)
    setActionError('')
  }

  function toggleGroupSplit(event, player, placement) {
    event.preventDefault()
    event.stopPropagation()
    if (battleState.phase !== 'battle-move' || !isMyTurn || player.name !== gameInfo.playerName || battleState.movedGroupId) return
    if (splitGroup?.placementId === placement.id) {
      setSplitGroup(null)
      setSelectedGroupId(null)
      setSelectedGroupCount(null)
      setMovementOptions(null)
      setActionError('')
      return
    }
    if (placement.count < 2) {
      setActionError('Ryhmän jakamiseen tarvitaan vähintään kaksi yksikköä.')
      return
    }
    setSplitGroup({
      placementId: placement.id,
      counts: [Math.ceil(placement.count / 2), Math.floor(placement.count / 2)],
    })
    setSelectedGroupId(null)
    setSelectedGroupCount(null)
    setMovementOptions(null)
    setActionError('')
  }

  const ownPlayer = battleState.players.find(player => player.name === gameInfo.playerName)
  const opponent = battleState.players.find(player => player.name !== gameInfo.playerName)
  const ownAssassin = ownPlayer.placements.find(placement => placement.unitType === 'assassin')
  const assassinMovePoints = Math.floor((battleState.diceRoll ?? 0) / 2)
  const canMoveAssassin = !!ownAssassin
    && !battleState.assassinMovedTurn
    && assassinMovePoints > 0
    && isMyTurn
    && ['battle-move', 'battle-fire-select'].includes(battleState.phase)
  const ownShaman = ownPlayer.placements.find(placement => placement.unitType === 'shaman')
  const shamanNextRound = ownShaman?.lastCastRound === null || ownShaman?.lastCastRound === undefined
    ? battleState.roundNumber
    : ownShaman.lastCastRound + 3
  const shamanReady = !!ownShaman
    && (ownShaman.lastCastRound === null
      || ownShaman.lastCastRound === undefined
      || battleState.roundNumber >= ownShaman.lastCastRound + 3)
  const canCastShaman = shamanReady
    && playerState.money >= 150
    && !phaseOpen
    && battleState.phase !== 'battle-game-over'

  return (
    <main className="battleground-game">
      <header className="battleground-header">
        <div>
          <p className="battleground-eyebrow">Kahden pelaajan taistelupeli</p>
          <h1>Battleground</h1>
          <p className="battleground-subtitle">Crossbows &amp; Catapults</p>
        </div>
        <div className="battleground-players">
          {gameInfo.players.map((player, index) => (
            <span className="battleground-player" key={player.name}>
              <span className={`battleground-player-marker player-${index + 1}`} />
              {player.name} · {index === 0 ? 'Örkit' : 'Sotilaat'}
            </span>
          ))}
        </div>
        {gameInfo.isHost && (
          <button className="guess-who-lobby-btn" onClick={onReturnToLobby}>
            Palaa aulaan
          </button>
        )}
      </header>

      <section className="battleground-economy">
        <div className="battleground-money">
          <span className="battleground-money-icon">$</span>
          <span><small>Rahaa</small><strong>{playerState.money.toLocaleString('fi-FI')} $</strong></span>
        </div>
        <div className="battleground-ready-status">
          {opponent.ready ? `${opponent.name} on valmis` : 'Odotetaan sijoittelua'}
        </div>
      </section>

      <>
        <div className="battleground-reserve-toolbar" aria-label="Joukot reservissä">
          <strong>Reservi</strong>
          {units.map(unit => {
            const count = playerState.reserve[unit.id]
            const ownedCount = ownPlayer.placements
              .filter(placement => placement.unitType === unit.id)
              .reduce((total, placement) => total + placement.count, count)
            const alreadyPurchased = unit.id === 'assassin' && playerState.assassinPurchased
            return (
              <div className="battleground-reserve-unit" key={unit.id}>
                <button
                  aria-label={`Valitse ${unit.name}, reservissä ${count}`}
                  aria-pressed={selectedUnit === unit.id}
                  className={`battleground-reserve-item battleground-reserve-quick-item ${selectedUnit === unit.id ? 'selected' : ''}`}
                  disabled={!canManageReserve || count === 0}
                  onClick={() => {
                    setSelectedUnit(unit.id)
                    setPlacementTarget(null)
                    setActionError('')
                  }}
                  title={`${unit.description} · hinta ${unit.price} $`}
                  type="button"
                >
                  <UnitIcon team={team} unitType={unit.id} />
                  <span>{unit.name}</span>
                  <strong>× {count}</strong>
                </button>
                <button
                  aria-label={`Osta yksi: ${unit.name}, ${unit.price} dollaria`}
                  className="battleground-reserve-adjust buy"
                  disabled={!canManageReserve || playerState.money < unit.price || alreadyPurchased || ownedCount >= unit.maxCount}
                  onClick={() => buyUnit(unit.id)}
                  title={`Osta yksi · ${unit.price} $`}
                  type="button"
                >
                  +
                </button>
                <button
                  aria-label={`Myy yksi ${unit.name}, palautus ${unit.price / 2} dollaria`}
                  className="battleground-reserve-adjust sell"
                  disabled={!canManageReserve || count === 0}
                  onClick={() => sellUnit(unit.id)}
                  title={`Myy reservistä · saa takaisin ${unit.price / 2} $`}
                  type="button"
                >
                  −
                </button>
              </div>
            )
          })}
          {ownShaman && (
            <button
              className="battleground-ready-btn"
              disabled={!canCastShaman}
              onClick={castShamanReveal}
              title={shamanReady
                ? 'Paljasta vastustajan salamurhaaja täksi kierrokseksi · 150 $'
                : `Shamaani voi loitsia uudelleen kierroksella ${shamanNextRound}`}
              type="button"
            >
              {shamanReady ? 'Paljasta salamurhaaja · 150 $' : `Shamaani · kierros ${shamanNextRound}`}
            </button>
          )}
        </div>

          <section className="battleground-map-section">
            <div className="battleground-map-heading">
              <div>
                <h2>Taistelukenttä</h2>
                <p>
                  {assassinMoveMode
                    ? `Valitse salamurhaajan lisäliikkeen kohde. Budjetti: ${assassinMovePoints} pistettä.`
                    : battleState.phase === 'battle-move'
                    ? selectedGroupId
                      ? 'Valitse liikealueen ruutu tai klikkaa sopivaa kohtaa kentällä; voit pysähtyä myös joelle tai sillalle.'
                      : 'Valitse oma ryhmä klikkaamalla sitä.'
                    : battleState.phase === 'battle-fire-select'
                      ? 'Valitse ampuva ryhmä kentältä.'
                      : battleState.phase === 'battle-aim-angle'
                        ? 'Lukitse heiluvan sektorin suunta vasemmalla klikkauksella.'
                        : battleState.phase === 'battle-aim-range'
                          ? 'Lukitse lyhyt tai pitkä laukaus vasemmalla klikkauksella.'
                    : selectedUnit
                      ? `Sijoita ${units.find(unit => unit.id === selectedUnit)?.name} oman joukkueesi alueelle.`
                      : 'Valitse reservistä yksikkö ja sijoita se omalle alueellesi.'}
                </p>
              </div>
              {phaseOpen ? (
                <div className="battleground-ready-actions">
                  <span className="battleground-ready-player">{ownPlayer.ready ? 'Sinä olet valmis' : 'Et ole vielä valmis'}</span>
                  <span className="battleground-ready-player">{opponent.ready ? `${opponent.name} on valmis` : `${opponent.name} sijoittaa joukkoja`}</span>
                  <button
                    className="battleground-ready-btn"
                    disabled={ownPlayer.ready || ownPlayer.placements.length === 0}
                    onClick={markReady}
                    type="button"
                  >
                    {ownPlayer.ready
                      ? 'Odotetaan vastustajaa…'
                      : ownPlayer.placements.length === 0 ? 'Sijoita ensin vähintään yksi ryhmä' : 'Valmis'}
                  </button>
                </div>
              ) : (
                <div className="battleground-turn-actions">
                  <span className="battleground-ready-player">
                    Vuoro {battleState.turnNumber} · {isMyTurn ? 'Sinun vuorosi' : `${battleState.currentPlayerName} pelaa`}
                  </span>
                  {battleState.phase === 'battle-roll' && isMyTurn && (
                    <button className="battleground-ready-btn" onClick={rollDice} type="button">Heitä noppaa</button>
                  )}
                  {battleState.phase === 'battle-roll' && !isMyTurn && (
                    <span className="battleground-turn-instruction">Aloittaja arvottiin: {battleState.startingPlayerName}</span>
                  )}
                  {battleState.phase === 'battle-game-over' && (
                    <strong className="battleground-game-over">
                      {battleState.winnerName} voitti — vastustajan kuningas kaatui!
                    </strong>
                  )}
                  {battleState.phase === 'battle-move' && (
                    <>
                      <span className="battleground-dice-result">Noppa: {battleState.diceRoll}</span>
                      {isMyTurn && (
                        <span className="battleground-turn-instruction">
                          Valitse ryhmä ja klikkaa kohdetta. Oikea klikkaus jakaa ryhmän; oikea klikkaus uudelleen peruu jaon.
                        </span>
                      )}
                      {isMyTurn && <button className="battleground-ready-btn" onClick={skipMovement} type="button">Ohita liike · ammu</button>}
                    </>
                  )}
                  {battleState.phase === 'battle-fire-select' && (
                    <span className="battleground-turn-instruction">
                      {isMyTurn ? 'Valitse joukko, jolla ammut. Laukaus päättää vuoron.' : `${battleState.currentPlayerName} valitsee ampujaa.`}
                    </span>
                  )}
                  {ownAssassin && isMyTurn
                    && ['battle-move', 'battle-fire-select'].includes(battleState.phase) && (
                      <button
                        className="battleground-ready-btn"
                        disabled={!canMoveAssassin && !assassinMoveMode}
                        onClick={() => {
                          if (assassinMoveMode) {
                            setAssassinMoveMode(false)
                            setSelectedGroupId(null)
                            setMovementOptions(null)
                          } else {
                            beginAssassinMovement(ownAssassin.id)
                          }
                        }}
                        type="button"
                      >
                        {assassinMoveMode
                          ? 'Peru salamurhaajan lisäliike'
                          : battleState.assassinMovedTurn
                            ? 'Salamurhaajan lisäliike käytetty'
                            : `Ilmainen salamurhaajan lisäliike · ${assassinMovePoints} pistettä`}
                      </button>
                    )}
                  {battleState.phase === 'battle-aim-angle' && (
                    <span className="battleground-turn-instruction">
                      {isMyTurn ? 'Suunta heiluu — klikkaa kenttää lukitaksesi sen.' : `${battleState.currentPlayerName} tähtää suuntaa.`}
                    </span>
                  )}
                  {battleState.phase === 'battle-aim-range' && (
                    <span className="battleground-turn-instruction">
                      {isMyTurn ? 'Etäisyys heiluu — klikkaa kenttää lukitaksesi laukauksen.' : `${battleState.currentPlayerName} tähtää etäisyyttä.`}
                    </span>
                  )}
                </div>
              )}
            </div>

            <div className="battleground-map-frame">
              <svg
                aria-label="Satunnainen taistelukartta ja pelaajien omat sijoitusalueet"
                className="battleground-map"
                onPointerDown={handleMapPointerDown}
                preserveAspectRatio="xMidYMid meet"
                role="img"
                viewBox="0 0 1000 700"
              >
                <defs>
                  <linearGradient id="battleground-grass" x1="0" x2="1" y1="0" y2="1">
                    <stop offset="0%" stopColor="#718b50" />
                    <stop offset="55%" stopColor="#526f3e" />
                    <stop offset="100%" stopColor="#405a35" />
                  </linearGradient>
                  <linearGradient id="battleground-water" x1="0" x2="1">
                    <stop offset="0%" stopColor="#4c9cac" />
                    <stop offset="50%" stopColor="#6fc1c4" />
                    <stop offset="100%" stopColor="#438c9d" />
                  </linearGradient>
                  <linearGradient id="battleground-hill" x1="0" x2="0.8" y1="0" y2="1">
                    <stop offset="0%" stopColor="#c7be83" />
                    <stop offset="45%" stopColor="#9a9d63" />
                    <stop offset="100%" stopColor="#657c49" />
                  </linearGradient>
                  <pattern height="48" id="battleground-grass-texture" patternUnits="userSpaceOnUse" width="48">
                    <circle cx="7" cy="10" fill="#d1d89a" fillOpacity="0.13" r="1.4" />
                    <circle cx="31" cy="35" fill="#233c2a" fillOpacity="0.16" r="1.8" />
                    <path d="M 19 25 l 3 -5 M 20 26 l 5 -2" fill="none" stroke="#d1d89a" strokeOpacity="0.13" strokeWidth="1.5" />
                    <path d="M 40 8 l 3 4 M 39 9 l 1 5" fill="none" stroke="#203924" strokeOpacity="0.12" strokeWidth="1.5" />
                  </pattern>
                  <filter height="140%" id="battleground-shadow" width="140%" x="-20%" y="-20%">
                    <feDropShadow dx="0" dy="5" floodColor="#142116" floodOpacity="0.35" stdDeviation="5" />
                  </filter>
                  <filter height="140%" id="battleground-hill-shadow" width="140%" x="-20%" y="-20%">
                    <feDropShadow dx="0" dy="7" floodColor="#172719" floodOpacity="0.38" stdDeviation="7" />
                  </filter>
                </defs>

                <rect fill="url(#battleground-grass)" height="700" width="1000" />
                <rect fill="url(#battleground-grass-texture)" height="700" width="1000" />
                <rect className="battleground-deployment-zone player-one-zone" height="620" rx="24" width="205" x="18" y="40" />
                <rect className="battleground-deployment-zone player-two-zone" height="620" rx="24" width="205" x="777" y="40" />
                <text className="battleground-zone-label player-one-label" lengthAdjust="spacingAndGlyphs" textAnchor="middle" textLength="175" x="120" y="72">{players[0]?.name}</text>
                <text className="battleground-zone-label player-two-label" lengthAdjust="spacingAndGlyphs" textAnchor="middle" textLength="175" x="880" y="72">{players[1]?.name}</text>

                <path d={map.riverPath} fill="none" stroke="#c7b47e" strokeLinecap="round" strokeWidth="70" />
                <path d={map.riverPath} fill="none" stroke="url(#battleground-water)" strokeLinecap="round" strokeWidth="48" />
                <path d={map.riverPath} fill="none" stroke="#d2f1db" strokeDasharray="5 24" strokeLinecap="round" strokeOpacity="0.5" strokeWidth="3" />

                {map.hills.map((hill, index) => (
                  <g
                    className="battleground-hill"
                    filter="url(#battleground-hill-shadow)"
                    key={hill.id ?? `hill-${index}`}
                    transform={`translate(${hill.x} ${hill.y}) rotate(${hill.rotation}) scale(${hill.rx / 80} ${hill.ry / 55})`}
                  >
                    <path d="M -78 13 C -90 -5 -63 -33 -39 -31 C -25 -58 7 -58 22 -42 C 49 -53 71 -33 67 -12 C 91 4 67 31 45 29 C 22 53 -11 43 -24 37 C -53 45 -82 34 -78 13Z" fill="#455d39" opacity="0.8" transform="translate(0 8)" />
                    <path d="M -75 10 C -85 -7 -61 -29 -38 -28 C -24 -51 5 -54 20 -39 C 44 -48 66 -30 62 -11 C 82 3 62 26 42 25 C 21 46 -10 39 -24 33 C -49 39 -76 29 -75 10Z" fill="#71874b" />
                    {Array.from({ length: hill.height }, (_, level) => {
                      const scale = 0.78 - level * 0.14
                      return (
                        <path
                          d="M -75 10 C -85 -7 -61 -29 -38 -28 C -24 -51 5 -54 20 -39 C 44 -48 66 -30 62 -11 C 82 3 62 26 42 25 C 21 46 -10 39 -24 33 C -49 39 -76 29 -75 10Z"
                          fill={level === hill.height - 1 ? '#c4b77b' : level % 2 === 0 ? 'url(#battleground-hill)' : '#91a364'}
                          key={level}
                          opacity={0.94}
                          transform={`scale(${scale}) translate(0 -${level * 2})`}
                        />
                      )
                    })}
                    <path d="M -50 2 C -35 -18 -16 -20 0 -8 C 18 -28 39 -21 48 -7" fill="none" opacity="0.55" stroke="#e2d69e" strokeLinecap="round" strokeWidth="2" />
                    <path d="M -43 17 C -20 29 10 26 35 12" fill="none" opacity="0.5" stroke="#556d42" strokeLinecap="round" strokeWidth="2.5" />
                    {hill.texture.map((mark, markIndex) => (
                      <g key={`${hill.id}-texture-${markIndex}`}>
                        {markIndex % 2 === 0 ? (
                          <path d={`M ${mark.x} ${mark.y + 3} l ${mark.size} ${-mark.size * 2} m ${-mark.size / 2} ${mark.size} l ${-mark.size} ${-mark.size / 2}`} fill="none" stroke="#e3daa5" strokeOpacity="0.72" strokeWidth="1.5" />
                        ) : (
                          <ellipse cx={mark.x} cy={mark.y} fill="#4b5938" fillOpacity="0.7" rx={mark.size * 1.2} ry={mark.size * 0.7} />
                        )}
                      </g>
                    ))}
                  </g>
                ))}

                {map.bridges.map((bridge, index) => (
                  <g
                    className="battleground-bridge"
                    filter="url(#battleground-shadow)"
                    key={`bridge-${index}`}
                    transform={`translate(${bridge.x} ${bridge.y}) rotate(${bridge.angle})`}
                  >
                    <rect fill="#3c2b1d" height="44" rx="3" width="142" x="-71" y="-22" />
                    <rect fill="#9c7042" height="34" rx="2" width="134" x="-67" y="-17" />
                    {[-48, -24, 0, 24, 48].map(position => (
                      <path d={`M ${position} -16 V 16`} key={position} stroke="#5e442e" strokeWidth="3" />
                    ))}
                    <path d="M -67 -12 H 67 M -67 12 H 67" stroke="#d2a36a" strokeOpacity="0.55" strokeWidth="2" />
                  </g>
                ))}

                <rect className="battleground-map-border" height="684" rx="10" width="984" x="8" y="8" />
              </svg>

              <div className="battleground-unit-layer">
                {movementOptions
                  && (battleState.phase === 'battle-move'
                    || (assassinMoveMode && battleState.phase === 'battle-fire-select'))
                  && isMyTurn && selectedGroupId && (
                  <svg aria-hidden="true" className="battleground-move-overlay" viewBox="0 0 1000 700">
                    <rect
                      className="battleground-move-grid-background"
                      height={movementOptions.grid.bottom - movementOptions.grid.top}
                      width={movementOptions.grid.right - movementOptions.grid.left}
                      x={movementOptions.grid.left}
                      y={movementOptions.grid.top}
                    />
                    {movementOptions.cells.map(cell => (
                      <rect
                        className="battleground-move-cell"
                        height={cell.height}
                        key={`${cell.column}-${cell.row}`}
                        width={cell.width}
                        x={cell.x - cell.width / 2}
                        y={cell.y - cell.height / 2}
                      />
                    ))}
                    <path
                      className="battleground-move-grid-lines"
                      d={[
                        ...Array.from({ length: Math.ceil((movementOptions.grid.right - movementOptions.grid.left) / movementOptions.grid.cellSize) + 1 }, (_, index) => {
                          const x = Math.min(movementOptions.grid.left + index * movementOptions.grid.cellSize, movementOptions.grid.right)
                          return `M ${x} ${movementOptions.grid.top} V ${movementOptions.grid.bottom}`
                        }),
                        ...Array.from({ length: Math.ceil((movementOptions.grid.bottom - movementOptions.grid.top) / movementOptions.grid.cellSize) + 1 }, (_, index) => {
                          const y = Math.min(movementOptions.grid.top + index * movementOptions.grid.cellSize, movementOptions.grid.bottom)
                          return `M ${movementOptions.grid.left} ${y} H ${movementOptions.grid.right}`
                        }),
                      ].join(' ')}
                    />
                  </svg>
                )}
                {aimingGroup && aimingWeapon && (
                  <svg aria-hidden="true" className="battleground-aim-overlay" viewBox="0 0 1000 700">
                    {battleState.phase === 'battle-aim-angle' && isMyTurn && (
                      <>
                        <path
                          className="battleground-aim-sector"
                          d={`M ${aimingGroup.x} ${aimingGroup.y} L ${aimingGroup.x + Math.cos(currentAimAngle - aimingWeapon.spread) * aimingWeapon.range} ${aimingGroup.y + Math.sin(currentAimAngle - aimingWeapon.spread) * aimingWeapon.range} A ${aimingWeapon.range} ${aimingWeapon.range} 0 0 1 ${aimingGroup.x + Math.cos(currentAimAngle + aimingWeapon.spread) * aimingWeapon.range} ${aimingGroup.y + Math.sin(currentAimAngle + aimingWeapon.spread) * aimingWeapon.range} Z`}
                        />
                        <line
                          className="battleground-aim-line"
                          x1={aimingGroup.x}
                          x2={aimingGroup.x + Math.cos(currentAimAngle) * aimingWeapon.range}
                          y1={aimingGroup.y}
                          y2={aimingGroup.y + Math.sin(currentAimAngle) * aimingWeapon.range}
                        />
                      </>
                    )}
                    {battleState.phase === 'battle-aim-range' && isMyTurn && (
                      <>
                        <line
                          className="battleground-aim-line locked"
                          x1={aimingGroup.x}
                          x2={aimingGroup.x + Math.cos(battleState.aimAngle) * currentAimRange}
                          y1={aimingGroup.y}
                          y2={aimingGroup.y + Math.sin(battleState.aimAngle) * currentAimRange}
                        />
                        <circle
                          className="battleground-aim-marker"
                          cx={aimingGroup.x + Math.cos(battleState.aimAngle) * currentAimRange}
                          cy={aimingGroup.y + Math.sin(battleState.aimAngle) * currentAimRange}
                          r="7"
                        />
                      </>
                    )}
                  </svg>
                )}
                {battleState.players.flatMap(player => player.placements.flatMap(placement => {
                  const unitName = units.find(unit => unit.id === placement.unitType)?.name
                    ?? (placement.unitType === 'king' ? 'Kuningas' : placement.unitType)
                  const kingReadyRound = placement.unitType === 'king' && placement.lastFiredRound !== null
                    ? placement.lastFiredRound + 4
                    : battleState.roundNumber
                  const kingCanFire = placement.unitType !== 'king'
                    || placement.lastFiredRound === undefined
                    || placement.lastFiredRound === null
                    || battleState.roundNumber >= placement.lastFiredRound + 4
                  const canSplit = battleState.phase === 'battle-move'
                    && isMyTurn
                    && player.name === gameInfo.playerName
                    && !battleState.movedGroupId
                    && placement.unitType !== 'king'
                  const markers = splitGroup?.placementId === placement.id
                    ? splitGroup.counts.map((count, index) => (
                      <button
                        aria-label={`${unitName} ryhmä ${index + 1}, ${count} yksikköä`}
                        aria-pressed={selectedGroupId === placement.id && selectedGroupCount === count}
                        className={`battleground-placed-unit split-half ${player.team} ${selectedGroupId === placement.id && selectedGroupCount === count ? 'selected' : ''}`}
                        key={`${placement.id}-split-${index}`}
                        onClick={event => selectGroup(event, player, placement, count)}
                        onContextMenu={event => toggleGroupSplit(event, player, placement)}
                        onPointerDown={event => event.stopPropagation()}
                        style={{
                          left: `${placement.x / 10 + (index === 0 ? -2.2 : 2.2)}%`,
                          top: `${placement.y / 7}%`,
                        }}
                        title={`Siirrä ${count} yksikköä · HP ${Math.ceil(placement.hp ?? 100)} · oikea klikkaus peruu jaon`}
                        type="button"
                      >
                        <UnitIcon team={player.team} unitType={placement.unitType} />
                        <span className="battleground-unit-count">{count}</span>
                      </button>
                    ))
                    : [
                      <button
                        aria-label={`${player.name}: ${unitName} × ${placement.count}`}
                        aria-pressed={selectedGroupId === placement.id}
                        className={`battleground-placed-unit ${player.team} ${placement.unitType === 'king' ? 'king' : ''} ${placement.unitType === 'assassin' ? 'assassin' : ''} ${selectedGroupId === placement.id ? 'selected' : ''} ${battleState.phase === 'battle-move' && isMyTurn && player.name === gameInfo.playerName ? 'selectable' : ''}`}
                        key={placement.id}
                        onClick={event => selectGroup(event, player, placement)}
                        onContextMenu={event => toggleGroupSplit(event, player, placement)}
                        onPointerDown={event => event.stopPropagation()}
                        style={{ left: `${placement.x / 10}%`, top: `${placement.y / 7}%` }}
                        title={`${player.name}: ${unitName} × ${placement.count} · HP ${Math.ceil(placement.hp ?? 100)}${placement.unitType === 'king' ? ` · ${kingCanFire ? 'voi ampua nyt' : `voi ampua kierroksella ${kingReadyRound}`}` : ''}${canSplit ? ' · oikea klikkaus jakaa ryhmän' : ''}`}
                        type="button"
                      >
                        <UnitIcon team={player.team} unitType={placement.unitType} />
                        {placement.unitType === 'king'
                          ? <span className="battleground-unit-count">♔</span>
                          : placement.count > 1 && <span className="battleground-unit-count">{placement.count}</span>}
                      </button>,
                    ]
                  return markers
                }))}
                {projectileProgress !== null && battleState.lastShot?.from && battleState.lastShot?.impact && (
                  <svg aria-hidden="true" className="battleground-projectile-overlay" viewBox="0 0 1000 700">
                    {projectileProgress >= 1 ? (
                      <g className={`battleground-impact ${battleState.lastShot.missed ? 'miss' : 'hit'}`}>
                        <circle
                          cx={battleState.lastShot.impact.x}
                          cy={battleState.lastShot.impact.y}
                          r={battleState.lastShot.blastRadius ?? 12}
                        />
                        <text
                          dominantBaseline="middle"
                          textAnchor="start"
                          x={battleState.lastShot.impact.x + (battleState.lastShot.blastRadius ?? 12) + 5}
                          y={battleState.lastShot.impact.y - 12}
                        >
                          {battleState.lastShot.missed ? 'OHI' : `−${battleState.lastShot.damage} HP`}
                        </text>
                      </g>
                    ) : (
                      <g
                        className={`battleground-projectile ${battleState.lastShot.unitType}`}
                        transform={`translate(${battleState.lastShot.from.x + (battleState.lastShot.impact.x - battleState.lastShot.from.x) * projectileProgress} ${battleState.lastShot.from.y + (battleState.lastShot.impact.y - battleState.lastShot.from.y) * projectileProgress}) rotate(${Math.atan2(battleState.lastShot.impact.y - battleState.lastShot.from.y, battleState.lastShot.impact.x - battleState.lastShot.from.x) * 180 / Math.PI})`}
                      >
                        {battleState.lastShot.unitType === 'king' ? (
                          <>
                            <path d="M -20 0 H -5" />
                            <circle cx="0" cy="0" r="8" />
                          </>
                        ) : battleState.lastShot.unitType === 'cannon' ? (
                          <>
                            <path d="M -20 0 H -5" />
                            <circle cx="0" cy="0" r="6" />
                          </>
                        ) : battleState.lastShot.unitType === 'crossbow' ? (
                          <path d="M -12 0 H 8 M 2 -4 L 8 0 L 2 4" />
                        ) : battleState.lastShot.unitType === 'archer' ? (
                          <path d="M -17 0 H 13 M 6 -5 L 13 0 L 6 5 M -13 0 L -17 -4 M -13 0 L -17 4" />
                        ) : (
                          <path d="M -3 -13 L 3 -13 L 3 -3 L 11 5 L 8 8 L 0 1 L -8 8 L -11 5 L -3 -3 Z" />
                        )}
                      </g>
                    )}
                  </svg>
                )}
              </div>

              {placementTarget && (
                <div className="battleground-placement-dialog">
                  <button
                    aria-label="Sulje sijoitus"
                    className="battleground-placement-close"
                    onClick={() => setPlacementTarget(null)}
                    type="button"
                  >
                    ×
                  </button>
                  <strong>{units.find(unit => unit.id === selectedUnit)?.name}</strong>
                  {maxForSelected > 1 && (
                    <label>
                      Ryhmän koko
                      <input
                        max={Math.min(maxForSelected, selectedReserve)}
                        min="1"
                        onChange={event => setPlacementCount(Number(event.target.value))}
                        type="number"
                        value={placementCount}
                      />
                    </label>
                  )}
                  <button className="battleground-buy-btn" onClick={confirmPlacement} type="button">
                    Sijoita kartalle
                  </button>
                </div>
              )}

            </div>
            <div className="battleground-map-legend">
              <span><i className="legend-river" /> Joki</span>
              <span><i className="legend-bridge" /> Silta</span>
              <span><i className="legend-hill" /> Korkeus</span>
              <span><i className={`legend-team ${team}`} /> Sinun joukkosi</span>
            </div>
          </section>

          <section className="battleground-map-footer">
            <div className="battleground-selected-reserve">
              {selectedUnit ? (
                <>
                  <UnitIcon team={team} unitType={selectedUnit} />
                  <span>
                    {units.find(unit => unit.id === selectedUnit)?.name} reservissä: {selectedReserve}
                    {' · klikkaa sijoituskohtaa'}
                  </span>
                  <button onClick={() => setSelectedUnit(null)} type="button">Peru valinta</button>
                </>
              ) : (
                <span>Valitse sijoitettava joukko kartan valikosta.</span>
              )}
            </div>
          </section>
      </>

      {actionError && <p className="battleground-action-error" role="alert">{actionError}</p>}
      {battleState.lastShot && (
        <p className="battleground-shot-result" role="status">
          {battleState.lastShot.missed
            ? `${battleState.lastShot.shooterName} ampui ohi.`
            : `${battleState.lastShot.shooterName} osui pelaajan ${battleState.lastShot.targetName} joukkoihin (${battleState.lastShot.damage} vahinkoa${battleState.lastShot.glancing ? ', osittainen osuma' : ''}).`}
          {battleState.lastShot.bounty > 0
            && ` Tuhosit ${battleState.lastShot.destroyedCount} yksikköä: +${battleState.lastShot.bounty} $.`}
          {battleState.lastShot.roundIncomeGranted && ' Kierros täynnä: molemmat saavat +250 $.'}
        </p>
      )}
    </main>
  )
}

export default BattlegroundGameScreen
