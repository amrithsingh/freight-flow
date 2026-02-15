import { useState } from 'react';
import { useMutation } from '@apollo/client/react';
import { CREATE_SHIPMENT, UPDATE_SHIPMENT } from '../../graphql/queries';
import { useToast } from '../../context/ToastContext';
import Modal from '../ui/Modal';
import Button from '../ui/Button';

const CARRIERS = ['FedEx', 'UPS', 'DHL', 'XPO Logistics', 'Old Dominion', 'Saia', 'Estes Express'];
const STATUSES = ['Pending', 'Picked Up', 'In Transit', 'Out for Delivery', 'Delivered', 'Delayed', 'Cancelled'];
const PRIORITIES = ['Standard', 'Express', 'Overnight'];
const TYPES = ['LTL', 'FTL', 'Parcel', 'Freight'];

function toDateInput(iso) {
  if (!iso) return '';
  return new Date(iso).toISOString().slice(0, 10);
}

export default function ShipmentForm({ shipment, onClose, onSaved }) {
  const isEdit = !!shipment;
  const { addToast } = useToast();

  const [form, setForm] = useState({
    shipperName: shipment?.shipperName || '',
    shipperContact: shipment?.shipperContact || '',
    carrierName: shipment?.carrierName || 'FedEx',
    status: shipment?.status || 'Pending',
    priority: shipment?.priority || 'Standard',
    shipmentType: shipment?.shipmentType || 'Parcel',
    weight: shipment?.weight || '',
    rate: shipment?.rate || '',
    estimatedDelivery: toDateInput(shipment?.estimatedDelivery),
    actualDelivery: toDateInput(shipment?.actualDelivery),
    notes: shipment?.notes || '',
    pickupAddress: shipment?.pickupLocation?.address || '',
    pickupCity: shipment?.pickupLocation?.city || '',
    pickupState: shipment?.pickupLocation?.state || '',
    pickupZip: shipment?.pickupLocation?.zipCode || '',
    deliveryAddress: shipment?.deliveryLocation?.address || '',
    deliveryCity: shipment?.deliveryLocation?.city || '',
    deliveryState: shipment?.deliveryLocation?.state || '',
    deliveryZip: shipment?.deliveryLocation?.zipCode || '',
    dimLength: shipment?.dimensions?.length || '',
    dimWidth: shipment?.dimensions?.width || '',
    dimHeight: shipment?.dimensions?.height || '',
  });

  const [createShipment, { loading: creating }] = useMutation(CREATE_SHIPMENT, {
    onCompleted: () => { addToast('Shipment created', 'success'); onSaved(); },
    onError: (err) => addToast(err.message, 'error'),
  });

  const [updateShipment, { loading: updating }] = useMutation(UPDATE_SHIPMENT, {
    onCompleted: () => { addToast('Shipment updated', 'success'); onSaved(); },
    onError: (err) => addToast(err.message, 'error'),
  });

  const loading = creating || updating;

  function handleChange(e) {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  }

  function handleSubmit(e) {
    e.preventDefault();

    const input = {
      shipperName: form.shipperName,
      shipperContact: form.shipperContact,
      carrierName: form.carrierName,
      status: form.status,
      priority: form.priority,
      shipmentType: form.shipmentType,
      weight: form.weight ? parseFloat(form.weight) : null,
      rate: form.rate ? parseFloat(form.rate) : null,
      estimatedDelivery: form.estimatedDelivery || null,
      actualDelivery: form.actualDelivery || null,
      notes: form.notes,
      pickupLocation: {
        address: form.pickupAddress,
        city: form.pickupCity,
        state: form.pickupState,
        zipCode: form.pickupZip,
        country: 'USA',
      },
      deliveryLocation: {
        address: form.deliveryAddress,
        city: form.deliveryCity,
        state: form.deliveryState,
        zipCode: form.deliveryZip,
        country: 'USA',
      },
      dimensions: {
        length: form.dimLength ? parseFloat(form.dimLength) : null,
        width: form.dimWidth ? parseFloat(form.dimWidth) : null,
        height: form.dimHeight ? parseFloat(form.dimHeight) : null,
      },
    };

    if (isEdit) {
      updateShipment({ variables: { id: shipment.id, input } });
    } else {
      createShipment({ variables: { input } });
    }
  }

  return (
    <Modal
      open={true}
      onClose={onClose}
      title={isEdit ? `Edit ${shipment.trackingNumber}` : 'New Shipment'}
      size="xl"
    >
      <form onSubmit={handleSubmit} className="space-y-5">
        {/* Shipper info */}
        <fieldset>
          <legend className="text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">Shipper</legend>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input label="Shipper Name" name="shipperName" value={form.shipperName} onChange={handleChange} required />
            <Input label="Contact Email" name="shipperContact" value={form.shipperContact} onChange={handleChange} type="email" />
          </div>
        </fieldset>

        {/* Shipment details */}
        <fieldset>
          <legend className="text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">Shipment Details</legend>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <Select label="Carrier" name="carrierName" value={form.carrierName} onChange={handleChange} options={CARRIERS} />
            <Select label="Status" name="status" value={form.status} onChange={handleChange} options={STATUSES} />
            <Select label="Priority" name="priority" value={form.priority} onChange={handleChange} options={PRIORITIES} />
            <Select label="Type" name="shipmentType" value={form.shipmentType} onChange={handleChange} options={TYPES} />
          </div>
        </fieldset>

        {/* Weight, dimensions, rate */}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
          <Input label="Weight (lbs)" name="weight" value={form.weight} onChange={handleChange} type="number" step="0.01" />
          <Input label="Length (in)" name="dimLength" value={form.dimLength} onChange={handleChange} type="number" />
          <Input label="Width (in)" name="dimWidth" value={form.dimWidth} onChange={handleChange} type="number" />
          <Input label="Height (in)" name="dimHeight" value={form.dimHeight} onChange={handleChange} type="number" />
          <Input label="Rate ($)" name="rate" value={form.rate} onChange={handleChange} type="number" step="0.01" />
        </div>

        {/* Pickup location */}
        <fieldset>
          <legend className="text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">Pickup Location</legend>
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
            <div className="sm:col-span-2">
              <Input label="Address" name="pickupAddress" value={form.pickupAddress} onChange={handleChange} />
            </div>
            <Input label="City" name="pickupCity" value={form.pickupCity} onChange={handleChange} />
            <div className="grid grid-cols-2 gap-3">
              <Input label="State" name="pickupState" value={form.pickupState} onChange={handleChange} maxLength={2} />
              <Input label="ZIP" name="pickupZip" value={form.pickupZip} onChange={handleChange} />
            </div>
          </div>
        </fieldset>

        {/* Delivery location */}
        <fieldset>
          <legend className="text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">Delivery Location</legend>
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
            <div className="sm:col-span-2">
              <Input label="Address" name="deliveryAddress" value={form.deliveryAddress} onChange={handleChange} />
            </div>
            <Input label="City" name="deliveryCity" value={form.deliveryCity} onChange={handleChange} />
            <div className="grid grid-cols-2 gap-3">
              <Input label="State" name="deliveryState" value={form.deliveryState} onChange={handleChange} maxLength={2} />
              <Input label="ZIP" name="deliveryZip" value={form.deliveryZip} onChange={handleChange} />
            </div>
          </div>
        </fieldset>

        {/* Dates */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Input label="Est. Delivery" name="estimatedDelivery" value={form.estimatedDelivery} onChange={handleChange} type="date" />
          <Input label="Actual Delivery" name="actualDelivery" value={form.actualDelivery} onChange={handleChange} type="date" />
        </div>

        {/* Notes */}
        <div>
          <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">Notes</label>
          <textarea
            name="notes"
            value={form.notes}
            onChange={handleChange}
            rows={2}
            className="w-full px-3 py-2 bg-white dark:bg-slate-700 border border-slate-300 dark:border-slate-600 rounded-lg text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>

        {/* Actions */}
        <div className="flex justify-end gap-2 pt-2 border-t border-slate-200 dark:border-slate-700">
          <Button type="button" variant="secondary" onClick={onClose}>Cancel</Button>
          <Button type="submit" disabled={loading}>
            {loading ? 'Saving...' : isEdit ? 'Update Shipment' : 'Create Shipment'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}

function Input({ label, className = '', ...props }) {
  return (
    <div className={className}>
      <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">{label}</label>
      <input
        {...props}
        className="w-full px-3 py-2 bg-white dark:bg-slate-700 border border-slate-300 dark:border-slate-600 rounded-lg text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
      />
    </div>
  );
}

function Select({ label, options, ...props }) {
  return (
    <div>
      <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">{label}</label>
      <select
        {...props}
        className="w-full px-3 py-2 bg-white dark:bg-slate-700 border border-slate-300 dark:border-slate-600 rounded-lg text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
      >
        {options.map((o) => <option key={o} value={o}>{o}</option>)}
      </select>
    </div>
  );
}
