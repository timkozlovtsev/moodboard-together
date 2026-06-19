import { Layer, Rect, Stage, Transformer, } from "react-konva";
import { useState, useEffect, useRef } from "react";
import Konva from "konva";
import type { ShapeConfig, ToolType } from "../types";
import { ImageShape, RectShape, TextShape } from './Shapes';

interface BoardProps {
    width: number
    height: number
    tool: ToolType
    shapes: Record<string, ShapeConfig>
    selectedIds: string[]
    updateShape: (id: string, updatedShape: ShapeConfig) => void
    selectShapes: (event: MouseEvent, ids: string[]) => void
    deselectAll: () => void
}

export const Board = ({ width, height, tool, shapes, selectedIds, updateShape, selectShapes, deselectAll }: BoardProps) => {
    const transformerRef = useRef<Konva.Transformer>(null);
    const stageRef = useRef<Konva.Stage>(null);
    const layerRef = useRef<Konva.Layer>(null);
    const [stageState, setStageState] = useState({
        scale: 1,
        x: 0,
        y: 0,
    });

    const [selectionBox, setSelectionBox] = useState({
        x: 0,
        y: 0,
        width: 0,
        height: 0
    });

    const isSelecting = useRef(false);
    const isPanningRef = useRef(false);
    const mouseMoveRef = useRef({
        startLocalX: 0,
        startLocalY: 0,
        screenX: 0,
        screenY: 0
    });

    const selectionBoxRef = useRef(selectionBox);
    useEffect(() => {
        selectionBoxRef.current = selectionBox;
    }, [selectionBox]);

    const stageStateRef = useRef(stageState);
    useEffect(() => {
        stageStateRef.current = stageState;
    }, [stageState]);

    useEffect(() => {
        if (transformerRef.current) {
            const stage = stageRef.current;
            if (stage) {
                const nodes = stage.find(selectedIds.map(i => `#${i}`).join(', '));
                transformerRef.current.nodes(nodes);
                transformerRef.current.getLayer()?.batchDraw();
            }
        }
    }, [selectedIds, shapes]);

    const handleMouseDown = (e: Konva.KonvaEventObject<MouseEvent>) => {
        e.evt.preventDefault();

        const localX = (e.evt.clientX - stageState.x) / stageState.scale;
        const localY = (e.evt.clientY - stageState.y) / stageState.scale;

        mouseMoveRef.current = {
            startLocalX: localX,
            startLocalY: localY,
            screenX: e.evt.clientX,
            screenY: e.evt.clientY,
        };
        if (e.evt.button === 0 && tool === 'select') {
            if (e.target === stageRef.current) {
                isSelecting.current = true;
            }
        }
        if (e.evt.button === 1) {
            isPanningRef.current = true;
            document.body.style.cursor = 'grabbing';
        }
    };

    useEffect(() => {
        const handleGlobalMouseMove = (e: MouseEvent) => {
            const deltaX = e.clientX - mouseMoveRef.current.screenX;
            const deltaY = e.clientY - mouseMoveRef.current.screenY;

            mouseMoveRef.current.screenX = e.clientX;
            mouseMoveRef.current.screenY = e.clientY;

            if (isPanningRef.current) {
                setStageState((prev) => ({
                    ...prev,
                    x: prev.x + deltaX,
                    y: prev.y + deltaY,
                }));
            }

            if (tool === 'select') {
                const currentLocalX = (e.clientX - stageStateRef.current.x) / stageStateRef.current.scale;
                const currentLocalY = (e.clientY - stageStateRef.current.y) / stageStateRef.current.scale;

                const x = Math.min(mouseMoveRef.current.startLocalX, currentLocalX);
                const y = Math.min(mouseMoveRef.current.startLocalY, currentLocalY);
                const width = Math.abs(currentLocalX - mouseMoveRef.current.startLocalX);
                const height = Math.abs(currentLocalY - mouseMoveRef.current.startLocalY);

                setSelectionBox({ x, y, width, height });
            }
        };

        const handleGlobalMouseUp = (e: MouseEvent) => {
            if (e.button === 0 && isSelecting.current) {
                if (stageRef.current && layerRef.current) {
                    const selected = layerRef.current.find('Shape').filter(n => Konva.Util.haveIntersection(selectionBoxRef.current, n.getClientRect({ relativeTo: stageRef.current || undefined }))
                    ).map(n => n.id());
                    console.log(selected)

                    selectShapes(e, [...selected]);
                }
                isSelecting.current = false;
            }
            if (e.button === 1) {
                isPanningRef.current = false;
                document.body.style.cursor = 'default';
            }
        };

        window.addEventListener('mousemove', handleGlobalMouseMove);
        window.addEventListener('mouseup', handleGlobalMouseUp);

        return () => {
            window.removeEventListener('mousemove', handleGlobalMouseMove);
            window.removeEventListener('mouseup', handleGlobalMouseUp);
        };
    }, []);

    const handleWheel = (e: Konva.KonvaEventObject<WheelEvent>) => {
        e.evt.preventDefault();
        const stage = stageRef.current!;
        if (e.evt.ctrlKey) {
            const oldScale = stage.scaleX();
            const pointer = stage.getPointerPosition()!;

            const mousePointTo = {
                x: (pointer.x - stage.x()) / oldScale,
                y: (pointer.y - stage.y()) / oldScale,
            };

            const scaleBy = Math.pow(1.001, -e.evt.deltaY);
            let newScale = oldScale * scaleBy;

            const minScale = 0.1;
            const maxScale = 20;
            newScale = Math.max(minScale, Math.min(maxScale, newScale));

            setStageState({
                scale: newScale,
                x: pointer.x - mousePointTo.x * newScale,
                y: pointer.y - mousePointTo.y * newScale,
            });
        } else {
            const minSensitivity = 1.3;
            const maxSensitivity = 1.6;
            const sensitivity = Math.max(minSensitivity, Math.min(maxSensitivity, stage.scaleX()));
            setStageState((prev) => ({
                ...prev,
                x: prev.x - (e.evt.shiftKey ? e.evt.deltaY : e.evt.deltaX) / sensitivity,
                y: prev.y - (e.evt.shiftKey ? e.evt.deltaX : e.evt.deltaY) / sensitivity,
            }));
        }
    };

    const handleDblClick = (e: Konva.KonvaEventObject<MouseEvent>) => {
        e.evt.preventDefault();
    };

    return (
        <>
            <Stage
                ref={stageRef}
                width={width}
                height={height}
                scaleX={stageState.scale}
                scaleY={stageState.scale}
                x={stageState.x}
                y={stageState.y}
                onWheel={handleWheel}
                onMouseDown={handleMouseDown}>
                <Layer
                    ref={layerRef}>
                    {Object.entries(shapes).map(([id, shape]) => {
                        const isDraggable = tool === 'select';
                        if (shape.type === 'rect') {
                            return <RectShape
                                key={id}
                                id={id}
                                shapeProps={shape}
                                isDraggable={isDraggable}
                                onSelect={(e) => selectShapes(e.evt, [id])}
                                onChange={updatedShape => updateShape(id, updatedShape)}
                            />;
                        }
                        if (shape.type === 'text') {
                            return <TextShape
                                key={id}
                                id={id}
                                shapeProps={shape}
                                isDraggable={isDraggable}
                                onSelect={(e) => selectShapes(e.evt, [id])}
                                onChange={updatedShape => updateShape(id, updatedShape)} />;
                        }
                        if (shape.type === 'image') {
                            return <ImageShape
                                key={id}
                                id={id}
                                shapeProps={shape}
                                isDraggable={isDraggable}
                                onSelect={(e) => selectShapes(e.evt, [id])}
                                onChange={updatedShape => updateShape(id, updatedShape)} />;
                        }
                    })}
                </Layer>
                <Layer>
                    {tool === 'select' && (
                        <Transformer
                            ref={transformerRef}
                            boundBoxFunc={(oldBox, newBox) => {
                                const isMultipleSelected = selectedIds.length > 0;
                                const keepAspect = selectedIds.some(id => shapes[id].type === 'image' || shapes[id].type === 'text');
                                if (isMultipleSelected || keepAspect) {
                                    const aspectRatio = oldBox.width / oldBox.height;

                                    const widthChange = Math.abs(newBox.width - oldBox.width);
                                    const heightChange = Math.abs(newBox.height - oldBox.height);

                                    if (widthChange > heightChange) {
                                        newBox.height = newBox.width / aspectRatio;
                                    } else {
                                        newBox.width = newBox.height * aspectRatio;
                                    }
                                }
                                return newBox;
                            }}
                        />
                    )}
                    {isSelecting.current && tool === 'select' && selectionBox.width > 0 && selectionBox.height > 0 && (
                        <Rect
                            x={selectionBox.x}
                            y={selectionBox.y}
                            width={selectionBox.width}
                            height={selectionBox.height}
                            stroke="#0066ff"
                            strokeWidth={1 / stageState.scale}
                            fill="rgba(0, 102, 255, 0.1)"
                            listening={false}
                            dash={[4, 4]}
                        />
                    )}
                </Layer>
            </Stage>
        </>
    );
};