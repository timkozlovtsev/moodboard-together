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
    onSelect: (e: KonvaEventObject<MouseEvent>) => void;
    onChange: (updatedShape: ShapeConfig) => void;
}

export const RectShape = ({ id, shapeProps, isDraggable, onSelect, onChange }: ShapeComponentProps<RectShapeProps>) => {
    const shapeRef = useRef<Konva.Rect>(null);

    return (
        <Rect
            id={id}
            ref={shapeRef}
            {...shapeProps}
            draggable={isDraggable}
            onClick={onSelect}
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
                const scaleX = node.scaleX();
                const scaleY = node.scaleY();
                node.scaleX(1);
                node.scaleY(1);
                onChange({
                    ...shapeProps,
                    x: node.x(),
                    y: node.y(),
                    rotation: node.rotation(),
                    width: Math.max(5, node.width() * scaleX),
                    height: Math.max(5, node.height() * scaleY),
                });
            }}
        />
    );
}


export const TextShape = ({ id, shapeProps, isDraggable, onSelect, onChange }: ShapeComponentProps<TextShapeProps>) => {
    const shapeRef = useRef<Konva.Text>(null);

    return (
        <Text
            id={id}
            ref={shapeRef}
            {...shapeProps}
            draggable={isDraggable}
            onClick={onSelect}
            onDragEnd={(e: Konva.KonvaEventObject<DragEvent>) => {
                onChange({ ...shapeProps, x: e.target.x(), y: e.target.y() });
            }}
            onTransformEnd={() => {
                const node = shapeRef.current;
                if (!node) return;
                const scaleX = node.scaleX();
                node.scaleX(1);
                onChange({
                    ...shapeProps,
                    x: node.x(),
                    y: node.y(),
                    rotation: node.rotation(),
                    width: Math.max(10, node.width() * scaleX),
                });
            }}
        />
    );
}


export const ImageShape = ({ id, shapeProps, isDraggable, onSelect, onChange }: ShapeComponentProps<ImageShapeProps>) => {
    const shapeRef = useRef<Konva.Image>(null);
    const [image] = useImage(shapeProps.src);

    return (
        <Image
            id={id}
            ref={shapeRef}
            {...shapeProps}
            image={image || undefined}
            draggable={isDraggable}
            onClick={onSelect}
            onDragEnd={(e: Konva.KonvaEventObject<DragEvent>) => {
                onChange({ ...shapeProps, x: e.target.x(), y: e.target.y() });
            }}
            onTransformEnd={() => {
                const node = shapeRef.current;
                if (!node) return;
                const scaleX = node.scaleX();
                const scaleY = node.scaleY();
                node.scaleX(1);
                node.scaleY(1);
                onChange({
                    ...shapeProps,
                    x: node.x(),
                    y: node.y(),
                    rotation: node.rotation(),
                    width: Math.max(5, node.width() * scaleX),
                    height: Math.max(5, node.height() * scaleY),
                });
            }}
        />
    );
}
