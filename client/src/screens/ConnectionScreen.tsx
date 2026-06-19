import { useState } from 'react';

interface ConnectionScreenProps {
  onCreate: (username: string) => void;
  onJoin: (username: string, code: string) => void;
  status: string;
}

export const ConnectionScreen = ({ onCreate, onJoin, status }: ConnectionScreenProps) => {
  const [inputCode, setInputCode] = useState('');
  const [inputUsername, setInputUsername] = useState('');

  const handleJoin = () => {
    if (inputCode.trim().length > 0) {
      onJoin(inputUsername.trim(), inputCode.trim());
    }
  };

  return (
    <div style={{ padding: '20px', maxWidth: '400px', margin: '0 auto' }}>
      <h2>Управление подключением</h2>

      {status === 'connecting' ? (
        <p>Установка соединения, пожалуйста, подождите...</p>
      ) : (
        <>
          <input
            type='text'
            value={inputUsername}
            onChange={(e) => setInputUsername(e.target.value)}
            placeholder='Введите имя'
            style={{ width: '100%', padding: '8px', marginBottom: '10px' }}
          />
          <button onClick={() => onCreate(inputUsername)} style={{ marginBottom: '20px', width: '100%' }}>
            Создать новую комнату
          </button>

          <div style={{ borderTop: '1px solid #ccc', paddingTop: '20px' }}>
            <p>Или присоединиться к существующей:</p>
            <input
              type="text"
              value={inputCode}
              onChange={(e) => setInputCode(e.target.value)}
              placeholder="Введите код комнаты"
              style={{ width: '100%', padding: '8px', marginBottom: '10px' }}
            />
            <button onClick={handleJoin} disabled={!inputCode} style={{ width: '100%' }}>
              Подключиться
            </button>
          </div>
        </>
      )}
    </div>
  );
};
