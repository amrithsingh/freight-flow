import { useQuery } from '@apollo/client/react';
import { Link } from 'react-router-dom';
import { GET_DASHBOARD_STATS, GET_SHIPMENTS } from '../graphql/queries';
import { useAuth } from '../context/AuthContext';
import Badge from '../components/ui/Badge';
import Skeleton from '../components/ui/Skeleton';

const statCards = [
  { key: 'totalShipments', label: 'Total Shipments', color: 'from-blue-500 to-blue-600', link: '/shipments', icon: BoxIcon },
  { key: 'inTransit', label: 'In Transit', color: 'from-indigo-500 to-indigo-600', link: '/shipments?status=In Transit', icon: TruckIcon },
  { key: 'deliveredToday', label: 'Delivered Today', color: 'from-emerald-500 to-emerald-600', link: '/shipments?status=Delivered', icon: CheckIcon },
  { key: 'flagged', label: 'Flagged', color: 'from-orange-500 to-orange-600', link: '/shipments?isFlagged=true', icon: FlagSmIcon },
];

export default function Dashboard() {
  const { user, isAdmin } = useAuth();
  const { data: statsData, loading: statsLoading, error: statsError } = useQuery(GET_DASHBOARD_STATS, {
    fetchPolicy: 'network-only',
  });
  const { data: recentData, loading: recentLoading } = useQuery(GET_SHIPMENTS, {
    variables: { page: 1, limit: 5, sortBy: 'createdAt', sortOrder: 'desc' },
    fetchPolicy: 'network-only',
  });

  const stats = statsData?.dashboardStats;
  const recent = recentData?.shipments?.shipments || [];

  return (
    <div className="space-y-6">
      {/* Greeting */}
      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
          Welcome back, {user?.name?.split(' ')[0]}
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
          {isAdmin ? 'Admin overview' : 'Employee dashboard'} &mdash; here\u2019s what\u2019s happening with your shipments.
        </p>
      </div>

      {/* Stat cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {statCards.map((card) => (
          <Link
            key={card.key}
            to={card.link}
            className="card-hover bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 p-5 block"
          >
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-500 dark:text-slate-400">{card.label}</p>
                {statsLoading ? (
                  <Skeleton className="h-8 w-16 mt-1" />
                ) : statsError ? (
                  <p className="text-sm text-red-500 mt-1">Error</p>
                ) : (
                  <p className="text-3xl font-bold text-slate-900 dark:text-white mt-1">
                    {stats?.[card.key] ?? 0}
                  </p>
                )}
              </div>
              <div className={`bg-gradient-to-br ${card.color} w-12 h-12 rounded-xl flex items-center justify-center shadow-sm`}>
                <card.icon className="w-6 h-6 text-white" />
              </div>
            </div>
          </Link>
        ))}
      </div>

      {/* Recent shipments */}
      <div className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700">
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200 dark:border-slate-700">
          <h2 className="font-semibold text-slate-900 dark:text-white">Recent Shipments</h2>
          <Link
            to="/shipments"
            className="text-sm text-blue-600 dark:text-blue-400 hover:underline font-medium"
          >
            View all
          </Link>
        </div>

        {recentLoading ? (
          <div className="p-5 space-y-3">
            {[1, 2, 3, 4, 5].map((i) => (
              <Skeleton key={i} className="h-12 w-full" />
            ))}
          </div>
        ) : recent.length === 0 ? (
          <div className="px-5 py-10 text-center text-sm text-slate-400">No shipments yet.</div>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-700">
            {recent.map((s) => (
              <Link
                key={s.id}
                to="/shipments"
                className="flex items-center justify-between px-5 py-3.5 hover:bg-slate-50 dark:hover:bg-slate-700/50 transition-colors"
              >
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-medium text-slate-900 dark:text-white">
                      {s.trackingNumber}
                    </span>
                    {s.isFlagged && (
                      <svg className="w-4 h-4 text-orange-500 shrink-0" fill="currentColor" viewBox="0 0 24 24">
                        <path d="M3 3v1.5M3 21v-6m0 0l2.77-.693a9 9 0 016.208.682l.108.054a9 9 0 006.086.71l3.114-.732a48.524 48.524 0 01-.005-10.499l-3.11.732a9 9 0 01-6.085-.711l-.108-.054a9 9 0 00-6.208-.682L3 4.5M3 15V4.5" />
                      </svg>
                    )}
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    {s.shipperName} &middot; {s.carrierName}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-xs text-slate-400 hidden sm:block">
                    {s.pickupLocation?.city} → {s.deliveryLocation?.city}
                  </span>
                  <Badge>{s.status}</Badge>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function BoxIcon({ className }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
    </svg>
  );
}

function TruckIcon({ className }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M8.25 18.75a1.5 1.5 0 01-3 0m3 0a1.5 1.5 0 00-3 0m3 0h6m-9 0H3.375a1.125 1.125 0 01-1.125-1.125V14.25m17.25 4.5a1.5 1.5 0 01-3 0m3 0a1.5 1.5 0 00-3 0m3 0h1.125c.621 0 1.129-.504 1.09-1.124a17.902 17.902 0 00-3.213-9.193 2.056 2.056 0 00-1.58-.86H14.25M16.5 18.75h-2.25m0-11.177v-.958c0-.568-.422-1.048-.987-1.106a48.554 48.554 0 00-10.026 0 1.106 1.106 0 00-.987 1.106v7.635m12-6.677v6.677m0 4.5v-4.5m0 0h-12" />
    </svg>
  );
}

function CheckIcon({ className }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
    </svg>
  );
}

function FlagSmIcon({ className }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M3 3v1.5M3 21v-6m0 0l2.77-.693a9 9 0 016.208.682l.108.054a9 9 0 006.086.71l3.114-.732a48.524 48.524 0 01-.005-10.499l-3.11.732a9 9 0 01-6.085-.711l-.108-.054a9 9 0 00-6.208-.682L3 4.5M3 15V4.5" />
    </svg>
  );
}
