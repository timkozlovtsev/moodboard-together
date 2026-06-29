export type ToolType = 'pan' | 'select' | 'rect' | 'text' | 'image';

export interface BaseShape {
    x: number;
    y: number;
    scaleX: number;
    scaleY: number;
    rotation: number;
    draggable: boolean;
    keepAspect: boolean;
}

export interface RectShapeProps extends BaseShape {
    type: 'rect';
    width: number;
    height: number;
    fill: string;
}

export interface TextShapeProps extends BaseShape {
    type: 'text';
    text: string;
    fontSize: number;
    width: number | undefined;
}

export interface ImageShapeProps extends BaseShape {
    type: 'image';
    base64: string;
    width: number;
    height: number;
}

export type ShapeConfig = RectShapeProps | TextShapeProps | ImageShapeProps;
