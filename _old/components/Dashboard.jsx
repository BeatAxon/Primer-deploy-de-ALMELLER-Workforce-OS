const Dashboard = () => {
  const trend = [62, 68, 74, 71, 79, 84, 88, 92, 86, 90, 96, 93, 97, 96.8];
  const maxT = 100;
  const productivity = [
    { day: 'Lun', value: 82 },
    { day: 'Mar', value: 88 },
    { day: 'Mié', value: 76 },
    { day: 'Jue', value: 92 },
    { day: 'Vie', value: 85 },
    { day: 'Sáb', value: 64 },
    { day: 'Dom', value: 28 },
  ];
  const alerts = [
    { name: 'Ricardo Morales', station: 'EST-027', issue: 'Inactivo 24 min', level: 'warning' },
    { name: 'Carolina Tejeda', station: 'EST-041', issue: 'Solicitud atrasada', level: 'danger' },
    { name: 'Luis Herrera', station: 'EST-012', issue: 'Fuera de puesto', level: 'warning' },
  ];

  return (
    <div style={{ padding: '24px 32px 64px', display: 'flex', flexDirection: 'column', gap: 24, maxWidth: 1440, margin: '0 auto' }}>

      {/* Hero greeting */}
      <div style={{
        background: 'linear-gradient(180deg, #122146 0%, #0B1634 100%)',
        borderRadius: 16, padding: '28px 32px', color: '#fff',
        display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 24,
        boxShadow: '0 12px 24px -6px rgba(11, 22, 52, 0.20)',
      }}>
        <div>
          <div className="eyebrow" style={{ color: 'var(--brand-navy-300)', marginBottom: 8 }}>Miércoles, 22 abr 2026</div>
          <div style={{ fontFamily: 'var(--font-display)', fontSize: 26, fontWeight: 700, letterSpacing: '-0.01em', marginBottom: 6, lineHeight: 1.2 }}>
            Buen día, Ana. Tu equipo está al <span style={{ color: 'var(--brand-gold-500)' }}>96,8%</span> de cumplimiento esta semana.
          </div>
          <div style={{ fontSize: 14, color: 'var(--brand-navy-200)' }}>
            17 requerimientos abiertos · 3 atrasados · 4 mensajes sin leer
          </div>
        </div>
        <div style={{ display: 'flex', gap: 10, flexShrink: 0 }}>
          <Button variant="gold" size="md" icon="zap">Revisar pendientes</Button>
          <Button variant="ghost" size="md" icon="calendar" style={{ color: '#fff' }}>Ver calendario</Button>
        </div>
      </div>

      {/* KPIs */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 16 }}>
        <KpiCard eyebrow="Horas productivas" value="1.248,5" delta="+12,4%" deltaType="up" caption="vs sem. pasada" icon="clock" />
        <KpiCard eyebrow="Empleados activos" value="248" delta="+4" deltaType="up" caption="de 264" icon="users" />
        <KpiCard eyebrow="Asistencia" value="96,8" suffix="%" delta="+0,4 pp" deltaType="up" caption="objetivo 95%" icon="check-circle-2" />
        <KpiCard eyebrow="Requerimientos" value="17" delta="3 atrasados" deltaType="warn" caption="abiertos" icon="file-text" />
      </div>

      {/* Main grid */}
      <div style={{ display: 'grid', gridTemplateColumns: '1.6fr 1fr', gap: 16 }}>

        {/* Productivity chart card */}
        <div className="card card-p">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
            <div>
              <div style={{ fontSize: 16, fontWeight: 600, color: 'var(--fg-default)' }}>Productividad del equipo</div>
              <div style={{ fontSize: 13, color: 'var(--fg-muted)', marginTop: 2 }}>Últimos 14 días · promedio 85%</div>
            </div>
            <div style={{ display: 'inline-flex', padding: 3, background: 'var(--neutral-100)', borderRadius: 8, gap: 2 }}>
              {['7d', '14d', '30d'].map((k, i) => (
                <div key={k} style={{
                  padding: '4px 12px', fontSize: 12, fontWeight: 600, borderRadius: 6,
                  background: i === 1 ? '#fff' : 'transparent',
                  color: i === 1 ? 'var(--fg-default)' : 'var(--fg-muted)',
                  boxShadow: i === 1 ? 'var(--shadow-xs)' : 'none', cursor: 'pointer',
                }}>{k}</div>
              ))}
            </div>
          </div>
          {/* Chart */}
          <div style={{ height: 200, position: 'relative', marginBottom: 12 }}>
            <svg viewBox="0 0 700 200" preserveAspectRatio="none" style={{ width: '100%', height: '100%', overflow: 'visible' }}>
              <defs>
                <linearGradient id="gradArea" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#2E86FF" stopOpacity="0.16" />
                  <stop offset="100%" stopColor="#2E86FF" stopOpacity="0" />
                </linearGradient>
              </defs>
              {/* grid lines */}
              {[0, 25, 50, 75, 100].map(y => (
                <line key={y} x1="0" x2="700" y1={200 - (y/maxT)*180 - 10} y2={200 - (y/maxT)*180 - 10} stroke="#EEF1F5" strokeWidth="1" />
              ))}
              {(() => {
                const pts = trend.map((v, i) => [ (i/(trend.length-1))*700, 200 - (v/maxT)*180 - 10 ]);
                const d = pts.map(([x,y], i) => `${i===0?'M':'L'}${x},${y}`).join(' ');
                const area = `M0,190 ${pts.map(([x,y])=>`L${x},${y}`).join(' ')} L700,190 Z`;
                return (
                  <>
                    <path d={area} fill="url(#gradArea)" />
                    <path d={d} fill="none" stroke="#2E86FF" strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" />
                    {pts.map(([x,y],i) => (
                      <circle key={i} cx={x} cy={y} r={i === pts.length-1 ? 5 : 0} fill="#2E86FF" stroke="#fff" strokeWidth="2" />
                    ))}
                  </>
                );
              })()}
            </svg>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, color: 'var(--fg-subtle)', fontVariantNumeric: 'tabular-nums' }}>
            {['9 abr','10','11','12','13','14','15','16','17','18','19','20','21','22 abr'].map(d=><span key={d}>{d}</span>)}
          </div>
        </div>

        {/* Today's attendance */}
        <div className="card card-p">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
            <div style={{ fontSize: 16, fontWeight: 600 }}>Asistencia hoy</div>
            <span style={{ fontSize: 12, color: 'var(--fg-muted)' }}>actualiza cada 5 min</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 20, marginBottom: 20 }}>
            <svg width="104" height="104" viewBox="0 0 36 36" style={{ flexShrink: 0 }}>
              <circle cx="18" cy="18" r="15.9" fill="none" stroke="#EEF1F5" strokeWidth="3.2" />
              <circle cx="18" cy="18" r="15.9" fill="none" stroke="#28386E" strokeWidth="3.2" strokeDasharray="94 100" strokeDashoffset="25" transform="rotate(-90 18 18)" strokeLinecap="round" />
            </svg>
            <div>
              <div style={{ fontFamily: 'var(--font-display)', fontSize: 36, fontWeight: 700, lineHeight: 1, letterSpacing: '-0.02em', fontVariantNumeric: 'tabular-nums' }}>94%</div>
              <div style={{ fontSize: 13, color: 'var(--fg-muted)', marginTop: 4 }}>233 de 248 presentes</div>
            </div>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {[
              { label: 'A tiempo', value: 218, pct: 92, color: 'var(--success-500)' },
              { label: 'Con retraso', value: 15, pct: 6, color: 'var(--warning-500)' },
              { label: 'Ausentes', value: 15, pct: 6, color: 'var(--danger-500)' },
            ].map(r => (
              <div key={r.label}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12.5, marginBottom: 4 }}>
                  <span style={{ color: 'var(--fg-muted)', display: 'flex', alignItems: 'center', gap: 6 }}>
                    <span style={{ width: 6, height: 6, borderRadius: '50%', background: r.color }} />{r.label}
                  </span>
                  <span style={{ fontWeight: 600, fontVariantNumeric: 'tabular-nums' }}>{r.value}</span>
                </div>
                <div style={{ height: 4, background: 'var(--neutral-100)', borderRadius: 999, overflow: 'hidden' }}>
                  <div style={{ width: `${r.pct}%`, height: '100%', background: r.color }} />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Productivity by day + Alerts */}
      <div style={{ display: 'grid', gridTemplateColumns: '1.6fr 1fr', gap: 16 }}>
        {/* Bars */}
        <div className="card card-p">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
            <div>
              <div style={{ fontSize: 16, fontWeight: 600 }}>Actividad por día</div>
              <div style={{ fontSize: 13, color: 'var(--fg-muted)', marginTop: 2 }}>Horas efectivas / horas totales</div>
            </div>
            <Button variant="ghost" size="sm" iconRight="arrow-right">Ver detalle</Button>
          </div>
          <div style={{ display: 'flex', alignItems: 'flex-end', gap: 16, height: 160, paddingBottom: 24, borderBottom: '1px solid var(--border-subtle)' }}>
            {productivity.map(d => (
              <div key={d.day} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8, position: 'relative', height: '100%' }}>
                <div style={{ flex: 1, width: '100%', display: 'flex', alignItems: 'flex-end', justifyContent: 'center' }}>
                  <div style={{
                    width: '100%', maxWidth: 48,
                    height: `${d.value}%`, background: d.value > 70 ? 'var(--brand-navy-600)' : 'var(--brand-navy-300)',
                    borderRadius: '6px 6px 0 0', position: 'relative',
                  }}>
                    <div style={{ position: 'absolute', top: -22, left: '50%', transform: 'translateX(-50%)', fontSize: 11, fontWeight: 600, color: 'var(--fg-default)', fontVariantNumeric: 'tabular-nums' }}>{d.value}%</div>
                  </div>
                </div>
                <div style={{ fontSize: 12, color: 'var(--fg-muted)', fontWeight: 500 }}>{d.day}</div>
              </div>
            ))}
          </div>
        </div>

        {/* Alerts */}
        <div className="card card-p">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
            <div style={{ fontSize: 16, fontWeight: 600 }}>Alertas de actividad</div>
            <Badge variant="danger" dot>3 nuevas</Badge>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {alerts.map((a, i) => (
              <div key={i} style={{
                display: 'flex', gap: 12, padding: '10px 12px', borderRadius: 8,
                background: a.level === 'danger' ? 'var(--danger-50)' : 'var(--warning-50)',
                border: `1px solid ${a.level === 'danger' ? 'var(--danger-100)' : 'var(--warning-100)'}`,
              }}>
                <Icon name="alert-triangle" size={18} color={a.level === 'danger' ? 'var(--danger-500)' : 'var(--warning-700)'} />
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--fg-default)' }}>{a.name}</div>
                  <div style={{ fontSize: 12, color: 'var(--fg-muted)', marginTop: 1 }}>{a.station} · {a.issue}</div>
                </div>
                <button style={{ background: 'transparent', border: 0, color: 'var(--fg-muted)', cursor: 'pointer', padding: 2 }}>
                  <Icon name="arrow-right" size={14} />
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

Object.assign(window, { Dashboard });
