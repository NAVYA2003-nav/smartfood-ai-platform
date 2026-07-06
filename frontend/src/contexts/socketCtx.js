import { createContext } from 'react';

// Exported as a plain module (no component) so SocketContext.jsx can be
// a component-only file and satisfy react-refresh/only-export-components.
export const SocketContext = createContext(null);

// Module-scoped reference to the live socket instance, kept in sync by
// SocketProvider. Lets non-component code (e.g. the logout thunk) force an
// immediate disconnect instead of waiting on React's effect-cleanup timing.
let activeSocket = null;
export const setActiveSocket = (socket) => {
  activeSocket = socket;
};
export const disconnectActiveSocket = () => {
  if (activeSocket) {
    activeSocket.disconnect();
    activeSocket = null;
  }
};
