import './ParcelCard.css';

const STATUS_COLOR_MAP = {
  booked: {
    label: 'Booked',
    backgroundColor: '#EFF6FF',
    color: '#1D4ED8',
    borderColor: '#BFDBFE',
  },
  'in-transit': {
    label: 'In Transit',
    backgroundColor: '#FFF7ED',
    color: '#C2410C',
    borderColor: '#FED7AA',
  },
  'out-for-delivery': {
    label: 'Out for Delivery',
    backgroundColor: '#F5F3FF',
    color: '#6D28D9',
    borderColor: '#DDD6FE',
  },
  delivered: {
    label: 'Delivered',
    backgroundColor: '#ECFDF5',
    color: '#047857',
    borderColor: '#A7F3D0',
  },
  cancelled: {
    label: 'Cancelled',
    backgroundColor: '#F1F5F9',
    color: '#475569',
    borderColor: '#CBD5E1',
  },
};

export default function ParcelCard({
  trackingId,
  destinationCity,
  weightKg,
  serviceType,
  status,
  charge,
  onCancel,
  isCancelling = false,
}) {
  const normalizedStatus = (status || '').toLowerCase();
  const normalizedService = (serviceType || '').toLowerCase();
  const statusStyle = STATUS_COLOR_MAP[normalizedStatus] || {
    label: status || 'Unknown',
    backgroundColor: '#F1F5F9',
    color: '#475569',
    borderColor: '#CBD5E1',
  };

  const isExpress = normalizedService === 'express';
  const isBooked = normalizedStatus === 'booked';

  return (
    <article className="parcel-card">
      <div className="parcel-card-top">
        <div className="parcel-tracking-wrap">
          <span className="parcel-tracking-label">Tracking ID</span>
          <span className="parcel-tracking-id">{trackingId}</span>
        </div>

        <div className="parcel-badges">
          {isExpress && (
            <span className="parcel-express-tag">
              <svg width="11" height="11" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" />
              </svg>
              EXPRESS
            </span>
          )}
          <span
            className="parcel-status-badge"
            style={{
              backgroundColor: statusStyle.backgroundColor,
              color: statusStyle.color,
              borderColor: statusStyle.borderColor,
            }}
          >
            <span className="parcel-status-dot" />
            {statusStyle.label}
          </span>
        </div>
      </div>

      <div className="parcel-details-grid">
        <div className="parcel-detail-item">
          <span className="parcel-detail-label">Destination City</span>
          <span className="parcel-detail-value">{destinationCity}</span>
        </div>

        <div className="parcel-detail-item">
          <span className="parcel-detail-label">Parcel Weight</span>
          <span className="parcel-detail-value">{weightKg} kg</span>
        </div>

        <div className="parcel-detail-item">
          <span className="parcel-detail-label">Service Type</span>
          <span className="parcel-detail-value parcel-service-value">{serviceType}</span>
        </div>

        <div className="parcel-detail-item">
          <span className="parcel-detail-label">Shipping Charge</span>
          <span className="parcel-detail-value parcel-charge-value">₹{charge}</span>
        </div>
      </div>

      <div className="parcel-card-footer">
        <span className="parcel-footer-note">
          {isBooked
            ? 'Eligible for cancellation before dispatch'
            : `Current status: ${statusStyle.label}`}
        </span>

        {isBooked && (
          <button
            type="button"
            className="btn btn-danger-soft parcel-cancel-btn"
            disabled={isCancelling}
            onClick={() => onCancel && onCancel(trackingId)}
          >
            {isCancelling ? 'Cancelling…' : 'Cancel'}
          </button>
        )}
      </div>
    </article>
  );
}
