
import { useEffect, useState } from 'react';
import { connectSocket } from '../lib/socket.js';

const API_URL = (
  import.meta.env.VITE_API_URL || 'http://localhost:8000/api'
).replace(/\/$/, '');

function ActivityFeed() {
  const [activities, setActivities] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;

    const socket = connectSocket();

    const handleNewActivity = newActivity => {
      if (!active || !newActivity?._id) return;

      setActivities(previous => {
        const alreadyExists = previous.some(
          item => item._id === newActivity._id
        );

        if (alreadyExists) return previous;

        return [newActivity, ...previous].slice(0, 30);
      });
    };

    socket.on('activity:new', handleNewActivity);

    const loadActivities = async () => {
      try {
        const response = await fetch(
          `${API_URL}/activities?limit=30`,
          {
            method: 'GET',
            credentials: 'include'
          }
        );

        const result = await response.json();

        if (!response.ok || !result.success) {
          throw new Error(
            result.message || 'Unable to load activities.'
          );
        }

        if (active) {
          setActivities(previous => {
            const combined = [
              ...previous,
              ...(result.data || [])
            ];

            const unique = Array.from(
              new Map(
                combined.map(item => [item._id, item])
              ).values()
            );

            return unique
              .sort(
                (a, b) =>
                  new Date(b.createdAt) - new Date(a.createdAt)
              )
              .slice(0, 30);
          });
        }
      } catch (err) {
        if (active) {
          setError(err.message);
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    loadActivities();

    return () => {
      active = false;
      socket.off('activity:new', handleNewActivity);
    };
  }, []);

  const getActionLabel = action => {
    switch (action) {
      case 'task_created':
        return 'created a task';
      case 'task_updated':
        return 'updated a task';
      case 'task_deleted':
        return 'deleted a task';
      default:
        return 'performed an activity';
    }
  };

  const getActionIcon = action => {
    switch (action) {
      case 'task_created':
        return '＋';
      case 'task_updated':
        return '✎';
      case 'task_deleted':
        return '×';
      default:
        return '•';
    }
  };

  return (
    <section className="activity-feed">
      <div className="activity-header">
        <div>
          <h2>Workspace Activity</h2>
          <p>Recent updates from your team</p>
        </div>

        <span className="activity-live">
          Live Updates
        </span>
      </div>

      {loading && (
        <p className="activity-info">
          Loading activities...
        </p>
      )}

      {error && (
        <p className="activity-error" role="alert">
          {error}
        </p>
      )}

      {!loading && !error && activities.length === 0 && (
        <p className="activity-info">
          No activities yet. Create or update a task to get started!
        </p>
      )}

      <div className="activity-list">
        {activities.map(activity => (
          <div
            className="activity-item"
            key={activity._id}
          >
            <div className="activity-icon">
              {getActionIcon(activity.action)}
            </div>

            <div className="activity-content">
              <p>
                <strong>
                  {activity.actorName || 'Unknown user'}
                </strong>{' '}
                {getActionLabel(activity.action)}
              </p>

              <h3>{activity.entityTitle}</h3>

              <span className="activity-time">
                {activity.createdAt
                  ? new Date(activity.createdAt).toLocaleString(
                      [],
                      {
                        dateStyle: 'medium',
                        timeStyle: 'short'
                      }
                    )
                  : ''}
              </span>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

export default ActivityFeed;
