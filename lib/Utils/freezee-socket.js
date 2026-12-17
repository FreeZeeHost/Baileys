const { useMongoFileAuthState } = require('./use-mongo-file-auth-state');
const { patchSocket } = require('./socket-patcher');
const { initAuthCreds } = require('./auth-utils');

/**
 * FreeZeeHost Hybrid Socket Factory.
 *
 * The socket is returned synchronously for backward compatibility, but pairing
 * is gated until the selected auth store has finished loading. In particular,
 * a MongoDB outage must never trigger pairing with a temporary empty state.
 */
exports.makeFreeZeeSocket = (config = {}) => {
    const makeWASocket = require('../Socket').default;
    const mongoUrl = process.env.MONGO_URL;
    const shouldLoadMongo = Boolean(mongoUrl && !config.auth);

    let keysDelegator = {
        get: async () => ({}),
        set: async () => {}
    };

    const state = config.auth || {
        creds: initAuthCreds(),
        keys: {
            get: async (type, ids) => keysDelegator.get(type, ids),
            set: async (data) => keysDelegator.set(data),
            transaction: async (block) => {
                if (typeof keysDelegator.transaction === 'function') {
                    return keysDelegator.transaction(block);
                }
                return block();
            }
        }
    };

    const {
        phoneNumber,
        usePairingCode = !!phoneNumber,
        ...restConfig
    } = config;

    const conn = makeWASocket({
        ...restConfig,
        auth: state,
        printQRInTerminal: !usePairingCode && (restConfig.printQRInTerminal !== false)
    });

    conn.authState = state;
    conn.config = {
        ...restConfig,
        auth: state,
        printQRInTerminal: !usePairingCode && (restConfig.printQRInTerminal !== false)
    };

    const patchedConn = patchSocket(conn);
    let authReady = !shouldLoadMongo;
    let pairingScheduled = false;
    let pairingTimer;

    const triggerPairing = () => {
        if (!authReady || pairingScheduled || !usePairingCode || !phoneNumber) return;
        if (patchedConn.authState.creds.registered) return;

        pairingScheduled = true;
        pairingTimer = setTimeout(async () => {
            try {
                // Re-check after the delay in case credentials were updated.
                if (patchedConn.authState.creds.registered) return;
                const cleanedNumber = phoneNumber.replace(/[^0-9]/g, '');
                const code = await patchedConn.requestPairingCode(cleanedNumber);
                patchedConn.logger.info(
                    { phoneNumber: cleanedNumber, pairingCode: code },
                    'Hybrid Pairing: Code generated successfully'
                );
                patchedConn.ev.emit('pairing-code', code);
            } catch (err) {
                pairingScheduled = false;
                patchedConn.logger.error({ err }, 'Hybrid Pairing: Pairing code request failed');
            }
        }, 5000);
    };

    // Pairing must not race the Mongo auth-state load.
    if (shouldLoadMongo) {
        useMongoFileAuthState().then(({ state: mongoState, saveCreds, collection, close }) => {
            Object.assign(state.creds, mongoState.creds);
            keysDelegator = mongoState.keys;
            patchedConn.mongoCollection = collection;
            patchedConn.closeMongoAuth = close;
            patchedConn.ev.on('creds.update', saveCreds);
            authReady = true;
            triggerPairing();
        }).catch(err => {
            // Fail closed: do not pair using fresh in-memory credentials.
            patchedConn.logger.error({ err }, 'MongoDB Auth initialization failed; pairing disabled');
        });
    } else {
        triggerPairing();
    }

    patchedConn.ev.on('connection.update', update => {
        if (update.connection === 'open') {
            triggerPairing();
        } else if (update.connection === 'close' && pairingTimer) {
            clearTimeout(pairingTimer);
            pairingTimer = undefined;
            pairingScheduled = false;
        }
    });

    return patchedConn;
};
