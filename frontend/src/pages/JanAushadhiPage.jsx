import { useState } from 'react';
import { Crosshair, ExternalLink, MapPin, Phone, Search } from 'lucide-react';
import client from '../api/client';
import useAsync, { errorMessage } from '../hooks/useAsync';
import PublicLayout from '../layout/PublicLayout';
import PageShell from '../components/dashboard/PageShell';
import PageHeader from '../components/dashboard/PageHeader';
import DashPanel from '../components/dashboard/DashPanel';
import Button from '../components/ui/Button';

async function getJanAushadhiKendras({ lat, lng, radius = 5000 }) {
  const res = await client.get('/api/jan-aushadhi/nearby', {
    params: { lat, lng, radius },
    timeout: 30_000,
  });
  const body = res?.data;
  if (body && typeof body === 'object' && body.status === 'success' && 'data' in body) return body.data;
  return body;
}

function metres(m) {
  if (m == null) return '—';
  return m < 1000 ? `${m} m` : `${(m / 1000).toFixed(1)} km`;
}

function JanAushadhiContent({ publicMode = false }) {
  const [pos, setPos] = useState(null);
  const [radius, setRadius] = useState(5000);
  const [locating, setLocating] = useState(false);
  const [geoErr, setGeoErr] = useState('');
  const { data, loading: searching, error, reload: search } = useAsync(
    async () => {
      if (!pos) return null;
      const res = await getJanAushadhiKendras({ lat: pos.lat, lng: pos.lng, radius });
      return { results: res?.results || [], center: res?.center || pos, futureFeature: res?.future_feature };
    },
    [pos, radius],
  );
  const loading = locating || (Boolean(pos) && searching);
  const results = (!error && data?.results) || [];
  const center = data?.center || null;
  const err = geoErr || (error ? errorMessage(error, 'Lookup failed') : '');

  const locate = () => {
    setGeoErr('');
    if (!navigator.geolocation) {
      setGeoErr("Your browser doesn't support geolocation.");
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (p) => {
        setPos({ lat: p.coords.latitude, lng: p.coords.longitude });
        setLocating(false);
      },
      (e) => {
        setLocating(false);
        setGeoErr(e.message || 'Could not access location.');
      },
      { enableHighAccuracy: true, timeout: 10_000 },
    );
  };

  const mapEmbed = center
    ? `https://www.openstreetmap.org/export/embed.html?bbox=${center.lng - 0.03},${center.lat - 0.025},${center.lng + 0.03},${center.lat + 0.025}&layer=mapnik&marker=${center.lat},${center.lng}`
    : '';

  return (
    <>
      <PageHeader
        title="Jan Aushadhi Locator"
        subtitle="Find PMBJP Pradhan Mantri Bhartiya Janaushadhi Kendras near you for affordable generic medicines."
        icon={MapPin}
        lightSurface={!publicMode}
      />

      {data?.data_source && (
        <DashPanel accent="blue" bodyClassName="text-sm">
          <p className="font-medium mb-2">📍 Data Source</p>
          <p>
            Locations are from {data.data_source}. Coverage may vary by region. For the complete official PMBJP
            directory, visit{' '}
            <a
              href={data.official_directory || 'https://janaushadhi.gov.in/locate-kendra'}
              target="_blank"
              rel="noopener noreferrer"
              className="underline hover:no-underline"
            >
              janaushadhi.gov.in
            </a>
            .
          </p>
        </DashPanel>
      )}

      <DashPanel bodyClassName="flex flex-col sm:flex-row gap-4 sm:items-end">
        <Button type="button" variant="primary" onClick={locate} className="gap-2 shrink-0">
          <Crosshair size={16} />
          {pos ? 'Update location' : 'Use my location'}
        </Button>
        <div className="flex flex-col">
          <label className="dash-form-label mb-1">Radius</label>
          <select value={radius} onChange={(e) => setRadius(Number(e.target.value))} className="dash-input py-2.5">
            <option value={2000}>2 km</option>
            <option value={5000}>5 km</option>
            <option value={10000}>10 km</option>
            <option value={15000}>15 km</option>
          </select>
        </div>
        {pos && (
          <Button type="button" variant="outline" onClick={search} disabled={loading} className="gap-2">
            <Search size={16} />
            {loading ? 'Searching…' : 'Refresh'}
          </Button>
        )}
      </DashPanel>

      {err && (
        <div className="rounded-xl dash-alert-error px-4 py-3 text-sm">
          {err}
        </div>
      )}

      {center && mapEmbed && (
        <DashPanel noPadding bodyClassName="p-0 overflow-hidden">
          <iframe
            title="Jan Aushadhi Kendras map"
            width="100%"
            height="360"
            frameBorder="0"
            scrolling="no"
            marginHeight="0"
            marginWidth="0"
            src={mapEmbed}
          />
        </DashPanel>
      )}

      {results.length > 0 && (
        <DashPanel title={`${results.length} kendra${results.length === 1 ? '' : 's'} found`}>
          <div className="space-y-3">
            {results.map((r, i) => (
              <div key={r.id ?? i} className="border-b last:border-0 pb-3 last:pb-0">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-base truncate">{r.name}</p>
                    {r.address && <p className="text-sm text-slate-600 dark:text-slate-300 mt-0.5">{r.address}</p>}
                    {r.source && (
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">Source: {r.source}</p>
                    )}
                    <div className="flex items-center gap-4 mt-2 text-sm text-slate-600 dark:text-slate-300">
                      <span className="inline-flex items-center gap-1.5">
                        <MapPin size={14} />
                        {metres(r.distance_m)}
                      </span>
                      {r.phone && (
                        <span className="inline-flex items-center gap-1.5">
                          <Phone size={14} />
                          {r.phone}
                        </span>
                      )}
                    </div>
                  </div>
                  {r.directions_url && (
                    <a
                      href={r.directions_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="shrink-0 inline-flex items-center gap-1.5 text-sm text-sky-600 dark:text-sky-400 hover:underline"
                    >
                      Directions
                      <ExternalLink size={14} />
                    </a>
                  )}
                </div>
              </div>
            ))}
          </div>
        </DashPanel>
      )}

      {pos && !loading && results.length === 0 && !err && (
        <DashPanel accent="gray" bodyClassName="text-center py-8">
          <p className="text-slate-700 dark:text-slate-200 font-medium mb-2">
            No Jan Aushadhi Kendras found within {metres(radius)}
          </p>
          <p className="text-sm text-slate-600 dark:text-slate-300 mb-4">
            This search uses OpenStreetMap data, which may have incomplete coverage in some regions.
          </p>
          <a
            href="https://janaushadhi.gov.in/locate-kendra"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 text-sky-600 dark:text-sky-400 hover:underline text-sm"
          >
            Visit the official PMBJP directory
            <ExternalLink size={14} />
          </a>
        </DashPanel>
      )}
    </>
  );
}

export default function JanAushadhiPage({ publicMode = false }) {
  if (publicMode) {
    return (
      <PublicLayout title="Jan Aushadhi Locator" accent="amber">
        <div className="max-w-6xl mx-auto">
          <JanAushadhiContent publicMode={true} />
        </div>
      </PublicLayout>
    );
  }

  return (
    <PageShell className="max-w-6xl">
      <JanAushadhiContent publicMode={false} />
    </PageShell>
  );
}
