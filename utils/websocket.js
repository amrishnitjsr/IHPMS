/**
 * WebSocket Service for Real-time Admin Alerts
 */

const WebSocket = require('ws');

let wss = null;
const adminConnections = new Map(); // Store admin connections by user ID

/**
 * Initialize WebSocket server
 * @param {Object} server - HTTP server instance
 */
const initializeWebSocket = (server) => {
  wss = new WebSocket.Server({ server, path: '/ws' });

  wss.on('connection', (ws, req) => {
    console.log('📡 New WebSocket connection established');

    // Handle client messages
    ws.on('message', (message) => {
      try {
        const data = JSON.parse(message);

        // Register admin connection
        if (data.type === 'REGISTER' && data.role === 'Admin') {
          const userId = data.userId;
          adminConnections.set(userId, ws);
          console.log(`✅ Admin ${userId} registered for alerts`);

          // Send confirmation
          ws.send(
            JSON.stringify({
              type: 'REGISTRATION_SUCCESS',
              message: 'Successfully registered for real-time alerts',
            })
          );
        }

        // Handle ping to keep connection alive
        if (data.type === 'PING') {
          ws.send(JSON.stringify({ type: 'PONG' }));
        }
      } catch (error) {
        console.error('Error parsing WebSocket message:', error);
      }
    });

    // Handle connection close
    ws.on('close', () => {
      // Remove from admin connections
      for (const [userId, connection] of adminConnections.entries()) {
        if (connection === ws) {
          adminConnections.delete(userId);
          console.log(`📴 Admin ${userId} disconnected`);
          break;
        }
      }
    });

    // Handle errors
    ws.on('error', (error) => {
      console.error('WebSocket error:', error);
    });

    // Send initial connection success message
    ws.send(
      JSON.stringify({
        type: 'CONNECTED',
        message: 'WebSocket connection established',
        timestamp: new Date(),
      })
    );
  });

  console.log('✅ WebSocket server initialized on /ws');
};

/**
 * Send alert to all connected admins
 * @param {Object} alertData - Alert data to broadcast
 */
const sendAdminAlert = (alertData) => {
  if (!wss) {
    console.error('WebSocket server not initialized');
    return;
  }

  const alert = {
    type: 'ANOMALY_ALERT',
    timestamp: new Date(),
    ...alertData,
  };

  const message = JSON.stringify(alert);
  let sentCount = 0;

  // Send to all connected admins
  adminConnections.forEach((ws, userId) => {
    if (ws.readyState === WebSocket.OPEN) {
      ws.send(message);
      sentCount++;
    } else {
      // Clean up dead connections
      adminConnections.delete(userId);
    }
  });

  console.log(`📢 Alert sent to ${sentCount} admin(s):`, alertData.type);

  // Also broadcast to all clients (for backward compatibility)
  wss.clients.forEach((client) => {
    if (client.readyState === WebSocket.OPEN && !adminConnections.has(client)) {
      client.send(message);
    }
  });
};

/**
 * Send notification to specific admin
 * @param {string} userId - Admin user ID
 * @param {Object} notification - Notification data
 */
const sendToAdmin = (userId, notification) => {
  const ws = adminConnections.get(userId);

  if (ws && ws.readyState === WebSocket.OPEN) {
    ws.send(
      JSON.stringify({
        type: 'NOTIFICATION',
        timestamp: new Date(),
        ...notification,
      })
    );
    return true;
  }

  return false;
};

/**
 * Broadcast message to all connected clients
 * @param {Object} data - Data to broadcast
 */
const broadcastToAll = (data) => {
  if (!wss) {
    console.error('WebSocket server not initialized');
    return;
  }

  const message = JSON.stringify({
    timestamp: new Date(),
    ...data,
  });

  let sentCount = 0;
  wss.clients.forEach((client) => {
    if (client.readyState === WebSocket.OPEN) {
      client.send(message);
      sentCount++;
    }
  });

  console.log(`📡 Broadcast sent to ${sentCount} client(s)`);
};

/**
 * Get count of connected admins
 * @returns {number} - Number of connected admins
 */
const getConnectedAdminCount = () => {
  return adminConnections.size;
};

/**
 * Close all connections and cleanup
 */
const closeWebSocket = () => {
  if (wss) {
    wss.clients.forEach((client) => {
      client.close();
    });
    wss.close();
    adminConnections.clear();
    console.log('WebSocket server closed');
  }
};

module.exports = {
  initializeWebSocket,
  sendAdminAlert,
  sendToAdmin,
  broadcastToAll,
  getConnectedAdminCount,
  closeWebSocket,
};
