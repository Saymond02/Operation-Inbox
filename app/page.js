'use client';

import Link from 'next/link';
import Navbar from './components/Navbar';
import { FileText, LayoutDashboard, CalendarClock, ArrowRight } from 'lucide-react';

export default function Home() {
  const features = [
    { icon: FileText, title: 'Reporte', href: '/submit', color: '#E5484D' },
    { icon: LayoutDashboard, title: 'Dashboard', href: '/dashboard', color: '#5B5F66' },
    { icon: CalendarClock, title: 'Resumen Diario', href: '/digest', color: '#00877D' },
  ];

  return (
    <>
      <Navbar />
      <main style={{
        minHeight: 'calc(100vh - 61px)',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '40px 24px',
      }}>
        <section style={{ maxWidth: '640px', textAlign: 'center' }}>
          {/* Title */}
          <h1 className="animate-fade-in-up animate-delay-1" style={{
            fontSize: 'clamp(2.2rem, 5vw, 3.5rem)',
            fontWeight: 800,
            lineHeight: 1.1,
            marginBottom: '20px',
            letterSpacing: '-0.02em',
          }}>
            Operation{' '}
            <span className="gradient-text">Inbox</span>
          </h1>

          {/* Subtitle */}
          <p className="animate-fade-in-up animate-delay-2" style={{
            fontSize: '1.15rem',
            color: 'var(--color-text-secondary)',
            maxWidth: '600px',
            margin: '0 auto 32px',
            lineHeight: 1.6,
          }}>
            Envía reportes, gestiónalos en el dashboard, y manda el resumen diario.
          </p>

          {/* CTA Buttons */}
          <div className="animate-fade-in-up animate-delay-3" style={{
            display: 'flex',
            gap: '12px',
            justifyContent: 'center',
            flexWrap: 'wrap',
            marginBottom: '40px',
          }}>
            <Link href="/submit" className="btn-primary" style={{
              textDecoration: 'none',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '8px',
              fontSize: '1rem',
            }}>
              Enviar un Reporte <ArrowRight size={18} />
            </Link>
            <Link href="/dashboard" className="btn-secondary" style={{
              textDecoration: 'none',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '8px',
              fontSize: '1rem',
            }}>
              Ver Dashboard
            </Link>
          </div>

          {/* Quick links */}
          <div className="animate-fade-in-up animate-delay-4" style={{
            display: 'flex',
            justifyContent: 'center',
            gap: '8px',
            flexWrap: 'wrap',
            borderTop: '1px solid var(--color-border)',
            paddingTop: '28px',
          }}>
            {features.map((f, i) => (
              <Link
                key={i}
                href={f.href}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '8px',
                  padding: '10px 18px',
                  borderRadius: '999px',
                  border: '1px solid var(--color-border)',
                  textDecoration: 'none',
                  color: 'var(--color-text-primary)',
                  fontSize: '0.9rem',
                  fontWeight: 500,
                  transition: 'border-color 0.2s ease',
                }}
              >
                <f.icon size={16} color={f.color} />
                {f.title}
              </Link>
            ))}
          </div>
        </section>
      </main>
    </>
  );
}
