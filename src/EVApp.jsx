import { useEffect, useMemo, useState } from 'react'
import { MapContainer, Marker, TileLayer, useMap, ZoomControl } from 'react-leaflet'
import L from 'leaflet'
import { ArrowDownUp, BatteryCharging, Check, ChevronDown, Clock3, LocateFixed, MapPin, Navigation, PlugZap, Search, SlidersHorizontal, Zap } from 'lucide-react'
import 'leaflet/dist/leaflet.css'
import './ev.css'

const stations = [
  { id: 1, name: 'La Marsa — Carrefour', city: 'La Marsa', address: 'Route de Gammarth, La Marsa', lat: 36.8782, lng: 10.3278, power: 50, type: 'CCS · Type 2', slots: 4, available: 3, open: '24h/24', operator: 'Shell Recharge' },
  { id: 2, name: 'Avenue Habib Bourguiba', city: 'Tunis', address: 'Avenue Habib Bourguiba, Tunis', lat: 36.8008, lng: 10.1801, power: 22, type: 'Type 2', slots: 2, available: 0, open: '07:00 – 22:00', operator: 'BEE' },
  { id: 3, name: 'Les Berges du Lac', city: 'Tunis', address: 'Rue du Lac Biwa, Les Berges du Lac', lat: 36.836, lng: 10.2382, power: 120, type: 'CCS · CHAdeMO', slots: 6, available: 4, open: '24h/24', operator: 'TotalEnergies' },
  { id: 4, name: 'Centre commercial Azur City', city: 'Ben Arous', address: 'Boulevard de l’Environnement, Ben Arous', lat: 36.744, lng: 10.2895, power: 50, type: 'CCS · Type 2', slots: 4, available: 2, open: '09:00 – 22:00', operator: 'BEE' },
  { id: 5, name: 'Hammamet — Marina', city: 'Hammamet', address: 'Port de plaisance, Hammamet', lat: 36.4001, lng: 10.6167, power: 22, type: 'Type 2', slots: 3, available: 2, open: '24h/24', operator: 'Green Plug' },
  { id: 6, name: 'Sousse — Zone touristique', city: 'Sousse', address: 'Boulevard du 14 Janvier, Sousse', lat: 35.8335, lng: 10.6406, power: 50, type: 'CCS · Type 2', slots: 4, available: 1, open: '24h/24', operator: 'Shell Recharge' },
  { id: 7, name: 'Centre-ville de Monastir', city: 'Monastir', address: 'Avenue de la République, Monastir', lat: 35.7771, lng: 10.8262, power: 22, type: 'Type 2', slots: 2, available: 2, open: '08:00 – 20:00', operator: 'BEE' },
  { id: 8, name: 'Sfax — Route de Tunis', city: 'Sfax', address: 'Route de Tunis, Sfax', lat: 34.7678, lng: 10.7601, power: 120, type: 'CCS · CHAdeMO', slots: 6, available: 5, open: '24h/24', operator: 'TotalEnergies' },
  { id: 9, name: 'Mahdia — Corniche', city: 'Mahdia', address: 'Avenue Farhat Hached, Mahdia', lat: 35.5047, lng: 11.0622, power: 22, type: 'Type 2', slots: 2, available: 0, open: '24h/24', operator: 'Green Plug' },
  { id: 10, name: 'Kairouan — Centre', city: 'Kairouan', address: 'Avenue Ibn El Jazzar, Kairouan', lat: 35.6781, lng: 10.0963, power: 50, type: 'CCS · Type 2', slots: 3, available: 2, open: '24h/24', operator: 'BEE' },
  { id: 11, name: 'Bizerte — Vieux port', city: 'Bizerte', address: 'Quai du vieux port, Bizerte', lat: 37.2744, lng: 9.8739, power: 22, type: 'Type 2', slots: 2, available: 1, open: '24h/24', operator: 'Green Plug' },
  { id: 12, name: 'Tozeur — Oasis', city: 'Tozeur', address: 'Avenue Abou el Kacem Chebbi, Tozeur', lat: 33.9197, lng: 8.1335, power: 50, type: 'CCS · Type 2', slots: 4, available: 3, open: '24h/24', operator: 'Shell Recharge' },
]

const markerIcon = (available, active) => L.divIcon({
  className: 'station-marker-wrap',
  html: `<div class="station-marker ${available ? 'is-available' : 'is-busy'} ${active ? 'is-active' : ''}"><span>${available ? '<i></i>' : ''}</span></div>`,
  iconSize: [34, 42],
  iconAnchor: [17, 36],
})

function FocusStation({ station }) {
  const map = useMap()
  useEffect(() => {
    if (station) map.flyTo([station.lat, station.lng], Math.max(map.getZoom(), 11), { duration: 0.65 })
  }, [map, station])
  return null
}

function StationRow({ station, selected, onSelect }) {
  const available = station.available > 0
  return (
    <button className={`station-row ${selected ? 'selected' : ''}`} onClick={onSelect} type="button">
      <span className={`station-symbol ${available ? 'green' : 'red'}`}><PlugZap size={17} strokeWidth={1.8} /></span>
      <span className="station-copy"><span className="station-name">{station.name}</span><span className="station-meta">{station.city} <span className="meta-dot">·</span> {station.power} kW <span className="meta-dot">·</span> {station.type.split(' · ')[0]}</span></span>
      <span className={`availability ${available ? 'available' : 'occupied'}`}><i />{available ? `${station.available} libres` : 'Occupée'}</span>
    </button>
  )
}

export default function EVApp() {
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState('all')
  const [selectedId, setSelectedId] = useState(1)
  const [hasFocusedStation, setHasFocusedStation] = useState(false)
  const [showDetails, setShowDetails] = useState(true)
  const [sortByPower, setSortByPower] = useState(false)
  const [userPosition, setUserPosition] = useState(null)
  const [geoError, setGeoError] = useState('')

  const filteredStations = useMemo(() => {
    const term = query.trim().toLocaleLowerCase('fr')
    const visible = stations.filter((station) => {
      const matchesSearch = `${station.name} ${station.city} ${station.address}`.toLocaleLowerCase('fr').includes(term)
      const matchesFilter = filter === 'all' || (filter === 'available' ? station.available > 0 : station.available === 0)
      return matchesSearch && matchesFilter
    })
    return sortByPower ? [...visible].sort((a, b) => b.power - a.power) : visible
  }, [filter, query, sortByPower])

  const selectedStation = stations.find((station) => station.id === selectedId) ?? null
  const stats = stations.reduce((result, station) => ({
    count: result.count + 1,
    available: result.available + station.available,
    plugs: result.plugs + station.slots,
    cities: result.cities.add(station.city),
  }), { count: 0, available: 0, plugs: 0, cities: new Set() })
  const availabilityPercent = Math.round((stats.available / stats.plugs) * 100)
  const chooseStation = (station) => { setSelectedId(station.id); setHasFocusedStation(true); setShowDetails(true) }

  const distanceKm = (from, to) => {
    const earthRadius = 6371
    const toRadians = (degrees) => degrees * Math.PI / 180
    const latitudeDistance = toRadians(to.lat - from.lat)
    const longitudeDistance = toRadians(to.lng - from.lng)
    const fromLatitude = toRadians(from.lat)
    const toLatitude = toRadians(to.lat)
    const value = Math.sin(latitudeDistance / 2) ** 2
      + Math.cos(fromLatitude) * Math.cos(toLatitude) * Math.sin(longitudeDistance / 2) ** 2
    return 2 * earthRadius * Math.asin(Math.sqrt(value))
  }

  const nearestFreeStation = useMemo(() => {
    if (!userPosition) return null
    return stations
      .filter((station) => station.available > 0)
      .reduce((nearest, station) => {
        if (!nearest) return station
        return distanceKm(userPosition, station) < distanceKm(userPosition, nearest) ? station : nearest
      }, null)
  }, [userPosition])

  const locateUser = () => {
    if (!navigator.geolocation) {
      setGeoError('La géolocalisation n’est pas prise en charge par ce navigateur.')
      return
    }

    setGeoError('Recherche de votre position…')
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setUserPosition({ lat: position.coords.latitude, lng: position.coords.longitude })
        setGeoError('')
      },
      (error) => {
        const messages = {
          1: 'Autorisation refusée. Activez la localisation dans votre navigateur.',
          2: 'Position indisponible.',
          3: 'La recherche de position a expiré.',
        }
        setGeoError(messages[error.code] || 'Impossible de récupérer votre position.')
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 },
    )
  }

  const openNearestRoute = () => {
    if (!userPosition || !nearestFreeStation) return
    const url = `https://www.google.com/maps/dir/?api=1&origin=${userPosition.lat},${userPosition.lng}&destination=${nearestFreeStation.lat},${nearestFreeStation.lng}`
    window.open(url, '_blank', 'noopener,noreferrer')
  }

  return (
    <main className="app-shell">
      <header className="topbar">
        <a className="brand" href="#home" aria-label="EV Tunisia, accueil"><span className="brand-mark"><Zap size={19} fill="currentColor" strokeWidth={2.2} /></span><span className="brand-name">ev<span>tunisia</span></span></a>
        <div className="header-center"><span className="live-dot" /> Réseau démo <span className="header-divider">/</span> <span className="header-region">Tunisie</span></div>
        <button className="header-location" type="button" onClick={() => chooseStation(stations[0])}><MapPin size={15} /> Tunis, TN <ChevronDown size={14} /></button>
      </header>

      <section className="dashboard-heading">
        <div><div className="eyebrow"><span className="eyebrow-line" /> MOBILITÉ ÉLECTRIQUE, PARTOUT EN TUNISIE</div><h1>Trouvez votre <span>prochaine charge.</span></h1><p className="intro">Toutes les bornes, en un seul endroit. Choisissez votre station et prenez la route.</p></div>
        <div className="network-status"><span className="status-icon"><BatteryCharging size={19} /></span><span><b>{availabilityPercent}%</b><small>du réseau disponible</small></span><span className="status-meter"><i style={{ width: `${availabilityPercent}%` }} /></span></div>
      </section>

      <section className="stats-strip" aria-label="Statistiques du réseau">
        <div className="stat-item"><span className="stat-icon coral"><MapPin size={17} /></span><span className="stat-number">{stats.count}<small>+</small></span><span className="stat-label">stations répertoriées</span></div>
        <div className="stat-item"><span className="stat-icon mint"><PlugZap size={17} /></span><span className="stat-number">{stats.available}<small>/{stats.plugs}</small></span><span className="stat-label">prises disponibles</span></div>
        <div className="stat-item"><span className="stat-icon blue"><Navigation size={16} /></span><span className="stat-number">{stats.cities.size}</span><span className="stat-label">villes couvertes</span></div>
        <div className="stat-item"><span className="stat-icon yellow"><Zap size={16} /></span><span className="stat-number">{Math.max(...stations.map((station) => station.power))}<small> kW</small></span><span className="stat-label">puissance max.</span></div>
      </section>

      <section className="explorer" aria-label="Explorer les bornes">
        <aside className="station-panel">
          <div className="panel-heading"><div><h2>Bornes à proximité</h2><p>{filteredStations.length} stations trouvées</p></div><button className="icon-button" type="button" title="Trier par puissance" aria-label="Trier par puissance" onClick={() => setSortByPower((value) => !value)}><ArrowDownUp size={16} /></button></div>
          <label className="search-box"><Search size={17} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Ville, station…" aria-label="Rechercher une ville ou une station" />{query && <button type="button" aria-label="Effacer la recherche" onClick={() => setQuery('')}>×</button>}<kbd>⌘ K</kbd></label>
          <div className="filter-row" role="group" aria-label="Filtrer les stations"><SlidersHorizontal size={15} />{[['all', 'Tout'], ['available', 'Disponibles'], ['occupied', 'Occupées']].map(([value, label]) => <button key={value} type="button" className={`filter-chip ${filter === value ? 'active' : ''}`} onClick={() => setFilter(value)}>{filter === value && <Check size={12} />}{label}</button>)}</div>
          <div className="list-divider"><span>RÉSEAU NATIONAL</span><span>DISPONIBILITÉ</span></div>
          <div className="station-list">{filteredStations.length ? filteredStations.map((station) => <StationRow key={station.id} station={station} selected={selectedId === station.id} onSelect={() => chooseStation(station)} />) : <div className="empty-state"><Search size={21} /><b>Aucune borne trouvée</b><span>Essayez une autre ville ou un autre filtre.</span></div>}</div>
          <div className="panel-footer"><span><span className="footer-pulse" /> Données de démonstration</span><span>© EV Tunisia</span></div>
        </aside>

        <div className="map-frame">
          <MapContainer center={[34.5, 9.8]} zoom={6.6} minZoom={5} maxZoom={17} zoomControl={false} scrollWheelZoom className="tunisia-map">
            <TileLayer attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>' url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
            <ZoomControl position="bottomright" /><FocusStation station={hasFocusedStation ? selectedStation : null} />
            {filteredStations.map((station) => <Marker key={station.id} position={[station.lat, station.lng]} icon={markerIcon(station.available > 0, station.id === selectedId)} eventHandlers={{ click: () => chooseStation(station) }} />)}
            {userPosition && <Marker position={[userPosition.lat, userPosition.lng]} icon={L.divIcon({ className: 'client-marker-wrap', html: '<div class="client-marker"><span></span></div>', iconSize: [24, 24], iconAnchor: [12, 12] })} />}
            {userPosition && <FocusStation station={{ lat: userPosition.lat, lng: userPosition.lng }} />}
          </MapContainer>
          <div className="map-floating-label"><span className="map-label-pin"><MapPin size={14} fill="currentColor" /></span><span><b>TUNISIE</b><small>{filteredStations.length} bornes affichées</small></span></div>
          <button className="locate-button" type="button" title="Recentrer la carte sur Tunis" aria-label="Recentrer la carte sur Tunis" onClick={() => chooseStation(stations[0])}><LocateFixed size={18} /></button>
          <button className="client-location-button" type="button" title="Utiliser ma position" aria-label="Utiliser ma position" onClick={locateUser}><LocateFixed size={17} /></button>
          {nearestFreeStation && <button className="nearest-route-button" type="button" onClick={openNearestRoute}><Navigation size={14} /> Borne libre la plus proche · {distanceKm(userPosition, nearestFreeStation).toFixed(1)} km</button>}
          {geoError && <div className="geo-message" role="status">{geoError}</div>}
          {selectedStation && showDetails && <article className="station-detail">
            <button type="button" className="detail-close" aria-label="Fermer les détails" onClick={() => setShowDetails(false)}>×</button>
            <div className="detail-topline"><span className="detail-tag"><span className={selectedStation.available ? 'green-dot' : 'red-dot'} />{selectedStation.available ? 'DISPONIBLE' : 'COMPLÈTE'}</span><span className="detail-operator">{selectedStation.operator}</span></div>
            <h3>{selectedStation.name}</h3><p className="detail-address"><MapPin size={14} />{selectedStation.address}</p>
            <div className="detail-specs"><span><Zap size={15} /><b>{selectedStation.power} kW</b><small>Puissance</small></span><span><PlugZap size={15} /><b>{selectedStation.available}/{selectedStation.slots}</b><small>Prises libres</small></span><span><Clock3 size={15} /><b>{selectedStation.open}</b><small>Horaires</small></span></div>
            <div className="detail-bottom"><span className="connector-label">{selectedStation.type}</span><button type="button" className="route-button" onClick={() => window.open(`https://www.google.com/maps/dir/?api=1&destination=${selectedStation.lat},${selectedStation.lng}`, '_blank', 'noopener,noreferrer')}>Itinéraire <Navigation size={14} /></button></div>
          </article>}
        </div>
      </section>
      <footer className="page-footer"><span>Une mobilité plus libre, une recharge plus simple.</span><span><span className="footer-tunisia">TN</span> Fait pour la Tunisie <span className="footer-separator">·</span> Version démo</span></footer>
    </main>
  )
}