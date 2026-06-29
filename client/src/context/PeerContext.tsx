import React, { useState, useRef, createContext, useContext, useMemo, useEffect } from 'react';
import Peer, { type PeerOptions, type DataConnection } from 'peerjs';
import { io, type Socket } from 'socket.io-client';
import { createNanoEvents, type Emitter } from 'nanoevents';
import { useSearchParams } from 'react-router-dom';

interface PeerContextType {
    peerId: string | undefined;
    username: string | null;
    status: 'disconnected' | 'connecting' | 'connected' | 'error';
    role: 'owner' | 'guest';
    roomCode: string;
    peers: { name: PeerContextType['username'], peerId: string, connection: DataConnection }[];
    pendingPeers: { name: PeerContextType['username'], peerId: string }[];
    actions: PeerActions;
    eventEmitter: Emitter<Events>;
}

interface PeerActions {
    updateUsername: (username: string) => void;
    createRoom: () => void;
    joinRoom: (targetRoomCode: string) => void;
    leaveRoom: () => void;
    sendMessage: (message: PeerMessage) => void;
    approvePendingPeer: (peerId: string) => void;
}

interface TextMessage {
    type: 'text';
    name: string | null;
    text: string;
}

interface HelloMessage {
    type: 'hello';
    name: string | null;
}

interface YjsUpdateMessage {
    type: 'yjs-update';
    data: Uint8Array;
}

interface YjsSyncRequestMessage {
    type: 'yjs-sync-request';
}

export type PeerMessage = {
    sourcePeerId: string | undefined;
    destinationPeerId: string | '*';
} & (TextMessage | HelloMessage | YjsUpdateMessage | YjsSyncRequestMessage)

interface Events {
    message: (message: PeerMessage) => void;
}

const peerOptions: PeerOptions = {
    host: 'localhost',
    port: 5000,
    path: '/myapp'
};

const webSocketOptions = {
    uri: 'http://localhost:3001'
};

const PeerContext = createContext<PeerContextType | null>(null);

export const PeerProvider = ({ children }: { children: React.ReactNode }) => {
    const [peerId, setPeerId] = useState<string>('');
    const [status, setStatus] = useState<PeerContextType['status']>('disconnected');
    const [roomCode, setRoomCode] = useState<string>('');
    const [peers, setPeers] = useState<PeerContextType['peers']>([]);
    const [pendingPeers, setPendingPeers] = useState<PeerContextType['pendingPeers']>([]);
    const [role, setRole] = useState<PeerContextType['role']>('owner');
    const [username, setUsername] = useState<PeerContextType['username']>(null);
    const [searchParams, setSearchParams] = useSearchParams();

    const autoApprovePendingRef = useRef(false);

    const stateRef = useRef({ role, username, peers, status });
    const eventEmitterRef = useRef(createNanoEvents<Events>());

    useEffect(() => {
        stateRef.current = { role, username, peers, status };
    }, [role, username, peers, status]);

    const peerRef = useRef<Peer>(null);
    const socketRef = useRef<Socket>(null);

    useEffect(() => {
        const intervalId = setInterval(() => {
            removeClosedConnections();
        }, 10000);
        return () => clearInterval(intervalId);
    }, [])

    const cleanup = () => {
        if (socketRef.current) {
            socketRef.current.disconnect();
            socketRef.current = null;
        }
        if (peerRef.current) {
            peerRef.current.destroy();
            peerRef.current = null;
        }

        setPeers(prev => {
            prev.forEach(p => p.connection.close());
            return [];
        });
        setSearchParams(prevParams => {
            prevParams.delete('room');
            return prevParams;
        });
        setRoomCode('');
        setStatus('disconnected');
    };

    useEffect(() => {
        const roomCodeParam = searchParams.get('room');
        if (roomCodeParam) {
            actions.joinRoom(roomCodeParam);
        }
        return () => cleanup();
    }, []);

    useEffect(() => {
        if (autoApprovePendingRef.current) {
            actions.approvePendingPeer(pendingPeers[0].peerId);
        }
    }, [pendingPeers]);

    const removeClosedConnections = () => {
        setPeers(prev => prev.filter(p => p.connection.open));
    }

    const guestDataHandler = (conn: DataConnection, data: PeerMessage) => {

    }

    const ownerDataHandler = (data: PeerMessage) => {
        if (data.destinationPeerId === '*') {
            actions.sendMessage(data);
        }
    }

    const setupConnection = (conn: DataConnection) => {
        setPeers(prev => {
            stateRef.current.peers = [...prev, { name: null, peerId: conn.peer, connection: conn }];
            return [...prev, { name: null, peerId: conn.peer, connection: conn }];
        });

        conn.on('open', () => {
            if (peerRef.current) {
                const { username } = stateRef.current;
                const helloMessage: PeerMessage = {
                    sourcePeerId: peerRef.current.id,
                    destinationPeerId: conn.peer,
                    type: 'hello',
                    name: username
                };
                const syncRequest: PeerMessage = {
                    sourcePeerId: peerRef.current.id,
                    destinationPeerId: conn.peer,
                    type: 'yjs-sync-request'
                };
                conn.send(helloMessage);
                conn.send(syncRequest);
            }
        });

        conn.on('data', (raw: any) => {
            const data = raw as PeerMessage;
            const { role } = stateRef.current;

            if (peerRef.current && peerRef.current.id === data.sourcePeerId) {
                return;
            }

            if (role === 'guest') {
                guestDataHandler(conn, data);
            } else if (role === 'owner') {
                ownerDataHandler(data);
            }
            if (data.type === 'hello') {
                setPeers(prev => prev.map(p =>
                    p.connection.connectionId === conn.connectionId ? { ...p, name: data.name } : p
                ));
            }
            eventEmitterRef.current.emit('message', data);
        });

        conn.on('close', () => {
            if (stateRef.current?.role === 'guest') {
                actions.leaveRoom();
            }
            setPeers(prev => prev.filter(p => p.connection.connectionId !== conn.connectionId));
        });

        conn.on('error', (err) => {
            console.error('Connection Error:', err);
            setPeers(prev => prev.filter(p => p.connection.connectionId !== conn.connectionId));
        });
    };

    const actions = useMemo<PeerActions>(() => ({
        updateUsername: (username: string) => {
            if (username.trim()) {
                setUsername(username);
                stateRef.current.peers.forEach(p => {
                    if (peerRef.current) {
                        if (p.connection.open) {
                            const helloMessage: PeerMessage = {
                                sourcePeerId: peerRef.current.id,
                                destinationPeerId: p.connection.peer,
                                type: 'hello',
                                name: username
                            };
                            p.connection.send(helloMessage);
                        }
                    }
                });
            }
        },
        createRoom: () => {
            cleanup();
            setStatus('connecting');
            const socket = io(webSocketOptions.uri);
            socketRef.current = socket;

            socket.on('connect', () => {
                socket.emit('create_room');
            });

            socket.on('room_created', (data) => {
                if (!data.success) {
                    setStatus('error');
                    socket.disconnect();
                    return;
                }
                setSearchParams({ room: data.roomCode });
                setRoomCode(data.roomCode);
                const peer = new Peer(data.peerId, peerOptions);
                peerRef.current = peer;
                setPeerId(peer.id);

                peer.on('open', () => {
                    setRole('owner');
                    setStatus('connected');
                });

                peer.on('connection', (conn: DataConnection) => {
                    setupConnection(conn);
                });

                peer.on('error', (err: any) => {
                    console.error('PeerJS Error:', err);
                    removeClosedConnections();
                });

                peer.on('close', () => {
                    setSearchParams(prevParams => {
                        prevParams.delete('room');
                        return prevParams;
                    });
                });
            });

            socket.on('pending', (data) => {
                if (!pendingPeers.some(p => p.peerId === data.peerId)) {
                    setPendingPeers(prev => [...prev, { name: '', peerId: data.peerId }]);
                }
            });
        },

        joinRoom: (targetRoomCode: string) => {
            cleanup();
            setStatus('connecting');
            const socket = io(webSocketOptions.uri);
            socketRef.current = socket;

            socket.on('connect', () => {
                socket.emit('join_room', { roomCode: targetRoomCode });
            });

            socket.on('room_found', (data) => {
                if (!data.success) {
                    setStatus('error');
                    socket.disconnect();
                    return;
                }
                socket.disconnect();

                setSearchParams({ room: targetRoomCode });
                setRoomCode(targetRoomCode);
                const peer = new Peer(data.peerId, peerOptions);
                peerRef.current = peer;
                setPeerId(peer.id);

                peer.on('open', () => {
                    setRole('guest');
                });

                peer.on('connection', (conn: DataConnection) => {
                    setStatus('connected');
                    setupConnection(conn);
                });

                peer.on('error', (err: any) => {
                    console.error('PeerJS Error:', err);
                    removeClosedConnections();
                });

                peer.on('close', () => {
                    cleanup();
                });
            });
        },

        leaveRoom: () => {
            cleanup();
        },

        sendMessage: (message: PeerMessage) => {
            const { peers: currentPeers, status: currentStatus } = stateRef.current;
            if (currentStatus !== 'connected') {
                return;
            }
            if (!message.sourcePeerId) {
                if (!peerRef.current?.id) {
                    return;
                }
                message.sourcePeerId = peerRef.current?.id;
            }
            currentPeers.forEach(p => {
                if (!p.connection.open) {
                    return;
                }
                if (message.destinationPeerId !== '*' && p.connection.peer !== message.destinationPeerId) {
                    return;
                }
                p.connection.send(message);
            });
        },

        approvePendingPeer: (peerId: string) => {
            setPendingPeers(prevPending => {
                const peerToApprove = prevPending.find(p => p.peerId === peerId);

                if (!peerToApprove) return prevPending;

                const alreadyExists = stateRef.current.peers.some(p => p.peerId === peerId);
                if (!alreadyExists && peerRef.current) {
                    const conn = peerRef.current.connect(peerId);
                    setupConnection(conn);
                }
                return prevPending.filter(p => p.peerId !== peerId);
            });
        }

    }), []);

    const stateValue = useMemo<PeerContextType>(() => ({
        peerId,
        username,
        status,
        role,
        roomCode,
        peers,
        pendingPeers,
        actions,
        eventEmitter: eventEmitterRef.current
    }), [peerId, username, status, role, roomCode, peers, pendingPeers]);

    return (
        <PeerContext.Provider value={stateValue}>
            {children}
        </PeerContext.Provider>
    );
};

export const usePeer = () => {
    const context = useContext(PeerContext);
    if (!context) throw new Error('usePeer must be used within PeerProvider');
    return context;
};

