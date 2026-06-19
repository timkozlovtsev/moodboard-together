import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import * as Y from 'yjs';
import { usePeer, type PeerMessage } from './PeerContext'; // Ваш текущий хук
import { IndexeddbPersistence } from 'y-indexeddb';

interface YjsContextType {
    doc: Y.Doc;
}

const YjsContext = createContext<YjsContextType | null>(null);

export const YjsProvider = ({ children }: { children: React.ReactNode }) => {
    const peer = usePeer();
    const doc = useMemo(() => new Y.Doc(), []);
    const [indexeddbProvider, setIndexeddbProvider] = useState<IndexeddbPersistence | null>(null);

    useEffect(() => {
        if (peer.role === 'owner') {
            setIndexeddbProvider(new IndexeddbPersistence('local-doc', doc));
        }
        if (peer.role === 'guest') {
            doc.destroy();
        }
        return () => {
            indexeddbProvider?.destroy();
            setIndexeddbProvider(null);
        }
    }, [peer.role, doc]);

    useEffect(() => {
        const handleYjsUpdate = (update: Uint8Array, updateOrigin: any) => {
            if (updateOrigin === 'network') return;
            const message: PeerMessage = {
                sourcePeerId: undefined,
                destinationPeerId: '*',
                type: 'yjs-update',
                data: update
            }
            peer.actions.sendMessage(message);
        };
        doc.on('update', handleYjsUpdate);

        const handlePeerData = (message: PeerMessage) => {
            if (message?.type === 'yjs-update') {
                doc.transact(() => {
                    Y.applyUpdate(doc, new Uint8Array(message.data));
                }, 'network');
            }
            if (message?.type === 'yjs-sync-request') {
                if (!message.sourcePeerId) return;
                const syncMessage: PeerMessage = {
                    type: 'yjs-update',
                    sourcePeerId: undefined,
                    destinationPeerId: message.sourcePeerId,
                    data: Y.encodeStateAsUpdate(doc)
                }
                peer.actions.sendMessage(syncMessage);
            }
        };
        const off = peer.eventEmitter.on('message', handlePeerData);

        return () => {
            off();
            doc.off('update', handleYjsUpdate);
        };
    }, [peer, doc]);

    return (
        <YjsContext.Provider value={{ doc }}>
            {children}
        </YjsContext.Provider>
    );
};

export const useYjs = () => {
    const context = useContext(YjsContext);
    if (!context) throw new Error('useYjs must be used within YjsProvider');
    return context;
};
