import { useRef } from 'react';
import { Rect, Text, Image } from 'react-konva';
import useImage from 'use-image';
import Konva from 'konva';
import type { RectShapeProps, TextShapeProps, ImageShapeProps, ShapeConfig } from '../types';
import type { KonvaEventObject } from 'konva/lib/Node';

interface ShapeComponentProps<T> {
    id: string;
    shapeProps: T;
    isDraggable: boolean;
    isEditing: boolean;
    onMouseDown: (e: KonvaEventObject<MouseEvent>) => void;
    onMouseUp: (e: KonvaEventObject<MouseEvent>) => void;
    onDblClick: (e: KonvaEventObject<MouseEvent>) => void;
    onChange: (updatedShape: ShapeConfig) => void;
}

export const RectShape = ({ id, shapeProps, isDraggable, isEditing, onMouseDown, onMouseUp, onDblClick, onChange }: ShapeComponentProps<RectShapeProps>) => {
    const shapeRef = useRef<Konva.Rect>(null);

    return (
        <Rect
            id={id}
            ref={shapeRef}
            {...shapeProps}
            draggable={isDraggable}
            onMouseDown={onMouseDown}
            onMouseUp={onMouseUp}
            onDblClick={onDblClick}
            onDragEnd={(e: Konva.KonvaEventObject<DragEvent>) => {
                onChange({
                    ...shapeProps,
                    x: e.target.x(),
                    y: e.target.y(),
                });
            }}
            onTransformEnd={() => {
                const node = shapeRef.current;
                if (!node) return;
                onChange({
                    ...shapeProps,
                    x: node.x(),
                    y: node.y(),
                    rotation: node.rotation(),
                    scaleX: node.scaleX(),
                    scaleY: node.scaleY(),
                });
            }}
        />
    );
}


export const TextShape = ({ id, shapeProps, isDraggable, isEditing, onMouseDown, onMouseUp, onDblClick, onChange }: ShapeComponentProps<TextShapeProps>) => {
    const shapeRef = useRef<Konva.Text>(null);

    return (
        <Text
            id={id}
            ref={shapeRef}
            {...shapeProps}
            draggable={isDraggable}
            onMouseDown={onMouseDown}
            onMouseUp={onMouseUp}
            onDblClick={onDblClick}
            onDragEnd={(e: Konva.KonvaEventObject<DragEvent>) => {
                onChange({ ...shapeProps, x: e.target.x(), y: e.target.y() });
            }}
            onTransformEnd={() => {
                const node = shapeRef.current;
                if (!node) return;
                onChange({
                    ...shapeProps,
                    x: node.x(),
                    y: node.y(),
                    rotation: node.rotation(),
                    scaleX: node.scaleX(),
                    scaleY: node.scaleY(),
                });
            }}
        />
    );
}


export const ImageShape = ({ id, shapeProps, isDraggable, isEditing, onMouseDown, onMouseUp, onDblClick, onChange }: ShapeComponentProps<ImageShapeProps>) => {
    const shapeRef = useRef<Konva.Image>(null);
    const [image] = useImage(shapeProps.base64);

    return (
        <Image
            id={id}
            ref={shapeRef}
            {...shapeProps}
            image={image || undefined}
            draggable={isDraggable}
            onMouseDown={onMouseDown}
            onMouseUp={onMouseUp}
            onDblClick={onDblClick}
            onDragEnd={(e: Konva.KonvaEventObject<DragEvent>) => {
                onChange({ ...shapeProps, x: e.target.x(), y: e.target.y() });
            }}
            onTransformEnd={() => {
                const node = shapeRef.current;
                if (!node) return;
                onChange({
                    ...shapeProps,
                    x: node.x(),
                    y: node.y(),
                    rotation: node.rotation(),
                    scaleX: node.scaleX(),
                    scaleY: node.scaleY(),
                });
            }}
        />
    );
}
