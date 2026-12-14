import { useState } from 'react';
import { Line, Bar } from 'react-chartjs-2';
import satHist from '../data/sateliteHistorico.json';

const DELTA_ROWS = Array.of(
  { v: 'LST Diurno (°C)', p: 'Rivera', d: '+1.46 °C', pv: '0.0002', m: '+2.3%' },
  { v: 'LST Nocturno (°C)', p: 'Rivera', d: '-0.91 °C', pv: '0.0000', m: '+2.9%' },
  { v: 'LST Diurno (°C)', p: 'Puna', d: '+2.82 °C', pv: '0.0000', m: '+9.5%' },
  { v: 'LST Nocturno (°C)', p: 'Puna', d: '-1.52 °C', pv: '0.0000', m: '+3.1%' }
);

const SARIMA_ROWS = Array.of(
  { v: 'PREC (mm/día)', o: '(1,0,1)(1,1,1,12)', a: '1328.2', r: '1.3824', m: '0.9463' },
  { v: 'QINFIL (mm/día)', o: '(1,0,1)(1,1,1,12)', a: '959.2', r: '0.9131', m: '0.6338' },
  { v: 'GWETTOP', o: '(1,1,0)(0,1,1,12)', a: '-2147.4', r: '0.0773', m: '0.0559' },
  { v: 'GWETROOT', o: '(1,1,0)(1,1,1,12)', a: '-2214.8', r: '0.0770', m: '0.0555' },
  { v: 'TSOIL1 (°C)', o: '(1,1,1)(0,1,1,12)', a: '884.6', r: '0.7217', m: '0.6277' },
  { v: 'EVPTRNS', o: '(1,0,1)(1,1,1,12)', a: '549.3', r: '0.4285', m: '0.3423' }
);

export default function SateliteModule({ data, chartOptions }) {
  const [pisoActivo, setPisoActivo] = useState('planicie');
  const [desdeAnio, setDesdeAnio] = useState('2022-01');

  const infoPiso = data.pisos_ecologicos[pisoActivo];
  const sarimax = infoPiso.sarimax_trimestral;
  const ecoPiso = satHist.ecostress[pisoActivo];

  const mIdx = Math.max(0, satHist.merra.fechas.findIndex((f) => f >= desdeAnio));
  const mFechas = satHist.merra.fechas.slice(mIdx);
  const eIdx = Math.max(0, ecoPiso.fechas.findIndex((f) => f >= desdeAnio));
  const eFechas = ecoPiso.fechas.slice(eIdx);

  const pronIso = Array.of('2026-12', '2027-01', '2027-02');
  const fechasHist = Array.from(new Set(mFechas.concat(eFechas))).sort();
  const eje = fechasHist.concat(pronIso);

  const mapM = Object.fromEntries(satHist.merra.fechas.map((f, i) => Array.of(f, satHist.merra.tsoil1[i])));
  const mapE = Object.fromEntries(ecoPiso.fechas.map((f, i) => Array.of(f, ecoPiso.lst_c[i])));

  const mapFit = Object.fromEntries(satHist.merra.fechas.map((f, i) => Array.of(f, f >= '2022-01' ? satHist.merra.sarima_fit[i] : null)));
  const mapHigh = Object.fromEntries(satHist.merra.fechas.map((f, i) => Array.of(f, f >= '2022-01' ? satHist.merra.sarima_high[i] : null)));
  const mapLow = Object.fromEntries(satHist.merra.fechas.map((f, i) => Array.of(f, f >= '2022-01' ? satHist.merra.sarima_low[i] : null)));

  const serieSarimaMed = fechasHist.map((f) => mapFit[f] ?? null).concat(sarimax.temp_media);
  const serieSarimaHigh = fechasHist.map((f) => mapHigh[f] ?? null).concat(sarimax.temp_high);
  const serieSarimaLow = fechasHist.map((f) => mapLow[f] ?? null).concat(sarimax.temp_low);

  const chartTempData = {
    labels: eje,
    datasets: Array.of(
      { label: 'Satélite MERRA-2 Real TSOIL1 (°C)', data: eje.map((f) => mapM[f] ?? null), borderColor: '#f8fafc', backgroundColor: '#f8fafc', borderWidth: 2.5, pointRadius: 2.5, spanGaps: true, tension: 0.2 },
      { label: `LST ECOSTRESS (${infoPiso.nombre})`, data: eje.map((f) => mapE[f] ?? null), borderColor: '#f59e0b', borderWidth: 1.8, pointRadius: 2, spanGaps: true, tension: 0.2 },
      { label: 'Banda Superior SARIMA 95% (Roja)', data: serieSarimaHigh, borderColor: '#f43f5e', backgroundColor: 'rgba(244, 63, 94, 0.32)', borderDash: Array.of(4, 4), borderWidth: 2, pointRadius: 1.5, spanGaps: true, fill: 3, tension: 0.25 },
      { label: 'Ajuste y Pronóstico SARIMA (2022–2027)', data: serieSarimaMed, borderColor: '#10b981', backgroundColor: '#10b981', borderWidth: 3, pointRadius: 2, spanGaps: true, fill: false, tension: 0.25 },
      { label: 'Banda Inferior SARIMA 95% (Azul)', data: serieSarimaLow, borderColor: '#38bdf8', backgroundColor: 'rgba(56, 189, 248, 0.32)', borderDash: Array.of(4, 4), borderWidth: 2, pointRadius: 1.5, spanGaps: true, fill: 3, tension: 0.25 }
    )
  };

  const heroTempOptions = {
    ...chartOptions,
    scales: {
      x: { ticks: { color: '#cbd5e1', maxTicksLimit: 18 }, grid: { color: 'rgba(51, 65, 85, 0.28)' } },
      y: { grace: '12%', title: { display: true, text: 'Temperatura (°C)', color: '#f59e0b' }, ticks: { color: '#cbd5e1' }, grid: { color: 'rgba(51, 65, 85, 0.28)' } }
    }
  };

  const paneles = Array.of(
    { t: 'Precipitación (PREC)', s: 'MERRA-2 • mm/día', l: mFechas, v: satHist.merra.prec_mmd.slice(mIdx), c: '#38bdf8', tp: 'bar' },
    { t: 'Infiltración del Suelo (QINFIL)', s: 'MERRA-2 • mm/día', l: mFechas, v: satHist.merra.qinfil_mmd.slice(mIdx), c: '#2dd4bf', tp: 'line' },
    { t: 'Humedad Superficial (GWETTOP)', s: 'MERRA-2 • Índice 0–1', l: mFechas, v: satHist.merra.gwettop.slice(mIdx), c: '#818cf8', tp: 'line' },
    { t: 'Humedad Zona Radicular (GWETROOT)', s: 'MERRA-2 • Índice 0–1', l: mFechas, v: satHist.merra.gwetroot.slice(mIdx), c: '#a855f7', tp: 'line' },
    { t: 'Evapotranspiración Latente (EVPTRNS)', s: 'MERRA-2 • Flujo energético', l: mFechas, v: satHist.merra.evptrns.slice(mIdx), c: '#34d399', tp: 'line' },
    { t: `Evapotranspiración Diaria (${infoPiso.nombre})`, s: 'ECOSTRESS ETdaily • mm/día', l: eFechas, v: ecoPiso.et_daily.slice(eIdx), c: '#fb7185', tp: 'line' }
  );

  const panelOpt = { responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false } }, scales: { x: { ticks: { color: '#94a3b8', maxTicksLimit: 9, font: { size: 11 } }, grid: { color: 'rgba(51,65,85,0.22)' } }, y: { ticks: { color: '#94a3b8', font: { size: 11 } }, grid: { color: 'rgba(51,65,85,0.22)' } } } };
  return (
    <>
      <div className="card" style={{ marginBottom: '22px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '12px', alignItems: 'center', marginBottom: '16px' }}>
          <div>
            <h2 className="title-lg">Piso Altitudinal — {infoPiso.nombre}</h2>
            <p className="subtitle" style={{ marginBottom: 0 }}>Vocación: <strong style={{ color: '#f8fafc' }}>{infoPiso.vocacion}</strong></p>
          </div>
          <div className="selector-group">
            {Object.keys(data.pisos_ecologicos).map((k) => (
              <button key={k} className={`sel-btn ${pisoActivo === k ? 'active' : ''}`} onClick={() => setPisoActivo(k)} style={{ textTransform: 'capitalize' }}>Piso: {k}</button>
            ))}
          </div>
        </div>
        <div className="grid-4" style={{ marginBottom: 0 }}>
          <div className="sub-box" style={{ borderColor: 'rgba(245, 158, 11, 0.45)' }}><div className="kpi-label">LST ECOSTRESS</div><div className="kpi-number" style={{ color: '#f59e0b' }}>{infoPiso.lst_prom} °C</div></div>
          <div className="sub-box"><div className="kpi-label">Evapotranspiración</div><div className="kpi-number" style={{ color: '#38bdf8' }}>{infoPiso.et_prom} mm/d</div></div>
          <div className="sub-box"><div className="kpi-label">RMSE Ajuste SARIMA (2022+)</div><div className="kpi-number" style={{ color: '#34d399' }}>{satHist.merra.sarima_meta.rmse_2022} °C</div></div>
          <div className="sub-box"><div className="kpi-label">Riesgo Helada</div><div style={{ fontSize: '1.05rem', fontWeight: '800', color: '#fb7185', marginTop: '10px' }}>{infoPiso.riesgo_helada}</div></div>
        </div>
      </div>

      <div className="card card-hero-temp" style={{ marginBottom: '26px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px', alignItems: 'center' }}>
          <span className="pill pill-amber">VALIDACIÓN VISUAL SARIMA (2022 – FEB 2027) • BANDAS ROJA Y AZUL SOBRE MERRA-2</span>
          <div className="selector-group">
            <button className={`sel-btn ${desdeAnio === '2022-01' ? 'active-amber' : ''}`} onClick={() => setDesdeAnio('2022-01')}>Desde 2022 (Ajuste)</button>
            <button className={`sel-btn ${desdeAnio === '2010-01' ? 'active-amber' : ''}`} onClick={() => setDesdeAnio('2010-01')}>Serie Completa (2010)</button>
          </div>
        </div>
        <h2 className="title-lg" style={{ marginTop: '10px' }}>Ajuste del Modelo SARIMA (Bandas Roja/Azul) frente al Satélite MERRA-2 (°C)</h2>
        <p className="subtitle">Línea blanca: dato real MERRA-2 (TSOIL1) • Línea verde y bandas Roja/Azul: simulación y pronóstico SARIMA desde Enero 2022</p>
        <div style={{ height: '430px', position: 'relative' }}><Line data={chartTempData} options={heroTempOptions} /></div>
      </div>

      <div style={{ marginBottom: '12px' }}>
        <h2 className="title-lg">Paneles de Control Satelital (Parejas de Variables • {desdeAnio.slice(0, 4)}–2026)</h2>
        <p className="subtitle">Monitoreo hidrológico, edáfico y de evapotranspiración por sensor</p>
      </div>

      <div className="grid-2" style={{ marginBottom: '24px' }}>
        {paneles.map((p) => {
          const ds = { labels: p.l, datasets: Array.of({ data: p.v, borderColor: p.c, backgroundColor: p.tp === 'bar' ? 'rgba(56,189,248,0.55)' : 'rgba(56,189,248,0.12)', borderWidth: 2, pointRadius: 0, spanGaps: true, fill: p.tp === 'line', tension: 0.25 }) };
          return (
            <div className="card" key={p.t} style={{ padding: '20px', border: '1px solid rgba(56, 189, 248, 0.3)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '4px' }}>
                <div style={{ fontWeight: '700', fontSize: '1rem', color: '#f8fafc' }}>{p.t}</div>
                <span className="mono" style={{ fontSize: '0.75rem', color: '#94a3b8' }}>{p.s}</span>
              </div>
              <div style={{ height: '230px', position: 'relative', marginTop: '10px' }}>{p.tp === 'bar' ? <Bar data={ds} options={panelOpt} /> : <Line data={ds} options={panelOpt} />}</div>
            </div>
          );
        })}
      </div>
      <div className="grid-2">
        <div className="card">
          <h2 className="title-lg">Pronóstico Climático (Dic 2026 – Feb 2027)</h2>
          <table>
            <thead><tr><th>Mes</th><th>T. Mín</th><th>T. Media</th><th>T. Máx</th><th>Lluvia</th></tr></thead>
            <tbody>
              {sarimax.meses.map((m, i) => (
                <tr key={m}><td><strong>{m}</strong></td><td className="mono">{sarimax.temp_low[i]} °C</td><td className="mono" style={{ color: '#f59e0b' }}>{sarimax.temp_media[i]} °C</td><td className="mono">{sarimax.temp_high[i]} °C</td><td className="mono" style={{ color: '#34d399' }}>{sarimax.precipitacion_mm[i]} mm</td></tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="card">
          <h2 className="title-lg">Aptitud Agronómica ({infoPiso.nombre})</h2>
          <table>
            <thead><tr><th>Cultivo</th><th>Aptitud</th><th>Recomendación</th></tr></thead>
            <tbody>
              {infoPiso.aptitud_cultivos.map((c) => (
                <tr key={c.cultivo}><td><strong>{c.cultivo}</strong></td><td><span className="pill pill-green">{c.aptitud}%</span></td><td style={{ fontSize: '0.82rem', color: '#cbd5e1' }}>{c.recomendacion}</td></tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="grid-2">
        <div className="card">
          <h2 className="title-lg">Validación Método Delta (ECOSTRESS)</h2>
          <table>
            <thead><tr><th>Variable</th><th>Piso</th><th>Delta</th><th>p-valor</th><th>RMSE</th></tr></thead>
            <tbody>
              {DELTA_ROWS.map((r, i) => (
                <tr key={i}><td>{r.v}</td><td>{r.p}</td><td className="mono">{r.d}</td><td className="mono">{r.pv}</td><td><span className="pill pill-green">{r.m}</span></td></tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="card">
          <h2 className="title-lg">Modelos Óptimos SARIMA (MERRA-2)</h2>
          <table>
            <thead><tr><th>Variable</th><th>Orden</th><th>AIC</th><th>RMSE</th><th>MAE</th></tr></thead>
            <tbody>
              {SARIMA_ROWS.map((r) => (
                <tr key={r.v}><td>{r.v}</td><td className="mono">{r.o}</td><td className="mono">{r.a}</td><td className="mono">{r.r}</td><td className="mono">{r.m}</td></tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}








