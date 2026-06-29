import { Layer, Rect, Stage, Transformer, } from "react-konva";
import { useState, useEffect, useRef } from "react";
import Konva from "konva";
import type { ShapeConfig, ToolType } from "../types";
import { ImageShape, RectShape, TextShape } from './Shapes';
import useImage from "use-image";

export interface StageState {
    scale: number
    x: number
    y: number
    mouseX: number
    mouseY: number
}

interface BoardProps {
    width: number
    height: number
    tool: ToolType
    performToolExternal: (stageState: StageState) => void
    shapes: Record<string, ShapeConfig>
    shapesOrder: string[]
    selectedIds: string[]
    updateShape: (id: string, updatedShape: ShapeConfig) => void
    selectShapes: (mode: 'add' | 'toggle' | 'replace', ids: string[]) => void
    editingShapeId: string | null
    setEditingShapeId: (id: string | null) => void
}

export const Board = ({ width, height, tool, performToolExternal, shapes, shapesOrder, selectedIds, updateShape, selectShapes, setEditingShapeId }: BoardProps) => {
    const [bgImage] = useImage('src/assets/bg.png');
    const bgImageScale = 1 / 2;

    const transformerRef = useRef<Konva.Transformer>(null);
    const stageRef = useRef<Konva.Stage>(null);
    const layerRef = useRef<Konva.Layer>(null);

    const [selectionBox, setSelectionBox] = useState({
        x: 0,
        y: 0,
        width: 0,
        height: 0
    });

    const isSelectingRef = useRef(false);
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

    const [stageState, setStageState] = useState<StageState>({
        scale: 1,
        x: 0,
        y: 0,
        mouseX: 0,
        mouseY: 0
    });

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

    const handleStageMouseDown = (e: Konva.KonvaEventObject<MouseEvent>) => {
        e.evt.preventDefault();

        const localX = (e.evt.clientX - stageState.x) / stageState.scale;
        const localY = (e.evt.clientY - stageState.y) / stageState.scale;

        if (e.evt.button === 0) {
            switch (tool) {
                case 'select':
                    if (isPanningRef.current) return;
                    if (e.target === stageRef.current) {
                        setSelectionBox({ x: localX, y: localY, width: 0, height: 0 });
                        isSelectingRef.current = true;
                        setEditingShapeId(null);
                    }
                    null;
                    break;
                case 'pan':
                    isPanningRef.current = true;
                    document.body.style.cursor = 'grabbing';
                    break;
                default:
                    setEditingShapeId(null);
                    performToolExternal(stageStateRef.current);
                    break;
            }
        } else if (e.evt.button === 1) {
            if (isSelectingRef.current) return;
            isPanningRef.current = true;
            document.body.style.cursor = 'grabbing';
        } else {
            return;
        }
        mouseMoveRef.current = {
            startLocalX: localX,
            startLocalY: localY,
            screenX: e.evt.clientX,
            screenY: e.evt.clientY,
        };
    };

    const handleStageMouseMove = () => {
        const pointer = stageRef.current?.getPointerPosition();
        if (!pointer) return;
        const mouseX = (pointer.x - stageState.x) / stageState.scale;
        const mouseY = (pointer.y - stageState.y) / stageState.scale;
        setStageState(prev => ({
            ...prev,
            mouseX: mouseX,
            mouseY: mouseY
        }))
    };

    useEffect(() => {
        const handleGlobalMouseMove = (e: MouseEvent) => {
            e.preventDefault();
            const deltaX = e.clientX - mouseMoveRef.current.screenX;
            const deltaY = e.clientY - mouseMoveRef.current.screenY;

            mouseMoveRef.current.screenX = e.clientX;
            mouseMoveRef.current.screenY = e.clientY;

            if (isPanningRef.current) {
                setStageState(prev => ({
                    ...prev,
                    x: prev.x + deltaX,
                    y: prev.y + deltaY,
                }));
            } else if (isSelectingRef.current) {
                handleSelection(e);
            }
        };

        const handleGlobalMouseUp = (e: MouseEvent) => {
            e.preventDefault();
            if (isSelectingRef.current) {
                handleSelection(e);
                isSelectingRef.current = false;
            }
            isPanningRef.current = false;
            document.body.style.cursor = 'default';
        };

        window.addEventListener('mousemove', handleGlobalMouseMove);
        window.addEventListener('mouseup', handleGlobalMouseUp);

        return () => {
            window.removeEventListener('mousemove', handleGlobalMouseMove);
            window.removeEventListener('mouseup', handleGlobalMouseUp);
        };
    }, []);

    const handleSelection = (e: MouseEvent) => {
        const currentLocalX = (e.clientX - stageStateRef.current.x) / stageStateRef.current.scale;
        const currentLocalY = (e.clientY - stageStateRef.current.y) / stageStateRef.current.scale;

        const x = Math.min(mouseMoveRef.current.startLocalX, currentLocalX);
        const y = Math.min(mouseMoveRef.current.startLocalY, currentLocalY);
        const width = Math.abs(currentLocalX - mouseMoveRef.current.startLocalX);
        const height = Math.abs(currentLocalY - mouseMoveRef.current.startLocalY);

        setSelectionBox({ x, y, width, height });

        if (e.button === 0 && isSelectingRef.current) {
            if (stageRef.current && layerRef.current) {
                const selected = layerRef.current.find('Shape').filter(n => Konva.Util.haveIntersection(selectionBoxRef.current, n.getClientRect({ relativeTo: stageRef.current || undefined }))
                ).map(n => n.id());

                selectShapes(e.shiftKey ? 'add' : 'replace', [...selected]);
            }
        }
    }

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

            setStageState(prev => ({
                ...prev,
                scale: newScale,
                x: pointer.x - mousePointTo.x * newScale,
                y: pointer.y - mousePointTo.y * newScale,
            }));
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

    const handleShapeDblClick = (e: Konva.KonvaEventObject<MouseEvent>, id: string) => {
        e.evt.preventDefault();

        setEditingShapeId(id);
    };

    const handleShapeMouseDown = (e: Konva.KonvaEventObject<MouseEvent>, id: string) => {
        if (e.evt.button === 0 && tool === 'select') {
            const isShift = e.evt.shiftKey;
            const isAlreadySelected = selectedIds.includes(id);

            if (isShift) {
                selectShapes('add', [id]);
            } else if (!isAlreadySelected) {
                selectShapes('replace', [id]);
            }
        }
    };

    const handleShapeMouseUp = (e: Konva.KonvaEventObject<MouseEvent>, id: string) => {
        const isShift = e.evt.shiftKey;
        const isAlreadySelected = selectedIds.includes(id);

        if (!isShift && isAlreadySelected) {
            //selectShapes('replace', [id]);
        }
    };

    return (
        <Stage
            ref={stageRef}
            width={width}
            height={height}
            scaleX={stageState.scale}
            scaleY={stageState.scale}
            x={stageState.x}
            y={stageState.y}
            onWheel={handleWheel}
            onMouseDown={handleStageMouseDown}
            onMouseMove={handleStageMouseMove}>
            <Layer
                listening={false}>
                <Rect
                    x={-stageState.x / stageState.scale}
                    y={-stageState.y / stageState.scale}
                    width={width / stageState.scale}
                    height={height / stageState.scale}
                    fillPatternImage={bgImage}
                    fillPatternRepeat='repeat'
                    fillPatternScaleX={bgImageScale}
                    fillPatternScaleY={bgImageScale}
                    fillPatternOffsetX={-stageState.x / stageState.scale / bgImageScale}
                    fillPatternOffsetY={-stageState.y / stageState.scale / bgImageScale}
                />
            </Layer>
            <Layer
                ref={layerRef}>
                {shapesOrder
                    .filter(id => id in shapes)
                    .map(id => [id, shapes[id]] as [string, ShapeConfig])
                    .map(([id, shape]) => {
                        const isDraggable = !isPanningRef.current;
                        if (shape.type === 'rect') {
                            return <RectShape
                                key={id}
                                id={id}
                                shapeProps={shape}
                                isDraggable={isDraggable}
                                onMouseDown={(e) => handleShapeMouseDown(e, id)}
                                onMouseUp={(e) => handleShapeMouseUp(e, id)}
                                onDblClick={(e) => handleShapeDblClick(e, id)}
                                onChange={updatedShape => updateShape(id, updatedShape)}
                            />
                        }
                        if (shape.type === 'text') {
                            return <TextShape
                                key={id}
                                id={id}
                                shapeProps={shape}
                                isDraggable={isDraggable}
                                onMouseDown={(e) => handleShapeMouseDown(e, id)}
                                onMouseUp={(e) => handleShapeMouseUp(e, id)}
                                onDblClick={(e) => handleShapeDblClick(e, id)}
                                onChange={updatedShape => updateShape(id, updatedShape)}
                            />
                        }
                        if (shape.type === 'image') {
                            return <ImageShape
                                key={id}
                                id={id}
                                shapeProps={shape}
                                isDraggable={isDraggable}
                                onMouseDown={(e) => handleShapeMouseDown(e, id)}
                                onMouseUp={(e) => handleShapeMouseUp(e, id)}
                                onDblClick={(e) => handleShapeDblClick(e, id)}
                                onChange={updatedShape => updateShape(id, updatedShape)}
                            />
                        }
                    })}
            </Layer>
            <Layer>
                {tool === 'select' && (
                    <Transformer
                        ref={transformerRef}
                        boundBoxFunc={(oldBox, newBox) => {
                            if (newBox.width <= 0 || newBox.height <= 0) {
                                return oldBox;
                            }

                            const isMultipleSelected = selectedIds.length > 1;
                            const keepAspect = selectedIds.some(id => shapes[id].keepAspect);

                            if (isMultipleSelected || keepAspect) {
                                const aspectRatio = oldBox.height !== 0 ? oldBox.width / oldBox.height : 1;
                                const widthChange = Math.abs(newBox.width - oldBox.width);
                                const heightChange = Math.abs(newBox.height - oldBox.height);

                                if (widthChange > heightChange) {
                                    newBox.height = newBox.width / aspectRatio;
                                } else {
                                    newBox.width = newBox.height * aspectRatio;
                                }
                            }

                            if (newBox.width <= 0 || newBox.height <= 0) {
                                return oldBox;
                            }

                            return newBox;
                        }}
                    />
                )}
                {isSelectingRef.current && tool === 'select' && selectionBox.width > 0 && selectionBox.height > 0 && (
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
    );
};