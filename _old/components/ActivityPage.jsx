const STATIONS = [
  { id: 'EST-003', user: 'Sofía Peña',      role: 'Gerencia',         state: 'active',    minutes: 124, apps: ['ERP', 'Correo', 'Reportes'] },
  { id: 'EST-005', user: 'Pablo Vera',      role: 'Jef. operaciones', state: 'offline',   minutes: 0,   apps: [] },
  { id: 'EST-012', user: 'Luis Herrera',    role: 'Soporte TI',       state: 'idle',      minutes: 18,  apps: ['Slack', 'Jira'] },
  { id: 'EST-014', user: 'Ana García',      role: 'Jefatura RR. HH.', state: 'active',    minutes: 142, apps: ['Workforce OS', 'Correo'] },
  { id: 'EST-018', user: 'Javier Delgado',  role: 'Finanzas',         state: 'meeting',   minutes: 45,  apps: ['Meet', 'Excel'] },
  { id: 'EST-027', user: 'Ricardo Morales', role: 'Operaciones',      state: 'idle',      minutes: 24,  apps: ['Navegador'] },
  { id: 'EST-033', user: 'Mariana López',   role: 'Marketing',        state: 'active',    minutes: 98,  apps: ['Figma', 'Correo'] },
  { id: 'EST-041', user: 'Carolina Tejeda', role: 'Coord. proyectos', state: 'break',     minutes: 12,  apps: [] },
];

const STATE_META = {
  active:  { label: 'Activo',      color: 'var(--success-500)', bg: 'var(--success-50)',  icon: 'circle' },
  idle:    { label: 'Inactivo',    color: 'var(--warning-500)', bg: 'var(--warning-50)',  icon: 'pause-circle' },
  meeting: { label: 'En reunión',  color: 'var(--brand-blue-500)', bg: 'var(--brand-blue-50)', icon: 'video' },
  break:   { label: 'En pausa',    color: 'var(--neutral-400)', bg: 'var(--neutral-100)', icon: 'coffee' },
  offline: { label: 'Desconectado', color: 'var(--neutral-500)', bg: 'var(--neutral-100)', icon: 'power-off' },
};

const ActivityPage = () => {
  const counts = STATIONS.reduce((acc, s) => { acc[s.state] = (acc[s.state] || 0) + 1; return acc; }, {});

  return (
    <div style={{ padding: '24px 32px 64px', display: 'flex', flexDirection: 'column', gap: 20, maxWidth: 1440, margin: '0 auto' }}>

      {/* Privacy banner */}
      <div style={{ background: 'var(--brand-navy-50)', border: '1px solid var(--brand-navy-200)', borderRadius: 10, padding: '12px 16px', display: 'flex', gap: 12, alignItems: 'center' }}>
        <Icon name="shield-check" size={18} color="var(--brand-navy-600)" />
        <div style={{ fontSize: 13, color: 'var(--brand-navy-700)', flex: 1 }}>
          El monitoreo de actividad respeta la privacidad del colaborador. Solo se registra estado, tiempo en puesto y aplicaciones de trabajo — no se capturan contenidos.
        </div>
        <button style={{ background: 'transparent', border: 0, color: 'var(--brand-navy-600)', fontSize: 13, fontWeight: 600, cursor: 'pointer' }}>Ver política</button>
      </div>

      {/* State summary */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: 12 }}>
        {Object.entries(STATE_META).map(([k, m]) => (
          <div key={k} className="card card-p" style={{ display: 'flex', flexDirection: 'column', gap: 8, padding: 16 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <span style={{ width: 8, height: 8, borderRadius: '50%', background: m.color }} />
              <span style={{ fontSize: 12, color: 'var(--fg-muted)', fontWeight: 500 }}>{m.label}</span>
            </div>
            <div style={{ fontFamily: 'var(--font-display)', fontSize: 28, fontWeight: 700, letterSpacing: '-0.02em', color: 'var(--fg-default)', fontVariantNumeric: 'tabular-nums' }}>{counts[k] || 0}</div>
          </div>
        ))}
      </div>

      {/* Station grid */}
      <div>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
          <div style={{ fontSize: 16, fontWeight: 600 }}>Estaciones de trabajo · en vivo</div>
          <div style={{ display: 'inline-flex', padding: 3, background: 'var(--neutral-100)', borderRadius: 8, gap: 2 }}>
            <div style={{ padding: '4px 12px', fontSize: 12, fontWeight: 600, background: '#fff', borderRadius: 6, boxShadow: 'var(--shadow-xs)' }}>Cuadrícula</div>
            <div style={{ padding: '4px 12px', fontSize: 12, color: 'var(--fg-muted)' }}>Lista</div>
            <div style={{ padding: '4px 12px', fontSize: 12, color: 'var(--fg-muted)' }}>Plano</div>
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 12 }}>
          {STATIONS.map(s => {
            const m = STATE_META[s.state];
            return (
              <div key={s.id} className="card card-p" style={{ padding: 16, display: 'flex', flexDirection: 'column', gap: 12 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                  <div>
                    <div style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--fg-muted)', marginBottom: 2 }}>{s.id}</div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, fontWeight: 600, color: m.color.replace('500', '700') }}>
                      <span style={{ width: 6, height: 6, borderRadius: '50%', background: m.color, animation: s.state === 'active' ? 'pulse 2s infinite' : 'none' }} />{m.label}
                    </div>
                  </div>
                  <button style={{ background: 'transparent', border: 0, color: 'var(--fg-muted)', cursor: 'pointer', padding: 2 }}>
                    <Icon name="more-horizontal" size={16} />
                  </button>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <Avatar name={s.user} size={36} online={s.state === 'active'} />
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontSize: 13.5, fontWeight: 600, color: 'var(--fg-default)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{s.user}</div>
                    <div style={{ fontSize: 12, color: 'var(--fg-muted)' }}>{s.role}</div>
                  </div>
                </div>
                <div style={{ display: 'flex', gap: 16, fontSize: 12, color: 'var(--fg-muted)' }}>
                  <div>
                    <div style={{ fontSize: 10, letterSpacing: '0.06em', textTransform: 'uppercase', fontWeight: 600 }}>En puesto</div>
                    <div style={{ fontFamily: 'var(--font-display)', fontSize: 16, fontWeight: 700, color: 'var(--fg-default)', fontVariantNumeric: 'tabular-nums' }}>
                      {Math.floor(s.minutes / 60)}h {(s.minutes % 60).toString().padStart(2, '0')}m
                    </div>
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontSize: 10, letterSpacing: '0.06em', textTransform: 'uppercase', fontWeight: 600, marginBottom: 2 }}>Aplicaciones</div>
                    <div style={{ fontSize: 12, color: 'var(--fg-default)', fontWeight: 500, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                      {s.apps.length ? s.apps.join(' · ') : '—'}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <style>{`@keyframes pulse { 0%,100%{opacity:1} 50%{opacity:0.4} }`}</style>
    </div>
  );
};

Object.assign(window, { ActivityPage });
