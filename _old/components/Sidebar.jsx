// Sidebar with 3 variants: classic, compact (icon-only), modern (pill nav)
const Sidebar = ({ current, onNavigate, variant = 'classic', counts = {}, role = 'admin', onRoleChange }) => {
  const allSections = [
    { id: 'dashboard', label: 'Panel', icon: 'layout-dashboard', roles: ['admin','gerencia','jefe','empleado'] },
    { id: 'employees', label: 'Empleados', icon: 'users', count: counts.employees, roles: ['admin','gerencia','jefe'] },
    { id: 'attendance', label: 'Asistencia', icon: 'clock', roles: ['admin','gerencia','jefe','empleado'] },
    { id: 'activity', label: 'Actividad', icon: 'monitor', roles: ['admin','gerencia','jefe'] },
    { id: 'schedule', label: 'Horarios', icon: 'calendar-clock', roles: ['admin','jefe','empleado'] },
    { id: 'requests', label: 'Requerimientos', icon: 'file-text', count: counts.requests, urgent: counts.urgent, roles: ['admin','jefe','empleado'] },
    { id: 'messages', label: 'Mensajes', icon: 'message-square', count: counts.messages, urgent: true, roles: ['admin','gerencia','jefe','empleado'] },
    { id: 'meetings', label: 'Reuniones', icon: 'calendar', roles: ['admin','gerencia','jefe','empleado'] },
    { id: 'mail', label: 'Correo', icon: 'mail', roles: ['admin','gerencia','jefe','empleado'] },
    { id: 'performance', label: 'Desempeño', icon: 'trending-up', roles: ['admin','gerencia','jefe'] },
  ];
  const allAdmin = [
    { id: 'roles', label: 'Roles y permisos', icon: 'shield-check', roles: ['admin'] },
    { id: 'architecture', label: 'Arquitectura', icon: 'server', roles: ['admin'] },
    { id: 'settings', label: 'Configuración', icon: 'settings', roles: ['admin','gerencia'] },
  ];

  const sections = allSections.filter(s => s.roles.includes(role));
  const admin = allAdmin.filter(s => s.roles.includes(role));

  // Compact: icon-only rail (72px)
  if (variant === 'compact') {
    return (
      <aside style={{
        width: 72, height: '100vh', background: 'var(--brand-navy-800)',
        display: 'flex', flexDirection: 'column', flexShrink: 0,
        borderRight: '1px solid rgba(255,255,255,0.04)', padding: '16px 0',
        alignItems: 'center', gap: 4,
      }}>
        <img src="assets/almeller-mark-white-gold.png" style={{ width: 36, height: 36, marginBottom: 16 }} alt="" />
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 4, overflowY: 'auto', width: '100%', alignItems: 'center' }}>
          {sections.map(s => {
            const active = current === s.id;
            return (
              <button key={s.id} onClick={() => onNavigate(s.id)} title={s.label}
                style={{
                  width: 44, height: 44, borderRadius: 10, border: 0, cursor: 'pointer',
                  background: active ? 'var(--brand-blue-500)' : 'transparent',
                  color: active ? '#fff' : 'var(--brand-navy-200)',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  position: 'relative',
                  transition: 'all 120ms',
                }}
                onMouseEnter={e => { if (!active) e.currentTarget.style.background = 'rgba(255,255,255,0.06)'; }}
                onMouseLeave={e => { if (!active) e.currentTarget.style.background = 'transparent'; }}>
                <Icon name={s.icon} size={20} />
                {s.count != null && <span style={{ position:'absolute', top:4, right:4, minWidth:14, height:14, padding:'0 3px', borderRadius:7, background:s.urgent?'var(--danger-500)':'var(--brand-gold-500)', color:s.urgent?'#fff':'var(--brand-navy-900)', fontSize:9, fontWeight:700, display:'flex', alignItems:'center', justifyContent:'center' }}>{s.count}</span>}
              </button>
            );
          })}
          <div style={{ width: 32, height: 1, background: 'rgba(255,255,255,0.08)', margin: '8px 0' }} />
          {admin.map(s => {
            const active = current === s.id;
            return (
              <button key={s.id} onClick={() => onNavigate(s.id)} title={s.label}
                style={{
                  width: 44, height: 44, borderRadius: 10, border: 0, cursor: 'pointer',
                  background: active ? 'var(--brand-blue-500)' : 'transparent',
                  color: active ? '#fff' : 'var(--brand-navy-300)',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                }}>
                <Icon name={s.icon} size={20} />
              </button>
            );
          })}
        </div>
        <div style={{ paddingTop: 12, borderTop: '1px solid rgba(255,255,255,0.06)', width: '100%', display: 'flex', justifyContent: 'center' }}>
          <Avatar name="Ana García" size={36} online />
        </div>
      </aside>
    );
  }

  // Modern: pill nav, lighter background
  if (variant === 'modern') {
    const NavItem = ({ item }) => {
      const active = current === item.id;
      return (
        <button onClick={() => onNavigate(item.id)}
          style={{
            display: 'flex', alignItems: 'center', gap: 10, padding: '9px 12px',
            borderRadius: 10,
            background: active ? '#fff' : 'transparent',
            color: active ? 'var(--brand-navy-700)' : 'var(--neutral-600)',
            width: '100%', border: 0, cursor: 'pointer', textAlign: 'left',
            boxShadow: active ? 'var(--shadow-sm)' : 'none',
            fontSize: 13.5, fontWeight: active ? 600 : 500,
            transition: 'all 120ms',
          }}
          onMouseEnter={e => { if (!active) e.currentTarget.style.background = 'var(--neutral-100)'; }}
          onMouseLeave={e => { if (!active) e.currentTarget.style.background = 'transparent'; }}>
          <Icon name={item.icon} size={18} color={active ? 'var(--brand-blue-600)' : 'currentColor'} />
          <span style={{ flex: 1 }}>{item.label}</span>
          {item.count != null && (
            <span style={{
              padding: '1px 7px', borderRadius: 999,
              background: item.urgent ? 'var(--danger-50)' : 'var(--neutral-100)',
              color: item.urgent ? 'var(--danger-700)' : 'var(--fg-muted)',
              fontSize: 11, fontWeight: 700,
            }}>{item.count}</span>
          )}
        </button>
      );
    };
    return (
      <aside style={{
        width: 256, height: '100vh', background: 'var(--neutral-50)',
        display: 'flex', flexDirection: 'column', flexShrink: 0,
        borderRight: '1px solid var(--border-default)',
      }}>
        <div style={{ padding: '20px 16px 12px', display: 'flex', alignItems: 'center', gap: 10 }}>
          <img src="assets/almeller-mark.png" style={{ width: 32, height: 32 }} alt="" />
          <div style={{ lineHeight: 1.1 }}>
            <div style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: 16, color: 'var(--brand-navy-800)', letterSpacing: '-0.01em' }}>almeller</div>
            <div style={{ fontSize: 10.5, color: 'var(--fg-muted)', fontWeight: 500, letterSpacing: '0.06em', textTransform: 'uppercase' }}>Workforce OS</div>
          </div>
        </div>
        <div style={{ padding: '0 12px 12px' }}>
          <RoleSwitcher role={role} onRoleChange={onRoleChange} variant="light" />
        </div>
        <div style={{ padding: '0 12px', overflowY: 'auto', flex: 1 }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 2, marginBottom: 16 }}>
            {sections.map(s => <NavItem key={s.id} item={s} />)}
          </div>
          {admin.length > 0 && <>
            <div style={{ padding: '8px 12px 6px', fontSize: 10.5, letterSpacing: '0.08em', textTransform: 'uppercase', color: 'var(--fg-muted)', fontWeight: 600 }}>Administración</div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
              {admin.map(s => <NavItem key={s.id} item={s} />)}
            </div>
          </>}
        </div>
        <div style={{ padding: 12, borderTop: '1px solid var(--border-default)', display: 'flex', alignItems: 'center', gap: 10 }}>
          <Avatar name="Ana García" size={32} online />
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--fg-default)' }}>Ana García</div>
            <div style={{ fontSize: 11, color: 'var(--fg-muted)' }}>Jefatura RR. HH.</div>
          </div>
        </div>
      </aside>
    );
  }

  // Classic (default)
  const NavItem = ({ item }) => {
    const active = current === item.id;
    return (
      <button onClick={() => onNavigate(item.id)}
        style={{
          display: 'flex', alignItems: 'center', gap: 12, padding: '9px 12px',
          borderRadius: 8, background: active ? 'var(--brand-navy-700)' : 'transparent',
          color: active ? '#fff' : 'var(--brand-navy-200)', width: '100%', border: 0,
          position: 'relative', textAlign: 'left', cursor: 'pointer',
          transition: 'background 120ms, color 120ms',
        }}
        onMouseEnter={e => { if (!active) e.currentTarget.style.background = 'rgba(255,255,255,0.04)'; }}
        onMouseLeave={e => { if (!active) e.currentTarget.style.background = 'transparent'; }}>
        {active && <span style={{ position: 'absolute', left: 0, top: 8, bottom: 8, width: 3, background: 'var(--brand-gold-500)', borderRadius: '0 3px 3px 0' }} />}
        <Icon name={item.icon} size={18} color={active ? '#fff' : 'var(--brand-navy-300)'} />
        <span style={{ fontSize: 14, fontWeight: active ? 600 : 500, flex: 1 }}>{item.label}</span>
        {item.count != null && (
          <span style={{
            padding: '1px 8px', borderRadius: 999,
            background: item.urgent ? 'var(--danger-500)' : active ? 'var(--brand-gold-500)' : 'var(--brand-navy-700)',
            color: item.urgent ? '#fff' : active ? 'var(--brand-navy-900)' : '#fff',
            fontSize: 11, fontWeight: 700, fontVariantNumeric: 'tabular-nums',
          }}>{item.count}</span>
        )}
      </button>
    );
  };

  return (
    <aside style={{
      width: 264, height: '100vh', background: 'var(--brand-navy-800)',
      display: 'flex', flexDirection: 'column', flexShrink: 0,
      borderRight: '1px solid rgba(255,255,255,0.04)',
    }}>
      <div style={{ padding: '20px 20px 16px', display: 'flex', alignItems: 'center', gap: 10 }}>
        <img src="assets/almeller-mark-white-gold.png" style={{ width: 32, height: 32, objectFit: 'contain' }} alt="" />
        <div style={{ display: 'flex', flexDirection: 'column', lineHeight: 1.1 }}>
          <div style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: 16, color: '#fff', letterSpacing: '-0.01em' }}>almeller</div>
          <div style={{ fontSize: 10.5, color: 'var(--brand-navy-300)', fontWeight: 500, letterSpacing: '0.06em', textTransform: 'uppercase' }}>Workforce OS</div>
        </div>
      </div>

      <div style={{ padding: '0 12px 8px' }}>
        <RoleSwitcher role={role} onRoleChange={onRoleChange} variant="dark" />
      </div>

      <div style={{ padding: '8px 12px', overflowY: 'auto', flex: 1 }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 2, marginBottom: 16 }}>
          {sections.map(s => <NavItem key={s.id} item={s} />)}
        </div>
        {admin.length > 0 && <>
          <div style={{ padding: '0 12px 8px', fontSize: 10.5, letterSpacing: '0.08em', textTransform: 'uppercase', color: 'var(--brand-navy-400)', fontWeight: 600 }}>Administración</div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
            {admin.map(s => <NavItem key={s.id} item={s} />)}
          </div>
        </>}
      </div>

      <div style={{ padding: 12, borderTop: '1px solid rgba(255,255,255,0.06)', display: 'flex', alignItems: 'center', gap: 10 }}>
        <Avatar name="Ana García" size={32} online />
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ fontSize: 13, fontWeight: 600, color: '#fff', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>Ana García</div>
          <div style={{ fontSize: 11, color: 'var(--brand-navy-300)' }}>{ROLE_LABELS[role]}</div>
        </div>
        <button style={{ background: 'transparent', border: 0, color: 'var(--brand-navy-300)', cursor: 'pointer', padding: 6 }} title="Salir">
          <Icon name="log-out" size={16} />
        </button>
      </div>
    </aside>
  );
};

const ROLE_LABELS = {
  admin: 'Administrador',
  gerencia: 'Gerencia',
  jefe: 'Jefe de equipo',
  empleado: 'Empleado',
};

const RoleSwitcher = ({ role, onRoleChange, variant = 'dark' }) => {
  const [open, setOpen] = React.useState(false);
  const dark = variant === 'dark';
  return (
    <div style={{ position: 'relative' }}>
      <button onClick={() => setOpen(!open)} style={{
        width: '100%', padding: '10px 12px', borderRadius: 8,
        background: dark ? 'var(--brand-navy-700)' : '#fff',
        border: dark ? '1px solid rgba(255,255,255,0.06)' : '1px solid var(--border-default)',
        color: dark ? '#fff' : 'var(--fg-default)',
        display: 'flex', alignItems: 'center', gap: 10, cursor: 'pointer',
      }}>
        <div style={{ width: 24, height: 24, borderRadius: 6, background: 'var(--brand-gold-500)', color: 'var(--brand-navy-900)', fontWeight: 700, fontSize: 12, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>A</div>
        <div style={{ flex: 1, textAlign: 'left', minWidth: 0 }}>
          <div style={{ fontSize: 12.5, fontWeight: 600 }}>Almeller HQ</div>
          <div style={{ fontSize: 10.5, color: dark ? 'var(--brand-navy-300)' : 'var(--fg-muted)' }}>Ver como: {ROLE_LABELS[role]}</div>
        </div>
        <Icon name="chevrons-up-down" size={14} color={dark ? 'var(--brand-navy-300)' : 'var(--fg-muted)'} />
      </button>
      {open && (
        <div style={{
          position: 'absolute', top: 'calc(100% + 4px)', left: 0, right: 0, zIndex: 100,
          background: '#fff', border: '1px solid var(--border-default)', borderRadius: 10,
          boxShadow: 'var(--shadow-lg)', padding: 6,
        }}>
          <div style={{ padding: '6px 10px', fontSize: 10.5, letterSpacing: '0.08em', textTransform: 'uppercase', color: 'var(--fg-muted)', fontWeight: 600 }}>Ver la app como</div>
          {Object.entries(ROLE_LABELS).map(([k, v]) => (
            <button key={k} onClick={() => { onRoleChange(k); setOpen(false); }}
              style={{
                width: '100%', padding: '8px 10px', borderRadius: 6, border: 0, cursor: 'pointer',
                background: role === k ? 'var(--brand-navy-50)' : 'transparent',
                color: role === k ? 'var(--brand-navy-700)' : 'var(--fg-default)',
                display: 'flex', alignItems: 'center', gap: 10, fontSize: 13, fontWeight: 500, textAlign: 'left',
              }}
              onMouseEnter={e => { if (role !== k) e.currentTarget.style.background = 'var(--neutral-50)'; }}
              onMouseLeave={e => { if (role !== k) e.currentTarget.style.background = 'transparent'; }}>
              <Icon name={k==='admin'?'shield':k==='gerencia'?'briefcase':k==='jefe'?'user-cog':'user'} size={15} />
              {v}
              {role === k && <Icon name="check" size={14} style={{ marginLeft: 'auto' }} />}
            </button>
          ))}
        </div>
      )}
    </div>
  );
};

Object.assign(window, { Sidebar, RoleSwitcher, ROLE_LABELS });
