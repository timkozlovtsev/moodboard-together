import { usePeer } from '../context/PeerContext'

export const RoomControlPanel = () => {
    const peer = usePeer();
    return (
        <>
            {peer.status === 'disconnected' && <button onClick={() => peer.actions.createRoom("onwer")}>Create room</button>}
        </>
    )
}
