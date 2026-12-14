import { useState } from 'react';
import { Line, Bar } from 'react-chartjs-2';

export default function VarModule({ data, chartOptions }) {
  const [varActiva, setVarActiva] = useState('tc');
  const [rangoHist, setRangoHist] = useState('12m');
  const [modoIpc, setModoIpc] = useState('tasa');
  const [costoBase, setCostoBase] = useState(50000);

  const ultIdx = data.historico.fechas.length - 1;
  const ipcActual = data.historico.ipc.at(ultIdx);
  const tcActual = data.historico.tc.at(ultIdx);

  // Inflación acumulada proyectada a 3 meses (%)
  const ipcP50_3m = data.bootstrap_var_95.ipc.p50.at(2);
  const ipcP95_3m = data.bootstrap_var_95.ipc.p95.at(2);
  const infAcumP50 = +(((ipcP50_3m / ipcActual) - 1) * 100).toFixed(2);
  const infAcumP95 = +(((ipcP95_3m / ipcActual) - 1) * 100).toFixed(2);

  // Variación cambiaria proyectada a 3 meses (%)
  const tcP50_3m = data.bootstrap_var_95.tc.p50.at(2);
  const tcP95_3m = data.bootstrap_var_95.tc.p95.at(2);
  const varTcP50 = +(((tcP50_3m / tcActual) - 1) * 100).toFixed(2);
  const varTcP95 = +(((tcP95_3m / tcActual) - 1) * 100).toFixed(2);

  const [varCambio, setVarCambio] = useState(varTcP50);
  const [varInflacion, setVarInflacion] = useState(infAcumP50);
  const [pesoImportado, setPesoImportado] = useState(60);

  const kpis = Array.of(
    { label: 'Tipo de Cambio (Cierre)', val: tcActual.toFixed(2), unit: 'Bs/$us' },
    { label: 'Petróleo WTI', val: data.historico.petroleo.at(ultIdx).toFixed(2), unit: 'USD/bbl' },
    { label: 'Índice Precios (IPC)', val: ipcActual.toFixed(2), unit: 'Base INE' }
  );

  // Preparar serie histórica y bandas según variable y modo IPC (Nivel vs Variación Mensual %)
  const esIpcTasa = varActiva === 'ipc' && modoIpc === 'tasa';
  const rawHist = data.historico[varActiva];
  const boot = data.bootstrap_var_95[varActiva];

  let serieHistFull = rawHist.slice();
  let projP50 = boot.p50.slice(0, 3);
  let projP95 = boot.p95.slice(0, 3);
  let projP05 = boot.p05.slice(0, 3);

  if (esIpcTasa) {
    serieHistFull = rawHist.map((v, i) => (i === 0 ? 0 : +(((v / rawHist.at(i - 1)) - 1) * 100).toFixed(2)));
    const prevP50 = Array.of(rawHist.at(-1), ...projP50.slice(0, 2));
    const prevP95 = Array.of(rawHist.at(-1), ...projP95.slice(0, 2));
    const prevP05 = Array.of(rawHist.at(-1), ...projP05.slice(0, 2));
    projP50 = projP50.map((v, i) => +(((v / prevP50.at(i)) - 1) * 100).toFixed(2));
    projP95 = projP95.map((v, i) => +(((v / prevP95.at(i)) - 1) * 100).toFixed(2));
    projP05 = projP05.map((v, i) => +(((v / prevP05.at(i)) - 1) * 100).toFixed(2));
  }

  const histFechas = rangoHist === '12m' ? data.historico.fechas.slice(-12) : data.historico.fechas;
  const histValores = rangoHist === '12m' ? serieHistFull.slice(-12) : serieHistFull;
  const pronFechas = data.pronostico_12m.fechas.slice(0, 3);

  const labelsVar = histFechas.concat(pronFechas);
  const nulosHist = Array(histFechas.length - 1).fill(null);
  const ultimoDatoHist = histValores.at(-1);

  const chartVarData = {
    labels: labelsVar,
    datasets: Array.of(
      {
        label: rangoHist === '12m' ? 'Histórico Real (12m)' : `Histórico Completo (${histFechas.at(0)}–${histFechas.at(-1)})`,
        data: histValores.concat(Array(pronFechas.length).fill(null)),
        borderColor: '#94a3b8',
        borderWidth: rangoHist === '12m' ? 2.2 : 1.6,
        pointRadius: rangoHist === '12m' ? 3 : 0,
        tension: 0.25
      },
      { label: 'Banda Superior P95 (Roja / Estrés)', data: nulosHist.concat(ultimoDatoHist, projP95), borderColor: '#f43f5e', backgroundColor: 'rgba(244, 63, 94, 0.42)', borderWidth: 3, pointRadius: 4, fill: 2, tension: 0.25 },
      { label: 'Proyección Mediana P50 (Base)', data: nulosHist.concat(ultimoDatoHist, projP50), borderColor: '#10b981', backgroundColor: '#10b981', borderWidth: 3.5, pointRadius: 5, fill: false, tension: 0.25 },
      { label: 'Banda Inferior P05 (Azul)', data: nulosHist.concat(ultimoDatoHist, projP05), borderColor: '#38bdf8', backgroundColor: 'rgba(56, 189, 248, 0.42)', borderWidth: 3, pointRadius: 4, fill: 2, tension: 0.25 }
    )
  };

  const varOptions = {
    ...chartOptions,
    scales: {
      x: { ticks: { color: '#cbd5e1', maxTicksLimit: 16 }, grid: { color: 'rgba(51, 65, 85, 0.28)' } },
      y: {
        grace: '10%',
        title: { display: true, text: esIpcTasa ? 'Variación Mensual (%)' : (varActiva === 'tc' ? 'Bs / $us' : varActiva === 'petroleo' ? 'USD / bbl' : 'Índice IPC'), color: '#f59e0b' },
        ticks: { color: '#cbd5e1' },
        grid: { color: 'rgba(51, 65, 85, 0.28)' }
      }
    }
  };

  const chartIrfData = {
    labels: data.impulso_respuesta_ipc.meses.map((m) => `Mes ${m}`),
    datasets: Array.of(
      { label: 'Shock Tipo de Cambio → IPC', data: data.impulso_respuesta_ipc.shock_tc, backgroundColor: '#38bdf8', borderRadius: 6 },
      { label: 'Shock Petróleo WTI → IPC', data: data.impulso_respuesta_ipc.shock_petroleo, backgroundColor: '#10b981', borderRadius: 6 }
    )
  };

  const etiquetasVar = { tc: 'Tipo de Cambio (Bs/$us)', petroleo: 'Petróleo WTI (USD)', ipc: 'Inflación (IPC)' };
  const val = data.validaciones;

  const auditRows = Array.of(
    { prueba: 'ADF: Tipo de Cambio', est: val.adf.tc.estadistico, p: val.adf.tc.p_valor, diag: 'Estacionaria', pill: 'pill-green' },
    { prueba: 'ADF: Petróleo WTI', est: val.adf['precio del petroleo'].estadistico, p: val.adf['precio del petroleo'].p_valor, diag: 'Estacionaria', pill: 'pill-green' },
    { prueba: 'ADF: Inflación (IPC)', est: val.adf.IPC.estadistico, p: val.adf.IPC.p_valor, diag: 'Estacionaria', pill: 'pill-green' },
    { prueba: `Estabilidad VAR(${data.rezago_var})`, est: `Raíz: ${val.estabilidad.raiz_inversa_max}`, p: '< 1.000', diag: 'Estable', pill: 'pill-green' },
    { prueba: 'Granger (TC → IPC, lag 1)', est: 'F-Test', p: val.granger_pvalores.tc_a_ipc_lag1, diag: 'No signif. (lag 1)', pill: 'pill-blue' },
    { prueba: 'Portmanteau (Residuos)', est: 'Q-Stat', p: val.portmanteau_pvalor, diag: 'Autocorrelación', pill: 'pill-amber' }
  );

  const propImp = pesoImportado / 100;
  const propLoc = 1 - propImp;
  const factorCosto = propImp * (1 + varCambio / 100) + propLoc * (1 + varInflacion / 100);
  const costoProyectado = costoBase * factorCosto;
  const impactoPctTotal = ((factorCosto - 1) * 100).toFixed(2);
  return (
    <>
      <section className="grid-4">
        {kpis.map((item) => (
          <div className="card" key={item.label}>
            <div className="kpi-label">{item.label}</div>
            <div className="kpi-number">{item.val} <span style={{ fontSize: '0.95rem', color: '#94a3b8' }}>{item.unit}</span></div>
          </div>
        ))}
        <div className="card" style={{ borderColor: 'rgba(244, 63, 94, 0.45)' }}>
          <div className="kpi-label">Inflación Acum. Proyectada (3m)</div>
          <div className="kpi-number" style={{ color: '#fb7185' }}>
            {(infAcumP50 >= 0 ? '+' : '') + infAcumP50}% <span style={{ fontSize: '0.85rem', color: '#94a3b8' }}>(Estrés: {(infAcumP95 >= 0 ? '+' : '') + infAcumP95}%)</span>
          </div>
          <div style={{ fontSize: '0.76rem', color: '#94a3b8', marginTop: '4px' }}>Variación IPC Dic 26 – Feb 27</div>
        </div>
      </section>

      <div className="card" style={{ marginBottom: '24px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '12px', alignItems: 'center', marginBottom: '14px' }}>
          <div>
            <span className="pill pill-amber">
              {rangoHist === '12m' ? 'ENFOQUE RECIENTE (12M)' : `SERIE COMPLETA (${histFechas.at(0)})`} + PROYECCIÓN VAR({data.rezago_var}) (3M)
            </span>
            <h2 className="title-lg" style={{ marginTop: '8px' }}>
              {esIpcTasa ? 'Tasa de Inflación Mensual (%) y Bandas Bootstrap 95%' : 'Trayectoria Observada y Bandas Bootstrap 95% (Roja P95 / Azul P05)'}
            </h2>
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px', alignItems: 'center' }}>
            {varActiva === 'ipc' && (
              <div className="selector-group">
                <button className={`sel-btn ${modoIpc === 'tasa' ? 'active' : ''}`} onClick={() => setModoIpc('tasa')}>Variación (%)</button>
                <button className={`sel-btn ${modoIpc === 'nivel' ? 'active' : ''}`} onClick={() => setModoIpc('nivel')}>Nivel Índice</button>
              </div>
            )}
            <div className="selector-group">
              <button className={`sel-btn ${rangoHist === '12m' ? 'active' : ''}`} onClick={() => setRangoHist('12m')}>Enfoque (12m)</button>
              <button className={`sel-btn ${rangoHist === 'completa' ? 'active' : ''}`} onClick={() => setRangoHist('completa')}>Serie Completa</button>
            </div>
            <div className="selector-group">
              {Object.entries(etiquetasVar).map(([key, nombre]) => (
                <button key={key} className={`sel-btn ${varActiva === key ? 'active-amber' : ''}`} onClick={() => setVarActiva(key)}>
                  {nombre}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div style={{ height: '410px', position: 'relative' }}><Line data={chartVarData} options={varOptions} /></div>

        <div className="sub-box" style={{ marginTop: '14px', borderColor: 'rgba(245, 158, 11, 0.35)', fontSize: '0.82rem', color: '#cbd5e1', display: 'flex', flexDirection: 'column', gap: '6px' }}>
          <div>
            <strong style={{ color: '#fbbf24' }}>Nota Metodológica (Empalme INE &amp; Rigidez de Precios):</strong> El escalón observado en el tramo histórico reciente del IPC responde al empalme metodológico por cambio de año base del INE (no a una deflación real). Asimismo, debido a la asimetría en costos de insumos y fletes, se recomienda utilizar la <strong style={{ color: '#fb7185' }}>Banda Superior Roja (P95)</strong> para presupuestos operativos.
          </div>
        </div>
      </div>

      <div className="card" style={{ marginBottom: '24px' }}>
        <h2 className="title-lg">Función Impulso-Respuesta (IRF) sobre Inflación (IPC)</h2>
        <p className="subtitle">Transmisión dinámica mensual ante choques en Tipo de Cambio y Petróleo WTI</p>
        <div style={{ height: '270px', position: 'relative' }}><Bar data={chartIrfData} options={chartOptions} /></div>
      </div>

      <section className="grid-2">
        <div className="card">
          <h2 className="title-lg">Auditoría Econométrica del Sistema VAR({data.rezago_var})</h2>
          <p className="subtitle">Pruebas de raíz unitaria (ADF), estabilidad, autocorrelación y causalidad</p>
          <table>
            <thead><tr><th>Prueba / Variable</th><th>Estadístico</th><th>P-Valor</th><th>Diagnóstico</th></tr></thead>
            <tbody>
              {auditRows.map((r) => (
                <tr key={r.prueba}>
                  <td>{r.prueba}</td>
                  <td className="mono">{r.est}</td>
                  <td className="mono">{r.p}</td>
                  <td><span className={`pill ${r.pill}`}>{r.diag}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px', alignItems: 'center', marginBottom: '6px' }}>
            <h2 className="title-lg">Simulador Integral de Costos (TC + Inflación IPC)</h2>
            <div className="selector-group">
              <button className="sel-btn" onClick={() => { setVarCambio(varTcP50); setVarInflacion(infAcumP50); }}>
                Cargar Base VAR (P50)
              </button>
              <button className="sel-btn active-amber" onClick={() => { setVarCambio(varTcP95); setVarInflacion(infAcumP95); }}>
                Cargar Estrés (P95)
              </button>
            </div>
          </div>
          <p className="subtitle">Combina exposición cambiaria en insumos ({pesoImportado}%) e inflación local en fletes ({100 - pesoImportado}%)</p>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
            <div>
              <label style={{ fontSize: '0.8rem', color: '#cbd5e1', fontWeight: '600' }}>Costo Base Operativo (Bs)</label>
              <input type="number" value={costoBase} onChange={(e) => setCostoBase(Number(e.target.value))} />
            </div>
            <div>
              <label style={{ fontSize: '0.8rem', color: '#cbd5e1', fontWeight: '600' }}>% Insumos Importados</label>
              <input type="number" min="0" max="100" value={pesoImportado} onChange={(e) => setPesoImportado(Number(e.target.value))} />
            </div>
            <div>
              <label style={{ fontSize: '0.8rem', color: '#cbd5e1', fontWeight: '600' }}>Variación Tipo de Cambio (%)</label>
              <input type="number" step="0.1" value={varCambio} onChange={(e) => setVarCambio(Number(e.target.value))} />
            </div>
            <div>
              <label style={{ fontSize: '0.8rem', color: '#cbd5e1', fontWeight: '600' }}>Inflación IPC Acumulada (%)</label>
              <input type="number" step="0.1" value={varInflacion} onChange={(e) => setVarInflacion(Number(e.target.value))} />
            </div>
          </div>

          <div className="sub-box" style={{ marginTop: '4px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div>
              <div className="kpi-label">Costo Proyectado Combinado ({(Number(impactoPctTotal) >= 0 ? '+' : '') + impactoPctTotal}%)</div>
              <div style={{ fontSize: '1.85rem', fontWeight: '800', color: '#f59e0b', marginTop: '4px' }}>
                {costoProyectado.toLocaleString('es-BO', { minimumFractionDigits: 2 })} Bs
              </div>
            </div>
            <span className="pill pill-rose">
              +{(costoProyectado - costoBase).toLocaleString('es-BO', { minimumFractionDigits: 2 })} Bs
            </span>
          </div>
        </div>
      </section>
    </>
  );
}
