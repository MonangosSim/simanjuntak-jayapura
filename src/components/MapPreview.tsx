import { useEffect, useState } from 'react';
import { MapPin, LocateFixed } from 'lucide-react';

interface MapPreviewProps {
  latitude?: string | number | null;
  longitude?: string | number | null;
  height?: string;
  label?: string;
  autoDetect?: boolean;
}

export default function MapPreview({
  latitude,
  longitude,
  height = '200px',
  label,
  autoDetect = true,
}: MapPreviewProps) {
  const [detected, setDetected] = useState<{ lat: number; lng: number } | null>(null);

  const savedLat = typeof latitude === 'string' ? parseFloat(latitude) : latitude;
  const savedLng = typeof longitude === 'string' ? parseFloat(longitude) : longitude;
  const hasSavedCoords = savedLat != null && !isNaN(savedLat) && savedLng != null && !isNaN(savedLng);

  useEffect(() => {
    if (hasSavedCoords || !autoDetect || detected) return;
    if (!navigator.geolocation) return;
    navigator.geolocation.getCurrentPosition(
      (pos) => setDetected({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
      () => {},
      { enableHighAccuracy: true, timeout: 10000 },
    );
  }, [hasSavedCoords, autoDetect, detected]);

  const lat = hasSavedCoords ? savedLat : detected?.lat;
  const lng = hasSavedCoords ? savedLng : detected?.lng;
  const hasCoords = lat != null && !isNaN(lat) && lng != null && !isNaN(lng);

  if (!hasCoords) {
    return (
      <div
        className="flex flex-col items-center justify-center bg-gray-50 border border-gray-200 rounded-xl text-gray-400"
        style={{ height }}
      >
        <MapPin className="w-7 h-7 mb-1.5" />
        <p className="text-xs font-medium">Mendeteksi lokasi...</p>
      </div>
    );
  }

  const usingDetected = !hasSavedCoords && detected != null;
  const delta = 0.008;
  const bbox = `${(lng as number) - delta},${(lat as number) - delta},${(lng as number) + delta},${(lat as number) + delta}`;
  const src = `https://www.openstreetmap.org/export/embed.html?bbox=${bbox}&layer=mapnik&marker=${lat},${lng}`;
  const gmapsLink = `https://www.google.com/maps?q=${lat},${lng}`;

  return (
    <div className="relative rounded-xl overflow-hidden border border-gray-200" style={{ height }}>
      <iframe
        title={label ?? 'Lokasi Peta'}
        src={src}
        className="w-full h-full"
        style={{ border: 0 }}
        loading="lazy"
      />
      <div className="absolute bottom-0 left-0 right-0 bg-black/55 text-white text-xs px-3 py-1.5 flex items-center gap-1.5">
        <MapPin className="w-3.5 h-3.5 shrink-0" />
        <span className="truncate flex-1">{label || (usingDetected ? 'Lokasi saat ini' : 'Lokasi tersimpan')}</span>
        {usingDetected && <LocateFixed className="w-3.5 h-3.5 shrink-0" />}
        <a
          href={gmapsLink}
          target="_blank"
          rel="noopener noreferrer"
          className="shrink-0 underline hover:text-blue-200"
        >
          Buka di Google Maps
        </a>
      </div>
    </div>
  );
}
