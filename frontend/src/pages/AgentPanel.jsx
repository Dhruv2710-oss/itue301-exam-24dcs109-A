import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import NavBar from '../components/NavBar';
import { useAuth } from '../context/AuthContext';
import api, { getApiErrorMessage } from '../services/api';
import './DashboardPages.css';

const NEXT_STATUS_MAP = {
  booked: 'in-transit',
  'in-transit': 'out-for-delivery',
  'out-for-delivery': 'delivered',
};

const STATUS_LABELS = {
  booked: 'Booked',
  'in-transit': 'In Transit',
  'out-for-delivery': 'Out for Delivery',
  delivered: 'Delivered',
  cancelled: 'Cancelled',
};

export default function AgentPanel() {
  const { logout } = useAuth();
  const navigate = useNavigate();

  const [hubs, setHubs] = useState([]);
  const [parcels, setParcels] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [feedback, setFeedback] = useState(null);
  const [updatingParcelId, setUpdatingParcelId] = useState(null);
  const [updatingHubId, setUpdatingHubId] = useState(null);

  useEffect(() => {
    let isMounted = true;

    const loadAgentData = async () => {
      setIsLoading(true);
      setLoadError('');
      try {
        const [hubsRes, parcelsRes] = await Promise.all([api.get('/hubs'), api.get('/parcels')]);
        if (!isMounted) return;
        setHubs(hubsRes.data?.hubs || []);
        setParcels(parcelsRes.data?.parcels || []);
      } catch (error) {
        if (!isMounted) return;
        if (error?.response?.status === 401) {
          logout();
          navigate('/', { replace: true });
          return;
        }
        if (error?.response?.status === 403) {
          navigate('/my-parcels', { replace: true });
          return;
        }
        setLoadError(
          getApiErrorMessage(error, 'Unable to load agent operations data. Please try again.')
        );
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    };

    loadAgentData();
    return () => {
      isMounted = false;
    };
  }, [logout, navigate]);

  const handleAdvanceStatus = async (parcelId, nextStatus) => {
    if (!parcelId || !nextStatus || updatingParcelId) return;

    setUpdatingParcelId(parcelId);
    setFeedback(null);

    try {
      const response = await api.patch(`/parcels/${parcelId}/status`, { status: nextStatus });
      const updatedParcel = response.data?.parcel;

      if (updatedParcel) {
        setParcels((prev) =>
          prev.map((item) =>
            item._id === updatedParcel._id
              ? { ...item, status: updatedParcel.status, updatedAt: updatedParcel.updatedAt }
              : item
          )
        );
      }

      setFeedback({
        type: 'success',
        message: `Parcel ${updatedParcel?.trackingId || ''} moved to "${STATUS_LABELS[updatedParcel?.status] || nextStatus}".`,
      });
    } catch (error) {
      if (error?.response?.status === 401) {
        logout();
        navigate('/', { replace: true });
        return;
      }
      setFeedback({
        type: 'error',
        message: getApiErrorMessage(error, 'Unable to update parcel status.'),
      });
    } finally {
      setUpdatingParcelId(null);
    }
  };

  const handleToggleHub = async (hubId) => {
    if (!hubId || updatingHubId) return;

    setUpdatingHubId(hubId);
    setFeedback(null);

    try {
      const response = await api.patch(`/hubs/${hubId}`);
      const updatedHub = response.data?.hub;

      if (updatedHub) {
        setHubs((prev) => prev.map((hub) => (hub._id === updatedHub._id ? updatedHub : hub)));
      }

      setFeedback({
        type: 'success',
        message: `${updatedHub?.name || 'Hub'} is now ${updatedHub?.isOperational ? 'operational' : 'non-operational'}.`,
      });
    } catch (error) {
      if (error?.response?.status === 401) {
        logout();
        navigate('/', { replace: true });
        return;
      }
      setFeedback({
        type: 'error',
        message: getApiErrorMessage(error, 'Unable to update hub status.'),
      });
    } finally {
      setUpdatingHubId(null);
    }
  };

  return (
    <div className="page-shell">
      <NavBar />

      <main className="page-container">
        <div className="page-header">
          <div>
            <h1 className="page-title">Agent Operations Dashboard</h1>
            <p className="page-subtitle">
              Manage courier hub availability and advance active parcel delivery milestones.
            </p>
          </div>
        </div>

        {feedback && (
          <div
            className={`alert ${feedback.type === 'error' ? 'alert-error' : 'alert-success'}`}
            role={feedback.type === 'error' ? 'alert' : 'status'}
            style={{ marginBottom: '1.5rem' }}
          >
            {feedback.message}
          </div>
        )}

        {isLoading ? (
          <div className="card empty-state" role="status">
            <p className="empty-state-title">Loading agent dashboard…</p>
            <p className="empty-state-text">Fetching hubs and parcels from SwiftParcel.</p>
          </div>
        ) : loadError ? (
          <div className="alert alert-error" role="alert">
            {loadError}
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
            <section className="card panel-card">
              <h2 className="panel-heading">Assigned Parcels</h2>
              <p className="panel-description">
                Advance shipments sequentially: Booked → In Transit → Out for Delivery → Delivered.
              </p>

              {parcels.length === 0 ? (
                <p className="empty-state-text" style={{ marginBottom: 0 }}>
                  No parcels found in the system yet.
                </p>
              ) : (
                <div className="agent-table-wrap">
                  <table className="agent-table">
                    <thead>
                      <tr>
                        <th>Tracking ID</th>
                        <th>Origin Hub</th>
                        <th>Destination</th>
                        <th>Service</th>
                        <th>Current Status</th>
                        <th>Next Valid Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {parcels.map((parcel) => {
                        const nextStatus = NEXT_STATUS_MAP[parcel.status];
                        const isBusy = updatingParcelId === parcel._id;

                        return (
                          <tr key={parcel._id}>
                            <td>
                              <strong>{parcel.trackingId}</strong>
                            </td>
                            <td>
                              {parcel.originHubId?.name
                                ? `${parcel.originHubId.name} (${parcel.originHubId.city})`
                                : '—'}
                            </td>
                            <td>{parcel.destinationCity}</td>
                            <td style={{ textTransform: 'capitalize' }}>{parcel.serviceType}</td>
                            <td>{STATUS_LABELS[parcel.status] || parcel.status}</td>
                            <td>
                              {nextStatus ? (
                                <button
                                  type="button"
                                  className="btn btn-primary"
                                  style={{ padding: '0.42rem 0.85rem', fontSize: '0.82rem' }}
                                  disabled={isBusy}
                                  onClick={() => handleAdvanceStatus(parcel._id, nextStatus)}
                                >
                                  {isBusy
                                    ? 'Updating…'
                                    : `Mark ${STATUS_LABELS[nextStatus]}`}
                                </button>
                              ) : (
                                <span
                                  style={{
                                    fontSize: '0.82rem',
                                    color: 'var(--color-text-secondary)',
                                  }}
                                >
                                  No further transitions
                                </span>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </section>

            <section className="card panel-card">
              <h2 className="panel-heading">Courier Hubs</h2>
              <p className="panel-description">
                Live hub operational status loaded from MongoDB. Toggle availability as needed.
              </p>

              {hubs.length === 0 ? (
                <p className="empty-state-text" style={{ marginBottom: 0 }}>
                  No hubs found.
                </p>
              ) : (
                <div className="agent-table-wrap">
                  <table className="agent-table">
                    <thead>
                      <tr>
                        <th>Hub Name</th>
                        <th>City</th>
                        <th>Pincode</th>
                        <th>Status</th>
                        <th>Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {hubs.map((hub) => {
                        const isHubBusy = updatingHubId === hub._id;
                        return (
                          <tr key={hub._id}>
                            <td>
                              <strong>{hub.name}</strong>
                            </td>
                            <td>{hub.city}</td>
                            <td>{hub.pincode}</td>
                            <td>{hub.isOperational ? 'Operational' : 'Non-Operational'}</td>
                            <td>
                              <button
                                type="button"
                                className="btn btn-outline"
                                style={{ padding: '0.38rem 0.8rem', fontSize: '0.82rem' }}
                                disabled={isHubBusy}
                                onClick={() => handleToggleHub(hub._id)}
                              >
                                {isHubBusy
                                  ? 'Updating…'
                                  : hub.isOperational
                                    ? 'Set Non-Operational'
                                    : 'Set Operational'}
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          </div>
        )}
      </main>
    </div>
  );
}
