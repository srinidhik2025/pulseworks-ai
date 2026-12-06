
import { useEffect, useRef, useState } from 'react';
import {
  Bell,
  Search,
  Menu,
  Sparkles,
  CheckCheck,
  Check,
  Trash2
} from 'lucide-react';

import { connectSocket } from '../lib/socket';

const API_BASE_URL =
  import.meta.env.VITE_API_URL?.replace(/\/$/, '') ||
  'http://localhost:8000/api';

// Relative notification timestamp
const formatTime = (date, now = Date.now()) => {
  const value = new Date(date);

  if (Number.isNaN(value.getTime())) return '';

  const seconds = Math.max(
    0,
    Math.floor((now - value.getTime()) / 1000)
  );

  if (seconds < 10) return 'Just now';
  if (seconds < 60) return `${seconds} seconds ago`;

  const minutes = Math.floor(seconds / 60);

  if (minutes < 60) {
    return `${minutes} minute${minutes === 1 ? '' : 's'} ago`;
  }

  const hours = Math.floor(minutes / 60);

  if (hours < 24) {
    return `${hours} hour${hours === 1 ? '' : 's'} ago`;
  }

  const days = Math.floor(hours / 24);

  if (days === 1) return 'Yesterday';
  if (days < 7) return `${days} days ago`;

  return value.toLocaleDateString([], {
    day: 'numeric',
    month: 'short',
    year: 'numeric'
  });
};

export default function Navbar({
  onMenuClick,
  onSearchChange,
  memberName = 'User'
}) {
  const searchRef = useRef(null);
  const notificationRef = useRef(null);

  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loadingNotifications, setLoadingNotifications] = useState(false);
  const [notificationError, setNotificationError] = useState('');
  const [deletingId, setDeletingId] = useState(null);
  const [clearingAll, setClearingAll] = useState(false);

  const [notificationFilter, setNotificationFilter] = useState('all');

  // Refresh relative timestamps every 30 seconds
  const [timeNow, setTimeNow] = useState(Date.now());

  const initials = memberName
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map(part => part[0])
    .join('')
    .toUpperCase();

  // Fetch notification history
  const fetchNotifications = async () => {
    setLoadingNotifications(true);
    setNotificationError('');

    try {
      const response = await fetch(
        `${API_BASE_URL}/notifications?limit=30`,
        { credentials: 'include' }
      );

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.message || 'Unable to load notifications.');
      }

      setNotifications(result.data || []);
      setUnreadCount(result.unreadCount || 0);
    } catch (error) {
      console.error('Notification fetch error:', error);
      setNotificationError(error.message);
    } finally {
      setLoadingNotifications(false);
    }
  };

  // Initial load and real-time notifications
  useEffect(() => {
    fetchNotifications();

    const socket = connectSocket();

    const handleNewNotification = notification => {
      setNotifications(previous => {
        if (previous.some(item => item._id === notification._id)) {
          return previous;
        }

        return [notification, ...previous].slice(0, 30);
      });

      setUnreadCount(previous => previous + 1);
    };

    socket.on('notification:new', handleNewNotification);

    return () => {
      socket.off('notification:new', handleNewNotification);
    };
  }, []);

  // Automatic timestamp refresh
  useEffect(() => {
    const timer = setInterval(() => {
      setTimeNow(Date.now());
    }, 30000);

    return () => clearInterval(timer);
  }, []);

  // Keyboard shortcuts and outside click
  useEffect(() => {
    function handleShortcut(event) {
      if (
        (event.metaKey || event.ctrlKey) &&
        event.key.toLowerCase() === 'k'
      ) {
        event.preventDefault();
        searchRef.current?.focus();
      }

      if (event.key === 'Escape') {
        setNotificationsOpen(false);
      }
    }

    function handleOutsideClick(event) {
      if (
        notificationRef.current &&
        !notificationRef.current.contains(event.target)
      ) {
        setNotificationsOpen(false);
      }
    }

    window.addEventListener('keydown', handleShortcut);
    document.addEventListener('mousedown', handleOutsideClick);

    return () => {
      window.removeEventListener('keydown', handleShortcut);
      document.removeEventListener('mousedown', handleOutsideClick);
    };
  }, []);

  // Mark one notification as read
  const markAsRead = async notificationId => {
    const notification = notifications.find(
      item => item._id === notificationId
    );

    if (!notification || notification.isRead) return;

    try {
      const response = await fetch(
        `${API_BASE_URL}/notifications/${notificationId}/read`,
        {
          method: 'PATCH',
          credentials: 'include'
        }
      );

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.message || 'Unable to mark as read.');
      }

      setNotifications(previous =>
        previous.map(item =>
          item._id === notificationId
            ? { ...item, isRead: true }
            : item
        )
      );

      setUnreadCount(previous => Math.max(0, previous - 1));
    } catch (error) {
      console.error('Mark notification read error:', error);
      setNotificationError(error.message);
    }
  };

  // Mark all notifications as read
  const markAllAsRead = async () => {
    try {
      const response = await fetch(
        `${API_BASE_URL}/notifications/read-all`,
        {
          method: 'PATCH',
          credentials: 'include'
        }
      );

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.message || 'Unable to update notifications.');
      }

      setNotifications(previous =>
        previous.map(item => ({ ...item, isRead: true }))
      );

      setUnreadCount(0);
      setNotificationError('');
    } catch (error) {
      console.error('Mark all notifications error:', error);
      setNotificationError(error.message);
    }
  };

  // Delete one notification
  const deleteNotification = async notificationId => {
    setDeletingId(notificationId);
    setNotificationError('');

    try {
      const response = await fetch(
        `${API_BASE_URL}/notifications/${notificationId}`,
        {
          method: 'DELETE',
          credentials: 'include'
        }
      );

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.message || 'Unable to delete notification.');
      }

      const deletedNotification = notifications.find(
        item => item._id === notificationId
      );

      setNotifications(previous =>
        previous.filter(item => item._id !== notificationId)
      );

      if (deletedNotification && !deletedNotification.isRead) {
        setUnreadCount(previous => Math.max(0, previous - 1));
      }
    } catch (error) {
      console.error('Delete notification error:', error);
      setNotificationError(error.message);
    } finally {
      setDeletingId(null);
    }
  };

  // Clear all notifications
  const clearAllNotifications = async () => {
    if (notifications.length === 0 || clearingAll) return;

    const confirmed = window.confirm(
      'Are you sure you want to delete all your notifications? This cannot be undone.'
    );

    if (!confirmed) return;

    setClearingAll(true);
    setNotificationError('');

    try {
      const response = await fetch(
        `${API_BASE_URL}/notifications`,
        {
          method: 'DELETE',
          credentials: 'include'
        }
      );

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.message || 'Unable to clear notifications.');
      }

      setNotifications([]);
      setUnreadCount(0);
    } catch (error) {
      console.error('Clear notifications error:', error);
      setNotificationError(error.message);
    } finally {
      setClearingAll(false);
    }
  };

  // Filter notifications
  const filteredNotifications = notifications.filter(notification => {
    if (notificationFilter === 'unread') {
      return !notification.isRead;
    }

    if (notificationFilter === 'read') {
      return notification.isRead;
    }

    return true;
  });

  return (
    <header className="navbar">
      <button
        className="mobile-menu icon-button"
        onClick={onMenuClick}
        aria-label="Open navigation"
      >
        <Menu />
      </button>

      <div className="brand-mark">
        <span className="brand-symbol">
          <Sparkles size={18} />
        </span>

        <span>
          PulseWorks<span className="brand-ai"> AI</span>
        </span>
      </div>

      <div className="nav-search">
        <Search size={17} />

        <input
          ref={searchRef}
          onChange={event => onSearchChange?.(event.target.value)}
          placeholder="Search tasks, files, people..."
          aria-label="Search workspace"
        />

        <kbd>⌘ K</kbd>
      </div>

      <div className="nav-actions">
        <div className="notification-wrap" ref={notificationRef}>
          <button
            className="icon-button notification-button"
            aria-label={`Notifications, ${unreadCount} unread`}
            aria-expanded={notificationsOpen}
            onClick={() => {
              setNotificationsOpen(open => !open);
              if (!notificationsOpen) fetchNotifications();
            }}
          >
            <Bell size={19} />

            {unreadCount > 0 && (
              <span className="notification-count">
                {unreadCount > 99 ? '99+' : unreadCount}
              </span>
            )}
          </button>

          {notificationsOpen && (
            <div className="notification-popover">
              <div className="notification-header">
                <div>
                  <strong>Notifications</strong>
                  <span>
                    {unreadCount} unread notification
                    {unreadCount === 1 ? '' : 's'}
                  </span>
                </div>

                <div className="notification-header-actions">
                  {unreadCount > 0 && (
                    <button
                      className="mark-all-button"
                      onClick={markAllAsRead}
                      title="Mark all as read"
                    >
                      <CheckCheck size={15} />
                      Mark all read
                    </button>
                  )}

                  {notifications.length > 0 && (
                    <button
                      className="clear-all-button"
                      onClick={clearAllNotifications}
                      disabled={clearingAll}
                      title="Delete all notifications"
                    >
                      <Trash2 size={15} />
                      {clearingAll ? 'Clearing...' : 'Clear all'}
                    </button>
                  )}
                </div>
              </div>

              {notificationError && (
                <div className="notification-error">
                  {notificationError}
                </div>
              )}

              <div className="notification-filters">
                <button
                  className={notificationFilter === 'all' ? 'active' : ''}
                  onClick={() => setNotificationFilter('all')}
                >
                  All
                </button>

                <button
                  className={notificationFilter === 'unread' ? 'active' : ''}
                  onClick={() => setNotificationFilter('unread')}
                >
                  Unread
                </button>

                <button
                  className={notificationFilter === 'read' ? 'active' : ''}
                  onClick={() => setNotificationFilter('read')}
                >
                  Read
                </button>
              </div>

              <div className="notification-list">
                {loadingNotifications && notifications.length === 0 ? (
                  <div className="notification-empty">
                    Loading notifications...
                  </div>
                ) : notificationError && notifications.length === 0 ? (
                  <div className="notification-empty">
                    {notificationError}
                    <button onClick={fetchNotifications}>
                      Try again
                    </button>
                  </div>
                ) : notifications.length === 0 ? (
                  <div className="notification-empty">
                    <Bell size={25} />
                    <strong>You're all caught up!</strong>
                    <span>No workspace notifications yet.</span>
                  </div>
                ) : filteredNotifications.length === 0 ? (
                  <div className="notification-empty">
                    No {notificationFilter} notifications found.
                  </div>
                ) : (
                  filteredNotifications.map(notification => (
                    <div
                      className={`notification-item ${
                        notification.isRead ? 'read' : 'unread'
                      }`}
                      key={notification._id}
                    >
                      <div className="notification-item-content">
                        <div className="notification-item-title">
                          <strong>{notification.title}</strong>

                          {!notification.isRead && (
                            <span className="notification-unread-dot" />
                          )}
                        </div>

                        <p>{notification.message}</p>

                        <time>
                          {formatTime(notification.createdAt, timeNow)}
                        </time>
                      </div>

                      <div className="notification-item-actions">
                        {!notification.isRead && (
                          <button
                            className="notification-read-button"
                            title="Mark as read"
                            aria-label="Mark notification as read"
                            onClick={() => markAsRead(notification._id)}
                          >
                            <Check size={16} />
                          </button>
                        )}

                        <button
                          className="notification-delete-button"
                          title="Delete notification"
                          aria-label="Delete notification"
                          disabled={deletingId === notification._id}
                          onClick={() =>
                            deleteNotification(notification._id)
                          }
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </div>

        <div className="avatar" title={memberName}>
          {initials || 'U'}
        </div>

        <div className="profile-copy">
          <strong>{memberName}</strong>
          <span>Workspace member</span>
        </div>
      </div>
    </header>
  );
}
