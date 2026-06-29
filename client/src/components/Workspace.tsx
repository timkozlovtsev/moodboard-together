import { usePeer } from '../context/PeerContext';
import { Board, type StageState } from './Board';
import { useYjs } from '../context/YjsContext';
import type { ShapeConfig, ToolType } from '../types';
import { RoomControlPanel } from './RoomControlPanel';
import { Toolbar } from './Toolbar';
import { useEffect, useMemo, useState } from 'react';
import { Button } from './ui/button';

export const WorkSpace = () => {
  const peer = usePeer();
  const { doc } = useYjs();

  const [tool, setTool] = useState<ToolType>('select');
  const shapesMap = useMemo(() => doc.getMap<ShapeConfig>("map"), [doc]);
  const shapesOrderArray = useMemo(() => doc.getArray<string>("order"), [doc]);
  const [shapes, setShapes] = useState<Record<string, ShapeConfig>>({});
  const [shapesOrder, setShapesOrder] = useState<string[]>([]);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  const [showControlPanel, setShowControlPanel] = useState(false);

  const [editingShapeId, editShape] = useState<string | null>(null);

  const setEditingShapeId = (id: string | null) => {
    editShape(prev => {
      const prevShape = shapes[prev ?? ''];
      if (prevShape?.type === 'text') {
        if (!prevShape.text) {
          handleDeleteShape(prev ?? '');
        }
      }
      return id;
    });
  };

  useEffect(() => {
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Delete') {
        setSelectedIds(prev => {
          prev.forEach(id => handleDeleteShape(id));
          return [];
        });
      }
    });
  }, [])

  useEffect(() => {
    const shapesObserver = () => {
      setShapes(Object.fromEntries(shapesMap.entries()));
    }

    const shapesOrderObserver = () => {
      setShapesOrder(shapesOrderArray.toArray());
    }

    shapesObserver();
    shapesOrderObserver();

    shapesMap.observe(shapesObserver);
    shapesOrderArray.observe(shapesOrderObserver);

    return () => {
      shapesMap.unobserve(shapesObserver);
      shapesOrderArray.unobserve(shapesOrderObserver);
    }
  }, [shapesMap, shapesOrderArray]);

  const onApprove = (peerId: string) => {
    if (peer.role !== 'owner') return;
    peer.actions.approvePendingPeer(peerId);
  }

  const handleImageUpload = (base64: string, width: number, height: number): void => {
    const newId = crypto.randomUUID();
    const maxSize = 1000;
    const aspect = width / height;
    const newImage: ShapeConfig = {
      type: 'image',
      x: 0,
      y: 0,
      scaleX: 1,
      scaleY: 1,
      width: Math.min(maxSize, width),
      height: Math.min(maxSize / aspect, height),
      base64: base64,
      rotation: 0,
      draggable: true,
      keepAspect: true
    };
    shapesMap.set(newId, newImage);
    shapesOrderArray.push([newId]);
    setTool('select');
  };

  const handleCreateText = (text: string, x: number, y: number, scale: number) => {
    const newId = crypto.randomUUID();
    const newText: ShapeConfig = {
      type: 'text',
      x: x,
      y: y,
      scaleX: scale,
      scaleY: scale,
      width: undefined,
      text: text,
      fontSize: 60,
      rotation: 0,
      draggable: true,
      keepAspect: true
    };
    shapesMap.set(newId, newText);
    shapesOrderArray.push([newId]);
    return { id: newId, text: newText };
  }

  const handleDeleteShape = (id: string) => {
    shapesMap.delete(id);
    setShapesOrder(prev => prev.filter(p => p !== id));
  }

  const handleUpdateShape = (id: string, shape: ShapeConfig) => {
    shapesMap.set(id, shape);
    if (!shapesOrder.includes(id)) {
      shapesOrderArray.push([id]);
    }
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

  const handlePerformToolExternal = (stageState: StageState) => {
    switch (tool) {
      case 'text':
        const { id } = handleCreateText('', stageState.mouseX, stageState.mouseY, 1 / stageState.scale);
        setEditingShapeId(id);
        setTool('select');
    }
  }

  const setSelectedShapesOrder = (to: 'top' | 'bottom' | 'forward' | 'backward') => {
    switch (to) {
      case 'top':
        setShapesOrder(prev =>
          [...prev.filter(p => !selectedIds.includes(p)), ...prev.filter(p => selectedIds.includes(p))]
        );
        break;
      case 'bottom':
        setShapesOrder(prev =>
          [...prev.filter(p => selectedIds.includes(p)), ...prev.filter(p => !selectedIds.includes(p))]
        );
        break;
      case 'forward':
        setShapesOrder(prev => {
          const next = [...prev];
          for (let i = next.length - 2; i >= 0; i--) {
            const currentId = next[i];
            const nextId = next[i + 1];

            if (selectedIds.includes(currentId) && !selectedIds.includes(nextId)) {
              next[i] = nextId;
              next[i + 1] = currentId;
            }
          }
          return next;
        });
        break;
      case 'backward':
        setShapesOrder(prev => {
          const next = [...prev];
          for (let i = 1; i < next.length; i++) {
            const currentId = next[i];
            const prevId = next[i - 1];

            if (selectedIds.includes(currentId) && !selectedIds.includes(prevId)) {
              next[i] = prevId;
              next[i - 1] = currentId;
            }
          }
          return next;
        });
        break;
    }
  }

  return (
    <>
      <div style={{ position: 'fixed', top: '0', left: '0', zIndex: '-1' }}>
        <Board
          width={window.innerWidth}
          height={window.innerHeight}
          tool={tool}
          performToolExternal={handlePerformToolExternal}
          shapes={shapes}
          shapesOrder={shapesOrder}
          updateShape={handleUpdateShape}
          selectedIds={selectedIds}
          selectShapes={handleSelect}
          editingShapeId={editingShapeId}
          setEditingShapeId={setEditingShapeId}
        />
      </div>
      {showControlPanel &&
        <RoomControlPanel
          onPendingUserApprove={onApprove}
          hide={() => setShowControlPanel(false)}
        />
      }
      <div className='grid grid-cols-[1fr_2fr_1fr] items-center p-4'>
        <div>

        </div>
        <Toolbar
          currentTool={tool}
          setTool={setTool}
          onImageUpload={handleImageUpload}
          editingShape={editingShapeId ? shapesMap.get(editingShapeId) : undefined}
          editingShapeId={editingShapeId ?? undefined}
          updateShape={handleUpdateShape}
          deleteShape={handleDeleteShape}
          setSelectedShapesOrder={setSelectedShapesOrder}
        />
        <Button
          className='cursor-pointer justify-self-end'
          onClick={() => setShowControlPanel(prev => !prev)}
        >
          Поделиться
        </Button>
      </div>
    </>
  );
};
