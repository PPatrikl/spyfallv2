import celebrities from '../data/celebrities'

function CelebritiesList() {
  return (
    <div className="card locations-card">
      <h2>Julkkikset</h2>
      <p className="locations-count">{celebrities.length} henkilöä</p>
      <div className="locations-grid">
        {celebrities.map((name, i) => (
          <div key={i} className="location-item">
            {name}
          </div>
        ))}
      </div>
    </div>
  )
}

export default CelebritiesList
