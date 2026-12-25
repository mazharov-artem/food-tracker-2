import { useEffect, useRef, useState } from 'react';
import type { NavTarget } from '../../../lib/types';

type AppHeaderProps = {
  activeNav: NavTarget;
  onNavigate: (target: NavTarget) => void;
  onResetDemo: () => void;
};

const NAV_ITEMS: Array<{ target: NavTarget; label: string }> = [
  { target: 'diary', label: 'Дневник' },
  { target: 'dishes', label: 'Мои блюда' },
  { target: 'stats', label: 'Статистика' },
];

export default function AppHeader({ activeNav, onNavigate, onResetDemo }: AppHeaderProps) {
  const [profileOpen, setProfileOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!profileOpen) return;
    function handlePointerDown(event: PointerEvent) {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) setProfileOpen(false);
    }
    document.addEventListener('pointerdown', handlePointerDown);
    return () => document.removeEventListener('pointerdown', handlePointerDown);
  }, [profileOpen]);

  return (
    <header className="app-header">
      <a className="brand" href="#diary" onClick={() => onNavigate('diary')}>
        Nutrition <span className="brand-accent">Diary</span>
      </a>

      <nav className="main-nav" aria-label="Основная навигация">
        {NAV_ITEMS.map((item) => (
          <button
            key={item.target}
            type="button"
            className={`nav-link${activeNav === item.target ? ' is-active' : ''}`}
            onClick={() => onNavigate(item.target)}
          >
            {item.label}
          </button>
        ))}
      </nav>

      <div className="profile-area" ref={menuRef}>
        <button
          type="button"
          className="profile-trigger"
          aria-expanded={profileOpen}
          onClick={() => setProfileOpen((open) => !open)}
        >
          <span className="profile-name">Профиль</span>
          <span className="profile-avatar" aria-hidden="true">А</span>
        </button>
        {profileOpen && (
          <div className="profile-menu">
            <strong>Демо-профиль</strong>
            <span>Данные сохраняются в этом браузере.</span>
            <button type="button" onClick={() => { onResetDemo(); setProfileOpen(false); }}>
              Сбросить демо-данные
            </button>
          </div>
        )}
      </div>
    </header>
  );
}
