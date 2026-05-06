// Atomic components: Button, Badge, Avatar, Icon, Card, KpiCard
const Icon = ({ name, size = 18, color = 'currentColor', strokeWidth = 1.75, style }) => (
  <i data-lucide={name} style={{ width: size, height: size, color, strokeWidth, ...style }} />
);

const Button = ({ variant = 'primary', size = 'md', icon, iconRight, children, onClick, type = 'button', className = '', style }) => {
  const sizeMap = { sm: { padding: '8px 12px', fontSize: 13, borderRadius: 8 }, md: { padding: '10px 16px', fontSize: 14, borderRadius: 8 }, lg: { padding: '12px 20px', fontSize: 15, borderRadius: 10 } };
  return (
    <button type={type} onClick={onClick} className={`btn btn-${variant} ${className}`} style={{ ...sizeMap[size], ...style }}>
      {icon && <Icon name={icon} size={16} />}
      {children}
      {iconRight && <Icon name={iconRight} size={16} />}
    </button>
  );
};

const IconButton = ({ icon, onClick, tooltip, active, style }) => (
  <button className="btn btn-icon" onClick={onClick} title={tooltip} style={{ ...(active ? { color: 'var(--brand-navy-600)', background: 'var(--brand-navy-50)', borderColor: 'var(--brand-navy-200)' } : {}), ...style }}>
    <Icon name={icon} size={18} />
  </button>
);

const Badge = ({ variant = 'neutral', dot, children }) => (
  <span className={`chip chip-${variant}`}>
    {dot && <span className="chip-dot" />}
    {children}
  </span>
);

const Avatar = ({ name, size = 36, color, online }) => {
  const initials = name.split(' ').map(n => n[0]).slice(0, 2).join('').toUpperCase();
  // deterministic pastel-navy from name
  const palette = ['#28386E', '#3A4E8A', '#6C7BAA', '#1B2E5E', '#F0C800'];
  const idx = name.charCodeAt(0) % palette.length;
  const bg = color || palette[idx];
  const isGold = bg === '#F0C800';
  return (
    <div style={{ position: 'relative', width: size, height: size, flexShrink: 0 }}>
      <div style={{
        width: size, height: size, borderRadius: '50%', background: bg,
        color: isGold ? 'var(--brand-navy-900)' : '#fff',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        fontSize: size * 0.38, fontWeight: isGold ? 700 : 600, fontFamily: 'var(--font-sans)',
        letterSpacing: '-0.01em',
      }}>{initials}</div>
      {online && <div style={{ position: 'absolute', bottom: 0, right: 0, width: size * 0.3, height: size * 0.3, borderRadius: '50%', background: 'var(--success-500)', border: '2px solid #fff' }} />}
    </div>
  );
};

const Card = ({ children, style, accent, onClick, className = '' }) => (
  <div
    className={`card ${className}`}
    onClick={onClick}
    style={{
      borderLeft: accent ? `3px solid ${accent}` : undefined,
      cursor: onClick ? 'pointer' : undefined,
      ...style,
    }}>
    {children}
  </div>
);

const KpiCard = ({ eyebrow, value, suffix, delta, deltaType = 'up', caption, icon }) => (
  <div className="card card-p" style={{ display: 'flex', flexDirection: 'column', gap: 8, minHeight: 118 }}>
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
      <div className="eyebrow">{eyebrow}</div>
      {icon && <div style={{ width: 28, height: 28, borderRadius: 8, background: 'var(--brand-navy-50)', color: 'var(--brand-navy-600)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Icon name={icon} size={16} /></div>}
    </div>
    <div style={{ fontFamily: 'var(--font-display)', fontSize: 32, fontWeight: 700, letterSpacing: '-0.02em', lineHeight: 1, color: 'var(--fg-default)', fontVariantNumeric: 'tabular-nums' }}>
      {value}{suffix && <span style={{ fontSize: 18, color: 'var(--fg-muted)', fontWeight: 600, marginLeft: 2 }}>{suffix}</span>}
    </div>
    <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12 }}>
      {delta && (
        <span style={{ color: deltaType === 'up' ? 'var(--success-700)' : deltaType === 'down' ? 'var(--danger-700)' : 'var(--warning-700)', fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: 3 }}>
          <Icon name={deltaType === 'up' ? 'trending-up' : deltaType === 'down' ? 'trending-down' : 'minus'} size={12} />{delta}
        </span>
      )}
      {caption && <span style={{ color: 'var(--fg-muted)' }}>{caption}</span>}
    </div>
  </div>
);

Object.assign(window, { Icon, Button, IconButton, Badge, Avatar, Card, KpiCard });
