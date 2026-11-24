import 'leaflet/dist/leaflet.css';
import { useEffect } from 'react';
import L from 'leaflet';
import { MapContainer, TileLayer, CircleMarker, Popup, useMap } from 'react-leaflet';
import { Link } from '@tanstack/react-router';
import type { MapPin } from '@/lib/geo';

function Fly({ center, zoom }: { center: [number, number]; zoom: number }) {
  const map = useMap();
  useEffect(() => { map.flyTo(center, zoom, { duration: 0.8 }); }, [map, center[0], center[1], zoom]);
  return null;
}
/** Browser-only Leaflet map; import lazily behind ClientOnly. */
export default function ArenaMap({ pins, center, zoom }: { pins: MapPin[]; center: [number, number]; zoom: number }) {
  void L;
  return <MapContainer center={center} zoom={zoom} scrollWheelZoom={false} className="arena-leaflet">
    <TileLayer attribution='&copy; OpenStreetMap' url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
    <Fly center={center} zoom={zoom} />
    {pins.map(p => <CircleMarker key={p.key} center={[p.lat, p.lng]} radius={9} pathOptions={{ className: p.kind === 'place' ? 'arena-pin' : 'arena-pin is-event' }}>
      <Popup><strong>{p.title}</strong><br />{p.subtitle}<br />{p.merchantId ? <Link to="/merchants/$id" params={{ id: p.merchantId }}>Open page →</Link> : null}</Popup>
    </CircleMarker>)}
  </MapContainer>;
}
