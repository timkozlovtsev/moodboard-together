import { usePeer } from './context/PeerContext';
import { WorkSpace } from './components/Workspace';
import { RoomControlPanel } from './components/RoomControlPanel';

export const App = () => {
  const peer = usePeer();

  if (peer.status === 'error') {
    return (
      <div
        className='h-svh flex flex-col justify-center items-center'>
        <p>Произошла ошибка подключения.</p>
        <p>Обновите страницу и попробуйте снова.</p>
      </div>
    );
  }

  if (peer.status === 'connecting') {
    return (
      <RoomControlPanel />
    );
  }

  return (
    <WorkSpace />
  );
};
