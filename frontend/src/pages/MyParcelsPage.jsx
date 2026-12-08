import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import NavBar from '../components/NavBar';
import ParcelCard from '../components/ParcelCard';
import { useAuth } from '../context/AuthContext';
import api, { getApiErrorMessage } from '../services/api';
import './DashboardPages.css';

export default function MyParcelsPage() {
  const { logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const [parcels, setParcels] = useState([]);
  const [statusFilter, setStatusFilter] = useState('all');
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [actionFeedback, setActionFeedback] = useState(() => {
    const booking = location.state?.bookingSuccess;
    if (!booking) return null;
    return {
      type: 'success',
      message: `Parcel booked successfully! Tracking ID: ${booking.trackingId} (${booking.destinationCity}, ₹${booking.charge}).`,
    };
  });
  const [cancellingId, setCancellingId] = useState(null);

  useEffect(() => {
    let isMounted = true;

    const fetchMyParcels = async () => {
      setIsLoading(true);
      setLoadError('');
      try {
        const response = await api.get('/parcels/my');
        if (!isMounted) return;
        setParcels(response.data?.parcels || []);
      } catch (error) {
        if (!isMounted) return;
        if (error?.response?.status === 401) {
          logout();
          navigate('/', { replace: true });
          return;
        }
        setLoadError('Unable to load your parcels. Please try again.');
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    };

    fetchMyParcels();
    return () => {
      isMounted = false;
    };
  }, [logout, navigate]);

  const handleCancel = async (parcelId) => {
    if (!parcelId || cancellingId) return;

    setCancellingId(parcelId);
    setActionFeedback(null);

    try {
      const response = await api.patch(`/parcels/${parcelId}/cancel`);
      const updatedParcel = response.data?.parcel;

      if (updatedParcel) {
        setParcels((prevParcels) =>
          prevParcels.map((parcel) =>
            parcel._id === updatedParcel._id ? { ...parcel, ...updatedParcel } : parcel
          )
        );
      }

      setActionFeedback({
        type: 'success',
        message: `Parcel ${updatedParcel?.trackingId || ''} has been cancelled.`,
      });
    } catch (error) {
      if (error?.response?.status === 401) {
        logout();
        navigate('/', { replace: true });
        return;
      }
      setActionFeedback({
        type: 'error',
        message: getApiErrorMessage(error, 'Unable to cancel parcel. Please try again.'),
      });
    } finally {
      setCancellingId(null);
    }
  };

  const filteredParcels =
    statusFilter === 'all'
      ? parcels
      : parcels.filter((parcel) => parcel.status === statusFilter);

  const totalCount = parcels.length;
  const bookedCount = parcels.filter((p) => p.status === 'booked').length;
  const inTransitCount = parcels.filter(
    (p) => p.status === 'in-transit' || p.status === 'out-for-delivery'
  ).length;
  const deliveredCount = parcels.filter((p) => p.status === 'delivered').length;

  return (
    <div className="page-shell">
      <NavBar />

      <main className="page-container">
        <div className="page-header">
          <div>
            <h1 className="page-title">My Parcels</h1>
            <p className="page-subtitle">
              Track active courier shipments, review charges, and manage booked parcels.
            </p>
          </div>
          <Link to="/book" className="btn btn-primary">
            + Book New Parcel
          </Link>
        </div>

        {actionFeedback && (
          <div
            className={`alert ${actionFeedback.type === 'error' ? 'alert-error' : 'alert-success'}`}
            role={actionFeedback.type === 'error' ? 'alert' : 'status'}
            style={{ marginBottom: '1.5rem' }}
          >
            {actionFeedback.message}
          </div>
        )}

        <section className="stats-grid" aria-label="Parcel statistics">
          <div className="card stat-card">
            <span className="stat-card-label">Total Shipments</span>
            <span className="stat-card-value">{totalCount}</span>
          </div>
          <div className="card stat-card">
            <span className="stat-card-label">Booked</span>
            <span className="stat-card-value stat-card-accent-blue">{bookedCount}</span>
          </div>
          <div className="card stat-card">
            <span className="stat-card-label">In Transit / Out for Delivery</span>
            <span className="stat-card-value stat-card-accent-orange">{inTransitCount}</span>
          </div>
          <div className="card stat-card">
            <span className="stat-card-label">Delivered</span>
            <span className="stat-card-value stat-card-accent-green">{deliveredCount}</span>
          </div>
        </section>

        <section className="card parcels-toolbar">
          <div className="toolbar-filter">
            <label className="form-label" htmlFor="statusFilter">
              Filter by Status
            </label>
            <select
              id="statusFilter"
              className="form-control toolbar-filter-select"
              value={statusFilter}
              disabled={isLoading}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <option value="all">All Statuses</option>
              <option value="booked">Booked</option>
              <option value="in-transit">In Transit</option>
              <option value="out-for-delivery">Out for Delivery</option>
              <option value="delivered">Delivered</option>
              <option value="cancelled">Cancelled</option>
            </select>
          </div>

          <span style={{ fontSize: '0.88rem', color: 'var(--color-text-secondary)' }}>
            Showing <strong>{filteredParcels.length}</strong> of <strong>{totalCount}</strong>{' '}
            parcels
          </span>
        </section>

        {isLoading ? (
          <div className="card empty-state" role="status">
            <p className="empty-state-title">Loading your parcels…</p>
            <p className="empty-state-text">Fetching your latest shipments from SwiftParcel.</p>
          </div>
        ) : loadError ? (
          <div className="alert alert-error" role="alert">
            {loadError}
          </div>
        ) : filteredParcels.length === 0 ? (
          <div className="card empty-state">
            <div className="empty-state-icon" aria-hidden="true">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z" />
              </svg>
            </div>
            <h2 className="empty-state-title">No parcels found</h2>
            <p className="empty-state-text">
              {statusFilter === 'all'
                ? 'You have not booked any shipments yet.'
                : `No parcels currently match the "${statusFilter}" status filter.`}
            </p>
            {statusFilter !== 'all' ? (
              <button
                type="button"
                className="btn btn-outline"
                onClick={() => setStatusFilter('all')}
              >
                Show All Parcels
              </button>
            ) : (
              <Link to="/book" className="btn btn-primary">
                Book Your First Parcel
              </Link>
            )}
          </div>
        ) : (
          <section className="parcels-grid" aria-label="Parcel list">
            {filteredParcels.map((parcel) => (
              <ParcelCard
                key={parcel._id}
                trackingId={parcel.trackingId}
                destinationCity={parcel.destinationCity}
                weightKg={parcel.weightKg}
                serviceType={parcel.serviceType}
                status={parcel.status}
                charge={parcel.charge}
                isCancelling={cancellingId === parcel._id}
                onCancel={() => handleCancel(parcel._id)}
              />
            ))}
          </section>
        )}
      </main>
    </div>
  );
}
