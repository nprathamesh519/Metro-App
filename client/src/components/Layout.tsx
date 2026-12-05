import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Bot,
  Camera,
  ChevronDown,
  CreditCard,
  Home,
  Info,
  Menu,
  Route,
  RotateCcw,
  SlidersHorizontal,
  TrainFront,
  Volume2,
  Wifi,
  WifiOff,
  X,
} from 'lucide-react';
import { Link, NavLink } from 'react-router-dom';
import { useCapabilities } from '@/context/CapabilitiesContext';
import { usePreferences } from '@/context/PreferencesContext';
import { LanguageSelector } from '@/components/LanguageSelector';

interface NavItemConfig {
  to: string;
  labelKey:
    | 'home'
    | 'journeyPlanner'
    | 'visualNavigator'
    | 'announcementInterpreter'
    | 'aiAssistant'
    | 'journeyRecovery'
    | 'smartAssistanceCard'
    | 'issueReporting'
    | 'preferences'
    | 'aboutResponsibleAi';
  icon: React.ComponentType<{ className?: string }>;
  implemented: boolean;
  group: 'primary' | 'ai' | 'support';
}

const NAV_ITEMS: NavItemConfig[] = [
  { to: '/', labelKey: 'home', icon: Home, implemented: true, group: 'primary' },
  { to: '/journey-planner', labelKey: 'journeyPlanner', icon: Route, implemented: true, group: 'primary' },
  { to: '/visual-navigator', labelKey: 'visualNavigator', icon: Camera, implemented: true, group: 'primary' },
  { to: '/assistant', labelKey: 'aiAssistant', icon: Bot, implemented: true, group: 'primary' },
  { to: '/journey-recovery', labelKey: 'journeyRecovery', icon: RotateCcw, implemented: true, group: 'primary' },
  { to: '/preferences', labelKey: 'preferences', icon: SlidersHorizontal, implemented: true, group: 'support' },
  { to: '/about', labelKey: 'aboutResponsibleAi', icon: Info, implemented: true, group: 'support' },
  {
    to: '/announcement-interpreter',
    labelKey: 'announcementInterpreter',
    icon: Volume2,
    implemented: false,
    group: 'ai',
  },
  {
    to: '/assistance-card',
    labelKey: 'smartAssistanceCard',
    icon: CreditCard,
    implemented: false,
    group: 'ai',
  },
  { to: '/report-issue', labelKey: 'issueReporting', icon: AlertTriangle, implemented: false, group: 'ai' },
];

export function Layout({ children }: { children: React.ReactNode }) {
  const { t, announcement } = usePreferences();
  const { isOnline, apiReachable } = useCapabilities();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    if (!mobileMenuOpen) {
      return;
    }
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setMobileMenuOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [mobileMenuOpen]);

  const primaryItems = NAV_ITEMS.filter((item) => item.group === 'primary');
  const supportItems = NAV_ITEMS.filter((item) => item.group === 'support');
  const upcomingItems = NAV_ITEMS.filter((item) => item.group === 'ai');

  const renderNavLinks = (items: NavItemConfig[], onNavigate?: () => void, showSoonTag = false) =>
    items.map((item) => {
      const Icon = item.icon;
      return (
        <NavLink
          key={item.to}
          to={item.to}
          end={item.to === '/'}
          onClick={onNavigate}
          className={({ isActive }) =>
            `flex min-h-[44px] items-center justify-between gap-2 rounded-xl px-3 py-2 text-sm font-medium transition-colors ${
              isActive
                ? 'bg-[#0F766E] text-white shadow-xs'
                : 'text-slate-700 hover:bg-slate-100'
            }`
          }
        >
          {({ isActive }) => (
            <>
              <span className="flex min-w-0 items-center gap-2.5">
                <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span className="leading-snug">{t.nav[item.labelKey]}</span>
              </span>
              {showSoonTag && !item.implemented && (
                <span
                  className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                    isActive ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-600'
                  }`}
                >
                  {t.status.upcoming}
                </span>
              )}
            </>
          )}
        </NavLink>
      );
    });

  const renderFullNav = (onNavigate?: () => void) => (
    <div className="space-y-4">
      <div className="space-y-1">
        <p className="px-3 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
          {t.nav.primarySection}
        </p>
        {renderNavLinks(primaryItems, onNavigate)}
      </div>

      <div className="space-y-1">
        <p className="px-3 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
          {t.nav.supportSection}
        </p>
        {renderNavLinks(supportItems, onNavigate)}
      </div>

      <details className="group rounded-xl border border-slate-200 bg-slate-50/70">
        <summary className="flex min-h-[40px] cursor-pointer list-none items-center justify-between px-3 py-2 text-xs font-semibold text-slate-600 hover:text-slate-900">
          <span>{t.nav.aiModulesSection}</span>
          <ChevronDown
            className="h-3.5 w-3.5 transition-transform group-open:rotate-180"
            aria-hidden="true"
          />
        </summary>
        <div className="space-y-1 px-1.5 pb-2">
          {renderNavLinks(upcomingItems, onNavigate, true)}
        </div>
      </details>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-slate-900">
      <a href="#main-content" className="skip-link">
        {t.brand.skipToMain}
      </a>

      <div className="sr-only" aria-live="polite" aria-atomic="true">
        {announcement}
      </div>

      <div className="mx-auto flex min-h-screen max-w-7xl">
        {/* Desktop Sidebar */}
        <aside
          aria-label="Primary navigation"
          className="hidden w-64 shrink-0 flex-col border-r border-slate-200 bg-white md:flex lg:w-72"
        >
          <div className="border-b border-slate-200 px-4 py-4">
            <Link to="/" className="flex items-center gap-3 rounded-xl p-1">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#0F766E] text-white">
                <TrainFront className="h-5 w-5" aria-hidden="true" />
              </span>
              <span className="min-w-0">
                <span className="block truncate text-base font-bold text-slate-900">
                  {t.brand.name}
                </span>
                <span className="block truncate text-xs text-slate-500">{t.brand.phaseBadge}</span>
              </span>
            </Link>
          </div>

          <nav className="flex-1 overflow-y-auto px-3 py-4">{renderFullNav()}</nav>

          <div className="border-t border-slate-200 px-4 py-3">
            <div className="flex items-center justify-between text-xs text-slate-600">
              <span className="flex items-center gap-1.5 font-medium">
                {isOnline ? (
                  <Wifi className="h-3.5 w-3.5 text-[#34A853]" aria-hidden="true" />
                ) : (
                  <WifiOff className="h-3.5 w-3.5 text-[#EA4335]" aria-hidden="true" />
                )}
                <span>{isOnline ? t.status.online : t.status.offline}</span>
              </span>
              <span className="font-medium text-slate-500">
                {apiReachable ? t.status.apiConnected : t.status.apiDisconnected}
              </span>
            </div>
          </div>
        </aside>

        <div className="flex min-w-0 flex-1 flex-col">
          {/* Top Bar */}
          <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur-xs">
            <div className="flex items-center justify-between gap-2 px-3 py-2.5 sm:px-6">
              <div className="flex min-w-0 items-center gap-2.5 md:hidden">
                <Link to="/" className="flex min-w-0 items-center gap-2">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#0F766E] text-white">
                    <TrainFront className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <span className="min-w-0">
                    <span className="block text-sm font-bold text-slate-900 whitespace-nowrap">
                      {t.brand.name}
                    </span>
                    <span className="hidden truncate text-[11px] text-slate-500 sm:block">
                      {t.brand.phaseBadge}
                    </span>
                  </span>
                </Link>
              </div>

              <div className="hidden min-w-0 items-center gap-2 lg:flex">
                <span className="truncate text-xs font-medium text-slate-600">{t.brand.tagline}</span>
              </div>

              <div className="flex shrink-0 items-center gap-2">
                <LanguageSelector compact />
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen((prev) => !prev)}
                  aria-expanded={mobileMenuOpen}
                  aria-controls="mobile-all-screens-drawer"
                  aria-label={mobileMenuOpen ? t.nav.closeMenu : t.nav.moreMenu}
                  className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-slate-200 bg-white px-2.5 text-slate-700 hover:bg-slate-100 md:hidden"
                >
                  {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
                </button>
              </div>
            </div>

            {mobileMenuOpen && (
              <div
                id="mobile-all-screens-drawer"
                className="max-h-[70vh] overflow-y-auto border-t border-slate-200 bg-white px-3 py-3 md:hidden"
              >
                <nav aria-label="All application screens">
                  {renderFullNav(() => setMobileMenuOpen(false))}
                </nav>
              </div>
            )}
          </header>

          {/* Main Workspace */}
          <main
            id="main-content"
            tabIndex={-1}
            className="mx-auto w-full max-w-4xl flex-1 px-3 py-5 pb-24 sm:px-6 md:py-7 md:pb-10"
          >
            {children}
          </main>
        </div>
      </div>

      {/* Mobile Bottom Navigation */}
      <nav
        aria-label="Mobile bottom navigation"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-slate-200 bg-white/95 backdrop-blur-xs md:hidden"
      >
        <div className="grid grid-cols-5">
          {[
            { to: '/', label: t.nav.bottomHome, icon: Home, end: true },
            { to: '/journey-planner', label: t.nav.bottomPlanner, icon: Route },
            { to: '/visual-navigator', label: t.nav.bottomVisual, icon: Camera },
            { to: '/assistant', label: t.nav.bottomAssistant, icon: Bot },
            { to: '/preferences', label: t.nav.bottomPreferences, icon: SlidersHorizontal },
          ].map((tab) => {
            const Icon = tab.icon;
            return (
              <NavLink
                key={tab.to}
                to={tab.to}
                end={tab.end}
                className={({ isActive }) =>
                  `flex min-h-[56px] flex-col items-center justify-center gap-0.5 px-1 py-1.5 text-[11px] font-medium transition-colors ${
                    isActive ? 'text-[#0F766E]' : 'text-slate-600 hover:text-slate-900'
                  }`
                }
              >
                {({ isActive }) => (
                  <>
                    <span
                      className={`flex h-7 w-11 items-center justify-center rounded-full ${
                        isActive ? 'bg-[#0F766E]/12' : ''
                      }`}
                    >
                      <Icon className="h-4 w-4" aria-hidden="true" />
                    </span>
                    <span className="max-w-full truncate">{tab.label}</span>
                  </>
                )}
              </NavLink>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
