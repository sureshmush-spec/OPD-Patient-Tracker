import React from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useApp } from '../context/AppContext';

const ALL_TABS = [
  { path: '/dashboard', icon: '🏠', label: 'Home'     },
  { path: '/queue',     icon: '👥', label: 'Queue'    },
  { path: '/register',  icon: '➕', label: 'Register' },
  { path: '/alerts',    icon: '🔔', label: 'Alerts'   },
  { path: '/reports',   icon: '📈', label: 'Reports'  },
  { path: '/settings',  icon: '⚙️', label: 'Settings' },
];

const ROLE_TABS = {
  super_admin:  ['/dashboard', '/queue', '/register', '/alerts', '/reports', '/settings'],
  opd_admin:    ['/dashboard', '/queue', '/register', '/alerts', '/reports', '/settings'],
  doctor:       ['/dashboard', '/queue', '/alerts'],
  nurse:        ['/dashboard', '/queue', '/register', '/alerts'],
  receptionist: ['/dashboard', '/queue', '/register'],
  pharmacist:   ['/dashboard', '/queue'],
};

export default function BottomNav() {
  const navigate  = useNavigate();
  const location  = useLocation();
  const { alerts, currentUser } = useApp();

  const role   = currentUser?.role || 'receptionist';
  const allowed = ROLE_TABS[role] || ROLE_TABS.receptionist;
  const tabs   = ALL_TABS.filter(t => allowed.includes(t.path));
  const unread = (alerts || []).filter((a) => !a.acknowledged).length;

  return (
    <nav style={{
      position:      'fixed',
      bottom:        0,
      left:          '50%',
      transform:     'translateX(-50%)',
      width:         '100%',
      maxWidth:      430,
      height:        62,
      background:    'white',
      borderTop:     '1px solid #e8eaf0',
      boxShadow:     '0 -4px 20px rgba(0,0,0,0.08)',
      display:       'flex',
      alignItems:    'stretch',
      zIndex:        1000,
      paddingBottom: 'env(safe-area-inset-bottom, 0px)',
    }}>
      {tabs.map((tab) => {
        const active =
          location.pathname === tab.path ||
          (tab.path !== '/dashboard' && location.pathname.startsWith(tab.path));

        return (
          <button
            key={tab.path}
            onClick={() => navigate(tab.path)}
            style={{
              flex:                    1,
              display:                 'flex',
              flexDirection:           'column',
              alignItems:              'center',
              justifyContent:          'center',
              gap:                     2,
              padding:                 '6px 2px 8px',
              border:                  'none',
              background:              'none',
              cursor:                  'pointer',
              position:                'relative',
              WebkitTapHighlightColor: 'transparent',
              transition:              'opacity 0.15s',
            }}
          >
            {/* Active indicator pill at top */}
            <div style={{
              position:     'absolute',
              top:          0,
              left:         '50%',
              transform:    'translateX(-50%)',
              width:        active ? 36 : 0,
              height:       3,
              background:   '#1a237e',
              borderRadius: '0 0 4px 4px',
              transition:   'width 0.2s ease',
            }} />

            {/* Icon container with active background pill */}
            <div style={{
              position:       'relative',
              display:        'flex',
              alignItems:     'center',
              justifyContent: 'center',
              width:          36,
              height:         28,
              borderRadius:   14,
              background:     active ? '#e8eaf6' : 'transparent',
              transition:     'background 0.2s ease',
            }}>
              <span style={{
                fontSize:   tabs.length > 5 ? 17 : 20,
                lineHeight: 1,
                filter:     active ? 'none' : 'grayscale(30%)',
                opacity:    active ? 1 : 0.55,
              }}>
                {tab.icon}
              </span>

              {/* Unread badge on Alerts tab */}
              {tab.path === '/alerts' && unread > 0 && (
                <div style={{
                  position:       'absolute',
                  top:            -4,
                  right:          -4,
                  minWidth:       17,
                  height:         17,
                  background:     '#f44336',
                  color:          'white',
                  borderRadius:   9,
                  fontSize:       9,
                  fontWeight:     700,
                  display:        'flex',
                  alignItems:     'center',
                  justifyContent: 'center',
                  padding:        '0 3px',
                  border:         '2px solid white',
                  lineHeight:     1,
                }}>
                  {unread > 9 ? '9+' : unread}
                </div>
              )}
            </div>

            {/* Label */}
            <span style={{
              fontSize:      tabs.length > 5 ? 9 : 10,
              fontWeight:    active ? 700 : 500,
              color:         active ? '#1a237e' : '#9e9e9e',
              letterSpacing: 0.2,
              lineHeight:    1,
              transition:    'color 0.2s ease',
            }}>
              {tab.label}
            </span>
          </button>
        );
      })}
    </nav>
  );
}