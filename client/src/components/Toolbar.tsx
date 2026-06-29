import React, { useEffect, useRef, useState } from 'react';
import type { ShapeConfig, ToolType } from '../types';
import { TextEditField } from './TextEditField';
import { cn } from '@/lib/utils';
import { Button } from '@base-ui/react/button';
import { Hand, Square, Type, Image as ImageIcon, MousePointer, ArrowDown, ArrowDownToLine, ArrowUp, ArrowUpToLine } from 'lucide-react';

interface ToolbarProps {
    currentTool: ToolType;
    setTool: (tool: ToolType) => void;
    onImageUpload: (base64: string, width: number, height: number) => void;
    editingShape?: ShapeConfig;
    editingShapeId?: string;
    deleteShape: (id: string) => void;
    updateShape: (id: string, shape: ShapeConfig) => void;
    setSelectedShapesOrder: (to: 'top' | 'bottom' | 'forward' | 'backward') => void;
}

export const Toolbar = ({ currentTool, setTool, onImageUpload, editingShape, editingShapeId, updateShape, setSelectedShapesOrder }: ToolbarProps) => {
    const fileInputRef = useRef<HTMLInputElement>(null);

    const [textFieldValue, setTextFieldValue] = useState('');

    useEffect(() => {
        if (editingShape?.type === 'text') {
            setTextFieldValue(editingShape.text);
        }
        else {
            setTextFieldValue('');
        }
    }, [editingShape]);

    const handleTextFieldChange = (text: string) => {
        if (editingShape?.type === 'text' && editingShapeId) {
            updateShape(editingShapeId, { ...editingShape, text: text });
        }
    };

    const handleImageToolClick = (): void => {
        setTool('image');
        if (fileInputRef.current) {
            fileInputRef.current.click();
        }
    };

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>): void => {
        const file = e.target.files?.[0];
        if (file) {
            const reader = new FileReader();

            reader.onload = (event) => {
                const base64Str = event.target?.result as string;
                const img = new Image();

                img.onload = () => {
                    onImageUpload(base64Str, img.width, img.height);
                };

                img.src = base64Str;
            };

            reader.readAsDataURL(file);
        }
        e.target.value = '';
    };

    const buttonClassname = (tool: ToolType | 'default'): string => {
        return cn('cursor-pointer rounded-md p-2 border transition-all',
            currentTool === tool ? 'bg-primary' : 'bg-white',
            currentTool === tool ? 'text-primary-foreground' : 'text-[#333]');
    };

    return (
        <div className='flex gap-2 items-center' >
            <TextEditField
                active={editingShape?.type === 'text'}
                value={textFieldValue}
                onChange={handleTextFieldChange} />
            <Button className={buttonClassname('pan')} onClick={() => setTool('pan')}><Hand /></Button>
            <Button className={buttonClassname('select')} onClick={() => setTool('select')}><MousePointer /></Button>
            {false && <Button className={buttonClassname('rect')} onClick={() => setTool('rect')}><Square /></Button>}
            <Button className={buttonClassname('text')} onClick={() => setTool('text')}><Type /></Button>
            <Button className={buttonClassname('image')} onClick={handleImageToolClick}><ImageIcon /></Button>

            <Button className={buttonClassname('default')} onClick={() => setSelectedShapesOrder('bottom')}><ArrowDownToLine /></Button>
            <Button className={buttonClassname('default')} onClick={() => setSelectedShapesOrder('backward')}><ArrowDown /></Button>
            <Button className={buttonClassname('default')} onClick={() => setSelectedShapesOrder('forward')}><ArrowUp /></Button>
            <Button className={buttonClassname('default')} onClick={() => setSelectedShapesOrder('top')}><ArrowUpToLine /></Button>
            <input
                className='hidden'
                type="file"
                ref={fileInputRef}
                accept="image/*"
                onChange={handleFileChange}
            />
        </div>
    );
}
