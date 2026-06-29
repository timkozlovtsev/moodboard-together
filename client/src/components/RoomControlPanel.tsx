import { useEffect, useRef, useState } from 'react';
import { usePeer } from '../context/PeerContext'
import { Button } from './ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from './ui/card';
import { Input } from './ui/input';
import { Item, ItemActions, ItemContent, ItemTitle } from './ui/item';

interface RoomControlPanelProps {
    onPendingUserApprove?: (id: string) => void
    hide?: () => void
}

export const RoomControlPanel = ({ onPendingUserApprove, hide }: RoomControlPanelProps) => {
    const peer = usePeer();

    const linkInputRef = useRef<HTMLInputElement>(null);

    const usernameInputRef = useRef<HTMLInputElement>(null);

    const [username, setUsername] = useState(peer.username);

    const [roomLink, setRoomLink] = useState('');

    useEffect(() => {
        setRoomLink(window.location.href);
    }, [peer.roomCode]);

    const handleCopy = async () => {
        if (linkInputRef.current) {
            linkInputRef.current.select();

            try {
                await navigator.clipboard.writeText(roomLink);
            } catch (error) {
                console.error("Ошибка копирования:", error);
            }
        }
    };

    const handleSubmitName = () => {
        peer.actions.updateUsername(username ?? '');
        usernameInputRef.current?.blur();
    }

    const handleCreateRoom = () => {
        peer.actions.createRoom();
    }

    const handleLeaveRoom = () => {
        peer.actions.leaveRoom();
    }

    return (
        <div className='z-1000 fixed inset-0 bg-black/10 backdrop-blur-md flex items-center justify-center'
            onMouseDown={hide}>
            <Card className='w-lg'
                onMouseDown={(e) => e.stopPropagation()}>
                <CardHeader>
                    <CardTitle>Онлайн взаимодествие</CardTitle>
                    <CardDescription>Пригласите людей для участия в редактировании</CardDescription>
                </CardHeader>
                <CardContent
                    className='flex flex-col gap-2'>
                    <Input
                        ref={usernameInputRef}
                        placeholder='Введите ваше имя'
                        value={username ?? ''}
                        onChange={(e) => setUsername(e.target.value)}
                        onKeyDown={(e) => e.key === 'Enter' && usernameInputRef.current?.blur()}
                        onBlur={handleSubmitName}
                    />
                    {peer.status === 'disconnected' &&
                        <Button
                            onClick={handleCreateRoom}>
                            Создать комнату
                        </Button>
                    }
                    {peer.status === 'connected' &&
                        <div className='flex gap-2'>
                            <Input className='flex-1'
                                ref={linkInputRef}
                                value={roomLink}
                                readOnly
                            />
                            <Button className='flex-1 cursor-pointer'
                                onClick={handleCopy}
                            >
                                Скопировать ссылку
                            </Button>
                        </div>
                    }
                    {peer.status === 'connecting' &&
                        <div className='flex w-full justify-center'>
                            <span>Подключение</span>
                        </div>
                    }
                    {peer.role === 'owner' && peer.pendingPeers.length > 0 &&
                        <>
                            <p>Ожидают входа</p>
                            {peer.pendingPeers.map(p => (
                                <Item
                                    variant='outline'
                                    size='sm'
                                    key={p.peerId}>
                                    <ItemContent>
                                        <ItemTitle>{p.name || 'Unnamed'}</ItemTitle>
                                    </ItemContent>
                                    <ItemActions>
                                        <Button
                                            onClick={() => onPendingUserApprove && onPendingUserApprove(p.peerId)}
                                        >
                                            Approve
                                        </Button>
                                    </ItemActions>
                                </Item>
                            ))}
                        </>
                    }
                    {peer.peers.length > 0 &&
                        <>
                            <p>Другие пользователи</p>
                            {peer.peers.map(p => (
                                <Item
                                    variant='outline'
                                    size='sm'
                                    key={p.peerId}>
                                    <ItemContent>
                                        <ItemTitle>{p.name || 'Unnamed'}</ItemTitle>
                                    </ItemContent>
                                </Item>
                            ))}
                        </>
                    }
                </CardContent>
                {peer.status === 'connected' &&
                    <CardFooter>
                        <Button
                            variant='destructive'
                            className='w-full cursor-pointer'
                            onClick={handleLeaveRoom}>
                            {peer.role === 'owner' && 'Закрыть комнату'}
                            {peer.role === 'guest' && 'Покинуть комнату'}
                        </Button>
                    </CardFooter>
                }
            </Card>
        </div>
    )
}
