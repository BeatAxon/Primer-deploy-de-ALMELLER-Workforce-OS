const REQUESTS = [
  { id: '#2041', type: 'Vacaciones',  user: 'Ricardo Morales', dates: '05 – 19 may',   days: 15, status: 'pending',  priority: 'normal', submitted: 'hace 2 h' },
  { id: '#2040', type: 'Permiso médico', user: 'Luis Herrera', dates: '23 abr (1 día)', days: 1,  status: 'approved', priority: 'normal', submitted: 'hace 5 h' },
  { id: '#2039', type: 'Home office',  user: 'Mariana López',  dates: '22 – 26 abr',   days: 5,  status: 'pending',  priority: 'high',   submitted: 'hace 1 d' },
  { id: '#2038', type: 'Equipo',       user: 'Carolina Tejeda', dates: 'Monitor adicional', days: null, status: 'pending', priority: 'normal', submitted: 'hace 2 d' },
  { id: '#2037', type: 'Permiso',      user: 'Javier Delgado', dates: '19 abr',        days: 1,  status: 'rejected', priority: 'normal', submitted: 'hace 3 d' },
  { id: '#2036', type: 'Vacaciones',   user: 'Pablo Vera',     dates: '01 – 08 jun',    days: 8, status: 'approved', priority: 'normal', submitted: 'hace 4 d' },
];

const REQ_STATUS = {
  pending: { label: 'Pendiente', variant: 'warning' },
  approved: { label: 'Aprobada', variant: 'success' },
  rejected: { label: 'Rechazada', variant: 'danger' },
};

const RequestsPage = () => {
  const [active, setActive] = React.useState('pending');
  const tabs = [
    { id: 'all', label: 'Todas', count: REQUESTS.length },
    { id: 'pending', label: 'Pendientes', count: REQUESTS.filter(r=>r.status==='pending').length, urgent: true },
    { id: 'approved', label: 'Aprobadas', count: REQUESTS.filter(r=>r.status==='approved').length },
    { id: 'rejected', label: 'Rechazadas', count: REQUESTS.filter(r=>r.status==='rejected').length },
  ];
  const filtered = active === 'all' ? REQUESTS : REQUESTS.filter(r => r.status === active);

  return (
    <div style={{ padding: '24px 32px 64px', display: 'flex', flexDirection: 'column', gap: 20, maxWidth: 1440, margin: '0 auto' }}>

      <div style={{ display: 'flex', borderBottom: '1px solid var(--border-default)', gap: 0 }}>
        {tabs.map(t => (
          <button key={t.id} onClick={() => setActive(t.id)}
            style={{
              padding: '10px 18px', background: 'transparent', border: 0, cursor: 'pointer',
              fontSize: 14, fontWeight: active === t.id ? 600 : 500,
              color: active === t.id ? 'var(--brand-navy-600)' : 'var(--fg-muted)',
              borderBottom: active === t.id ? '2px solid var(--brand-navy-600)' : '2px solid transparent',
              marginBottom: -1, display: 'flex', alignItems: 'center', gap: 8,
            }}>
            {t.label}
            <span style={{
              padding: '1px 7px', borderRadius: 999, fontSize: 11, fontWeight: 700,
              background: t.urgent ? 'var(--danger-50)' : 'var(--neutral-100)',
              color: t.urgent ? 'var(--danger-700)' : 'var(--fg-muted)',
            }}>{t.count}</span>
          </button>
        ))}
        <div style={{ flex: 1 }} />
        <Button variant="primary" size="sm" icon="plus" style={{ alignSelf: 'center' }}>Nuevo requerimiento</Button>
      </div>

      <div className="card" style={{ overflow: 'hidden' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13.5 }}>
          <thead>
            <tr style={{ background: 'var(--neutral-50)' }}>
              {['ID', 'Tipo', 'Solicitante', 'Periodo', 'Días', 'Enviada', 'Estado', 'Acciones'].map((h, i) => (
                <th key={h} style={{ textAlign: i === 4 ? 'right' : 'left', padding: '12px 16px', fontSize: 11, fontWeight: 600, letterSpacing: '0.06em', textTransform: 'uppercase', color: 'var(--fg-muted)' }}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {filtered.map(r => {
              const s = REQ_STATUS[r.status];
              return (
                <tr key={r.id} style={{ borderTop: '1px solid var(--border-subtle)' }}>
                  <td style={{ padding: '12px 16px', fontFamily: 'var(--font-mono)', fontSize: 12, color: 'var(--fg-muted)' }}>
                    {r.priority === 'high' && <span style={{ color: 'var(--danger-500)', marginRight: 6 }}>●</span>}
                    {r.id}
                  </td>
                  <td style={{ padding: '12px 16px', fontWeight: 600, color: 'var(--fg-default)' }}>{r.type}</td>
                  <td style={{ padding: '12px 16px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      <Avatar name={r.user} size={28} />
                      <span>{r.user}</span>
                    </div>
                  </td>
                  <td style={{ padding: '12px 16px', color: 'var(--fg-muted)' }}>{r.dates}</td>
                  <td style={{ padding: '12px 16px', textAlign: 'right', fontVariantNumeric: 'tabular-nums', fontWeight: 500 }}>{r.days ?? '—'}</td>
                  <td style={{ padding: '12px 16px', color: 'var(--fg-muted)', fontSize: 12 }}>{r.submitted}</td>
                  <td style={{ padding: '12px 16px' }}>
                    <Badge variant={s.variant} dot>{s.label}</Badge>
                  </td>
                  <td style={{ padding: '12px 16px' }}>
                    {r.status === 'pending' ? (
                      <div style={{ display: 'flex', gap: 6 }}>
                        <Button variant="primary" size="sm">Aprobar</Button>
                        <Button variant="secondary" size="sm">Ver</Button>
                      </div>
                    ) : (
                      <Button variant="ghost" size="sm" iconRight="arrow-right">Ver</Button>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
};

Object.assign(window, { RequestsPage });
