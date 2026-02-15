import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useQuery, useMutation } from '@apollo/client/react';
import { GET_SHIPMENTS, DELETE_SHIPMENT, TOGGLE_FLAG } from '../graphql/queries';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import Badge from '../components/ui/Badge';
import Button from '../components/ui/Button';
import Modal from '../components/ui/Modal';
import EmptyState from '../components/ui/EmptyState';
import { SkeletonCard, SkeletonTable } from '../components/ui/Skeleton';
import ShipmentDetail from '../components/shipments/ShipmentDetail';
import ShipmentForm from '../components/shipments/ShipmentForm';

const CARRIERS = ['FedEx', 'UPS', 'DHL', 'XPO Logistics', 'Old Dominion', 'Saia', 'Estes Express'];
const STATUSES = ['Pending', 'Picked Up', 'In Transit', 'Out for Delivery', 'Delivered', 'Delayed', 'Cancelled'];
const PRIORITIES = ['Standard', 'Express', 'Overnight'];

export default function Shipments() {
  const { isAdmin } = useAuth();
  const { addToast } = useToast();
  const [searchParams, setSearchParams] = useSearchParams();

  const [view, setView] = useState(() => localStorage.getItem('tms_view') || 'grid');
  const [selectedShipment, setSelectedShipment] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [editingShipment, setEditingShipment] = useState(null);
  const [deleteConfirm, setDeleteConfirm] = useState(null);
  const [flagInput, setFlagInput] = useState({ id: null, reason: '' });
  const [localShipments, setLocalShipments] = useState([]);

  // Filters from URL
  const status = searchParams.get('status') || '';
  const carrierName = searchParams.get('carrierName') || '';
  const priority = searchParams.get('priority') || '';
  const isFlagged = searchParams.get('isFlagged') === 'true' ? true : null;
  const search = searchParams.get('search') || '';
  const page = parseInt(searchParams.get('page') || '1', 10);
  const sortBy = searchParams.get('sortBy') || 'createdAt';
  const sortOrder = searchParams.get('sortOrder') || 'desc';

  const variables = {
    page, limit: 20, sortBy, sortOrder,
    ...(status && { status }),
    ...(carrierName && { carrierName }),
    ...(priority && { priority }),
    ...(isFlagged !== null && { isFlagged }),
    ...(search && { search }),
  };

  const { data, loading, refetch } = useQuery(GET_SHIPMENTS, { variables, fetchPolicy: 'cache-and-network' });

  // Sync query data into local state
  useEffect(() => {
    if (data?.shipments?.shipments) {
      setLocalShipments(data.shipments.shipments);
    }
  }, [data]);

  const [deleteShipment] = useMutation(DELETE_SHIPMENT, {
    onCompleted: () => {
      addToast('Shipment deleted', 'success');
      setDeleteConfirm(null);
      refetch();
    },
    onError: (err) => addToast(err.message, 'error'),
  });

  const [toggleFlag] = useMutation(TOGGLE_FLAG, {
    onCompleted: (result) => {
      const updated = result.toggleFlag;
      addToast(updated.isFlagged ? 'Shipment flagged' : 'Flag removed', 'success');
      setFlagInput({ id: null, reason: '' });
      // Update local state immediately
      setLocalShipments((prev) =>
        prev.map((s) =>
          s.id === updated.id ? { ...s, isFlagged: updated.isFlagged, flagReason: updated.flagReason } : s
        )
      );
      // Also update the detail modal if open
      setSelectedShipment((prev) =>
        prev && prev.id === updated.id ? { ...prev, isFlagged: updated.isFlagged, flagReason: updated.flagReason } : prev
      );
    },
    onError: (err) => addToast(err.message, 'error'),
  });

  useEffect(() => {
    localStorage.setItem('tms_view', view);
  }, [view]);

  const shipments = localShipments;
  const pageInfo = data?.shipments?.pageInfo;
  const totalCount = data?.shipments?.totalCount || 0;

  function setFilter(key, value) {
    setSearchParams((prev) => {
      if (value) prev.set(key, value);
      else prev.delete(key);
      prev.delete('page');
      return prev;
    });
  }

  function clearFilters() {
    setSearchParams({});
  }

  function setPage(p) {
    setSearchParams((prev) => { prev.set('page', String(p)); return prev; });
  }

  function handleSort(field) {
    setSearchParams((prev) => {
      const currentSort = prev.get('sortBy');
      const currentOrder = prev.get('sortOrder') || 'desc';
      if (currentSort === field) {
        prev.set('sortOrder', currentOrder === 'asc' ? 'desc' : 'asc');
      } else {
        prev.set('sortBy', field);
        prev.set('sortOrder', 'asc');
      }
      return prev;
    });
  }

  function SortHeader({ field, children }) {
    const active = sortBy === field;
    return (
      <th
        className="px-4 py-3 text-left text-xs font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wider cursor-pointer hover:text-slate-700 dark:hover:text-slate-200 select-none"
        onClick={() => handleSort(field)}
      >
        <span className="flex items-center gap-1">
          {children}
          {active && (
            <svg className={`w-3 h-3 ${sortOrder === 'desc' ? 'rotate-180' : ''}`} fill="currentColor" viewBox="0 0 20 20">
              <path d="M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z" />
            </svg>
          )}
        </span>
      </th>
    );
  }

  const hasFilters = status || carrierName || priority || isFlagged || search;

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Shipments</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">{totalCount} total</p>
        </div>
        <div className="flex items-center gap-2">
          {/* View toggle */}
          <div className="flex bg-slate-100 dark:bg-slate-700 rounded-lg p-0.5">
            <button
              onClick={() => setView('grid')}
              className={`p-1.5 rounded-md ${view === 'grid' ? 'bg-white dark:bg-slate-600 shadow-sm' : ''}`}
              title="Table view"
            >
              <svg className="w-4 h-4 text-slate-600 dark:text-slate-300" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 12h16.5m-16.5 3.75h16.5M3.75 19.5h16.5M5.625 4.5h12.75a1.875 1.875 0 010 3.75H5.625a1.875 1.875 0 010-3.75z" />
              </svg>
            </button>
            <button
              onClick={() => setView('tile')}
              className={`p-1.5 rounded-md ${view === 'tile' ? 'bg-white dark:bg-slate-600 shadow-sm' : ''}`}
              title="Card view"
            >
              <svg className="w-4 h-4 text-slate-600 dark:text-slate-300" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 6A2.25 2.25 0 016 3.75h2.25A2.25 2.25 0 0110.5 6v2.25a2.25 2.25 0 01-2.25 2.25H6a2.25 2.25 0 01-2.25-2.25V6zM3.75 15.75A2.25 2.25 0 016 13.5h2.25a2.25 2.25 0 012.25 2.25V18a2.25 2.25 0 01-2.25 2.25H6A2.25 2.25 0 013.75 18v-2.25zM13.5 6a2.25 2.25 0 012.25-2.25H18A2.25 2.25 0 0120.25 6v2.25A2.25 2.25 0 0118 10.5h-2.25a2.25 2.25 0 01-2.25-2.25V6zM13.5 15.75a2.25 2.25 0 012.25-2.25H18a2.25 2.25 0 012.25 2.25V18A2.25 2.25 0 0118 20.25h-2.25A2.25 2.25 0 0113.5 18v-2.25z" />
              </svg>
            </button>
          </div>

          {isAdmin && (
            <Button onClick={() => { setEditingShipment(null); setShowForm(true); }}>
              + New Shipment
            </Button>
          )}
        </div>
      </div>

      {/* Filter bar */}
      <div className="flex flex-wrap items-center gap-2">
        <select
          value={status}
          onChange={(e) => setFilter('status', e.target.value)}
          className="px-3 py-2 bg-white dark:bg-slate-700 border border-slate-300 dark:border-slate-600 rounded-lg text-sm text-slate-700 dark:text-slate-200"
        >
          <option value="">All Statuses</option>
          {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>

        <select
          value={carrierName}
          onChange={(e) => setFilter('carrierName', e.target.value)}
          className="px-3 py-2 bg-white dark:bg-slate-700 border border-slate-300 dark:border-slate-600 rounded-lg text-sm text-slate-700 dark:text-slate-200"
        >
          <option value="">All Carriers</option>
          {CARRIERS.map((c) => <option key={c} value={c}>{c}</option>)}
        </select>

        <select
          value={priority}
          onChange={(e) => setFilter('priority', e.target.value)}
          className="px-3 py-2 bg-white dark:bg-slate-700 border border-slate-300 dark:border-slate-600 rounded-lg text-sm text-slate-700 dark:text-slate-200"
        >
          <option value="">All Priorities</option>
          {PRIORITIES.map((p) => <option key={p} value={p}>{p}</option>)}
        </select>

        {hasFilters && (
          <Button variant="ghost" size="sm" onClick={clearFilters}>
            Clear filters
          </Button>
        )}
      </div>

      {/* Content */}
      {loading && !data ? (
        view === 'grid' ? <SkeletonTable rows={8} /> : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {[1,2,3,4,5,6].map((i) => <SkeletonCard key={i} />)}
          </div>
        )
      ) : shipments.length === 0 ? (
        <EmptyState />
      ) : view === 'grid' ? (
        /* Grid / Table view */
        <div className="bg-white dark:bg-slate-800 rounded-lg border border-slate-200 dark:border-slate-700 overflow-x-auto">
          <table className="w-full min-w-[800px]">
            <thead className="border-b border-slate-200 dark:border-slate-700">
              <tr>
                <SortHeader field="trackingNumber">Tracking #</SortHeader>
                <SortHeader field="shipperName">Shipper</SortHeader>
                <th className="px-4 py-3 text-left text-xs font-medium text-slate-500 dark:text-slate-400 uppercase">Carrier</th>
                <SortHeader field="status">Status</SortHeader>
                <th className="px-4 py-3 text-left text-xs font-medium text-slate-500 dark:text-slate-400 uppercase">Route</th>
                <SortHeader field="rate">Rate</SortHeader>
                <th className="px-4 py-3 text-left text-xs font-medium text-slate-500 dark:text-slate-400 uppercase">Priority</th>
                <th className="px-4 py-3 text-right text-xs font-medium text-slate-500 dark:text-slate-400 uppercase">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-700">
              {shipments.map((s) => (
                <tr
                  key={s.id}
                  className="hover:bg-slate-50 dark:hover:bg-slate-700/50 transition-colors cursor-pointer"
                  onClick={() => setSelectedShipment(s)}
                >
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-1.5">
                      <span className="text-sm font-medium text-slate-900 dark:text-white">{s.trackingNumber}</span>
                      {s.isFlagged && (
                        <svg className="w-3.5 h-3.5 text-orange-500" fill="currentColor" viewBox="0 0 24 24">
                          <path d="M3 3v1.5M3 21v-6m0 0l2.77-.693a9 9 0 016.208.682l.108.054a9 9 0 006.086.71l3.114-.732a48.524 48.524 0 01-.005-10.499l-3.11.732a9 9 0 01-6.085-.711l-.108-.054a9 9 0 00-6.208-.682L3 4.5M3 15V4.5" />
                        </svg>
                      )}
                    </div>
                  </td>
                  <td className="px-4 py-3 text-sm text-slate-600 dark:text-slate-300">{s.shipperName}</td>
                  <td className="px-4 py-3 text-sm text-slate-600 dark:text-slate-300">{s.carrierName}</td>
                  <td className="px-4 py-3"><Badge>{s.status}</Badge></td>
                  <td className="px-4 py-3 text-sm text-slate-500 dark:text-slate-400">
                    {s.pickupLocation?.city}, {s.pickupLocation?.state} → {s.deliveryLocation?.city}, {s.deliveryLocation?.state}
                  </td>
                  <td className="px-4 py-3 text-sm font-medium text-slate-900 dark:text-white">
                    ${s.rate?.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </td>
                  <td className="px-4 py-3"><Badge variant="priority">{s.priority}</Badge></td>
                  <td className="px-4 py-3 text-right" onClick={(e) => e.stopPropagation()}>
                    <div className="flex items-center justify-end gap-1">
                      <button
                        onClick={() => toggleFlag({ variables: { id: s.id, reason: '' } })}
                        className={`p-1 rounded ${s.isFlagged ? 'text-orange-500' : 'text-slate-400 hover:text-orange-500'}`}
                        title={s.isFlagged ? 'Remove flag' : 'Flag'}
                      >
                        <svg className="w-4 h-4" fill={s.isFlagged ? 'currentColor' : 'none'} viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                          <path strokeLinecap="round" strokeLinejoin="round" d="M3 3v1.5M3 21v-6m0 0l2.77-.693a9 9 0 016.208.682l.108.054a9 9 0 006.086.71l3.114-.732a48.524 48.524 0 01-.005-10.499l-3.11.732a9 9 0 01-6.085-.711l-.108-.054a9 9 0 00-6.208-.682L3 4.5M3 15V4.5" />
                        </svg>
                      </button>
                      {isAdmin && (
                        <>
                          <button
                            onClick={() => { setEditingShipment(s); setShowForm(true); }}
                            className="p-1 rounded text-slate-400 hover:text-blue-600"
                            title="Edit"
                          >
                            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                              <path strokeLinecap="round" strokeLinejoin="round" d="M16.862 4.487l1.687-1.688a1.875 1.875 0 112.652 2.652L10.582 16.07a4.5 4.5 0 01-1.897 1.13L6 18l.8-2.685a4.5 4.5 0 011.13-1.897l8.932-8.931zm0 0L19.5 7.125M18 14v4.75A2.25 2.25 0 0115.75 21H5.25A2.25 2.25 0 013 18.75V8.25A2.25 2.25 0 015.25 6H10" />
                            </svg>
                          </button>
                          <button
                            onClick={() => setDeleteConfirm(s)}
                            className="p-1 rounded text-slate-400 hover:text-red-600"
                            title="Delete"
                          >
                            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                              <path strokeLinecap="round" strokeLinejoin="round" d="M14.74 9l-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 01-2.244 2.077H8.084a2.25 2.25 0 01-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 00-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 013.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 00-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 00-7.5 0" />
                            </svg>
                          </button>
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        /* Tile / Card view */
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4 gap-4">
          {shipments.map((s) => (
            <div
              key={s.id}
              className="card-hover bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 p-4 cursor-pointer group"
              onClick={() => setSelectedShipment(s)}
            >
              <div className="flex items-start justify-between mb-3">
                <div>
                  <div className="flex items-center gap-1.5">
                    <span className="text-sm font-semibold text-slate-900 dark:text-white">{s.trackingNumber}</span>
                    {s.isFlagged && (
                      <svg className="w-3.5 h-3.5 text-orange-500" fill="currentColor" viewBox="0 0 24 24">
                        <path d="M3 3v1.5M3 21v-6m0 0l2.77-.693a9 9 0 016.208.682l.108.054a9 9 0 006.086.71l3.114-.732a48.524 48.524 0 01-.005-10.499l-3.11.732a9 9 0 01-6.085-.711l-.108-.054a9 9 0 00-6.208-.682L3 4.5M3 15V4.5" />
                      </svg>
                    )}
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{s.carrierName}</p>
                </div>
                <Badge>{s.status}</Badge>
              </div>

              <p className="text-sm text-slate-700 dark:text-slate-300 mb-1">{s.shipperName}</p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {s.pickupLocation?.city}, {s.pickupLocation?.state} → {s.deliveryLocation?.city}, {s.deliveryLocation?.state}
              </p>

              <div className="flex items-center justify-between mt-3 pt-3 border-t border-slate-100 dark:border-slate-700">
                <span className="text-sm font-semibold text-slate-900 dark:text-white">
                  ${s.rate?.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </span>
                <Badge variant="priority">{s.priority}</Badge>
              </div>

              {/* Hover actions */}
              <div className="hidden group-hover:flex items-center gap-1 mt-2 pt-2 border-t border-slate-100 dark:border-slate-700" onClick={(e) => e.stopPropagation()}>
                <button
                  onClick={() => toggleFlag({ variables: { id: s.id, reason: '' } })}
                  className={`p-1 rounded text-xs ${s.isFlagged ? 'text-orange-500' : 'text-slate-400 hover:text-orange-500'}`}
                >
                  {s.isFlagged ? 'Unflag' : 'Flag'}
                </button>
                {isAdmin && (
                  <>
                    <button
                      onClick={() => { setEditingShipment(s); setShowForm(true); }}
                      className="p-1 rounded text-xs text-slate-400 hover:text-blue-600"
                    >
                      Edit
                    </button>
                    <button
                      onClick={() => setDeleteConfirm(s)}
                      className="p-1 rounded text-xs text-slate-400 hover:text-red-600"
                    >
                      Delete
                    </button>
                  </>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Pagination */}
      {pageInfo && pageInfo.totalPages > 1 && (
        <div className="flex items-center justify-between bg-white dark:bg-slate-800 rounded-lg border border-slate-200 dark:border-slate-700 px-4 py-3">
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Page {pageInfo.currentPage} of {pageInfo.totalPages}
          </p>
          <div className="flex gap-2">
            <Button
              variant="secondary"
              size="sm"
              disabled={!pageInfo.hasPreviousPage}
              onClick={() => setPage(pageInfo.currentPage - 1)}
            >
              Previous
            </Button>
            <Button
              variant="secondary"
              size="sm"
              disabled={!pageInfo.hasNextPage}
              onClick={() => setPage(pageInfo.currentPage + 1)}
            >
              Next
            </Button>
          </div>
        </div>
      )}

      {/* Detail modal */}
      {selectedShipment && (
        <ShipmentDetail
          shipment={selectedShipment}
          onClose={() => setSelectedShipment(null)}
          onEdit={(s) => { setSelectedShipment(null); setEditingShipment(s); setShowForm(true); }}
          onFlag={(id) => toggleFlag({ variables: { id, reason: '' } })}
        />
      )}

      {/* Create/Edit form modal */}
      {showForm && (
        <ShipmentForm
          shipment={editingShipment}
          onClose={() => { setShowForm(false); setEditingShipment(null); }}
          onSaved={() => { setShowForm(false); setEditingShipment(null); refetch(); }}
        />
      )}

      {/* Delete confirmation */}
      {deleteConfirm && (
        <Modal open={true} onClose={() => setDeleteConfirm(null)} title="Delete Shipment" size="md">
          <p className="text-sm text-slate-600 dark:text-slate-300 mb-4">
            Are you sure you want to delete shipment <strong>{deleteConfirm.trackingNumber}</strong>? This action cannot be undone.
          </p>
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setDeleteConfirm(null)}>Cancel</Button>
            <Button
              variant="danger"
              onClick={() => deleteShipment({ variables: { id: deleteConfirm.id } })}
            >
              Delete
            </Button>
          </div>
        </Modal>
      )}
    </div>
  );
}
