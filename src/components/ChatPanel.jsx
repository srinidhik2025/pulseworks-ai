
import { useEffect, useRef, useState } from 'react';
import { connectSocket } from '../lib/socket.js';

const API_URL = (
  import.meta.env.VITE_API_URL || 'http://localhost:8000/api'
).replace(/\/$/, '');

function ChatPanel({ currentUser }) {
  const [messages, setMessages] = useState([]);
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');

  const messagesEndRef = useRef(null);

  useEffect(() => {
    let active = true;

    const socket = connectSocket();

    const loadHistory = async () => {
      try {
        const response = await fetch(`${API_URL}/chat/history`, {
          method: 'GET',
          credentials: 'include'
        });

        const result = await response.json();

        if (!response.ok || !result.success) {
          throw new Error(result.message || 'Unable to load chat history.');
        }

        if (active) {
          setMessages(result.data || []);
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

    const handleNewMessage = newMessage => {
      if (active) {
        setMessages(previous => [...previous, newMessage]);
      }
    };

    socket.on('chat:new-message', handleNewMessage);

    loadHistory();

    return () => {
      active = false;
      socket.off('chat:new-message', handleNewMessage);
    };
  }, []);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({
      behavior: 'smooth'
    });
  }, [messages]);

  const sendMessage = () => {
    const trimmedMessage = message.trim();

    if (!trimmedMessage || sending) return;

    if (trimmedMessage.length > 1000) {
      setError('Message cannot exceed 1000 characters.');
      return;
    }

    const socket = connectSocket();

    if (!socket.connected) {
      setError('Connecting to workspace. Please try again.');
      return;
    }

    setSending(true);
    setError('');

    socket.emit(
      'chat:send',
      { message: trimmedMessage },
      response => {
        setSending(false);

        if (!response?.success) {
          setError(response?.message || 'Unable to send message.');
          return;
        }

        setMessages(previous => [
          ...previous,
          response.data
        ]);

        setMessage('');
      }
    );
  };

  const handleKeyDown = event => {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      sendMessage();
    }
  };

  return (
    <section className="chat-panel">
      <div className="chat-header">
        <div>
          <h2>Workspace Chat</h2>
          <p>Connect with your team in real time</p>
        </div>

        <span className="chat-live-status">
          Live
        </span>
      </div>

      <div className="chat-messages">
        {loading && (
          <p className="chat-info">Loading messages...</p>
        )}

        {!loading && messages.length === 0 && (
          <p className="chat-info">
            No messages yet. Start the conversation!
          </p>
        )}

        {messages.map((item, index) => {
          const isOwnMessage =
            String(item.sender) === String(currentUser?.id);

          return (
            <div
              key={item._id || `${item.createdAt}-${index}`}
              className={`chat-message ${
                isOwnMessage ? 'own-message' : ''
              }`}
            >
              <div className="chat-message-name">
                {isOwnMessage ? 'You' : item.senderName}
              </div>

              <div className="chat-message-text">
                {item.message}
              </div>

              <div className="chat-message-time">
                {item.createdAt
                  ? new Date(item.createdAt).toLocaleTimeString([], {
                      hour: '2-digit',
                      minute: '2-digit'
                    })
                  : ''}
              </div>
            </div>
          );
        })}

        <div ref={messagesEndRef} />
      </div>

      {error && (
        <p className="chat-error" role="alert">
          {error}
        </p>
      )}

      <div className="chat-input-area">
        <textarea
          value={message}
          onChange={event => setMessage(event.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Type your message..."
          maxLength={1000}
          rows={2}
        />

        <button
          type="button"
          onClick={sendMessage}
          disabled={!message.trim() || sending}
        >
          {sending ? 'Sending...' : 'Send'}
        </button>
      </div>

      <div className="chat-character-count">
        {message.length}/1000 characters
      </div>
    </section>
  );
}

export default ChatPanel;
