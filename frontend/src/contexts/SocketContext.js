import React, { createContext, useContext, useEffect, useState } from 'react';
import { io } from 'socket.io-client';
import { useAuth } from './AuthContext';
import toast from 'react-hot-toast';

const SocketContext = createContext();

export const useSocket = () => {
  const context = useContext(SocketContext);
  if (!context) {
    throw new Error('useSocket must be used within a SocketProvider');
  }
  return context;
};

export const SocketProvider = ({ children }) => {
  const [socket, setSocket] = useState(null);
  const [connected, setConnected] = useState(false);
  const { user, isAuthenticated } = useAuth();

  useEffect(() => {
    if (isAuthenticated && user) {
      // Create socket connection
      const newSocket = io(process.env.REACT_APP_BACKEND_URL || 'http://localhost:5000', {
        auth: {
          token: localStorage.getItem('token')
        }
      });

      // Connection events
      newSocket.on('connect', () => {
        console.log('Socket connected');
        setConnected(true);
        
        // Join user's room for real-time updates
        newSocket.emit('join', user.id);
      });

      newSocket.on('disconnect', () => {
        console.log('Socket disconnected');
        setConnected(false);
      });

      newSocket.on('connect_error', (error) => {
        console.error('Socket connection error:', error);
        setConnected(false);
      });

      // Real-time data updates
      newSocket.on('data_updated', (data) => {
        console.log('Data updated:', data);
        
        // Show toast notification for data updates
        switch (data.type) {
          case 'NEW_ENTRY':
            toast.success('New data entry added!');
            break;
          case 'UPDATED_ENTRY':
            toast.success('Data entry updated!');
            break;
          case 'DELETED_ENTRY':
            toast.success('Data entry deleted!');
            break;
          default:
            toast.success('Data updated!');
        }
      });

      // Query execution updates
      newSocket.on('query_execution', (data) => {
        console.log('Query execution update:', data);
        
        switch (data.type) {
          case 'QUERY_STARTED':
            toast.loading('Executing query...', { id: `query-${data.queryId}` });
            break;
          case 'QUERY_COMPLETED':
            toast.success(`Query completed! ${data.result.rowCount} rows returned`, { 
              id: `query-${data.queryId}` 
            });
            break;
          case 'QUERY_FAILED':
            toast.error(`Query failed: ${data.error}`, { 
              id: `query-${data.queryId}` 
            });
            break;
        }
      });

      setSocket(newSocket);

      // Cleanup on unmount
      return () => {
        newSocket.close();
      };
    } else {
      // Disconnect socket if user is not authenticated
      if (socket) {
        socket.close();
        setSocket(null);
        setConnected(false);
      }
    }
  }, [isAuthenticated, user]);

  const emit = (event, data) => {
    if (socket && connected) {
      socket.emit(event, data);
    }
  };

  const on = (event, callback) => {
    if (socket) {
      socket.on(event, callback);
    }
  };

  const off = (event, callback) => {
    if (socket) {
      socket.off(event, callback);
    }
  };

  const value = {
    socket,
    connected,
    emit,
    on,
    off
  };

  return (
    <SocketContext.Provider value={value}>
      {children}
    </SocketContext.Provider>
  );
};
