const TopBar = ({ title, subtitle, breadcrumb, actions }) => (
  <header style={{
    height: 64, flexShrink: 0, padding: '0 32px',
    display: 'flex', alignItems: 'center', gap: 16,
    background: 'rgba(255,255,255,0.8)',
    backdropFilter: 'blur(12px)',
    WebkitBackdropFilter: 'blur(12px)',
    borderBottom: '1px solid var(--border-default)',
    position: 'sticky', top: 0, zIndex: 10,
  }}>
    <div style={{ flex: 1, minWidth: 0 }}>
      {breadcrumb && <div style={{ fontSize: 12, color: 'var(--fg-muted)', marginBottom: 2 }}>{breadcrumb}</div>}
      <div style={{ display: 'flex', alignItems: 'baseline', gap: 12 }}>
        <h1 style={{ fontFamily: 'var(--font-display)', fontSize: 22, fontWeight: 700, color: 'var(--fg-default)', letterSpacing: '-0.01em' }}>{title}</h1>
        {subtitle && <span style={{ fontSize: 13, color: 'var(--fg-muted)' }}>{subtitle}</span>}
      </div>
    </div>

    {/* Global search */}
    <div style={{ position: 'relative', width: 320 }}>
      <input
        placeholder="Buscar empleados, requerimientos..."
        style={{
          width: '100%', padding: '8px 12px 8px 34px', fontSize: 13,
          background: 'var(--neutral-50)', border: '1px solid var(--border-default)',
          borderRadius: 8, color: 'var(--fg-default)', outline: 0,
        }}
        onFocus={e => { e.target.style.borderColor = 'var(--brand-blue-500)'; e.target.style.boxShadow = 'var(--shadow-focus)'; e.target.style.background = '#fff'; }}
        onBlur={e => { e.target.style.borderColor = 'var(--border-default)'; e.target.style.boxShadow = 'none'; e.target.style.background = 'var(--neutral-50)'; }}
      />
      <Icon name="search" size={15} color="var(--fg-subtle)" style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)' }} />
      <span style={{ position: 'absolute', right: 8, top: '50%', transform: 'translateY(-50%)', padding: '2px 6px', background: '#fff', border: '1px solid var(--border-default)', borderRadius: 4, fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--fg-muted)' }}>⌘K</span>
    </div>

    <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
      <IconButton icon="life-buoy" tooltip="Ayuda" />
      <div style={{ position: 'relative' }}>
        <IconButton icon="bell" tooltip="Notificaciones" />
        <span style={{ position: 'absolute', top: 4, right: 4, width: 8, height: 8, borderRadius: '50%', background: 'var(--danger-500)', border: '2px solid #fff' }} />
      </div>
      {actions}
    </div>
  </header>
);

Object.assign(window, { TopBar });
