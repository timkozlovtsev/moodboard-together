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
    fill: string;
    width: number;
}

export interface ImageShapeProps extends BaseShape {
    type: 'image';
    src: string;
    width: number;
    height: number;
}

export type ShapeConfig = RectShapeProps | TextShapeProps | ImageShapeProps;
