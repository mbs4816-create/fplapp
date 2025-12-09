import { Outlet, NavLink, useNavigate } from 'react-router-dom';
import { useAuthStore } from '../stores/auth';
import {
  LayoutDashboard,
  Users,
  Puzzle,
  ArrowRightLeft,
  BarChart3,
  PlayCircle,
  Calendar,
  CreditCard,
  LogOut,
  Crown,
  Menu,
  X,
} from 'lucide-react';
import { useState } from 'react';
import clsx from 'clsx';

const navigation = [
  { name: 'Dashboard', href: '/', icon: LayoutDashboard },
  { name: 'Players', href: '/players', icon: Users },
  { name: 'Squad Builder', href: '/squad-builder', icon: Puzzle },
  { name: 'Transfer Optimizer', href: '/transfer-optimizer', icon: ArrowRightLeft, tier: 'plus' },
  { name: 'Template Analysis', href: '/template-analysis', icon: BarChart3, tier: 'plus' },
  { name: 'Simulation', href: '/simulation', icon: PlayCircle, tier: 'elite' },
  { name: 'Fixtures', href: '/fixtures', icon: Calendar },
];

function TierBadge({ tier }: { tier: string }) {
  return (
    <span className={clsx(
      'ml-2 px-1.5 py-0.5 text-[10px] font-semibold uppercase rounded',
      tier === 'plus' && 'tier-plus',
      tier === 'elite' && 'tier-elite'
    )}>
      {tier}
    </span>
  );
}

export default function Layout() {
  const { user, logout } = useAuthStore();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const tierRank = (tier: string) => {
    switch (tier) {
      case 'elite': return 3;
      case 'plus': return 2;
      default: return 1;
    }
  };

  const userTierRank = tierRank(user?.subscriptionTier || 'free');

  return (
    <div className="min-h-screen bg-gray-900">
      {/* Mobile sidebar backdrop */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/50 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside className={clsx(
        'fixed inset-y-0 left-0 z-50 w-64 bg-fpl-gradient border-r border-gray-700 transform transition-transform lg:translate-x-0',
        sidebarOpen ? 'translate-x-0' : '-translate-x-full'
      )}>
        <div className="flex flex-col h-full">
          {/* Logo */}
          <div className="flex items-center justify-between h-16 px-4 border-b border-gray-700">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 bg-fpl-green rounded-lg flex items-center justify-center">
                <span className="text-fpl-purple font-bold text-lg">F</span>
              </div>
              <span className="text-xl font-bold text-white">FPL App</span>
            </div>
            <button
              className="lg:hidden text-gray-400 hover:text-white"
              onClick={() => setSidebarOpen(false)}
            >
              <X size={24} />
            </button>
          </div>

          {/* Navigation */}
          <nav className="flex-1 px-2 py-4 space-y-1 overflow-y-auto">
            {navigation.map((item) => {
              const requiredRank = item.tier ? tierRank(item.tier) : 1;
              const isLocked = requiredRank > userTierRank;
              
              return (
                <NavLink
                  key={item.name}
                  to={isLocked ? '/subscription' : item.href}
                  className={({ isActive }) => clsx(
                    'flex items-center px-3 py-2 rounded-lg transition-colors group',
                    isActive && !isLocked
                      ? 'bg-fpl-green/20 text-fpl-green'
                      : isLocked
                        ? 'text-gray-500 hover:text-gray-400 hover:bg-gray-800/50'
                        : 'text-gray-300 hover:text-white hover:bg-gray-800/50'
                  )}
                >
                  <item.icon size={20} className={clsx(
                    'mr-3',
                    isLocked && 'opacity-50'
                  )} />
                  <span className={isLocked ? 'opacity-50' : ''}>{item.name}</span>
                  {item.tier && <TierBadge tier={item.tier} />}
                </NavLink>
              );
            })}
          </nav>

          {/* User section */}
          <div className="p-4 border-t border-gray-700">
            {/* Subscription */}
            <NavLink
              to="/subscription"
              className={({ isActive }) => clsx(
                'flex items-center px-3 py-2 rounded-lg transition-colors mb-2',
                isActive
                  ? 'bg-fpl-green/20 text-fpl-green'
                  : 'text-gray-300 hover:text-white hover:bg-gray-800/50'
              )}
            >
              <CreditCard size={20} className="mr-3" />
              <span>Subscription</span>
            </NavLink>

            {/* User info */}
            <div className="flex items-center justify-between px-3 py-2">
              <div className="flex items-center">
                <div className="w-8 h-8 rounded-full bg-gray-700 flex items-center justify-center">
                  <span className="text-sm font-medium">
                    {user?.email?.[0].toUpperCase()}
                  </span>
                </div>
                <div className="ml-3">
                  <p className="text-sm font-medium text-white truncate max-w-[120px]">
                    {user?.email}
                  </p>
                  <div className="flex items-center">
                    {user?.subscriptionTier !== 'free' && (
                      <Crown size={12} className={clsx(
                        'mr-1',
                        user?.subscriptionTier === 'elite' ? 'text-purple-400' : 'text-amber-400'
                      )} />
                    )}
                    <span className={clsx(
                      'text-xs capitalize',
                      user?.subscriptionTier === 'elite' ? 'text-purple-400' :
                      user?.subscriptionTier === 'plus' ? 'text-amber-400' : 'text-gray-400'
                    )}>
                      {user?.subscriptionTier}
                    </span>
                  </div>
                </div>
              </div>
              <button
                onClick={handleLogout}
                className="text-gray-400 hover:text-white"
                title="Logout"
              >
                <LogOut size={18} />
              </button>
            </div>
          </div>
        </div>
      </aside>

      {/* Main content */}
      <div className="lg:pl-64">
        {/* Top bar */}
        <header className="h-16 bg-gray-800 border-b border-gray-700 flex items-center px-4 lg:px-6">
          <button
            className="lg:hidden text-gray-400 hover:text-white mr-4"
            onClick={() => setSidebarOpen(true)}
          >
            <Menu size={24} />
          </button>
          <div className="flex-1" />
          {/* Add any header content here */}
        </header>

        {/* Page content */}
        <main className="p-4 lg:p-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
