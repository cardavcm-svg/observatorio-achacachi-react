import { useState } from 'react';
import {
  Chart as ChartJS, CategoryScale, LinearScale, PointElement,
  LineElement, BarElement, Title, Tooltip, Legend, Filler
} from 'chart.js';
import data from './data/observatorioData.json';
import SateliteModule from './components/SateliteModule';
import VarModule from './components/VarModule';

ChartJS.register(
  CategoryScale, LinearScale, PointElement, LineElement,
  BarElement, Title, Tooltip, Legend, Filler
);

const chartOptions = {
  responsive: true,
  maintainAspectRatio: false,
  plugins: { legend: { labels: { color: '#cbd5e1', font: { size: 12 } } } },
  scales: {
    x: { ticks: { color: '#94a3b8' }, grid: { color: 'rgba(51, 65, 85, 0.25)' } },
    y: { ticks: { color: '#94a3b8' }, grid: { color: 'rgba(51, 65, 85, 0.25)' } }
  }
};

export default function App() {
  const [moduloActivo, setModuloActivo] = useState('satelites');

  return (
    <div className="container">
      <header className="hero-header">
        <div>
          <span className="pill pill-blue" style={{ marginBottom: '10px' }}>
            OBSERVATORIO AGROINDUSTRIAL • ALTIPLANO NORTE (ACHACACHI)
          </span>
          <h1>Plataforma de Teledetección Satelital y Econometría VAR({data.rezago_var})</h1>
          <p style={{ color: '#cbd5e1', fontSize: '0.9rem', marginTop: '4px' }}>
            Monitoreo Biofísico (MERRA-2 / ECOSTRESS / SARIMAX) &amp; Transmisión Macro-Financiera • Corte: {data.ultima_actualizacion}
          </p>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '8px' }}>
          <span className="pill pill-green">● Sistema VAR({data.rezago_var}) Estable (Raíz: {data.validaciones.estabilidad.raiz_inversa_max})</span>
          <span className="pill pill-amber">Arquitectura Modular • Datos Reales</span>
        </div>
      </header>

      <nav className="module-nav">
        <button
          className={`nav-tab ${moduloActivo === 'satelites' ? 'active-sat' : ''}`}
          onClick={() => setModuloActivo('satelites')}
        >
          Módulo 1: Teledetección Satelital &amp; Clima (SARIMAX)
        </button>
        <button
          className={`nav-tab ${moduloActivo === 'var' ? 'active-var' : ''}`}
          onClick={() => setModuloActivo('var')}
        >
          Módulo 2: Modelos Econométricos VAR({data.rezago_var}) &amp; Costos
        </button>
      </nav>

      {moduloActivo === 'satelites' ? (
        <SateliteModule data={data} chartOptions={chartOptions} />
      ) : (
        <VarModule data={data} chartOptions={chartOptions} />
      )}
    </div>
  );
}
