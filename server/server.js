const express = require('express')
const http = require('http')
const fs = require('fs')
const path = require('path')
const { Server } = require('socket.io')
const locations = require('./locations')
const { celebrities } = require('./celebrities')

const app = express()
const PORT = process.env.PORT || 3001

const server = http.createServer(app)
const io = new Server(server, {
  cors: { origin: process.env.NODE_ENV === 'production' ? false : /^http:\/\/localhost:\d+$/, methods: ['GET', 'POST'] }
})

app.use('/images', express.static(path.join(__dirname, '../spyfall/public/images')))
app.use(express.static(path.join(__dirname, '../spyfall/dist')))
app.get('/{*path}', (req, res) => {
  res.sendFile(path.join(__dirname, '../spyfall/dist/index.html'))
})

const rooms = {}

function generateCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
  return Array.from({ length: 5 }, () => chars[Math.floor(Math.random() * chars.length)]).join('')
}

function roomView(room, viewerId) {
  const view = {
    code: room.code,
    duration: room.duration,
    spyCount: room.spyCount,
    gameMode: room.gameMode ?? 'spyfall',
    allowEmptyRound: room.allowEmptyRound ?? false,
    guessWhoCategories: room.guessWhoCategories ?? { real: true, fictional: false },
    players: room.players.map(p => ({
      name: p.name,
      isHost: p.isHost,
      guessWhoReady: Boolean(room.guessWhoSelections?.[p.id]),
    })),
  }
  if (room.gameMode === 'guesswho') view.people = room.guessWhoPeople ?? []
  if (viewerId) view.myGuessWhoSelection = room.guessWhoSelections?.[viewerId] ?? null
  return view
}

function shuffle(arr) {
  const a = [...arr]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

function generateBattlegroundMap() {
  const randomBetween = (min, max) => min + Math.random() * (max - min)
  const riverPoints = Array.from({ length: 5 }, (_, index) => ({
    x: randomBetween(390, 610),
    y: 145 + index * 100 + randomBetween(-28, 28),
  }))
  const riverCurves = riverPoints.slice(1).map((point, index) => {
    const previous = riverPoints[index]
    const middleY = (previous.y + point.y) / 2
    const bend = randomBetween(-75, 75)
    return {
      start: previous,
      control1: { x: previous.x + bend, y: middleY - 30 },
      control2: { x: point.x - bend, y: middleY + 30 },
      end: point,
    }
  })
  const riverPath = riverCurves.reduce((path, curve) =>
    `${path} C ${curve.control1.x} ${curve.control1.y}, ${curve.control2.x} ${curve.control2.y}, ${curve.end.x} ${curve.end.y}`,
  `M ${riverPoints[0].x} ${riverPoints[0].y}`)
  const riverCenterline = riverCurves.flatMap((curve, curveIndex) =>
    Array.from({ length: 25 }, (_, index) => {
      const t = index / 24
      const inverseT = 1 - t
      return {
        x: inverseT ** 3 * curve.start.x
          + 3 * inverseT ** 2 * t * curve.control1.x
          + 3 * inverseT * t ** 2 * curve.control2.x
          + t ** 3 * curve.end.x,
        y: inverseT ** 3 * curve.start.y
          + 3 * inverseT ** 2 * t * curve.control1.y
          + 3 * inverseT * t ** 2 * curve.control2.y
          + t ** 3 * curve.end.y,
        curveIndex,
      }
    }).slice(curveIndex === 0 ? 0 : 1))
  const bridgeIndexes = shuffle([1, 2, 3]).slice(0, 2).sort((a, b) => a - b)
  const bridges = bridgeIndexes.map(index => {
    const point = riverPoints[index]
    const before = riverPoints[index - 1]
    const after = riverPoints[index + 1]
    const angle = Math.atan2(after.y - before.y, after.x - before.x) * 180 / Math.PI + 90
    return { x: point.x, y: point.y, angle }
  })
  const createHills = side => {
    const count = Math.floor(randomBetween(4, 7))
    const hills = []
    let attempts = 0
    while (hills.length < count && attempts < count * 500) {
      attempts++
      const hill = {
        id: `${side}-${hills.length}`,
        side,
        x: side === 'left' ? randomBetween(100, 350) : randomBetween(650, 900),
        y: randomBetween(100, 600),
        rx: randomBetween(42, 78),
        ry: randomBetween(28, 55),
        rotation: randomBetween(-35, 35),
        height: Math.floor(randomBetween(2, 5)),
        texture: Array.from({ length: Math.floor(randomBetween(6, 12)) }, () => ({
          x: randomBetween(-55, 55),
          y: randomBetween(-28, 28),
          size: randomBetween(1.2, 3.8),
        })),
      }
      const angle = hill.rotation * Math.PI / 180
      const width = Math.sqrt((hill.rx * 1.12 * Math.cos(angle)) ** 2 + (hill.ry * Math.sin(angle)) ** 2)
      const height = Math.sqrt((hill.rx * 1.12 * Math.sin(angle)) ** 2 + (hill.ry * Math.cos(angle)) ** 2)
      const overlaps = hills.some(other => {
        const otherAngle = other.rotation * Math.PI / 180
        const otherWidth = Math.sqrt((other.rx * 1.12 * Math.cos(otherAngle)) ** 2 + (other.ry * Math.sin(otherAngle)) ** 2)
        const otherHeight = Math.sqrt((other.rx * 1.12 * Math.sin(otherAngle)) ** 2 + (other.ry * Math.cos(otherAngle)) ** 2)
        const horizontalDistance = (hill.x - other.x) / (width + otherWidth + 12)
        const verticalDistance = (hill.y - other.y) / (height + otherHeight + 12)
        return horizontalDistance ** 2 + verticalDistance ** 2 < 1
      })
      if (!overlaps) hills.push(hill)
    }
    return hills
  }

  return {
    riverPath,
    riverCenterline,
    bridges,
    hills: [...createHills('left'), ...createHills('right')],
    seed: Math.random().toString(36).slice(2, 10),
  }
}

const BATTLEGROUND_MOVE_SCALE = 142 / 6

function hillElevationAt(point, hills) {
  return hills.reduce((highest, hill) => {
    const angle = -hill.rotation * Math.PI / 180
    const dx = point.x - hill.x
    const dy = point.y - hill.y
    const localX = dx * Math.cos(angle) - dy * Math.sin(angle)
    const localY = dx * Math.sin(angle) + dy * Math.cos(angle)
    const radius = Math.hypot(localX / hill.rx, localY / hill.ry)
    return Math.max(highest, Math.max(0, Math.min(1, 1 - radius)))
  }, 0)
}

function battlegroundMovementCost(map, start, end) {
  const distance = Math.hypot(end.x - start.x, end.y - start.y)
  if (!distance) return 0
  const steps = Math.max(1, Math.ceil(distance / 4))
  const moveX = (end.x - start.x) / distance
  const moveY = (end.y - start.y) / distance
  let totalCost = 0
  let previousPoint = start
  let previousElevation = hillElevationAt(start, map.hills)

  for (let step = 1; step <= steps; step++) {
    const progress = step / steps
    const point = { x: start.x + (end.x - start.x) * progress, y: start.y + (end.y - start.y) * progress }
    const segmentDistance = Math.hypot(point.x - previousPoint.x, point.y - previousPoint.y)
    const riverDistance = map.riverCenterline.reduce((nearest, center) =>
      Math.min(nearest, Math.hypot(point.x - center.x, point.y - center.y)), Infinity)
    const onRiver = riverDistance <= 24
    const onBridge = map.bridges.some(bridge => {
      const angle = bridge.angle * Math.PI / 180
      const directionAlignment = Math.abs(moveX * Math.cos(angle) + moveY * Math.sin(angle))
      return Math.hypot(point.x - bridge.x, point.y - bridge.y) <= 71 && directionAlignment >= 0.85
    })
    const elevation = hillElevationAt(point, map.hills)
    const normalCost = segmentDistance / BATTLEGROUND_MOVE_SCALE
    if (onRiver && !onBridge) totalCost += segmentDistance / 6
    else if (elevation > previousElevation) {
      totalCost += Math.max(normalCost, (elevation - previousElevation) * 5)
    } else totalCost += normalCost
    previousPoint = point
    previousElevation = elevation
  }
  return totalCost / battlegroundMovementMultiplier(start.unitType)
}

const BATTLEGROUND_UNITS = {
  archer: { price: 50, maxOwned: Infinity, maxPerPlacement: 8 },
  soldier: { price: 35, maxOwned: Infinity, maxPerPlacement: 12 },
  cannon: { price: 1000, maxOwned: Infinity, maxPerPlacement: 1 },
  crossbow: { price: 700, maxOwned: Infinity, maxPerPlacement: 1 },
  horseman: { price: 100, maxOwned: Infinity, maxPerPlacement: 8 },
  assassin: { price: 400, maxOwned: 1, maxPerPlacement: 1 },
  shaman: { price: 300, maxOwned: 1, maxPerPlacement: 1 },
}

const BATTLEGROUND_WEAPONS = {
  cannon: { range: 400, blastRadius: 26, damage: 100, missChance: 0.3, glancingChance: 0.2, aimPeriod: 1500, spread: 0.42 },
  crossbow: { range: 260, blastRadius: 16, damage: 75, missChance: 0.35, glancingChance: 0.25, aimPeriod: 2100, spread: 0.48 },
  archer: { range: 100, blastRadius: 18, damagePerUnit: 15, missChance: 0.12, glancingChance: 0.1, aimPeriod: 2800, spread: 0.2 },
  soldier: { range: 50, blastRadius: 18, damagePerUnit: 10, missChance: 0.1, glancingChance: 0.1, aimPeriod: 3400, spread: 0.14 },
  horseman: { range: 85, blastRadius: 18, damagePerUnit: 20, missChance: 0.12, glancingChance: 0.1, aimPeriod: 2800, spread: 0.2 },
  assassin: { range: 50, blastRadius: 18, damage: 125, missChance: 0, glancingChance: 0, aimPeriod: 3400, spread: 0.14 },
  king: { range: 400, blastRadius: 42, damage: 100, missChance: 0.55, glancingChance: 0.3, aimPeriod: 1000, spread: 0.72 },
}

const BATTLEGROUND_DESTROY_REWARDS = {
  cannon: 100,
  crossbow: 50,
  archer: 10,
  soldier: 10,
  horseman: 10,
  assassin: 10,
  shaman: 10,
}

const BATTLEGROUND_MOVE_GRID_SIZE = 8

function battlegroundMovementMultiplier(unitType) {
  if (unitType === 'king') return 2
  if (unitType === 'horseman') return 1.25
  return 1
}

function battlegroundPublicState(room, viewerId) {
  const game = room.game
  let lastShot = game.lastShot
  if (lastShot) {
    const { shooterId, ...publicShot } = lastShot
    lastShot = shooterId !== viewerId
      && publicShot.unitType === 'assassin'
      && game.assassinRevealRound?.[viewerId] !== game.roundNumber
      ? { ...publicShot, from: null }
      : publicShot
  }
  return {
    phase: game.phase,
    startingPlayerName: room.players.find(player => player.id === game.startingPlayerId)?.name ?? null,
    currentPlayerName: room.players.find(player => player.id === game.currentPlayerId)?.name ?? null,
    diceRoll: game.diceRoll,
    turnNumber: game.turnNumber,
    roundNumber: game.roundNumber,
    winnerName: room.players.find(player => player.id === game.winnerId)?.name ?? null,
    movedGroupId: game.movedGroupId,
    assassinMovedTurn: game.assassinMovedTurn,
    aimPlacementId: game.aimPlacementId,
    aimAngle: game.aimAngle,
    lastShot,
    players: room.players.map((player, index) => {
      const state = game.playerStates[player.id]
      const canSeeAssassin = player.id === viewerId
        || game.assassinRevealRound?.[viewerId] === game.roundNumber
      return {
        name: player.name,
        team: index === 0 ? 'orcs' : 'soldiers',
        placements: canSeeAssassin
          ? state.placements
          : state.placements.filter(placement => placement.unitType !== 'assassin'),
        ready: state.ready,
      }
    }),
  }
}

function emitBattlegroundState(room) {
  room.players.forEach(player => {
    io.to(player.id).emit('battleground_update', battlegroundPublicState(room, player.id))
    io.to(player.id).emit('battleground_player_state', room.game.playerStates[player.id])
  })
}

function getGuessWhoPeople(categories = { real: true, fictional: false }) {
  const imageDirectory = path.join(__dirname, '../spyfall/public/images/guess-who')
  const uniquePeople = new Map()
  const imageTypes = /\.(avif|gif|jpe?g|png|webp)$/i
  const folders = [
    ...(categories.real ? [{ path: path.join(imageDirectory, 'humans'), imagePrefix: 'humans/', category: 'real' }] : []),
    ...(categories.fictional ? [{ path: path.join(imageDirectory, 'fictional'), imagePrefix: 'fictional/', category: 'fictional' }] : []),
  ]

  folders.forEach(({ path: directory, imagePrefix, category }) => {
    const files = fs.readdirSync(directory, { withFileTypes: true })
      .filter(entry => entry.isFile() && imageTypes.test(entry.name))
      .map(entry => entry.name)
      .sort((a, b) => a.localeCompare(b))

    files.forEach(image => {
      const name = path.parse(image).name.trim()
      const key = name.toLocaleLowerCase()
      if (name && !uniquePeople.has(key)) {
        uniquePeople.set(key, {
          name,
          image: `${imagePrefix}${image}`,
          category,
        })
      }
    })
  })

  return shuffle([...uniquePeople.values()]).slice(0, 30)
}

function triggerVoting(room) {
  clearInterval(room.game.timerInterval)
  room.game.timerRunning = false
  io.to(room.code).emit('timer_update', { seconds: room.game.timerSeconds, running: false })
  room.game.voting = { votes: {} }
  io.to(room.code).emit('voting_started', {
    players: room.players.map(p => p.name),
  })
}

function finishGuessWho(room, winnerName, outcome) {
  const game = room.game
  if (!game || game.gameMode !== 'guesswho' || game.guessWhoFinished) return
  clearInterval(game.guessWhoInterval)
  game.guessWhoFinished = true
  io.to(room.code).emit('guess_who_game_over', { winnerName, outcome })
}

function resolveVoting(room) {
  const votes = room.game.voting.votes
  const voteCounts = {}
  Object.values(votes).forEach(name => {
    voteCounts[name] = (voteCounts[name] || 0) + 1
  })

  const spyNames = room.game.spyNames
  const isEmptyRound = room.game.isEmptyRound ?? false
  const totalPlayers = room.players.length
  const maxVotes = Math.max(...Object.values(voteCounts))
  const topNames = Object.entries(voteCounts).filter(([, v]) => v === maxVotes).map(([k]) => k)
  const isTie = topNames.length > 1
  const noSpyVotedMajority = !isTie && topNames[0] === '__ei_vakoojaa__'

  let spyGotMajority = false
  let noSpyVoteCorrect = false
  let noSpyVoteWrong = false

  if (noSpyVotedMajority) {
    if (isEmptyRound) {
      noSpyVoteCorrect = true
      Object.entries(votes)
        .filter(([, v]) => v === '__ei_vakoojaa__')
        .forEach(([name]) => { if (room.scores[name] !== undefined) room.scores[name]++ })
    } else {
      noSpyVoteWrong = true
      spyNames.forEach(name => { if (room.scores[name] !== undefined) room.scores[name]++ })
    }
  } else if (!isEmptyRound) {
    const spyVotes = spyNames.reduce((sum, name) => sum + (voteCounts[name] || 0), 0)
    spyGotMajority = !isTie && spyVotes > totalPlayers / 2
    if (spyGotMajority) {
      room.players.filter(p => !spyNames.includes(p.name)).forEach(p => { room.scores[p.name]++ })
    } else {
      spyNames.forEach(name => { if (room.scores[name] !== undefined) room.scores[name]++ })
    }
  }

  // Spy guess bonus (both modes)
  let spyGuessedCorrectly = false
  if (room.game.spyGuess?.guess) {
    if (room.game.spyGuess.guess === room.game.location) {
      spyGuessedCorrectly = true
      const spyPlayer = room.players.find(p => p.id === room.game.spyGuess.socketId)
      if (spyPlayer && room.scores[spyPlayer.name] !== undefined) {
        room.scores[spyPlayer.name]++
      }
    }
  }

  room.game.voting = null

  io.to(room.code).emit('voting_result', {
    voteCounts,
    spyNames,
    spyGotMajority,
    isTie,
    isEmptyRound,
    noSpyVoteCorrect,
    noSpyVoteWrong,
    spyGuessedCorrectly,
    spyGuess: room.game.spyGuess?.guess ?? null,
    scores: { ...room.scores },
    location: room.game.location,
    playerRoles: room.game.playerRoles ?? {},
  })
}

io.on('connection', (socket) => {

  socket.on('create_room', ({ name, duration, spyCount, gameMode = 'spyfall' }, cb) => {
    let code
    do { code = generateCode() } while (rooms[code])
    rooms[code] = {
      code, duration, regularDuration: duration, spyCount, gameMode,
      players: [{ id: socket.id, name, isHost: true }],
      scores: null,
      game: null,
      guessWhoSelections: {},
      guessWhoCategories: { real: true, fictional: false },
      guessWhoPeople: gameMode === 'guesswho' ? getGuessWhoPeople() : null,
    }
    socket.join(code)
    socket.data.roomCode = code
    cb({ ok: true, room: roomView(rooms[code], socket.id) })
  })

  socket.on('update_settings', ({ duration, spyCount, gameMode, allowEmptyRound, guessWhoCategories }, cb) => {
    const room = rooms[socket.data.roomCode]
    if (!room || room.game) {
      if (cb) cb({ ok: false, error: 'Huoneen asetuksia ei voi muuttaa pelin aikana.' })
      return
    }
    const player = room.players.find(p => p.id === socket.id)
    if (!player?.isHost) {
      if (cb) cb({ ok: false, error: 'Vain host voi muuttaa huoneen asetuksia.' })
      return
    }
    const previousGameMode = room.gameMode ?? 'spyfall'
    const nextGameMode = gameMode ?? previousGameMode
    if (guessWhoCategories !== undefined) {
      const validCategories = guessWhoCategories
        && typeof guessWhoCategories.real === 'boolean'
        && typeof guessWhoCategories.fictional === 'boolean'
        && (guessWhoCategories.real || guessWhoCategories.fictional)
      if (!validCategories) {
        if (cb) cb({ ok: false, error: 'Valitse vähintään yksi hahmoryhmä.' })
        return
      }
    }
    if (previousGameMode !== nextGameMode) {
      room.guessWhoSelections = {}
      room.guessWhoCategories = { real: true, fictional: false }
      room.guessWhoPeople = nextGameMode === 'guesswho' ? getGuessWhoPeople(room.guessWhoCategories) : null
    }
    const nextGuessWhoCategories = guessWhoCategories ?? room.guessWhoCategories
    const categoriesChanged = nextGuessWhoCategories.real !== room.guessWhoCategories.real
      || nextGuessWhoCategories.fictional !== room.guessWhoCategories.fictional
    if (nextGameMode === 'guesswho' && categoriesChanged) {
      room.guessWhoCategories = { ...nextGuessWhoCategories }
      room.guessWhoSelections = {}
      room.guessWhoPeople = getGuessWhoPeople(room.guessWhoCategories)
    }
    if (nextGameMode === 'guesswho') {
      if (previousGameMode !== 'guesswho') room.regularDuration = room.duration
      room.duration = '30'
    } else {
      if (previousGameMode === 'guesswho') room.duration = room.regularDuration ?? '8'
      else if (duration !== undefined) room.duration = duration
      room.regularDuration = room.duration
    }
    room.spyCount = spyCount
    room.gameMode = nextGameMode
    if (allowEmptyRound !== undefined) room.allowEmptyRound = allowEmptyRound
    room.players.forEach(roomPlayer => {
      io.to(roomPlayer.id).emit('room_updated', roomView(room, roomPlayer.id))
    })
    if (cb) cb({ ok: true })
  })

  socket.on('join_room', ({ code, name }, cb) => {
    const room = rooms[code.toUpperCase()]
    if (!room) return cb({ ok: false, error: 'Huonetta ei löydy.' })
    if (room.game) return cb({ ok: false, error: 'Peli on jo käynnissä.' })
    const nameTaken = room.players.some(p => p.name.toLowerCase() === name.toLowerCase())
    if (nameTaken) return cb({ ok: false, error: 'Nimi on jo käytössä.' })
    room.players.push({ id: socket.id, name, isHost: false })
    socket.join(room.code)
    socket.data.roomCode = room.code
    cb({ ok: true, room: roomView(room, socket.id) })
    socket.to(room.code).emit('room_updated', roomView(room))
  })

  socket.on('guess_who_select_person', ({ personName }, cb) => {
    const room = rooms[socket.data.roomCode]
    if (!room || room.game || room.gameMode !== 'guesswho') {
      if (cb) cb({ ok: false, error: 'Henkilöä ei voi enää vaihtaa.' })
      return
    }
    const player = room.players.find(p => p.id === socket.id)
    if (!player || !room.guessWhoPeople?.some(person => person.name === personName)) {
      if (cb) cb({ ok: false, error: 'Valitse henkilö pelilaudalta.' })
      return
    }
    room.guessWhoSelections[socket.id] = personName
    room.players.forEach(roomPlayer => {
      io.to(roomPlayer.id).emit('room_updated', roomView(room, roomPlayer.id))
    })
    if (cb) cb({ ok: true, personName })
  })

  function startRound(room) {
    const isCelebrity = room.gameMode === 'celebrity'
    const allowEmptyRound = !isCelebrity && (room.allowEmptyRound ?? false)

    const GHOST_ID = '__ghost__'
    const pool = allowEmptyRound
      ? shuffle([...room.players, { id: GHOST_ID, name: GHOST_ID }])
      : shuffle(room.players)

    const unknownCount = isCelebrity ? 1 : room.spyCount
    const spyIds = new Set(pool.slice(0, unknownCount).map(p => p.id))
    const isEmptyRound = spyIds.has(GHOST_ID)
    spyIds.delete(GHOST_ID)

    let subject, availableRoles
    if (isCelebrity) {
      subject = celebrities[Math.floor(Math.random() * celebrities.length)]
      availableRoles = []
    } else {
      const loc = locations[Math.floor(Math.random() * locations.length)]
      subject = loc.name
      availableRoles = shuffle(loc.roles)
    }

    // Scores persist at room level — only init if first game
    if (!room.scores) {
      room.scores = Object.fromEntries(room.players.map(p => [p.name, 0]))
    } else {
      room.players.forEach(p => { if (!(p.name in room.scores)) room.scores[p.name] = 0 })
    }

    const playerRoles = {}
    let roleIndex = 0

    room.game = {
      location: subject,
      spyNames: isEmptyRound ? [] : [...spyIds].map(id => room.players.find(p => p.id === id)?.name).filter(Boolean),
      isEmptyRound,
      timerRunning: false,
      timerSeconds: parseInt(room.duration) * 60,
      timerInterval: null,
      voting: null,
      spyGuess: null,
      endRoundVotes: new Set(),
      gameMode: room.gameMode,
      playerRoles,
    }

    room.players.forEach(p => {
      const isSpy = spyIds.has(p.id)
      const role = isCelebrity ? null : (isSpy ? 'Vakooja' : (availableRoles[roleIndex++] || 'Sivustakatsoja'))
      playerRoles[p.name] = role
      io.to(p.id).emit('game_started', {
        location: isSpy ? '???' : subject,
        role,
        isSpy,
        isHost: p.isHost,
        gameMode: room.gameMode,
        players: room.players.map(pl => ({ name: pl.name, score: room.scores[pl.name] ?? 0 })),
        timerSeconds: room.game.timerSeconds,
      })
    })
  }

  socket.on('start_game', (cb) => {
    const room = rooms[socket.data.roomCode]
    if (!room) return
    const player = room.players.find(p => p.id === socket.id)
    if (!player?.isHost) return
    if (room.gameMode === 'battleground') {
      if (room.game) {
        if (cb) cb({ ok: false, error: 'Peli on jo käynnissä.' })
        return
      }
      if (room.players.length !== 2) {
        if (cb) cb({ ok: false, error: 'Battleground-pelissä pitää olla tasan kaksi pelaajaa.' })
        return
      }
      const map = generateBattlegroundMap()
      room.game = {
        gameMode: 'battleground',
        map,
        phase: 'deployment',
        startingPlayerId: null,
        currentPlayerId: null,
        diceRoll: null,
        turnNumber: 0,
        turnsThisRound: 0,
        roundNumber: 1,
        winnerId: null,
        assassinRevealRound: Object.fromEntries(room.players.map(player => [player.id, null])),
        assassinMovedTurn: false,
        movedGroupId: null,
        aimPlacementId: null,
        aimAngle: null,
        lastShot: null,
        playerStates: Object.fromEntries(room.players.map(player => [player.id, {
          money: 2000,
          reserve: { archer: 0, soldier: 0, cannon: 0, crossbow: 0, horseman: 0, assassin: 0, shaman: 0 },
          placements: [],
          assassinPurchased: false,
          ready: false,
        }])),
      }
      room.players.forEach(p => {
        io.to(p.id).emit('game_started', {
          gameMode: 'battleground',
          isHost: p.isHost,
          playerName: p.name,
          players: room.players.map(pl => ({ name: pl.name })),
          map,
          battlegroundState: battlegroundPublicState(room, p.id),
          battlegroundPlayerState: room.game.playerStates[p.id],
        })
      })
      if (cb) cb({ ok: true })
      return
    }
    if (room.gameMode === 'guesswho') {
      if (room.game) {
        if (cb) cb({ ok: false, error: 'Peli on jo käynnissä.' })
        return
      }
      if (room.players.length !== 2) {
        if (cb) cb({ ok: false, error: 'Arvaa kuka -pelissä pitää olla tasan kaksi pelaajaa.' })
        return
      }
      const people = room.guessWhoPeople ?? getGuessWhoPeople(room.guessWhoCategories)
      if (people.length < 2) {
        if (cb) cb({ ok: false, error: `Arvaa kuka tarvitsee vähintään kaksi valittujen ryhmien hahmokuvaa. Löytyi ${people.length}.` })
        return
      }
      const guessWhoSecrets = Object.fromEntries(room.players.map(p => [
        p.id,
        room.guessWhoSelections?.[p.id]
          ?? people[Math.floor(Math.random() * people.length)].name,
      ]))
      room.game = {
        gameMode: 'guesswho',
        people,
        guessWhoSecrets,
        guessWhoCrossedPeople: {},
        guessWhoFinished: false,
        guessWhoReplyPlayerId: null,
        guessWhoFirstGuesserId: null,
        guessWhoInterval: null,
      }
      room.players.forEach(p => {
        io.to(p.id).emit('game_started', {
          gameMode: 'guesswho',
          isHost: p.isHost,
          playerName: p.name,
          secretPerson: room.game.guessWhoSecrets[p.id],
          people,
          players: room.players.map(pl => ({ name: pl.name })),
          timerSeconds: null,
        })
      })
      if (cb) cb({ ok: true })
      return
    }
    startRound(room)
    if (cb) cb({ ok: true })
  })

  socket.on('battleground_buy', ({ unitType }, cb) => {
    const room = rooms[socket.data.roomCode]
    const game = room?.game
    const player = room?.players.find(p => p.id === socket.id)
    const unit = BATTLEGROUND_UNITS[unitType]
    const state = game?.playerStates?.[socket.id]
    const canBuy = game?.phase === 'deployment'
      || (game?.phase === 'battle-roll' && game.currentPlayerId === socket.id)
    if (!room || !game || game.gameMode !== 'battleground' || !canBuy || !player || !unit || !state) {
      if (cb) cb({ ok: false, error: 'Tätä yksikköä ei voi ostaa nyt.' })
      return
    }

    const ownedCount = state.reserve[unitType] + state.placements
      .filter(placement => placement.unitType === unitType)
      .reduce((total, placement) => total + placement.count, 0)
    if (ownedCount >= unit.maxOwned) {
      if (cb) cb({ ok: false, error: `Voit hankkia enintään ${unit.maxOwned} tätä yksikköä.` })
      return
    }
    if (unitType === 'assassin' && state.assassinPurchased) {
      if (cb) cb({ ok: false, error: 'Joukkueesi salamurhaaja on jo hankittu, eikä uutta voi ostaa.' })
      return
    }
    if (state.money < unit.price) {
      if (cb) cb({ ok: false, error: 'Rahaa ei riitä tähän ostokseen.' })
      return
    }

    state.money -= unit.price
    if (unitType === 'shaman') {
      const playerIndex = room.players.findIndex(item => item.id === socket.id)
      const candidateXs = playerIndex === 0 ? [60, 120, 180] : [820, 880, 940]
      const candidates = candidateXs.flatMap(x => Array.from({ length: 10 }, (_, index) => ({
        x,
        y: 80 + index * 60,
      })))
      const spawn = candidates
        .map(candidate => ({
          ...candidate,
          distance: Math.min(...state.placements.map(placement =>
            Math.hypot(candidate.x - placement.x, candidate.y - placement.y)), Infinity),
        }))
        .sort((first, second) => second.distance - first.distance)[0]
      state.placements.push({
        id: `${socket.id}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        unitType: 'shaman',
        count: 1,
        x: spawn.x,
        y: spawn.y,
        hp: 100,
        lastCastRound: null,
      })
    } else {
      state.reserve[unitType]++
      if (unitType === 'assassin') state.assassinPurchased = true
    }
    if (game.phase === 'deployment') state.ready = false
    emitBattlegroundState(room)
    if (cb) cb({ ok: true })
  })

  socket.on('battleground_sell', ({ unitType }, cb) => {
    const room = rooms[socket.data.roomCode]
    const game = room?.game
    const player = room?.players.find(p => p.id === socket.id)
    const unit = BATTLEGROUND_UNITS[unitType]
    const state = game?.playerStates?.[socket.id]
    const canSell = game?.phase === 'deployment'
      || (game?.phase === 'battle-roll' && game.currentPlayerId === socket.id)
    if (!room || !game || game.gameMode !== 'battleground' || !canSell || !player || !unit || !state) {
      if (cb) cb({ ok: false, error: 'Yksikköä ei voi myydä nyt.' })
      return
    }
    if (state.reserve[unitType] < 1) {
      if (cb) cb({ ok: false, error: 'Reservissä ei ole myytävää yksikköä.' })
      return
    }

    const refund = unit.price / 2
    state.reserve[unitType]--
    if (unitType === 'assassin') state.assassinPurchased = false
    state.money = Math.round((state.money + refund) * 100) / 100
    if (game.phase === 'deployment') state.ready = false
    emitBattlegroundState(room)
    if (cb) cb({ ok: true, refund })
  })

  socket.on('battleground_place', ({ unitType, count, x, y }, cb) => {
    const room = rooms[socket.data.roomCode]
    const game = room?.game
    const playerIndex = room?.players.findIndex(p => p.id === socket.id) ?? -1
    const player = room?.players[playerIndex]
    const unit = BATTLEGROUND_UNITS[unitType]
    const state = game?.playerStates?.[socket.id]
    const validCount = Number.isInteger(count) && count > 0 && unit && count <= unit.maxPerPlacement
    const canPlace = game?.phase === 'deployment'
      || (game?.phase === 'battle-roll' && game.currentPlayerId === socket.id)
    const validPosition = Number.isFinite(x) && Number.isFinite(y)
      && y >= 40 && y <= 660
      && (playerIndex === 0 ? x >= 18 && x <= 223 : x >= 777 && x <= 982)
    if (!room || !game || game.gameMode !== 'battleground' || !canPlace || !player || !state) {
      if (cb) cb({ ok: false, error: 'Joukkoja voi sijoittaa sijoitteluvaiheessa tai omalla vuorolla.' })
      return
    }
    if (!validCount || count > state.reserve[unitType]) {
      if (cb) cb({ ok: false, error: 'Reservissä ei ole valittua määrää yksiköitä.' })
      return
    }
    if (!validPosition) {
      if (cb) cb({ ok: false, error: 'Yksiköt pitää sijoittaa oman joukkueen alueelle.' })
      return
    }

    state.reserve[unitType] -= count
    const placement = {
      id: `${socket.id}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      unitType,
      count,
      x,
      y,
      hp: count * 100,
    }
    state.placements.push(placement)
    if (game.phase === 'deployment') state.ready = false
    emitBattlegroundState(room)
    if (cb) cb({ ok: true })
  })

  socket.on('battleground_ready', (cb) => {
    const room = rooms[socket.data.roomCode]
    const game = room?.game
    const state = game?.playerStates?.[socket.id]
    if (!room || !game || game.gameMode !== 'battleground' || game.phase !== 'deployment' || !state) {
      if (cb) cb({ ok: false, error: 'Sijoitteluvaihe ei ole käynnissä.' })
      return
    }
    if (state.placements.length === 0) {
      if (cb) cb({ ok: false, error: 'Sijoita vähintään yksi joukkoryhmä ennen valmiiksi merkitsemistä.' })
      return
    }

    state.ready = true
    if (room.players.every(player => game.playerStates[player.id].ready)) {
      const starter = room.players[Math.floor(Math.random() * room.players.length)]
      room.players.forEach((player, index) => {
        game.playerStates[player.id].placements.push({
          id: `${player.id}-king`,
          unitType: 'king',
          count: 1,
          x: index === 0 ? 120 : 880,
          y: 350,
          hp: 150,
          lastFiredRound: 0,
        })
      })
      game.startingPlayerId = starter.id
      game.currentPlayerId = starter.id
      game.turnNumber = 1
      game.phase = 'battle-roll'
    }
    emitBattlegroundState(room)
    if (cb) cb({ ok: true })
  })

  socket.on('battleground_shaman_reveal', (cb) => {
    const room = rooms[socket.data.roomCode]
    const game = room?.game
    const state = game?.playerStates?.[socket.id]
    const shaman = state?.placements.find(placement => placement.unitType === 'shaman')
    const opponent = room?.players.find(player => player.id !== socket.id)
    const enemyAssassin = opponent
      && game?.playerStates?.[opponent.id].placements.some(placement => placement.unitType === 'assassin')
    if (!room || !game || game.gameMode !== 'battleground' || game.phase === 'deployment'
      || game.phase === 'battle-game-over' || !state || !shaman) {
      if (cb) cb({ ok: false, error: 'Shamaani ei voi käyttää nyt.' })
      return
    }
    if (!enemyAssassin) {
      if (cb) cb({ ok: false, error: 'Vastustajalla ei ole paljastettavaa salamurhaajaa kentällä.' })
      return
    }
    if (state.money < 150) {
      if (cb) cb({ ok: false, error: 'Shamaanin loitsu maksaa 150 $.' })
      return
    }
    if (shaman.lastCastRound !== null && game.roundNumber - shaman.lastCastRound < 3) {
      if (cb) cb({
        ok: false,
        error: `Shamaani voi loitsia uudelleen kierroksella ${shaman.lastCastRound + 3}.`,
      })
      return
    }
    state.money -= 150
    shaman.lastCastRound = game.roundNumber
    game.assassinRevealRound[socket.id] = game.roundNumber
    emitBattlegroundState(room)
    if (cb) cb({ ok: true })
  })

  socket.on('battleground_roll', (cb) => {
    const room = rooms[socket.data.roomCode]
    const game = room?.game
    if (!room || !game || game.gameMode !== 'battleground' || game.phase !== 'battle-roll' || game.currentPlayerId !== socket.id) {
      if (cb) cb({ ok: false, error: 'Et voi heittää noppaa tällä hetkellä.' })
      return
    }
    game.diceRoll = Math.floor(Math.random() * 6) + 1
    game.phase = 'battle-move'
    emitBattlegroundState(room)
    if (cb) cb({ ok: true, roll: game.diceRoll })
  })

  socket.on('battleground_move_options', ({ placementId, freeAssassin = false }, cb) => {
    const room = rooms[socket.data.roomCode]
    const game = room?.game
    const state = game?.playerStates?.[socket.id]
    const freeMovePhase = ['battle-move', 'battle-fire-select'].includes(game?.phase)
    const canMoveFreeAssassin = freeAssassin && freeMovePhase
      && game.currentPlayerId === socket.id && !game.assassinMovedTurn
    const canMoveRegularGroup = !freeAssassin && game?.phase === 'battle-move'
      && game.currentPlayerId === socket.id && !game.movedGroupId
    if (!room || !game || game.gameMode !== 'battleground' || !state
      || (!canMoveFreeAssassin && !canMoveRegularGroup)) {
      if (cb) cb({ ok: false, error: 'Et voi valita siirtokohteita tällä hetkellä.' })
      return
    }
    const placement = state.placements.find(item => item.id === placementId)
    if (!placement || (freeAssassin && placement.unitType !== 'assassin')) {
      if (cb) cb({ ok: false, error: 'Valitse oma sijoitettu ryhmä.' })
      return
    }
    if (placement.unitType === 'assassin' && !freeAssassin) {
      if (cb) cb({ ok: false, error: 'Salamurhaaja käyttää vuorokohtaista lisäliikettään.' })
      return
    }
    const movePoints = freeAssassin ? Math.floor(game.diceRoll / 2) : game.diceRoll
    if (movePoints < 1) {
      if (cb) cb({ ok: false, error: 'Salamurhaaja tarvitsee vähintään kaksi noppapistettä liikkumiseen.' })
      return
    }
    const bounds = { left: 8, top: 40, right: 992, bottom: 660 }
    const cells = []
    const columns = Math.ceil((bounds.right - bounds.left) / BATTLEGROUND_MOVE_GRID_SIZE)
    const rows = Math.ceil((bounds.bottom - bounds.top) / BATTLEGROUND_MOVE_GRID_SIZE)
    const movementMultiplier = battlegroundMovementMultiplier(placement.unitType)
    const maxDistance = movePoints * BATTLEGROUND_MOVE_SCALE * movementMultiplier
    const minRow = Math.max(0, Math.floor((placement.y - maxDistance - bounds.top) / BATTLEGROUND_MOVE_GRID_SIZE))
    const maxRow = Math.min(rows - 1, Math.ceil((placement.y + maxDistance - bounds.top) / BATTLEGROUND_MOVE_GRID_SIZE))
    const minColumn = Math.max(0, Math.floor((placement.x - maxDistance - bounds.left) / BATTLEGROUND_MOVE_GRID_SIZE))
    const maxColumn = Math.min(columns - 1, Math.ceil((placement.x + maxDistance - bounds.left) / BATTLEGROUND_MOVE_GRID_SIZE))
    for (let row = minRow; row <= maxRow; row++) {
      const y = bounds.top + row * BATTLEGROUND_MOVE_GRID_SIZE
      const height = Math.min(BATTLEGROUND_MOVE_GRID_SIZE, bounds.bottom - y)
      for (let column = minColumn; column <= maxColumn; column++) {
        const x = bounds.left + column * BATTLEGROUND_MOVE_GRID_SIZE
        const width = Math.min(BATTLEGROUND_MOVE_GRID_SIZE, bounds.right - x)
        const destination = { x: x + width / 2, y: y + height / 2 }
        if (Math.hypot(destination.x - placement.x, destination.y - placement.y) < 0.001) continue
        if (Math.hypot(destination.x - placement.x, destination.y - placement.y) > maxDistance + BATTLEGROUND_MOVE_GRID_SIZE) continue
        if (battlegroundMovementCost(game.map, placement, destination) <= movePoints + 0.001) {
          cells.push({ column, row, x: destination.x, y: destination.y, width, height })
        }
      }
    }
    if (cb) cb({
      ok: true,
      grid: { ...bounds, cellSize: BATTLEGROUND_MOVE_GRID_SIZE },
      cells,
      movePoints,
    })
  })

  socket.on('battleground_move', ({ placementId, count, x, y }, cb) => {
    const room = rooms[socket.data.roomCode]
    const game = room?.game
    const player = room?.players.find(p => p.id === socket.id)
    const state = game?.playerStates?.[socket.id]
    if (!room || !game || game.gameMode !== 'battleground' || game.phase !== 'battle-move'
      || game.currentPlayerId !== socket.id || !player || !state) {
      if (cb) cb({ ok: false, error: 'Et voi siirtää joukkoja tällä hetkellä.' })
      return
    }
    if (game.movedGroupId) {
      if (cb) cb({ ok: false, error: 'Tällä vuorolla voi siirtää vain yhtä ryhmää.' })
      return
    }
    const placement = state.placements.find(item => item.id === placementId)
    if (!placement) {
      if (cb) cb({ ok: false, error: 'Valitse oma sijoitettu ryhmä.' })
      return
    }
    if (placement.unitType === 'assassin') {
      if (cb) cb({ ok: false, error: 'Salamurhaaja käyttää vuorokohtaista lisäliikettään.' })
      return
    }
    const isSplitMove = count !== undefined
    if (isSplitMove && (!Number.isInteger(count) || count < 1 || count >= placement.count)) {
      if (cb) cb({ ok: false, error: 'Jaetun ryhmän koon pitää jättää yksiköitä myös alkuperäiseen ryhmään.' })
      return
    }
    if (!Number.isFinite(x) || !Number.isFinite(y) || x < 8 || x > 992 || y < 40 || y > 660) {
      if (cb) cb({ ok: false, error: 'Valitse kohde pelilaudan sisältä.' })
      return
    }
    const cost = battlegroundMovementCost(game.map, placement, { x, y })
    if (cost > game.diceRoll + 0.001) {
      if (cb) cb({
        ok: false,
        error: `Liike maksaa ${cost.toFixed(1)} pistettä, mutta nopassa on ${game.diceRoll}.`,
      })
      return
    }
    if (isSplitMove) {
      const originalCount = placement.count
      const movedHp = placement.hp * count / originalCount
      placement.count -= count
      placement.hp -= movedHp
      const movedPlacement = {
        ...placement,
        id: `${socket.id}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        count,
        hp: movedHp,
        x,
        y,
      }
      state.placements.push(movedPlacement)
      game.movedGroupId = movedPlacement.id
    } else {
      placement.x = x
      placement.y = y
      game.movedGroupId = placement.id
    }
    game.phase = 'battle-fire-select'
    emitBattlegroundState(room)
    if (cb) cb({ ok: true, cost })
  })

  socket.on('battleground_move_assassin', ({ placementId, x, y }, cb) => {
    const room = rooms[socket.data.roomCode]
    const game = room?.game
    const state = game?.playerStates?.[socket.id]
    const validPhase = ['battle-move', 'battle-fire-select'].includes(game?.phase)
    if (!room || !game || game.gameMode !== 'battleground' || !validPhase
      || game.currentPlayerId !== socket.id || !state || game.assassinMovedTurn) {
      if (cb) cb({ ok: false, error: 'Salamurhaajan lisäliikettä ei voi tehdä nyt.' })
      return
    }
    const assassin = state.placements.find(item => item.id === placementId && item.unitType === 'assassin')
    if (!assassin) {
      if (cb) cb({ ok: false, error: 'Valitse oma salamurhaaja.' })
      return
    }
    const movePoints = Math.floor(game.diceRoll / 2)
    if (movePoints < 1) {
      if (cb) cb({ ok: false, error: 'Salamurhaaja tarvitsee vähintään kaksi noppapistettä liikkumiseen.' })
      return
    }
    if (!Number.isFinite(x) || !Number.isFinite(y) || x < 8 || x > 992 || y < 40 || y > 660) {
      if (cb) cb({ ok: false, error: 'Valitse kohde pelilaudan sisältä.' })
      return
    }
    const cost = battlegroundMovementCost(game.map, assassin, { x, y })
    if (cost > movePoints + 0.001) {
      if (cb) cb({
        ok: false,
        error: `Salamurhaajan liike maksaa ${cost.toFixed(1)} pistettä, mutta sen budjetti on ${movePoints}.`,
      })
      return
    }
    assassin.x = x
    assassin.y = y
    game.assassinMovedTurn = true
    emitBattlegroundState(room)
    if (cb) cb({ ok: true, cost, movePoints })
  })

  socket.on('battleground_skip_move', (cb) => {
    const room = rooms[socket.data.roomCode]
    const game = room?.game
    if (!room || !game || game.gameMode !== 'battleground' || game.phase !== 'battle-move' || game.currentPlayerId !== socket.id) {
      if (cb) cb({ ok: false, error: 'Et voi ohittaa liikettä tällä hetkellä.' })
      return
    }
    game.phase = 'battle-fire-select'
    emitBattlegroundState(room)
    if (cb) cb({ ok: true })
  })

  socket.on('battleground_select_shooter', ({ placementId }, cb) => {
    const room = rooms[socket.data.roomCode]
    const game = room?.game
    const state = game?.playerStates?.[socket.id]
    if (!room || !game || game.gameMode !== 'battleground' || game.phase !== 'battle-fire-select'
      || game.currentPlayerId !== socket.id || !state) {
      if (cb) cb({ ok: false, error: 'Et voi valita ampujaa tällä hetkellä.' })
      return
    }
    const placement = state.placements.find(item => item.id === placementId)
    if (!placement || !BATTLEGROUND_WEAPONS[placement.unitType]) {
      if (cb) cb({ ok: false, error: 'Valitse oma ampumiseen kykenevä ryhmä.' })
      return
    }
    if (placement.unitType === 'king' && placement.lastFiredRound !== null
      && game.roundNumber - placement.lastFiredRound < 4) {
      if (cb) cb({
        ok: false,
        error: `Kuningas voi ampua uudelleen kierroksella ${placement.lastFiredRound + 4}.`,
      })
      return
    }
    game.aimPlacementId = placement.id
    game.aimAngle = null
    game.phase = 'battle-aim-angle'
    emitBattlegroundState(room)
    if (cb) cb({ ok: true })
  })

  socket.on('battleground_lock_angle', ({ angle }, cb) => {
    const room = rooms[socket.data.roomCode]
    const game = room?.game
    if (!room || !game || game.gameMode !== 'battleground' || game.phase !== 'battle-aim-angle'
      || game.currentPlayerId !== socket.id || !Number.isFinite(angle)) {
      if (cb) cb({ ok: false, error: 'Ammuntasuuntaa ei voi lukita nyt.' })
      return
    }
    game.aimAngle = ((angle % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2)
    game.phase = 'battle-aim-range'
    emitBattlegroundState(room)
    if (cb) cb({ ok: true })
  })

  socket.on('battleground_fire', ({ distance }, cb) => {
    const room = rooms[socket.data.roomCode]
    const game = room?.game
    const player = room?.players.find(item => item.id === socket.id)
    const state = game?.playerStates?.[socket.id]
    if (!room || !game || game.gameMode !== 'battleground' || game.phase !== 'battle-aim-range'
      || game.currentPlayerId !== socket.id || !player || !state) {
      if (cb) cb({ ok: false, error: 'Et voi ampua tällä hetkellä.' })
      return
    }
    const shooter = state.placements.find(item => item.id === game.aimPlacementId)
    const weapon = shooter && BATTLEGROUND_WEAPONS[shooter.unitType]
    if (!shooter || !weapon || !Number.isFinite(game.aimAngle) || !Number.isFinite(distance)
      || distance < 0 || distance > weapon.range) {
      if (cb) cb({ ok: false, error: 'Ampujan tai laukauksen kantama ei kelpaa.' })
      return
    }

    const impact = {
      x: shooter.x + Math.cos(game.aimAngle) * distance,
      y: shooter.y + Math.sin(game.aimAngle) * distance,
    }
    const enemies = room.players
      .filter(opponent => opponent.id !== socket.id)
      .flatMap(opponent => game.playerStates[opponent.id].placements.map(placement => ({ opponent, placement })))
      .filter(target => shooter.unitType !== 'assassin'
        || (target.placement.unitType === 'king'
          && Math.hypot(target.placement.x - shooter.x, target.placement.y - shooter.y) <= weapon.range))
    const nearest = enemies
      .map(target => ({
        ...target,
        error: Math.hypot(target.placement.x - impact.x, target.placement.y - impact.y),
        hitRadius: weapon.blastRadius + (target.placement.unitType === 'king' ? 14 : 10) + Math.sqrt(target.placement.count) * 2,
      }))
      .sort((first, second) => first.error / first.hitRadius - second.error / second.hitRadius)[0]
    const randomMiss = Math.random() < weapon.missChance
    let damage = 0
    let hitTargetName = null
    let glancing = false
    let bounty = 0
    let destroyedUnitType = null
    let destroyedCount = 0
    const targetHitRadius = nearest?.hitRadius ?? 0
    if (nearest && nearest.error <= targetHitRadius && !randomMiss) {
      if (shooter.unitType === 'assassin') {
        damage = 125
      } else {
        const baseDamage = weapon.damagePerUnit ? weapon.damagePerUnit * shooter.count : weapon.damage
        const distanceRatio = nearest.error / targetHitRadius
        const distanceMultiplier = 1 - distanceRatio * 0.5
        glancing = distanceRatio > 0.25
          || (distanceRatio > 0.05 && Math.random() < weapon.glancingChance)
        const damageMultiplier = glancing ? Math.min(distanceMultiplier, 0.5) : distanceMultiplier
        damage = Math.max(1, Math.floor(baseDamage * damageMultiplier))
      }
      const previousCount = nearest.placement.count
      nearest.placement.hp = Math.max(0, nearest.placement.hp - damage)
      if (nearest.placement.unitType === 'king') {
        destroyedCount = nearest.placement.hp <= 0 ? 1 : 0
      } else {
        nearest.placement.count = Math.ceil(nearest.placement.hp / 100)
        destroyedCount = previousCount - nearest.placement.count
      }
      if (destroyedCount > 0) {
        destroyedUnitType = nearest.placement.unitType
        bounty = (BATTLEGROUND_DESTROY_REWARDS[destroyedUnitType] ?? 0)
          * (destroyedUnitType === 'cannon' || destroyedUnitType === 'crossbow' ? 1 : destroyedCount)
        state.money += bounty
      }
      hitTargetName = nearest.opponent.name
      if (nearest.placement.hp <= 0) {
        game.playerStates[nearest.opponent.id].placements = game.playerStates[nearest.opponent.id].placements
          .filter(placement => placement.id !== nearest.placement.id)
        if (destroyedUnitType === 'king') game.winnerId = socket.id
      }
    }
    if (shooter.unitType === 'king') shooter.lastFiredRound = game.roundNumber
    const gameOver = game.winnerId !== null
    let roundIncomeGranted = false
    if (!gameOver) {
      game.turnsThisRound++
      roundIncomeGranted = game.turnsThisRound >= room.players.length
      if (roundIncomeGranted) {
        room.players.forEach(roundPlayer => {
          game.playerStates[roundPlayer.id].money += 250
        })
        game.turnsThisRound = 0
        game.roundNumber++
      }
    }
    game.lastShot = {
      id: `${game.turnNumber}-${socket.id}-${Date.now()}`,
      shooterId: socket.id,
      shooterName: player.name,
      unitType: shooter.unitType,
      targetName: hitTargetName,
      damage,
      glancing,
      missed: damage === 0,
      hitDistance: damage > 0 ? nearest.error : null,
      hitRadius: targetHitRadius || null,
      blastRadius: weapon.blastRadius,
      bounty,
      destroyedUnitType,
      destroyedCount,
      roundIncomeGranted,
      gameOver,
      from: { x: shooter.x, y: shooter.y },
      impact,
      turnNumber: game.turnNumber,
    }
    game.diceRoll = null
    game.movedGroupId = null
    game.assassinMovedTurn = false
    game.aimPlacementId = null
    game.aimAngle = null
    game.turnNumber++
    if (gameOver) {
      game.phase = 'battle-game-over'
    } else {
      const currentIndex = room.players.findIndex(item => item.id === socket.id)
      const nextPlayer = room.players[(currentIndex + 1) % room.players.length]
      game.currentPlayerId = nextPlayer.id
      game.phase = 'battle-roll'
    }
    emitBattlegroundState(room)
    if (cb) cb({ ok: true, shot: game.lastShot, errorDistance: nearest?.error ?? null })
  })

  socket.on('reset_scores', () => {
    const room = rooms[socket.data.roomCode]
    if (!room) return
    const player = room.players.find(p => p.id === socket.id)
    if (!player?.isHost) return
    room.scores = null
  })

  socket.on('end_round', () => {
    const room = rooms[socket.data.roomCode]
    if (!room?.game || room.game.voting) return
    const player = room.players.find(p => p.id === socket.id)
    if (!player?.isHost) return
    triggerVoting(room)
  })

  socket.on('vote_end_round', () => {
    const room = rooms[socket.data.roomCode]
    if (!room?.game || room.game.voting) return
    room.game.endRoundVotes.add(socket.id)
    io.to(room.code).emit('end_round_votes', {
      count: room.game.endRoundVotes.size,
      total: room.players.length,
    })
    if (room.game.endRoundVotes.size >= room.players.length) {
      triggerVoting(room)
    }
  })

  socket.on('return_to_lobby', () => {
    const room = rooms[socket.data.roomCode]
    if (!room) return
    const player = room.players.find(p => p.id === socket.id)
    if (!player?.isHost) return
    if (room.game?.guessWhoInterval) clearInterval(room.game.guessWhoInterval)
    if (room.game?.timerInterval) clearInterval(room.game.timerInterval)
    room.game = null
    if (room.gameMode === 'guesswho') room.guessWhoSelections = {}
    io.to(room.code).emit('returned_to_lobby', {
      room: roomView(room),
      scores: room.scores ?? {},
    })
  })

  socket.on('timer_toggle', () => {
    const room = rooms[socket.data.roomCode]
    if (!room?.game || room.game.gameMode === 'guesswho') return
    const player = room.players.find(p => p.id === socket.id)
    if (!player?.isHost) return

    room.game.timerRunning = !room.game.timerRunning

    if (room.game.timerRunning) {
      room.game.timerInterval = setInterval(() => {
        room.game.timerSeconds--
        if (room.game.timerSeconds <= 0) {
          clearInterval(room.game.timerInterval)
          room.game.timerRunning = false
          io.to(room.code).emit('timer_update', { seconds: 0, running: false })
          if (room.game.gameMode !== 'guesswho') triggerVoting(room)
        } else {
          io.to(room.code).emit('timer_update', { seconds: room.game.timerSeconds, running: true })
        }
      }, 1000)
      io.to(room.code).emit('timer_update', { seconds: room.game.timerSeconds, running: true })
    } else {
      clearInterval(room.game.timerInterval)
      io.to(room.code).emit('timer_update', { seconds: room.game.timerSeconds, running: false })
    }
  })

  socket.on('spy_guess', ({ guess }) => {
    const room = rooms[socket.data.roomCode]
    if (!room?.game) return
    room.game.spyGuess = { socketId: socket.id, guess }
  })

  socket.on('guess_who_guess', ({ personName }) => {
    const room = rooms[socket.data.roomCode]
    const game = room?.game
    const player = room?.players.find(p => p.id === socket.id)
    if (!room || !game || game.gameMode !== 'guesswho' || game.guessWhoFinished || !player) return
    if (!game.people.some(person => person.name === personName)) return
    if (game.guessWhoReplyPlayerId && game.guessWhoReplyPlayerId !== socket.id) return

    const opponent = room.players.find(p => p.id !== socket.id)
    if (!opponent) return
    const correct = game.guessWhoSecrets[opponent.id] === personName
    io.to(room.code).emit('guess_who_guess_result', {
      playerName: player.name,
      personName,
      correct,
    })

    if (game.guessWhoReplyPlayerId) {
      finishGuessWho(
        room,
        correct ? null : room.players.find(p => p.id === game.guessWhoFirstGuesserId)?.name ?? null,
        correct ? 'tie' : 'reply_missed',
      )
      return
    }

    if (!correct) return

    game.guessWhoFirstGuesserId = socket.id
    game.guessWhoReplyPlayerId = opponent.id
    game.guessWhoSeconds = 30
    io.to(room.code).emit('guess_who_reply_started', {
      playerName: opponent.name,
      seconds: game.guessWhoSeconds,
    })
    game.guessWhoInterval = setInterval(() => {
      if (game.guessWhoFinished) return
      game.guessWhoSeconds--
      io.to(room.code).emit('guess_who_timer_update', { seconds: game.guessWhoSeconds })
      if (game.guessWhoSeconds <= 0) {
        finishGuessWho(room, player.name, 'reply_timeout')
      }
    }, 1000)
  })

  socket.on('guess_who_crossed_people', ({ personNames }) => {
    const room = rooms[socket.data.roomCode]
    const game = room?.game
    const player = room?.players.find(p => p.id === socket.id)
    if (!room || !game || game.gameMode !== 'guesswho' || !player || !Array.isArray(personNames)) return

    const validPeople = new Set(game.people.map(person => person.name))
    if (!personNames.every(name => typeof name === 'string' && validPeople.has(name))) return

    const uniqueNames = [...new Set(personNames)]
    game.guessWhoCrossedPeople[socket.id] = uniqueNames
    room.players
      .filter(opponent => opponent.id !== socket.id)
      .forEach(opponent => io.to(opponent.id).emit('guess_who_opponent_crossed_people', { personNames: uniqueNames }))
  })

  socket.on('cast_vote', ({ votedFor }) => {
    const room = rooms[socket.data.roomCode]
    if (!room?.game?.voting) return
    const voter = room.players.find(p => p.id === socket.id)
    if (!voter) return

    const totalPlayers = room.players.length
    const prevVotedCount = Object.keys(room.game.voting.votes).length

    // Block change if all have already voted
    if (prevVotedCount >= totalPlayers && voter.name in room.game.voting.votes) return

    room.game.voting.votes[voter.name] = votedFor

    const liveCounts = {}
    Object.values(room.game.voting.votes).forEach(name => {
      liveCounts[name] = (liveCounts[name] || 0) + 1
    })
    const votedCount = Object.keys(room.game.voting.votes).length

    io.to(room.code).emit('voting_update', {
      voteCounts: liveCounts,
      votedCount,
      totalCount: totalPlayers,
    })

    if (votedCount >= totalPlayers) {
      resolveVoting(room)
    }
  })

  socket.on('disconnect', () => {
    const code = socket.data.roomCode
    if (!code || !rooms[code]) return
    const room = rooms[code]
    room.players = room.players.filter(p => p.id !== socket.id)
    if (room.players.length === 0) {
      if (room.game?.timerInterval) clearInterval(room.game.timerInterval)
      delete rooms[code]
    } else {
      if (!room.players.some(p => p.isHost)) room.players[0].isHost = true
      io.to(code).emit('room_updated', roomView(room))
    }
  })
})

server.listen(PORT, () => console.log(`Server käynnissä: http://localhost:${PORT}`))
