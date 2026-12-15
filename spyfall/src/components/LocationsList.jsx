import locations from '../data/locations'

function LocationsList() {
  return (
    <div className="card locations-card">
      <h2>Paikat</h2>
      <p className="locations-count">{locations.length} paikkaa</p>
      <div className="locations-grid">
        {locations.map((loc, i) => (
          <div key={i} className="location-item">
            {loc.name}
          </div>
        ))}
      </div>
    </div>
  )
}

export default LocationsList
