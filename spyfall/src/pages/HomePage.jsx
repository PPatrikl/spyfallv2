import spyImg from '../assets/spyfalkl.jpg'

function HomePage({ onCreateGame, onJoinGame }) {
  return (
    <div className="home-page">
      <div className="bg-overlay" style={{ backgroundImage: `url(${spyImg})` }} />
      <div className="home-content">
        <h1>Spyfall</h1>
        <p className="subtitle">houhou</p>
        <div className="button-group">
          <button className="btn btn-primary" onClick={onCreateGame}>
            Luo peli
          </button>
          <button className="btn btn-secondary" onClick={onJoinGame}>
            Liity peliin
          </button>
        </div>
      </div>
    </div>
  )
}

export default HomePage
