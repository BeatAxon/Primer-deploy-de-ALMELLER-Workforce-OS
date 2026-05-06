const EMPLOYEES = [
  { id: 1, name: 'Ana García', role: 'Jefatura RR. HH.', area: 'Recursos Humanos', station: 'EST-014', hours: 42.5, status: 'active' },
  { id: 2, name: 'Ricardo Morales', role: 'Analista ops.', area: 'Operaciones', station: 'EST-027', hours: 38.0, status: 'pending' },
  { id: 3, name: 'Sofía Peña', role: 'Gerencia general', area: 'Gerencia', station: 'EST-003', hours: 45.2, status: 'active' },
  { id: 4, name: 'Luis Herrera', role: 'Soporte TI', area: 'Tecnología', station: 'EST-012', hours: 40.1, status: 'active' },
  { id: 5, name: 'Carolina Tejeda', role: 'Coord. proyectos', area: 'Operaciones', station: 'EST-041', hours: 36.8, status: 'late' },
  { id: 6, name: 'Javier Delgado', role: 'Analista financiero', area: 'Finanzas', station: 'EST-018', hours: 41.0, status: 'active' },
  { id: 7, name: 'Mariana López', role: 'Diseñadora', area: 'Marketing', station: 'EST-033', hours: 39.6, status: 'active' },
  { id: 8, name: 'Pablo Vera', role: 'Jefatura operaciones', area: 'Operaciones', station: 'EST-005', hours: 44.0, status: 'offline' },
];

const STATUS = {
  active:  { variant: 'success', dot: true, label: 'Activo' },
  pending: { variant: 'warning', dot: true, label: 'Pendiente' },
  late:    { variant: 'danger',  dot: true, label: 'Atrasado' },
  offline: { variant: 'neutral', dot: true, label: 'Desconectado' },
};

const EmployeesPage = () => {
  const [selected, setSelected] = React.useState(new Set());
  const toggle = id => {
    const n = new Set(selected);
    n.has(id) ? n.delete(id) : n.add(id);
    setSelected(n);
  };
  const allSelected = selected.size === EMPLOYEES.length;

  return (
    <div style={{ padding: '24px 32px 64px', display: 'flex', flexDirection: 'column', gap: 20, maxWidth: 1440, margin: '0 auto' }}>
      {/* Toolbar */}
      <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
        <div style={{ position: 'relative', flex: '1 1 280px', maxWidth: 360 }}>
          <input
            placeholder="Buscar empleado..."
            style={{ width: '100%', padding: '9px 12px 9px 34px', fontSize: 13.5, background: '#fff', border: '1px solid var(--border-default)', borderRadius: 8, outline: 0 }}
          />
          <Icon name="search" size={15} color="var(--fg-subtle)" style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)' }} />
        </div>
        <Button variant="secondary" size="md" icon="filter">Filtros · 2</Button>
        <Button variant="secondary" size="md" icon="calendar">Todo el mes</Button>
        <div style={{ flex: 1 }} />
        <Button variant="secondary" size="md" icon="download">Exportar</Button>
        <Button variant="primary" size="md" icon="user-plus">Crear empleado</Button>
      </div>

      {/* Active filters */}
      <div style={{ display: 'flex', gap: 8, alignItems: 'center', fontSize: 13, color: 'var(--fg-muted)' }}>
        <span>Filtrando:</span>
        <Badge variant="info">Área: Operaciones ×</Badge>
        <Badge variant="info">Estado: Activo ×</Badge>
        <button style={{ background: 'none', border: 0, color: 'var(--brand-blue-600)', fontWeight: 500, cursor: 'pointer', fontSize: 13 }}>Limpiar</button>
      </div>

      {/* Selection bar */}
      {selected.size > 0 && (
        <div style={{ background: 'var(--brand-navy-50)', border: '1px solid var(--brand-navy-200)', borderRadius: 10, padding: '10px 16px', display: 'flex', gap: 10, alignItems: 'center' }}>
          <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--brand-navy-700)' }}>{selected.size} seleccionados</span>
          <div style={{ flex: 1 }} />
          <Button variant="secondary" size="sm" icon="mail">Enviar mensaje</Button>
          <Button variant="secondary" size="sm" icon="calendar-clock">Asignar turno</Button>
          <Button variant="ghost" size="sm" icon="x" onClick={() => setSelected(new Set())}>Deseleccionar</Button>
        </div>
      )}

      {/* Table */}
      <div className="card" style={{ overflow: 'hidden' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13.5 }}>
          <thead>
            <tr style={{ background: 'var(--neutral-50)' }}>
              <th style={{ width: 40, padding: '12px 0 12px 16px' }}>
                <input type="checkbox" checked={allSelected} onChange={() => setSelected(allSelected ? new Set() : new Set(EMPLOYEES.map(e=>e.id)))} />
              </th>
              {['Empleado', 'Rol', 'Área', 'Estación', 'Horas sem.', 'Estado', ''].map((h, i) => (
                <th key={i} style={{ textAlign: i === 4 ? 'right' : 'left', padding: '12px 16px', fontSize: 11, fontWeight: 600, letterSpacing: '0.06em', textTransform: 'uppercase', color: 'var(--fg-muted)' }}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {EMPLOYEES.map((e, idx) => {
              const s = STATUS[e.status];
              const isSel = selected.has(e.id);
              return (
                <tr key={e.id} style={{ borderTop: '1px solid var(--border-subtle)', background: isSel ? 'var(--brand-navy-50)' : undefined }}>
                  <td style={{ padding: '12px 0 12px 16px' }}>
                    <input type="checkbox" checked={isSel} onChange={() => toggle(e.id)} />
                  </td>
                  <td style={{ padding: '12px 16px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      <Avatar name={e.name} size={32} online={e.status === 'active'} />
                      <div>
                        <div style={{ fontWeight: 600, color: 'var(--fg-default)' }}>{e.name}</div>
                        <div style={{ fontSize: 12, color: 'var(--fg-muted)', fontFamily: 'var(--font-mono)' }}>{e.name.toLowerCase().replace(' ', '.')}</div>
                      </div>
                    </div>
                  </td>
                  <td style={{ padding: '12px 16px', color: 'var(--fg-muted)' }}>{e.role}</td>
                  <td style={{ padding: '12px 16px' }}>
                    <Badge variant="neutral">{e.area}</Badge>
                  </td>
                  <td style={{ padding: '12px 16px', fontFamily: 'var(--font-mono)', fontSize: 12, color: 'var(--fg-muted)' }}>{e.station}</td>
                  <td style={{ padding: '12px 16px', textAlign: 'right', fontVariantNumeric: 'tabular-nums', fontWeight: 500 }}>{e.hours.toString().replace('.', ',')}</td>
                  <td style={{ padding: '12px 16px' }}>
                    <Badge variant={s.variant} dot={s.dot}>{s.label}</Badge>
                  </td>
                  <td style={{ padding: '12px 16px' }}>
                    <button style={{ background: 'transparent', border: 0, color: 'var(--fg-muted)', cursor: 'pointer', padding: 6, borderRadius: 6 }}
                      onMouseEnter={e=>e.currentTarget.style.background='var(--neutral-100)'}
                      onMouseLeave={e=>e.currentTarget.style.background='transparent'}>
                      <Icon name="more-horizontal" size={16} />
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        <div style={{ padding: '12px 16px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderTop: '1px solid var(--border-subtle)', fontSize: 13, color: 'var(--fg-muted)' }}>
          <span>Mostrando 8 de 264 empleados</span>
          <div style={{ display: 'flex', gap: 4 }}>
            <button className="btn btn-secondary" style={{ padding: '6px 10px', fontSize: 12 }}><Icon name="chevron-left" size={14} /></button>
            <button className="btn btn-primary" style={{ padding: '6px 12px', fontSize: 12 }}>1</button>
            <button className="btn btn-secondary" style={{ padding: '6px 12px', fontSize: 12 }}>2</button>
            <button className="btn btn-secondary" style={{ padding: '6px 12px', fontSize: 12 }}>3</button>
            <button className="btn btn-secondary" style={{ padding: '6px 10px', fontSize: 12 }}><Icon name="chevron-right" size={14} /></button>
          </div>
        </div>
      </div>
    </div>
  );
};

Object.assign(window, { EmployeesPage });
