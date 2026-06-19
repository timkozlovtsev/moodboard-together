import { usePeer } from './context/PeerContext';
import { WorkSpace } from './components/Workspace';

export const App = () => {
  const peer = usePeer();

  if (peer.status === 'error') {
    return (
      <div style={{ padding: '20px', textAlign: 'center' }}>
        <h2>Произошла ошибка подключения</h2>
        <p>Пожалуйста, обновите страницу и попробуйте снова.</p>
      </div>
    );
  }

  if (peer.status === 'connecting') {
    return (
      <p>Connecting...</p>
    );
  }
  
  return (
    <WorkSpace />
  );
};
