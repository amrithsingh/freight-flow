import Modal from '../ui/Modal';
import Badge from '../ui/Badge';
import Button from '../ui/Button';
import { useAuth } from '../../context/AuthContext';

const statusSteps = ['Pending', 'Picked Up', 'In Transit', 'Out for Delivery', 'Delivered'];

export default function ShipmentDetail({ shipment, onClose, onEdit, onFlag }) {
  const { isAdmin } = useAuth();
  const s = shipment;

  const currentStepIndex = statusSteps.indexOf(s.status);
  const isTerminal = s.status === 'Cancelled' || s.status === 'Delayed';

  function formatDate(iso) {
    if (!iso) return '—';
    return new Date(iso).toLocaleDateString('en-US', {
      year: 'numeric', month: 'short', day: 'numeric',
    });
  }

  function formatDateTime(iso) {
    if (!iso) return '—';
    return new Date(iso).toLocaleString('en-US', {
      year: 'numeric', month: 'short', day: 'numeric',
      hour: '2-digit', minute: '2-digit',
    });
  }

  return (
    <Modal open={true} onClose={onClose} title={s.trackingNumber} size="xl">
      <div className="space-y-6">
        {/* Status timeline */}
        <div>
          <h3 className="text-sm font-medium text-slate-500 dark:text-slate-400 mb-3">Status Progress</h3>
          {isTerminal ? (
            <div className="flex items-center gap-2">
              <Badge>{s.status}</Badge>
              {s.status === 'Delayed' && <span className="text-sm text-orange-600 dark:text-orange-400">Shipment is delayed</span>}
              {s.status === 'Cancelled' && <span className="text-sm text-red-600 dark:text-red-400">Shipment has been cancelled</span>}
            </div>
          ) : (
            <div className="flex items-center gap-1">
              {statusSteps.map((step, i) => {
                const done = i <= currentStepIndex;
                const isCurrent = i === currentStepIndex;
                return (
                  <div key={step} className="flex items-center flex-1">
                    <div className="flex flex-col items-center flex-1">
                      <div
                        className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-medium border-2 ${
                          done
                            ? 'bg-blue-600 border-blue-600 text-white'
                            : 'bg-white dark:bg-slate-700 border-slate-300 dark:border-slate-600 text-slate-400'
                        } ${isCurrent ? 'ring-2 ring-blue-300 dark:ring-blue-800' : ''}`}
                      >
                        {done ? (
                          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                            <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                          </svg>
                        ) : (
                          i + 1
                        )}
                      </div>
                      <span className={`text-[10px] mt-1 text-center ${done ? 'text-blue-600 dark:text-blue-400 font-medium' : 'text-slate-400'}`}>
                        {step}
                      </span>
                    </div>
                    {i < statusSteps.length - 1 && (
                      <div className={`h-0.5 flex-1 mx-1 ${i < currentStepIndex ? 'bg-blue-600' : 'bg-slate-200 dark:bg-slate-700'}`} />
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Details grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
          <Section title="Shipment Info">
            <Field label="Shipper" value={s.shipperName} />
            <Field label="Contact" value={s.shipperContact} />
            <Field label="Carrier" value={s.carrierName} />
            <Field label="Type" value={s.shipmentType} />
            <Field label="Priority"><Badge variant="priority">{s.priority}</Badge></Field>
          </Section>

          <Section title="Shipping Details">
            <Field label="Weight" value={s.weight ? `${s.weight} lbs` : '—'} />
            <Field label="Dimensions" value={s.dimensions ? `${s.dimensions.length} x ${s.dimensions.width} x ${s.dimensions.height} in` : '—'} />
            <Field label="Rate" value={s.rate ? `$${s.rate.toLocaleString(undefined, { minimumFractionDigits: 2 })}` : '—'} />
            <Field label="Est. Delivery" value={formatDate(s.estimatedDelivery)} />
            <Field label="Actual Delivery" value={formatDate(s.actualDelivery)} />
          </Section>

          <Section title="Pickup Location">
            <p className="text-sm text-slate-700 dark:text-slate-300">
              {s.pickupLocation?.address}<br />
              {s.pickupLocation?.city}, {s.pickupLocation?.state} {s.pickupLocation?.zipCode}<br />
              {s.pickupLocation?.country}
            </p>
          </Section>

          <Section title="Delivery Location">
            <p className="text-sm text-slate-700 dark:text-slate-300">
              {s.deliveryLocation?.address}<br />
              {s.deliveryLocation?.city}, {s.deliveryLocation?.state} {s.deliveryLocation?.zipCode}<br />
              {s.deliveryLocation?.country}
            </p>
          </Section>
        </div>

        {/* Flag info */}
        {s.isFlagged && (
          <div className="bg-orange-50 dark:bg-orange-900/20 border border-orange-200 dark:border-orange-800 rounded-lg p-3">
            <div className="flex items-center gap-2">
              <svg className="w-4 h-4 text-orange-500" fill="currentColor" viewBox="0 0 24 24">
                <path d="M3 3v1.5M3 21v-6m0 0l2.77-.693a9 9 0 016.208.682l.108.054a9 9 0 006.086.71l3.114-.732a48.524 48.524 0 01-.005-10.499l-3.11.732a9 9 0 01-6.085-.711l-.108-.054a9 9 0 00-6.208-.682L3 4.5M3 15V4.5" />
              </svg>
              <span className="text-sm font-medium text-orange-700 dark:text-orange-400">Flagged</span>
            </div>
            {s.flagReason && (
              <p className="text-sm text-orange-600 dark:text-orange-300 mt-1">{s.flagReason}</p>
            )}
          </div>
        )}

        {/* Notes */}
        {s.notes && (
          <div>
            <h3 className="text-sm font-medium text-slate-500 dark:text-slate-400 mb-1">Notes</h3>
            <p className="text-sm text-slate-700 dark:text-slate-300">{s.notes}</p>
          </div>
        )}

        {/* Timestamps */}
        <div className="text-xs text-slate-400 space-y-0.5">
          <p>Created: {formatDateTime(s.createdAt)}</p>
          <p>Updated: {formatDateTime(s.updatedAt)}</p>
        </div>

        {/* Actions */}
        <div className="flex items-center gap-2 pt-2 border-t border-slate-200 dark:border-slate-700">
          <Button
            variant={s.isFlagged ? 'secondary' : 'ghost'}
            size="sm"
            onClick={() => onFlag(s.id)}
          >
            {s.isFlagged ? 'Remove Flag' : 'Flag Shipment'}
          </Button>
          {isAdmin && (
            <Button variant="secondary" size="sm" onClick={() => onEdit(s)}>
              Edit
            </Button>
          )}
        </div>
      </div>
    </Modal>
  );
}

function Section({ title, children }) {
  return (
    <div>
      <h3 className="text-sm font-medium text-slate-500 dark:text-slate-400 mb-2">{title}</h3>
      <div className="space-y-1.5">{children}</div>
    </div>
  );
}

function Field({ label, value, children }) {
  return (
    <div className="flex items-start justify-between gap-2">
      <span className="text-xs text-slate-400 shrink-0">{label}</span>
      {children || <span className="text-sm text-slate-700 dark:text-slate-300 text-right">{value || '—'}</span>}
    </div>
  );
}
