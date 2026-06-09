import { useContext } from 'react';
import { SocketContext } from '../contexts/socketCtx';

// Returns the shared Socket.io client instance (or null when not connected).
// The connection lifecycle is managed by SocketProvider in main.jsx.
export default function useSocket() {
  return useContext(SocketContext);
}
