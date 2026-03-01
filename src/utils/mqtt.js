import mqtt from 'mqtt';

// Use a public WebSocket broker that supports retain messages
// Some options: wss://test.mosquitto.org:8081/mqtt , wss://broker.emqx.io:8084/mqtt
const BROKER_URL = 'wss://broker.emqx.io:8084/mqtt';

// Custom unique root topic to avoid collisions
export const ROOT_TOPIC = 'oracle-racing-v1/game';
export const TOPIC_STATE = `${ROOT_TOPIC}/state`;
export const TOPIC_HALL_OF_FAME = `${ROOT_TOPIC}/hof`;
export const TOPIC_RACE_STATUS = `${ROOT_TOPIC}/status`; // Prepare, Racing, Finished

class MQTTService {
    constructor() {
        this.client = null;
        this.callbacks = {};
    }

    connect(oracleName) {
        if (this.client) return;

        // Generate a short random ID for this session
        this.clientId = `oracle_${Math.random().toString(16).substring(2, 8)}`;
        this.name = oracleName || "UnknownOracle";

        console.log('Connecting to MQTT broker...', BROKER_URL);

        this.client = mqtt.connect(BROKER_URL, {
            clientId: this.clientId,
            clean: true,
            connectTimeout: 4000,
            reconnectPeriod: 1000,
            // Provide a Will message so others know when we disconnect
            will: {
                topic: `${TOPIC_STATE}/${this.clientId}`,
                payload: JSON.stringify({ alive: false, id: this.clientId }),
                qos: 0,
                retain: false
            }
        });

        this.client.on('connect', () => {
            console.log('MQTT Connected');
            // Subscribe to all game topics
            this.client.subscribe(`${ROOT_TOPIC}/#`);

            // Announce arrival
            this.publishMyState({ z: 0, progress: 0, alive: true, color: this.getRandomColor() });
        });

        this.client.on('message', (topic, message) => {
            try {
                const payload = JSON.parse(message.toString());
                // Dispatch to registered callbacks
                if (this.callbacks[topic]) {
                    this.callbacks[topic].forEach(cb => cb(payload));
                }

                // Handle wildcard subscriptions manually for state updates
                if (topic.startsWith(`${TOPIC_STATE}/`)) {
                    const senderId = topic.split('/').pop();
                    if (senderId !== this.clientId && this.callbacks['state']) {
                        this.callbacks['state'].forEach(cb => cb(senderId, payload));
                    }
                }

                // Handle HOF
                if (topic === TOPIC_HALL_OF_FAME && this.callbacks['hof']) {
                    this.callbacks['hof'].forEach(cb => cb(payload));
                }

            } catch (e) {
                console.warn('Failed to parse MQTT message:', e);
            }
        });
    }

    subscribe(event, callback) {
        if (!this.callbacks[event]) this.callbacks[event] = [];
        this.callbacks[event].push(callback);
        return () => {
            this.callbacks[event] = this.callbacks[event].filter(cb => cb !== callback);
        };
    }

    publishMyState(stateData) {
        if (!this.client || !this.client.connected) return;

        // Add base info to state
        const payload = {
            id: this.clientId,
            name: this.name,
            ts: Date.now(),
            ...stateData
        };

        this.client.publish(`${TOPIC_STATE}/${this.clientId}`, JSON.stringify(payload), { qos: 0 });
    }

    publishHallOfFame(leaderboardArr) {
        if (!this.client || !this.client.connected) return;
        // RETAIN: true is critical here so joining players see it immediately
        this.client.publish(TOPIC_HALL_OF_FAME, JSON.stringify(leaderboardArr), { qos: 1, retain: true });
    }

    disconnect() {
        if (this.client) {
            this.publishMyState({ alive: false });
            this.client.end(true);
            this.client = null;
        }
    }

    getRandomColor() {
        const letters = '0123456789ABCDEF';
        let color = '#';
        for (let i = 0; i < 6; i++) {
            color += letters[Math.floor(Math.random() * 16)];
        }
        return color;
    }
}

export const mqttService = new MQTTService();
