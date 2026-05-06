const LoginScreen = ({ onLogin }) => {
  const [email, setEmail] = React.useState('a.garcia@almeller.com');
  const [password, setPassword] = React.useState('••••••••');

  return (
    <div style={{ height: '100vh', display: 'grid', gridTemplateColumns: '1fr 1fr' }}>
      {/* Left — form */}
      <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center', padding: '0 80px', background: '#fff' }}>
        <div style={{ maxWidth: 400, width: '100%' }}>
          <img src="assets/almeller-wordmark.png" style={{ height: 32, marginBottom: 48 }} alt="almeller" />
          <div style={{ fontFamily: 'var(--font-display)', fontSize: 30, fontWeight: 700, letterSpacing: '-0.02em', marginBottom: 8 }}>
            Bienvenido de vuelta.
          </div>
          <div style={{ fontSize: 14, color: 'var(--fg-muted)', marginBottom: 32 }}>
            Inicia sesión para acceder a tu panel de Workforce OS.
          </div>

          <form onSubmit={e => { e.preventDefault(); onLogin?.(); }} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div>
              <label style={{ display: 'block', fontSize: 13, fontWeight: 500, color: 'var(--neutral-700)', marginBottom: 6 }}>Correo corporativo</label>
              <input type="email" value={email} onChange={e => setEmail(e.target.value)}
                style={{ width: '100%', padding: '11px 14px', fontSize: 14, border: '1px solid var(--border-default)', borderRadius: 8, outline: 0 }}
                onFocus={e => { e.target.style.borderColor = 'var(--brand-blue-500)'; e.target.style.boxShadow = 'var(--shadow-focus)'; }}
                onBlur={e => { e.target.style.borderColor = 'var(--border-default)'; e.target.style.boxShadow = 'none'; }} />
            </div>
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
                <label style={{ fontSize: 13, fontWeight: 500, color: 'var(--neutral-700)' }}>Contraseña</label>
                <a style={{ fontSize: 13, color: 'var(--brand-blue-600)', fontWeight: 500 }}>¿La olvidaste?</a>
              </div>
              <input type="password" value={password} onChange={e => setPassword(e.target.value)}
                style={{ width: '100%', padding: '11px 14px', fontSize: 14, border: '1px solid var(--border-default)', borderRadius: 8, outline: 0 }} />
            </div>
            <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, color: 'var(--fg-muted)' }}>
              <input type="checkbox" defaultChecked /> Mantener sesión iniciada
            </label>
            <Button type="submit" variant="primary" size="lg" iconRight="arrow-right" style={{ justifyContent: 'center', marginTop: 8 }}>
              Iniciar sesión
            </Button>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, margin: '8px 0' }}>
              <div style={{ flex: 1, height: 1, background: 'var(--border-default)' }} />
              <span style={{ fontSize: 12, color: 'var(--fg-subtle)' }}>o</span>
              <div style={{ flex: 1, height: 1, background: 'var(--border-default)' }} />
            </div>
            <Button variant="secondary" size="lg" icon="building-2" style={{ justifyContent: 'center' }}>
              Continuar con SSO empresarial
            </Button>
          </form>

          <div style={{ marginTop: 32, fontSize: 12, color: 'var(--fg-subtle)' }}>
            © 2026 Almeller · Todos los derechos reservados
          </div>
        </div>
      </div>

      {/* Right — brand panel */}
      <div style={{ background: 'linear-gradient(160deg, #122146 0%, #0B1634 100%)', color: '#fff', padding: 64, display: 'flex', flexDirection: 'column', justifyContent: 'space-between', position: 'relative', overflow: 'hidden' }}>
        {/* subtle decorative rings */}
        <svg style={{ position: 'absolute', right: -100, top: -100, opacity: 0.04 }} width="500" height="500" viewBox="0 0 500 500">
          <circle cx="250" cy="250" r="200" fill="none" stroke="#fff" strokeWidth="2" />
          <circle cx="250" cy="250" r="140" fill="none" stroke="#fff" strokeWidth="2" />
          <circle cx="250" cy="250" r="80" fill="none" stroke="#fff" strokeWidth="2" />
        </svg>
        <div className="eyebrow" style={{ color: 'var(--brand-gold-500)' }}>Workforce OS</div>
        <div>
          <div style={{ fontFamily: 'var(--font-display)', fontSize: 34, fontWeight: 700, letterSpacing: '-0.02em', lineHeight: 1.2, marginBottom: 16 }}>
            Orden, control y trazabilidad<br />para tu operación completa.
          </div>
          <div style={{ fontSize: 15, color: 'var(--brand-navy-200)', lineHeight: 1.6, maxWidth: 440 }}>
            Administra personal, requerimientos, tiempos y métricas desde un solo panel ejecutivo diseñado para gerencia y RR. HH.
          </div>
          <div style={{ display: 'flex', gap: 24, marginTop: 40 }}>
            {[{k:'264', v:'empleados'},{k:'96,8%', v:'asistencia'},{k:'1.248 h', v:'productivas'}].map(s => (
              <div key={s.v}>
                <div style={{ fontFamily: 'var(--font-display)', fontSize: 24, fontWeight: 700, color: 'var(--brand-gold-500)', fontVariantNumeric: 'tabular-nums' }}>{s.k}</div>
                <div style={{ fontSize: 12, color: 'var(--brand-navy-300)', letterSpacing: '0.04em' }}>{s.v}</div>
              </div>
            ))}
          </div>
        </div>
        <div style={{ fontSize: 13, color: 'var(--brand-navy-300)' }}>
          «Nos permite saber cómo está operando cada equipo, en tiempo real.»<br />
          <span style={{ color: 'var(--brand-navy-200)', fontWeight: 500 }}>— Sofía P., Gerencia</span>
        </div>
      </div>
    </div>
  );
};

Object.assign(window, { LoginScreen });
