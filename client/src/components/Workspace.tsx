import { usePeer } from '../context/PeerContext';
import { Board } from './Board';
import { useYjs } from '../context/YjsContext';
import type { ShapeConfig, ToolType } from '../types';
import { RoomControlPanel } from './RoomControlPanel';
import { Toolbar } from './Toolbar';
import { useEffect, useMemo, useState } from 'react';
import type { KonvaEventObject } from 'konva/lib/Node';

export const WorkSpace = () => {
  const peer = usePeer();
  const { doc } = useYjs();

  const [tool, setTool] = useState<ToolType>('select');
  const shapesMap = useMemo(() => doc.getMap<ShapeConfig>("map"), [doc]);
  const [shapes, setShapes] = useState<Record<string, ShapeConfig>>({});
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  useEffect(() => {
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Delete') {
        setSelectedIds(prev => {
          prev.forEach(id => deleteShape(id));
          return [];
        });
      }
    });
  }, [])

  useEffect(() => {
    const nodesObserver = () => {
      setShapes(Object.fromEntries(shapesMap.entries()));
    }

    nodesObserver();

    shapesMap.observe(nodesObserver);

    return () => {
      shapesMap.unobserve(nodesObserver);
    }
  }, [shapesMap]);

  const onApprove = (peerId: string) => {
    if (peer.role !== 'owner') return;
    peer.actions.approvePendingPeer(peerId);
  }

  const handleImageUpload = (url: string, width: number, height: number): void => {
    const newId = crypto.randomUUID();
    const maxSize = 750;
    const scaleFactor = Math.min(1, maxSize / Math.max(width, height));
    const newImage: ShapeConfig = {
      type: 'image',
      x: 100,
      y: 100,
      scaleX: scaleFactor,
      scaleY: scaleFactor,
      width: width,
      height: height,
      src: url,
      rotation: 0,
      draggable: true,
    };
    shapesMap.set(newId, newImage);
    setTool('select');
  };

  const updateShape = (id: string, updatedShape: ShapeConfig) => {
    shapesMap.set(id, updatedShape);
  }

  const deleteShape = (id: string) => {
    shapesMap.delete(id);
  }

  const handleSelect = (event: MouseEvent, ids: string[]) => {
    if (event.shiftKey) {
      setSelectedIds(prev => [...prev, ...ids]);
    } else if (event.ctrlKey) {
      setSelectedIds(prev => prev.filter(i => !ids.includes(i)));
    } else {
      setSelectedIds(ids);
    }
  }

  const handleDeselectAll = () => {
    setSelectedIds([]);
  }

  return (
    <>
      <div style={{ position: 'fixed', top: '0', left: '0', zIndex: '-1' }}>
        <Board
          width={window.innerWidth}
          height={window.innerHeight}
          tool={tool}
          shapes={shapes}
          selectedIds={selectedIds}
          updateShape={updateShape}
          selectShapes={handleSelect}
          deselectAll={handleDeselectAll}
        />
      </div>
      <RoomControlPanel />
      <Toolbar
        currentTool={tool}
        setTool={setTool}
        onImageUpload={handleImageUpload}
      />
      {peer.role === 'owner' &&
        <>
          <p>Pending</p>
          <div style={{ height: '200px', border: '1px solid #ccc', overflowY: 'auto', padding: '10px', marginBottom: '10px' }}>
            {peer.pendingPeers.map(p => (
              <div key={p.peerId}>
                <div style={{ marginBottom: '5px' }}>{p.name || 'Unnamed'}</div>
                <button onClick={() => onApprove(p.peerId)}>Approve</button>
              </div>
            ))}
          </div>
        </>
      }
    </>
  );
};
