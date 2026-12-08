import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import NavBar from '../components/NavBar';
import { useAuth } from '../context/AuthContext';
import api, { getApiErrorMessage } from '../services/api';
import './DashboardPages.css';

export default function BookParcelPage() {
  const navigate = useNavigate();
  const { logout } = useAuth();

  const [hubs, setHubs] = useState([]);
  const [isLoadingHubs, setIsLoadingHubs] = useState(true);
  const [hubsError, setHubsError] = useState('');

  const [originHubId, setOriginHubId] = useState('');
  const [destinationCity, setDestinationCity] = useState('');
  const [weightKg, setWeightKg] = useState('1');
  const [serviceType, setServiceType] = useState('standard');

  const [errors, setErrors] = useState({});
  const [submitError, setSubmitError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    let isMounted = true;

    const fetchHubs = async () => {
      setIsLoadingHubs(true);
      setHubsError('');
      try {
        const response = await api.get('/hubs');
        const fetchedHubs = response.data?.hubs || [];
        if (!isMounted) return;

        setHubs(fetchedHubs);
        const firstOperational = fetchedHubs.find((hub) => hub.isOperational);
        setOriginHubId(firstOperational ? firstOperational._id : '');
      } catch (error) {
        if (!isMounted) return;
        setHubsError(getApiErrorMessage(error, 'Unable to load dispatch hubs. Please try again.'));
      } finally {
        if (isMounted) {
          setIsLoadingHubs(false);
        }
      }
    };

    fetchHubs();
    return () => {
      isMounted = false;
    };
  }, []);

  const operationalHubs = hubs.filter((hub) => hub.isOperational);
  const selectedHub = operationalHubs.find((hub) => hub._id === originHubId) || null;

  // Live charge calculation performed directly during render (no separate state).
  const parsedWeight = parseFloat(weightKg);
  const validWeight = Number.isFinite(parsedWeight) && parsedWeight > 0 ? parsedWeight : 0;
  const standardCharge = 50 + 20 * validWeight;
  const rawCharge = serviceType === 'express' ? standardCharge * 1.5 : standardCharge;
  const estimatedCharge = validWeight > 0 ? Math.round(rawCharge) : 0;

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (isSubmitting) return;

    setSubmitError('');
    const nextErrors = {};

    if (!originHubId) {
      nextErrors.originHubId = 'Please select an operational origin hub.';
    }
    if (!destinationCity.trim()) {
      nextErrors.destinationCity = 'Destination city is required.';
    }
    if (!Number.isFinite(parsedWeight) || parsedWeight < 0.1 || parsedWeight > 30) {
      nextErrors.weightKg = 'Weight must be between 0.1 and 30 kg.';
    }

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) {
      return;
    }

    setIsSubmitting(true);
    try {
      const response = await api.post('/parcels', {
        originHubId,
        destinationCity: destinationCity.trim(),
        weightKg: parsedWeight,
        serviceType,
      });

      const createdParcel = response.data?.parcel;
      const trackingId = response.data?.trackingId || createdParcel?.trackingId;

      navigate('/my-parcels', {
        state: {
          bookingSuccess: {
            trackingId,
            destinationCity: createdParcel?.destinationCity || destinationCity.trim(),
            charge: createdParcel?.charge ?? estimatedCharge,
            serviceType: createdParcel?.serviceType || serviceType,
          },
        },
      });
    } catch (error) {
      if (error?.response?.status === 401) {
        logout();
        navigate('/', { replace: true });
        return;
      }
      setSubmitError(getApiErrorMessage(error, 'Failed to book parcel. Please check your details.'));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="page-shell">
      <NavBar />

      <main className="page-container">
        <div className="page-header">
          <div>
            <h1 className="page-title">Book a Parcel</h1>
            <p className="page-subtitle">
              Schedule a pickup from an operational SwiftParcel hub with instant fare estimation.
            </p>
          </div>
          <Link to="/my-parcels" className="btn btn-outline">
            View My Parcels
          </Link>
        </div>

        {hubsError && (
          <div className="alert alert-error" role="alert" style={{ marginBottom: '1.5rem' }}>
            {hubsError}
          </div>
        )}

        {!isLoadingHubs && !hubsError && operationalHubs.length === 0 && (
          <div className="alert alert-info" role="status" style={{ marginBottom: '1.5rem' }}>
            No operational dispatch hubs are currently available. Please check back later.
          </div>
        )}

        {submitError && (
          <div className="alert alert-error" role="alert" style={{ marginBottom: '1.5rem' }}>
            {submitError}
          </div>
        )}

        <div className="dashboard-grid">
          <section className="card panel-card">
            <h2 className="panel-heading">Shipment Details</h2>
            <p className="panel-description">
              Select an operational dispatch hub, destination, parcel weight, and delivery speed.
            </p>

            <form className="booking-form" onSubmit={handleSubmit} noValidate>
              <div className="form-group">
                <label className="form-label" htmlFor="originHub">
                  Origin Hub
                </label>
                <select
                  id="originHub"
                  className="form-control"
                  value={originHubId}
                  disabled={isLoadingHubs || operationalHubs.length === 0 || isSubmitting}
                  onChange={(e) => setOriginHubId(e.target.value)}
                >
                  {isLoadingHubs ? (
                    <option value="">Loading operational hubs…</option>
                  ) : operationalHubs.length === 0 ? (
                    <option value="">No operational hubs available</option>
                  ) : (
                    operationalHubs.map((hub) => (
                      <option key={hub._id} value={hub._id}>
                        {hub.name} ({hub.city} - {hub.pincode})
                      </option>
                    ))
                  )}
                </select>
                {errors.originHubId && <span className="form-error">{errors.originHubId}</span>}
              </div>

              <div className="form-row-two">
                <div className="form-group">
                  <label className="form-label" htmlFor="destinationCity">
                    Destination City
                  </label>
                  <input
                    id="destinationCity"
                    type="text"
                    className="form-control"
                    placeholder="e.g., Ahmedabad"
                    value={destinationCity}
                    disabled={isSubmitting}
                    onChange={(e) => setDestinationCity(e.target.value)}
                  />
                  {errors.destinationCity && (
                    <span className="form-error">{errors.destinationCity}</span>
                  )}
                </div>

                <div className="form-group">
                  <label className="form-label" htmlFor="weightKg">
                    Weight (kg)
                  </label>
                  <input
                    id="weightKg"
                    type="number"
                    min="0.1"
                    max="30"
                    step="0.1"
                    className="form-control"
                    placeholder="e.g., 2.5"
                    value={weightKg}
                    disabled={isSubmitting}
                    onChange={(e) => setWeightKg(e.target.value)}
                  />
                  {errors.weightKg && <span className="form-error">{errors.weightKg}</span>}
                </div>
              </div>

              <div className="form-group">
                <span className="form-label">Service Type</span>
                <div className="service-options">
                  <button
                    type="button"
                    disabled={isSubmitting}
                    className={`service-option-card ${serviceType === 'standard' ? 'active' : ''}`}
                    onClick={() => setServiceType('standard')}
                  >
                    <span className="service-option-title">
                      Standard
                      <span className="service-option-badge">3–5 Days</span>
                    </span>
                    <span className="service-option-desc">
                      Base ₹50 + ₹20/kg economical ground delivery
                    </span>
                  </button>

                  <button
                    type="button"
                    disabled={isSubmitting}
                    className={`service-option-card ${serviceType === 'express' ? 'active' : ''}`}
                    onClick={() => setServiceType('express')}
                  >
                    <span className="service-option-title">
                      Express
                      <span className="service-option-badge">24–48 Hrs</span>
                    </span>
                    <span className="service-option-desc">
                      1.5× priority air &amp; rapid hub-to-door transit
                    </span>
                  </button>
                </div>
              </div>

              <button
                type="submit"
                className="btn btn-primary"
                disabled={isLoadingHubs || operationalHubs.length === 0 || isSubmitting}
              >
                {isSubmitting ? 'Booking Parcel…' : 'Confirm Parcel Booking'}
              </button>
            </form>
          </section>

          <aside className="card charge-summary-card">
            <h2 className="panel-heading">Live Fare Estimate</h2>
            <p className="panel-description">
              Calculated live on screen and verified securely on the server upon booking.
            </p>

            <div className="charge-highlight-box">
              <span className="charge-highlight-label">Live Total</span>
              <div className="charge-highlight-value">Estimated charge: ₹{estimatedCharge}</div>
            </div>

            <ul className="fare-breakdown-list">
              <li className="fare-breakdown-item">
                <span>Origin Hub</span>
                <strong>{selectedHub ? selectedHub.name : 'Not selected'}</strong>
              </li>
              <li className="fare-breakdown-item">
                <span>Destination</span>
                <strong>{destinationCity.trim() || 'Not entered'}</strong>
              </li>
              <li className="fare-breakdown-item">
                <span>Parcel Weight</span>
                <strong>{validWeight > 0 ? `${validWeight} kg` : '0 kg'}</strong>
              </li>
              <li className="fare-breakdown-item">
                <span>Service Type</span>
                <strong style={{ textTransform: 'capitalize' }}>{serviceType}</strong>
              </li>
              <hr className="fare-divider" />
              <li className="fare-breakdown-item">
                <span>Base Handling Fee</span>
                <strong>₹{validWeight > 0 ? 50 : 0}</strong>
              </li>
              <li className="fare-breakdown-item">
                <span>Weight Charge (₹20/kg)</span>
                <strong>₹{Math.round(20 * validWeight)}</strong>
              </li>
              <li className="fare-breakdown-item">
                <span>Express Multiplier</span>
                <strong>{serviceType === 'express' ? '1.5×' : '1.0×'}</strong>
              </li>
            </ul>
          </aside>
        </div>
      </main>
    </div>
  );
}
