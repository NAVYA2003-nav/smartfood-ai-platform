import { createContext } from 'react';

// Exported as a plain module (no component) so SocketContext.jsx can be
// a component-only file and satisfy react-refresh/only-export-components.
export const SocketContext = createContext(null);
