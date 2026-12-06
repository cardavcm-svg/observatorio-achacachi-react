import { useState } from 'react';
import {
  Chart as ChartJS, CategoryScale, LinearScale, PointElement,
  LineElement, BarElement, Title, Tooltip, Legend, Filler
} from 'chart.js';
import { Line, Bar } from 'react-chartjs-2';
import data from './data/observatorioData.json';

ChartJS.register(
  CategoryScale, LinearScale, PointElement, LineElement,
  BarElement, Title, Tooltip, Legend, Filler
);

export default function App() {
  const [varActiva, setVarActiva] = useState('tc');
  const [pisoActivo, setPisoActivo] = useState('planicie');
  const [costoBase, setCostoBase] = useState(50000);
  const [varCambio, setVarCambio] = useState(10);

  const histLen = data.historico.fechas.length;
  const ultIdx = histLen - 1;
  const kpis = {
    tc: { label: 'Tipo de Cambio (Cierre)', val: data.historico.tc[ultIdx].toFixed(2), unit: 'Bs/$us' },
    petroleo: { label: 'Petróleo WTI', val: data.historico.petroleo[ultIdx].toFixed(2), unit: 'USD/bbl' },
    ipc: { label: 'Índice Precios (IPC)', val: data.historico.ipc[ultIdx].toFixed(2), unit: 'Base' }
  };

  // Empalme: Últimos 12 meses históricos + 4 meses de pronóstico VAR
  const histFechas = data.historico.fechas.slice(-12);
  const histValores = data.historico[varActiva].slice(-12);
  const pronFechas = data.pronostico_12m.fechas.slice(0, 4);
  const boot = data.bootstrap_var_95[varActiva];

  const labelsVar = histFechas.concat(pronFechas);
  const nulosHist = Array(histFechas.length - 1).fill(null);
  const ultimoDatoHist = histValores[histValores.length - 1];

  const serieHistorica = histValores.concat(Array(pronFechas.length).fill(null));
  const serieP50 = nulosHist.concat(ultimoDatoHist, boot.p50.slice(0, 4));
  const serieP95 = nulosHist.concat(ultimoDatoHist, boot.p95.slice(0, 4));
  const serieP05 = nulosHist.concat(ultimoDatoHist, boot.p05.slice(0, 4));

  const etiquetasVar = { tc: 'Tipo de Cambio (Bs/$us)', petroleo: 'Petróleo WTI (USD)', ipc: 'Inflación (IPC)' };

  const chartVarData = {
    labels: labelsVar,
    datasets: [
      {
        label: 'Histórico Real (12m)',
        data: serieHistorica,
        borderColor: '#38bdf8',
        backgroundColor: '#38bdf8',
        borderWidth: 2.5,
        pointRadius: 3,
        tension: 0.25
      },
      {
        label: 'Límite Superior (P95)',
        data: serieP95,
        borderColor: 'rgba(245, 158, 11, 0.45)',
        backgroundColor: 'rgba(245, 158, 11, 0.14)',
        borderDash: Array.of(5, 5),
        pointRadius: 2,
        fill: '+2',
        tension: 0.25
      },
      {
        label: 'Proyección VAR Mediana (4m)',
        data: serieP50,
        borderColor: '#f59e0b',
        backgroundColor: '#f59e0b',
        borderWidth: 3,
        pointRadius: 4,
        tension: 0.25
      },
      {
        label: 'Límite Inferior (P05)',
        data: serieP05,
        borderColor: 'rgba(245, 158, 11, 0.45)',
        borderDash: Array.of(5, 5),
        pointRadius: 2,
        fill: false,
        tension: 0.25
      }
    ]
  };

  // Función Impulso-Respuesta (IRF)
  const chartIrfData = {
    labels: data.impulso_respuesta_ipc.meses.map((m) => `Mes ${m}`),
    datasets: [
      { label: 'Shock Tipo de Cambio → IPC', data: data.impulso_respuesta_ipc.shock_tc, backgroundColor: '#38bdf8', borderRadius: 4 },
      { label: 'Shock Petróleo WTI → IPC', data: data.impulso_respuesta_ipc.shock_petroleo, backgroundColor: '#10b981', borderRadius: 4 }
    ]
  };

  // Todas las variables climáticas disponibles por piso (SARIMAX 3 meses)
  const infoPiso = data.pisos_ecologicos[pisoActivo];
  const sarimax = infoPiso.sarimax_trimestral;

  const chartClimaData = {
    labels: sarimax.meses,
    datasets: [
      {
        type: 'bar',
        label: 'Precipitación Proyectada (mm)',
        data: sarimax.precipitacion_mm,
        backgroundColor: 'rgba(14, 165, 233, 0.35)',
        borderColor: '#0ea5e9',
        borderWidth: 1.5,
        borderRadius: 6,
        yAxisID: 'y1'
      },
      {
        type: 'line',
        label: 'Temp. Máxima (°C)',
        data: sarimax.temp_high,
        borderColor: '#f43f5e',
        backgroundColor: '#f43f5e',
        borderDash: Array.of(4, 4),
        borderWidth: 2,
        pointRadius: 4,
        yAxisID: 'y'
      },
      {
        type: 'line',
        label: 'Temp. Media (°C)',
        data: sarimax.temp_media,
        borderColor: '#f59e0b',
        backgroundColor: '#f59e0b',
        borderWidth: 3,
        pointRadius: 5,
        yAxisID: 'y'
      },
      {
        type: 'line',
        label: 'Temp. Mínima (°C)',
        data: sarimax.temp_low,
        borderColor: '#34d399',
        backgroundColor: '#34d399',
        borderDash: Array.of(4, 4),
        borderWidth: 2,
        pointRadius: 4,
        yAxisID: 'y'
      }
    ]
  };

  const baseOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: { legend: { labels: { color: '#cbd5e1', font: { size: 11 } } } },
    scales: {
      x: { ticks: { color: '#94a3b8' }, grid: { color: '#1e293b' } },
      y: { ticks: { color: '#94a3b8' }, grid: { color: '#1e293b' } }
    }
  };

  const climaOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: { legend: { labels: { color: '#cbd5e1', font: { size: 11 } } } },
    scales: {
      x: { ticks: { color: '#94a3b8' }, grid: { color: '#1e293b' } },
      y: { type: 'linear', position: 'left', title: { display: true, text: 'Temperatura (°C)', color: '#f59e0b' }, ticks: { color: '#f59e0b' }, grid: { color: '#1e293b' } },
      y1: { type: 'linear', position: 'right', title: { display: true, text: 'Precipitación (mm)', color: '#38bdf8' }, ticks: { color: '#38bdf8' }, grid: { drawOnChartArea: false } }
    }
  };

  const costoProyectado = costoBase * (1 + varCambio / 100);
  const val = data.validaciones;
  return (
    <div className="container">
      <header className="topbar">
        <div>
          <span className="pill pill-blue" style={{ marginBottom: '8px' }}>
            OBSERVATORIO AGROINDUSTRIAL • ALTIPLANO NORTE (ACHACACHI)
          </span>
          <h1>Sistema de Inteligencia Econométrica y Monitoreo Satelital</h1>
          <p>
            Modelación VAR({data.rezago_var}) + Remuestreo Bootstrap &amp; Teledetección MERRA-2 / ECOSTRESS / SARIMAX • Corte: {data.ultima_actualizacion}
          </p>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '8px' }}>
          <span className="pill pill-green">
            ● Sistema VAR({data.rezago_var}) Estable (Raíz: {val.estabilidad.raiz_inversa_max})
          </span>
          <span className="pill pill-amber">Horizonte Corto Plazo: VAR 4m • Clima 3m</span>
        </div>
      </header>

      {/* KPIs Macroeconómicos */}
      <section className="grid-4">
        {Object.entries(kpis).map(([key, item]) => (
          <div className="card" key={key}>
            <div className="kpi-label">{item.label}</div>
            <div className="kpi-val">{item.val} <span className="kpi-unit">{item.unit}</span></div>
          </div>
        ))}
        <div className="card">
          <div className="kpi-label">Piso Activo • Temp. Superficial</div>
          <div className="kpi-val" style={{ color: '#f59e0b' }}>
            {infoPiso.lst_prom} <span className="kpi-unit">°C (ET: {infoPiso.et_prom} mm/d)</span>
          </div>
        </div>
      </section>

      {/* Bloque Macroeconómico: Histórico Empalmado + VAR 4 Meses e IRF */}
      <section className="grid-2">
        <div className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '8px' }}>
            <div>
              <h2 className="section-title">Trayectoria Histórica (12m) y Proyección VAR({data.rezago_var}) (4m)</h2>
              <p className="section-sub">Empalme de cierre observado con bandas de confianza Bootstrap al 95%</p>
            </div>
          </div>
          <div className="tabs">
            {Object.entries(etiquetasVar).map(([key, nombre]) => (
              <button key={key} className={`tab-btn ${varActiva === key ? 'active-amber' : ''}`} onClick={() => setVarActiva(key)}>
                {nombre}
              </button>
            ))}
          </div>
          <div className="chart-wrap"><Line data={chartVarData} options={baseOptions} /></div>
        </div>

        <div className="card">
          <h2 className="section-title">Función Impulso-Respuesta (IRF) sobre Inflación (IPC)</h2>
          <p className="section-sub">Transmisión dinámica mensual ante choques en Tipo de Cambio y Petróleo WTI</p>
          <div className="chart-wrap" style={{ marginTop: '48px' }}><Bar data={chartIrfData} options={baseOptions} /></div>
        </div>
      </section>

      {/* Bloque Climático y Satelital Completo (Todas las variables disponibles) */}
      <section className="card" style={{ marginBottom: '24px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '12px', marginBottom: '18px' }}>
          <div>
            <h2 className="section-title">Monitor Zonal Biofísico y Pronóstico Climático SARIMAX (3 Meses)</h2>
            <p className="section-sub" style={{ marginBottom: 0 }}>
              Variables satelitales ECOSTRESS / MERRA-2 y proyección trimestral (Dic 2026 – Feb 2027) por piso altitudinal
            </p>
          </div>
          <div className="tabs" style={{ marginBottom: 0 }}>
            {Object.keys(data.pisos_ecologicos).map((key) => (
              <button key={key} className={`tab-btn ${pisoActivo === key ? 'active' : ''}`} onClick={() => setPisoActivo(key)} style={{ textTransform: 'capitalize' }}>
                Piso: {key}
              </button>
            ))}
          </div>
        </div>

        <div className="grid-4" style={{ marginBottom: '18px' }}>
          <div className="sub-card">
            <div className="kpi-label">Piso Altitudinal</div>
            <div style={{ fontWeight: '700', color: '#f8fafc', marginTop: '4px' }}>{infoPiso.nombre}</div>
            <div style={{ fontSize: '0.8rem', color: '#94a3b8' }}>{infoPiso.vocacion}</div>
          </div>
          <div className="sub-card">
            <div className="kpi-label">LST Superficial (ECOSTRESS)</div>
            <div style={{ fontSize: '1.35rem', fontWeight: '800', color: '#f59e0b', marginTop: '2px' }}>{infoPiso.lst_prom} °C</div>
            <div style={{ fontSize: '0.8rem', color: '#94a3b8' }}>Helada: {infoPiso.riesgo_helada}</div>
          </div>
          <div className="sub-card">
            <div className="kpi-label">Evapotranspiración (ET)</div>
            <div style={{ fontSize: '1.35rem', fontWeight: '800', color: '#38bdf8', marginTop: '2px' }}>{infoPiso.et_prom} mm/día</div>
            <div style={{ fontSize: '0.8rem', color: '#94a3b8' }}>Demanda hídrica superficial</div>
          </div>
          <div className="sub-card">
            <div className="kpi-label">Precipitación Acum. Trimestre</div>
            <div style={{ fontSize: '1.35rem', fontWeight: '800', color: '#34d399', marginTop: '2px' }}>
              {sarimax.precipitacion_mm.reduce((a, b) => a + b, 0).toFixed(1)} mm
            </div>
            <div style={{ fontSize: '0.8rem', color: '#94a3b8' }}>Suma Dic 2026 – Feb 2027</div>
          </div>
        </div>

        <div className="grid-2" style={{ marginBottom: 0 }}>
          <div>
            <h3 style={{ fontSize: '0.95rem', fontWeight: '700', marginBottom: '8px', color: '#e2e8f0' }}>
              Variables Climáticas SARIMAX: Temp. (Mín / Media / Máx) y Lluvia
            </h3>
            <div className="chart-wrap" style={{ height: '260px' }}><Bar data={chartClimaData} options={climaOptions} /></div>
          </div>
          <div>
            <h3 style={{ fontSize: '0.95rem', fontWeight: '700', marginBottom: '8px', color: '#e2e8f0' }}>
              Detalle Mensual SARIMAX y Aptitud de Cultivos
            </h3>
            <table style={{ marginBottom: '14px' }}>
              <thead>
                <tr><th>Mes</th><th>T. Mín</th><th>T. Media</th><th>T. Máx</th><th>Lluvia (mm)</th></tr>
              </thead>
              <tbody>
                {sarimax.meses.map((mes, idx) => (
                  <tr key={mes}>
                    <td style={{ fontWeight: '600' }}>{mes}</td>
                    <td className="mono" style={{ color: '#34d399' }}>{sarimax.temp_low[idx]} °C</td>
                    <td className="mono" style={{ color: '#f59e0b', fontWeight: '700' }}>{sarimax.temp_media[idx]} °C</td>
                    <td className="mono" style={{ color: '#f43f5e' }}>{sarimax.temp_high[idx]} °C</td>
                    <td className="mono" style={{ color: '#38bdf8' }}>{sarimax.precipitacion_mm[idx]} mm</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <table>
              <thead>
                <tr><th>Cultivo</th><th>Aptitud</th><th>Manejo Recomendado</th></tr>
              </thead>
              <tbody>
                {infoPiso.aptitud_cultivos.map((c) => (
                  <tr key={c.cultivo}>
                    <td style={{ fontWeight: '600' }}>{c.cultivo}</td>
                    <td><span className="pill pill-green">{c.aptitud}%</span></td>
                    <td style={{ color: '#cbd5e1', fontSize: '0.8rem' }}>{c.recomendacion}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>
      {/* Auditoría Satelital: Método Delta (ECOSTRESS) y SARIMA (MERRA-2) */}
      <section className="grid-2">
        <div className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
            <div>
              <h2 className="section-title">Validación Estadística Método Delta (ECOSTRESS)</h2>
              <p className="section-sub" style={{ marginBottom: 0 }}>Calibración espacial térmica frente a Planicie (Test de Wilcoxon)</p>
            </div>
            <span className="pill pill-green">p &lt; 0.001</span>
          </div>
          <table>
            <thead>
              <tr><th>Variable</th><th>Piso</th><th>Delta Train</th><th>p-valor</th><th>Mejora RMSE</th></tr>
            </thead>
            <tbody>
              <tr><td style={{ fontWeight: '600' }}>LST Diurno (°C)</td><td>Rivera</td><td className="mono">+1.46 °C</td><td className="mono">0.0002</td><td><span className="pill pill-green">+2.3%</span></td></tr>
              <tr><td style={{ fontWeight: '600' }}>LST Nocturno (°C)</td><td>Rivera</td><td className="mono">-0.91 °C</td><td className="mono">0.0000</td><td><span className="pill pill-green">+2.9%</span></td></tr>
              <tr><td style={{ fontWeight: '600' }}>LST Diurno (°C)</td><td>Puna</td><td className="mono">+2.82 °C</td><td className="mono">0.0000</td><td><span className="pill pill-green">+9.5%</span></td></tr>
              <tr><td style={{ fontWeight: '600' }}>LST Nocturno (°C)</td><td>Puna</td><td className="mono">-1.52 °C</td><td className="mono">0.0000</td><td><span className="pill pill-green">+3.1%</span></td></tr>
            </tbody>
          </table>
        </div>

        <div className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
            <div>
              <h2 className="section-title">Modelos Óptimos SARIMA (Series MERRA-2)</h2>
              <p className="section-sub" style={{ marginBottom: 0 }}>Selección por mínimo AIC y error de validación (RMSE / MAE)</p>
            </div>
            <span className="pill pill-blue">S = 12 meses</span>
          </div>
          <table>
            <thead>
              <tr><th>Variable</th><th>Orden (p,d,q)(P,D,Q,s)</th><th>AIC</th><th>RMSE</th><th>MAE</th></tr>
            </thead>
            <tbody>
              <tr><td style={{ fontWeight: '600' }}>PREC (mm/día)</td><td className="mono">(1,0,1)(1,1,1,12)</td><td className="mono">1328.2</td><td className="mono">1.3824</td><td className="mono">0.9463</td></tr>
              <tr><td style={{ fontWeight: '600' }}>QINFIL (mm/día)</td><td className="mono">(1,0,1)(1,1,1,12)</td><td className="mono">959.2</td><td className="mono">0.9131</td><td className="mono">0.6338</td></tr>
              <tr><td style={{ fontWeight: '600' }}>GWETTOP</td><td className="mono">(1,1,0)(0,1,1,12)</td><td className="mono">-2147.4</td><td className="mono">0.0773</td><td className="mono">0.0559</td></tr>
              <tr><td style={{ fontWeight: '600' }}>GWETROOT</td><td className="mono">(1,1,0)(1,1,1,12)</td><td className="mono">-2214.8</td><td className="mono">0.0770</td><td className="mono">0.0555</td></tr>
              <tr><td style={{ fontWeight: '600' }}>TSOIL1 (°C)</td><td className="mono">(1,1,1)(0,1,1,12)</td><td className="mono">884.6</td><td className="mono">0.7217</td><td className="mono">0.6277</td></tr>
              <tr><td style={{ fontWeight: '600' }}>EVPTRNS</td><td className="mono">(1,0,1)(1,1,1,12)</td><td className="mono">549.3</td><td className="mono">0.4285</td><td className="mono">0.3423</td></tr>
            </tbody>
          </table>
        </div>
      </section>

      {/* Validación Econométrica VAR y Simulador de Costos */}
      <section className="grid-2">
        <div className="card">
          <h2 className="section-title">Auditoría Econométrica del Sistema VAR({data.rezago_var})</h2>
          <p className="section-sub">Pruebas de raíz unitaria (ADF), estabilidad, autocorrelación y causalidad</p>
          <table>
            <thead>
              <tr><th>Prueba / Variable</th><th>Estadístico</th><th>P-Valor</th><th>Diagnóstico</th></tr>
            </thead>
            <tbody>
              <tr><td>ADF: Tipo de Cambio</td><td className="mono">{val.adf.tc.estadistico}</td><td className="mono">{val.adf.tc.p_valor}</td><td><span className="pill pill-green">Estacionaria</span></td></tr>
              <tr><td>ADF: Petróleo WTI</td><td className="mono">{val.adf['precio del petroleo'].estadistico}</td><td className="mono">{val.adf['precio del petroleo'].p_valor}</td><td><span className="pill pill-green">Estacionaria</span></td></tr>
              <tr><td>ADF: Inflación (IPC)</td><td className="mono">{val.adf.IPC.estadistico}</td><td className="mono">{val.adf.IPC.p_valor}</td><td><span className="pill pill-green">Estacionaria</span></td></tr>
              <tr><td>Estabilidad VAR({data.rezago_var})</td><td className="mono">Raíz: {val.estabilidad.raiz_inversa_max}</td><td className="mono">&lt; 1.000</td><td><span className="pill pill-green">Estable</span></td></tr>
              <tr><td>Granger (TC → IPC, lag 1)</td><td className="mono">F-Test</td><td className="mono">{val.granger_pvalores.tc_a_ipc_lag1}</td><td><span className="pill pill-blue">No signif. (lag 1)</span></td></tr>
              <tr><td>Portmanteau (Residuos)</td><td className="mono">Q-Stat</td><td className="mono">{val.portmanteau_pvalor}</td><td><span className="pill pill-amber">Autocorrelación</span></td></tr>
            </tbody>
          </table>
        </div>

        <div className="card">
          <h2 className="section-title">Simulador de Impacto en Costos Operativos</h2>
          <p className="section-sub">Sensibilidad financiera ante variaciones cambiarias en acopio y logística</p>
          <label style={{ fontSize: '0.84rem', color: '#cbd5e1', fontWeight: '600' }}>Costo Base Operativo (Bs)</label>
          <input type="number" value={costoBase} onChange={(e) => setCostoBase(Number(e.target.value))} />

          <label style={{ fontSize: '0.84rem', color: '#cbd5e1', fontWeight: '600' }}>Variación Tipo de Cambio (%)</label>
          <input type="number" value={varCambio} onChange={(e) => setVarCambio(Number(e.target.value))} />

          <div className="sub-card" style={{ marginTop: '8px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div>
              <div className="kpi-label">Costo Proyectado Estimado</div>
              <div style={{ fontSize: '1.85rem', fontWeight: '800', color: '#f59e0b', marginTop: '4px' }}>
                {costoProyectado.toLocaleString('es-BO', { minimumFractionDigits: 2 })} Bs
              </div>
            </div>
            <span className="pill pill-amber">
              Δ {(costoProyectado - costoBase).toLocaleString('es-BO', { minimumFractionDigits: 2 })} Bs
            </span>
          </div>
        </div>
      </section>
    </div>
  );
}
