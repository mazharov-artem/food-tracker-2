import { useState } from 'react';

type NavTarget = 'diary' | 'dishes' | 'stats';
type AppHeaderProps = {
  activeNav: NavTarget;
  onNavigate: (target: NavTarget) => void;
  onResetDemo: () => void;
};

function PixelMark() {
  return (
    <span className="pixel-mark" aria-hidden="true">
      <i /><i /><i /><i /><i /><i /><i />
    </span>
  );
}

export default function AppHeader({ activeNav, onNavigate, onResetDemo }: AppHeaderProps) {
  const [profileOpen, setProfileOpen] = useState(false);

  return (
    <header className="app-header">
      <a className="brand" href="#diary" aria-label="Food Tracker — главная" onClick={() => onNavigate('diary')}>
        <PixelMark />
        <span>food<span className="brand-accent">tracker</span></span>
      </a>

      <nav className="main-nav" aria-label="Основная навигация">
        <button type="button" className={`nav-link${activeNav === 'diary' ? ' is-active' : ''}`} onClick={() => onNavigate('diary')}>Дневник</button>
        <button type="button" className={`nav-link${activeNav === 'dishes' ? ' is-active' : ''}`} onClick={() => onNavigate('dishes')}>Мои блюда</button>
        <button type="button" className={`nav-link${activeNav === 'stats' ? ' is-active' : ''}`} onClick={() => onNavigate('stats')}>Статистика</button>
      </nav>

      <div className="profile-area">
        <button type="button" className="profile-trigger" aria-expanded={profileOpen} onClick={() => setProfileOpen((open) => !open)}>
          <span className="profile-name">Профиль</span>
          <span className="profile-avatar" aria-hidden="true">А</span>
        </button>
        {profileOpen && (
          <div className="profile-menu">
            <strong>Демо-профиль</strong>
            <span>Изменения сохраняются в этом браузере.</span>
            <button type="button" onClick={() => { onResetDemo(); setProfileOpen(false); }}>Сбросить демо-данные</button>
          </div>
        )}
      </div>
    </header>
  );
}
