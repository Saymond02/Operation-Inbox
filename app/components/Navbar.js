'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Shield, FileText, LayoutDashboard, CalendarClock } from 'lucide-react';

export default function Navbar() {
  const pathname = usePathname();

  const links = [
    { href: '/', label: 'Inicio', icon: Shield },
    { href: '/submit', label: 'Enviar Reporte', icon: FileText },
    { href: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { href: '/digest', label: 'Resumen Diario', icon: CalendarClock },
  ];

  return (
    <nav style={{
      position: 'sticky',
      top: 0,
      zIndex: 40,
      background: 'var(--color-bg-primary)',
      borderBottom: '1px solid var(--color-border)',
    }}>
      <div style={{
        maxWidth: '1200px',
        margin: '0 auto',
        padding: '12px 24px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: '16px',
        flexWrap: 'wrap',
      }}>
        {/* Logo */}
        <Link href="/" style={{ textDecoration: 'none', display: 'flex', alignItems: 'center', gap: '10px' }}>
          <img src="/signa-mark.png" alt="Signa" style={{ width: '26px', height: '26px', objectFit: 'contain' }} />
          <span style={{
            fontFamily: 'var(--font-serif)',
            fontWeight: 600,
            fontSize: '1.15rem',
            color: 'var(--color-text-primary)',
          }}>
            Operation <span className="gradient-text">Inbox</span>
          </span>
        </Link>

        {/* Nav links */}
        <div style={{ display: 'flex', gap: '4px', flexWrap: 'wrap' }}>
          {links.map(({ href, label, icon: Icon }) => (
            <Link
              key={href}
              href={href}
              className={`nav-link ${pathname === href ? 'active' : ''}`}
              style={{ display: 'flex', alignItems: 'center', gap: '6px' }}
            >
              <Icon size={16} />
              <span className="hidden sm:inline">{label}</span>
            </Link>
          ))}
        </div>
      </div>
    </nav>
  );
}
