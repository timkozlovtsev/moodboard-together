import { usePeer } from '../context/PeerContext';
import { Board, type StageState } from './Board';
import { useYjs } from '../context/YjsContext';
import type { ShapeConfig, ToolType } from '../types';
import { RoomControlPanel } from './RoomControlPanel';
import { Toolbar } from './Toolbar';
import { useEffect, useMemo, useState } from 'react';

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

  const handleImageUpload = (base64: string, width: number, height: number): void => {
    const newId = crypto.randomUUID();
    const maxSize = 1000;
    const newImage: ShapeConfig = {
      type: 'image',
      x: 0,
      y: 0,
      scaleX: 1,
      scaleY: 1,
      width: Math.min(maxSize, width),
      height: Math.min(maxSize, height),
      base64: base64,
      rotation: 0,
      draggable: true,
      keepAspect: true
    };
    shapesMap.set(newId, newImage);
    setTool('select');
  };

  const createText = (text: string, x: number, y: number, width: number, scale: number) => {
    const newId = crypto.randomUUID();
    const newText: ShapeConfig = {
      type: 'text',
      x: x,
      y: y,
      scaleX: scale,
      scaleY: scale,
      width: width,
      text: text,
      fontSize: 60,
      rotation: 0,
      draggable: true,
      keepAspect: true
    };
    shapesMap.set(newId, newText);
    setTool('select');
  }

  const updateShape = (id: string, updatedShape: ShapeConfig) => {
    shapesMap.set(id, updatedShape);
  }

  const deleteShape = (id: string) => {
    shapesMap.delete(id);
  }

  const handleSelect = (mode: 'add' | 'toggle' | 'replace', ids: string[]) => {
    if (mode === 'add') {
      setSelectedIds(prev => [...prev, ...ids]);
    }
    else if (mode === 'toggle') {
      setSelectedIds(prev => {
        const duplicates = ids.filter(id => prev.includes(id));
        return [
          ...prev.filter(id => !ids.includes(id)),
          ...ids.filter(id => !duplicates.includes(id))
        ];
      });
    } else {
      setSelectedIds(ids);
    }
  }

  const handleDeselectAll = () => {
    setSelectedIds([]);
  }

  const handlePerformTool = (stageState: StageState) => {
    switch (tool) {
      case 'text':
        createText('example', stageState.mouseX, stageState.mouseY, 1000, 1 / stageState.scale);
        setTool('select');
    }
  }

  return (
    <>
      <div style={{ position: 'fixed', top: '0', left: '0', zIndex: '-1' }}>
        <Board
          width={window.innerWidth}
          height={window.innerHeight}
          tool={tool}
          performTool={handlePerformTool}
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
